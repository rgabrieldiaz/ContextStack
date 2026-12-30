/**
 * MD Collector - zip-util.js
 * Generador ligero de archivos ZIP en JavaScript puro (Vanilla JS).
 * Cumple con el estándar PKZip (STORED - Método 0, flags UTF-8, CRC32).
 * Sin dependencias externas, 100% compatible con CSP de Manifest V3.
 */

class ZipWriter {
  constructor() {
    this.files = [];
    this.crcTable = this._buildCrcTable();
  }

  /**
   * Genera la tabla precomputada para cálculo rápido de CRC-32
   * @private
   */
  _buildCrcTable() {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      }
      table[i] = c >>> 0;
    }
    return table;
  }

  /**
   * Calcula el checksum CRC-32 de un buffer de bytes
   * @param {Uint8Array} data
   * @returns {number}
   */
  calculateCrc32(data) {
    let crc = 0xFFFFFFFF;
    const table = this.crcTable;
    for (let i = 0; i < data.length; i++) {
      crc = table[(crc ^ data[i]) & 0xFF] ^ (crc >>> 8);
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }

  /**
   * Convierte fecha actual a formato MS-DOS (hora y fecha para cabecera ZIP)
   * @param {Date} date
   * @returns {{dosTime: number, dosDate: number}}
   */
  _getDosDateTime(date = new Date()) {
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const seconds = Math.floor(date.getSeconds() / 2);

    const dosTime = ((hours & 0x1F) << 11) | ((minutes & 0x3F) << 5) | (seconds & 0x1F);
    const dosDate = (((year - 1980) & 0x7F) << 9) | ((month & 0x0F) << 5) | (day & 0x1F);

    return { dosTime, dosDate };
  }

  /**
   * Agrega un archivo al archivo ZIP
   * @param {string} filename - Nombre del archivo (ej. "01_documento.md")
   * @param {string|Uint8Array} content - Contenido en texto plano o buffer binario
   */
  addFile(filename, content) {
    const encoder = new TextEncoder();
    const nameBytes = encoder.encode(filename.replace(/\\/g, '/'));
    const dataBytes = typeof content === 'string' ? encoder.encode(content) : new Uint8Array(content);
    const crc32 = this.calculateCrc32(dataBytes);
    const { dosTime, dosDate } = this._getDosDateTime();

    this.files.push({
      name: filename,
      nameBytes,
      dataBytes,
      size: dataBytes.length,
      crc32,
      dosTime,
      dosDate
    });
  }

  /**
   * Construye el buffer binario del archivo ZIP y devuelve un Blob descargable
   * @returns {Blob}
   */
  build() {
    const localHeaders = [];
    const centralDirectoryHeaders = [];
    let currentOffset = 0;

    // 1. Construir cabeceras locales y recolectar datos de archivo
    for (const file of this.files) {
      const localHeaderBuffer = new ArrayBuffer(30 + file.nameBytes.length);
      const view = new DataView(localHeaderBuffer);

      // Local file header signature = 0x04034b50
      view.setUint32(0, 0x04034b50, true);
      // Version needed to extract (2.0)
      view.setUint16(4, 20, true);
      // General purpose bit flag (Bit 11 set = UTF-8 filenames)
      view.setUint16(6, 0x0800, true);
      // Compression method (0 = STORED / No compression)
      view.setUint16(8, 0, true);
      // File last mod time
      view.setUint16(10, file.dosTime, true);
      // File last mod date
      view.setUint16(12, file.dosDate, true);
      // CRC-32
      view.setUint32(14, file.crc32, true);
      // Compressed size
      view.setUint32(18, file.size, true);
      // Uncompressed size
      view.setUint32(22, file.size, true);
      // File name length
      view.setUint16(26, file.nameBytes.length, true);
      // Extra field length
      view.setUint16(28, 0, true);

      const localHeaderBytes = new Uint8Array(localHeaderBuffer);
      localHeaderBytes.set(file.nameBytes, 30);

      // Guardamos el offset antes de avanzar
      file.localHeaderOffset = currentOffset;

      localHeaders.push(localHeaderBytes);
      localHeaders.push(file.dataBytes);

      currentOffset += localHeaderBytes.length + file.dataBytes.length;
    }

    const centralDirectoryStartOffset = currentOffset;
    let centralDirectorySize = 0;

    // 2. Construir Central Directory Headers
    for (const file of this.files) {
      const cdHeaderBuffer = new ArrayBuffer(46 + file.nameBytes.length);
      const view = new DataView(cdHeaderBuffer);

      // Central file header signature = 0x02014b50
      view.setUint32(0, 0x02014b50, true);
      // Version made by (UNIX / MS-DOS compat)
      view.setUint16(4, 20, true);
      // Version needed to extract
      view.setUint16(6, 20, true);
      // General purpose bit flag (UTF-8)
      view.setUint16(8, 0x0800, true);
      // Compression method (0 = STORED)
      view.setUint16(10, 0, true);
      // File last mod time
      view.setUint16(12, file.dosTime, true);
      // File last mod date
      view.setUint16(14, file.dosDate, true);
      // CRC-32
      view.setUint32(16, file.crc32, true);
      // Compressed size
      view.setUint32(20, file.size, true);
      // Uncompressed size
      view.setUint32(24, file.size, true);
      // File name length
      view.setUint16(28, file.nameBytes.length, true);
      // Extra field length
      view.setUint16(30, 0, true);
      // File comment length
      view.setUint16(32, 0, true);
      // Disk number start
      view.setUint16(34, 0, true);
      // Internal file attributes
      view.setUint16(36, 0, true);
      // External file attributes (Standard file permissions 0644)
      view.setUint32(38, 0x81A40000, true);
      // Relative offset of local header
      view.setUint32(42, file.localHeaderOffset, true);

      const cdHeaderBytes = new Uint8Array(cdHeaderBuffer);
      cdHeaderBytes.set(file.nameBytes, 46);

      centralDirectoryHeaders.push(cdHeaderBytes);
      centralDirectorySize += cdHeaderBytes.length;
    }

    // 3. End of Central Directory Record (EOCD) = 22 bytes
    const eocdBuffer = new ArrayBuffer(22);
    const eocdView = new DataView(eocdBuffer);

    // End of central dir signature = 0x06054b50
    eocdView.setUint32(0, 0x06054b50, true);
    // Number of this disk
    eocdView.setUint16(4, 0, true);
    // Disk where central directory starts
    eocdView.setUint16(6, 0, true);
    // Number of central directory records on this disk
    eocdView.setUint16(8, this.files.length, true);
    // Total number of central directory records
    eocdView.setUint16(10, this.files.length, true);
    // Size of central directory
    eocdView.setUint32(12, centralDirectorySize, true);
    // Offset of start of central directory
    eocdView.setUint32(16, centralDirectoryStartOffset, true);
    // ZIP file comment length
    eocdView.setUint16(20, 0, true);

    const eocdBytes = new Uint8Array(eocdBuffer);

    // 4. Consolidar todas las partes en un Blob
    const blobParts = [
      ...localHeaders,
      ...centralDirectoryHeaders,
      eocdBytes
    ];

    return new Blob(blobParts, { type: 'application/zip' });
  }
}

/**
 * Función utilitaria principal para crear un ZIP a partir de una lista de archivos
 * @param {Array<{filename: string, content: string}>} fileList
 * @returns {Blob}
 */
function createZip(fileList) {
  const zip = new ZipWriter();
  for (const file of fileList) {
    if (file && file.filename && file.content !== undefined) {
      zip.addFile(file.filename, file.content);
    }
  }
  return zip.build();
}

// Exportación para entornos ES Module, Node.js y Window Browser
if (typeof window !== 'undefined') {
  window.ZipWriter = ZipWriter;
  window.createZip = createZip;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ZipWriter, createZip };
}
