# MD Collector — Chrome Web Store Listing & Metadata

**Last Updated:** 2026-08-22  
**Target Version:** 1.0.0  
**Status:** Ready for Submission

---

## 1. Store Listing

### Title
MD Collector - Web to Markdown for LLMs

### Short Description (max 132 chars)
Batch collect Jina Reader URLs and deep-extract dynamic web pages into clean GFM Markdown for NotebookLM, ChatGPT, and Claude.

### Detailed Description
**MD Collector** is a dual-engine web-to-Markdown collector and content exporter built specifically to prepare high-quality knowledge sources for LLMs like **Google NotebookLM, ChatGPT, Claude, and Gemini**.

#### 🚀 Dual-Mode Architecture:
1. **🔗 Jina URLs (Batch Public Reader):**
   - Automatically prefixes public URLs with `https://r.jina.ai/` for rapid batch ingestion.
   - Built-in **Multi-Tab Selector** to check and add multiple open browser tabs with one click.
   - Instant formatting presets: *Raw URLs*, *Markdown Links `[Title](url)`*, or *Ready-to-Use LLM Prompts*.
   - Live editable scratchpad with word/token counters synced in real time.

2. **📚 Document Stack (Deep DOM Extraction & Exporter):**
   - **Smart Traffic-Light Audit:** Real-time visual analysis of the page before extraction (🟢 Green = Public Static, 🟡 Yellow = Hidden Toggles / Collapsed Content, 🔴 Red = Authenticated / Private SPAs like Notion, Google Docs, Jira).
   - **Auto-Toggle Expansion:** Automatically unfolds `<details>`, `.notion-toggle-block`, and `aria-expanded="false"` accordions before extraction.
   - **Micro-Scroll Trigger:** Activates lazy-loaded images and dynamic content.
   - **Noise Isolation:** Strips ads, cookie banners, navigation bars, and footers, preserving pure semantic content (`<article>`, `<main>`, `.markdown-body`).
   - **Native GFM Markdown Converter:** Converts tables, nested lists, task lists, code blocks with detected language, blockquotes, and headings.
   - **Customizable Processing:** Optional YAML Frontmatter (`title`, `source`, `date`, `estimated_tokens`), link stripper to save prompt tokens, and image retention.

3. **📦 Multi-Format Export Options:**
   - **Download as .ZIP:** Generates individual `.md` files for each card in a clean ZIP archive (ideal for dragging into NotebookLM).
   - **Unified .MD File:** Concatenates all captured documents into a single master markdown file.
   - **Copy for NotebookLM:** Copies everything to your clipboard formatted with structured source delimiters (`=== INICIO FUENTE X ===`).

4. **🖱️ Context Menu Precision Capture:**
   - Right-click any selected text on any webpage -> *"MD Collector: Extraer selección a Markdown"* to capture specific snippets directly into your stack.

---

## 2. Permissions Justification

| Permission | Reason for Requesting |
| :--- | :--- |
| `storage` | Required to store the user's Document Stack, Jina URL scratchpad, and processing preferences locally on their machine. |
| `tabs` | Required to read the URL, title, and favicon of open tabs in the Multi-Tab Selector modal so users can batch-select tabs. |
| `activeTab` | Required to inspect and audit the DOM structure of the current tab when the popup is opened. |
| `scripting` | Required to inject `extractor.js` into the active tab to expand toggles, perform micro-scrolling, and extract DOM nodes to Markdown. |
| `contextMenus` | Required to register the right-click option *"MD Collector: Extraer selección a Markdown"* for selected text snippets. |
| `downloads` | Required to download generated `.zip` packages and unified `.md` files directly to the user's downloads folder. |
| `host_permissions: <all_urls>` | Required because users may choose to capture documentation and extract markdown from any website they browse. |

---

## 3. Privacy & Data Handling
- **Data Collection:** Zero (0%) personal data collected or transmitted.
- **Remote Servers:** MD Collector does NOT send any data to external servers or analytics.
- **Local Execution:** 100% of DOM parsing, toggle expansion, Markdown conversion, and ZIP creation executes locally in the user's browser using native vanilla JavaScript.
- **Third-Party Libraries:** Zero external CDN dependencies or tracking scripts.

---

## 4. Version History
- **v1.0.0 (2026-08-22):** Initial production release with Jina URL batching, Tab Selector, Deep DOM Extractor with Auto-Expand, GFM Table support, YAML Frontmatter, ZIP generator, and NotebookLM delimiters export.
