# AWB Studio

**Turn wasted A4 pages into optimized, print-ready shipping labels — entirely offline, on your Android phone.**

---

## The Problem

E-commerce sellers print dozens of shipping labels (AWBs) every day. Each one arrives as a separate PDF — usually an A4 page with a small label occupying a fraction of it. Printing them one-per-page wastes most of the paper, and manually arranging multiple labels onto shared sheets is tedious, error-prone, and slow.

Existing tools either don't understand shipping labels, require cloud uploads of sensitive customer data, or force you into a fixed grid that ignores your actual label dimensions.

## The Solution

**AWB Studio** is an Android app that takes multiple AWB PDFs, automatically detects the actual label region inside each page, and packs them efficiently onto A4 sheets — producing a single print-ready PDF.

**One batch. One sheet. Done.**

---

## What Makes It Different

**Intelligent label detection, not just page placement.** Most PDF tools treat the whole page as the unit. AWB Studio's hybrid engine combines PDF geometry analysis (text, vectors, embedded images) with visual content detection to find the *real* label boundary — whether it's a small Daraz-style label inside a mostly-empty A4 page, a standard 4×6 courier label, or a scanned document. It doesn't hardcode courier formats; it understands the document.

**Automatic + manual, always in control.** MaxRects packing arranges labels optimally. Confidence scoring decides when the app should act alone (high confidence) versus ask for review (medium) versus hand over to a manual crop tool (low). You never silently ship a broken label.

**Completely offline.** Shipping labels contain names, phone numbers, and addresses. AWB Studio processes everything on-device — no accounts, no cloud, no telemetry. Your data never leaves your phone.

**Print-ready output, not a pretty preview.** Vector content is preserved wherever possible, barcode and QR readability is validated, and every export is tested against physical printers. A PDF that looks good on screen but fails at the courier counter is a failed product — this one is built to print correctly.

---

## Who It's For

- **E-commerce sellers** on Daraz, Amazon, Shopify, and local marketplaces printing daily batches
- **Small logistics operations** handling multiple couriers with varying label formats
- **Anyone** tired of printing one label per page and manually cutting and taping

---

## Under the Hood

| Layer | Choice |
|---|---|
| Platform | Android (Expo + TypeScript) |
| Detection | Hybrid: PDF geometry + visual content analysis |
| Layout | MaxRects rectangle packing, deterministic |
| Output | `pdf-lib` composition, vector-preserving |
| Processing | 100% offline, no backend |
| Storage | SQLite metadata + app-private file storage |

The architecture is deliberately modular: a pure-TypeScript processing core (`inspect → detect → extract → layout → compose`) behind six well-defined interfaces. The AWB arranger is the first tool built on it — and the same core is ready to power PDF merge, split, compress, and convert tools later.

---

## The Roadmap

1. **MVP (now):** Multi-PDF import → label detection → automatic A4 arrangement → print-ready export
2. **Advanced arrangement:** mixed-size labels, drag-and-drop editor, custom paper sizes, saved presets
3. **PDF Toolkit:** merge, split, compress, reorder, extract, images-to-PDF — all reusing the same engine
4. **Productization:** batch processing, OCR, optional cloud backup, premium features

---

## The First Milestone

> Import 20 different AWB PDFs, automatically identify their label regions, arrange them efficiently on A4, and export a PDF that prints correctly.

If that works reliably, it's a meaningful product.

---

## Status

**Phase:** Architecture finalized, Sprint 01 underway.

The foundation is being built now: Expo + TypeScript setup, multi-PDF import, PDF inspection, and the first A4 composition proof — before any detection logic is written. Real AWB samples are being collected as the initial detection test dataset.

**Next: bring a working Android app into existence, one verifiable milestone at a time.**

---

*Sensitive documents stay on-device. Barcodes stay scannable. Paper stops being wasted.*
