# data/

`samples/` holds the **synthetic** evidence files used for demos and the tamper-detection evaluation (plan §6).

Rules: no real personal, case or sensitive data, ever.

## Evaluation set

```bash
npm run samples    # builds samples/originals (20 files, 68 MB) and samples/variants (60 files)
npm run evaluate   # needs `npm run dev` running; writes docs/evaluation/TAMPER_EVALUATION.md
```

The generated files are not committed (they are rebuilt deterministically by `tools/generate-samples.mjs`). `samples/manifest.json` is committed and lists every file and variant with its size and SHA-256.

| Category (proposal §1.5 inputs) | Files                                                                                  |
| ------------------------------- | -------------------------------------------------------------------------------------- |
| Images                          | PNG ×2, BMP, TIFF (300 dpi greyscale scan), SVG                                        |
| Videos                          | Uncompressed AVI ×3 (2.7 MB, 13.2 MB, 46.2 MB — the last one close to the 50 MB limit) |
| PDF documents                   | 1, 2, 5 and 12 pages                                                                   |
| Office files                    | DOCX ×2, XLSX (500-row call record sheet), ODT                                         |
| Compressed archives             | ZIP (deflate), ZIP (stored), TAR, TAR.GZ                                               |

Variants per original: one byte flipped (middle byte XOR 0xFF), one byte appended (`0x00`), one byte removed (last byte).

## How the files were checked

Each original was opened with an independent parser, not with the generator's own code: Pillow (PNG, BMP, TIFF), an XML parser (SVG), pypdf in strict mode (PDF), python-docx (DOCX), openpyxl (XLSX), Python `zipfile` CRC test (ZIP, ODT), Python `tarfile` (TAR, TAR.GZ) and FFmpeg 9.0.2 with `-xerror` (AVI: every frame decoded). All passed on 22-11-2026. These tools were used once for checking and are not project dependencies.
