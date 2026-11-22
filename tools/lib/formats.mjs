// Minimal, dependency-free writers for the file formats in the evaluation set.
// Each writer returns a Buffer holding a valid, openable file.
import zlib from "node:zlib";

// ---------- shared helpers ----------

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

export function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Deterministic PRNG (mulberry32) so the evaluation set is reproducible. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const u16 = (v) => {
  const b = Buffer.alloc(2);
  b.writeUInt16LE(v);
  return b;
};
const u32 = (v) => {
  const b = Buffer.alloc(4);
  b.writeUInt32LE(v >>> 0);
  return b;
};
const xmlEscape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Pixel source: (x, y) => [r, g, b]. */
function rgbRows(width, height, pixel, { bottomUp = false, bgr = false, pad = 1 } = {}) {
  const stride = Math.ceil((width * 3) / pad) * pad;
  const out = Buffer.alloc(stride * height);
  for (let row = 0; row < height; row++) {
    const y = bottomUp ? height - 1 - row : row;
    let o = row * stride;
    for (let x = 0; x < width; x++) {
      const [r, g, b] = pixel(x, y);
      out[o++] = bgr ? b : r;
      out[o++] = g;
      out[o++] = bgr ? r : b;
    }
  }
  return out;
}

// ---------- images ----------

export function png(width, height, pixel) {
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([len, body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.set([8, 2, 0, 0, 0], 8); // 8-bit RGB, deflate, no filter method extras, no interlace
  const pixels = rgbRows(width, height, pixel);
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++)
    pixels.copy(raw, y * (width * 3 + 1) + 1, y * width * 3, (y + 1) * width * 3);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

export function bmp(width, height, pixel) {
  const data = rgbRows(width, height, pixel, { bottomUp: true, bgr: true, pad: 4 });
  const header = Buffer.concat([
    Buffer.from("BM", "latin1"),
    u32(54 + data.length),
    u32(0),
    u32(54),
    u32(40),
    u32(width),
    u32(height),
    u16(1),
    u16(24),
    u32(0),
    u32(data.length),
    u32(2835),
    u32(2835),
    u32(0),
    u32(0),
  ]);
  return Buffer.concat([header, data]);
}

/** Uncompressed 8-bit greyscale baseline TIFF (little-endian). */
export function tiffGray(width, height, value) {
  const data = Buffer.alloc(width * height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) data[y * width + x] = value(x, y);
  const ifdOffset = 8 + data.length + (data.length % 2);
  const entries = [
    [256, 4, 1, width],
    [257, 4, 1, height],
    [258, 3, 1, 8],
    [259, 3, 1, 1],
    [262, 3, 1, 1],
    [273, 4, 1, 8],
    [277, 3, 1, 1],
    [278, 4, 1, height],
    [279, 4, 1, data.length],
    [282, 5, 1, 0], // offsets filled below
    [283, 5, 1, 0],
    [296, 3, 1, 2],
  ];
  const ifdSize = 2 + entries.length * 12 + 4;
  const rationalAt = ifdOffset + ifdSize;
  entries[9][3] = rationalAt;
  entries[10][3] = rationalAt + 8;
  const ifd = Buffer.alloc(ifdSize);
  ifd.writeUInt16LE(entries.length, 0);
  entries.forEach(([tag, type, count, value], i) => {
    const o = 2 + i * 12;
    ifd.writeUInt16LE(tag, o);
    ifd.writeUInt16LE(type, o + 2);
    ifd.writeUInt32LE(count, o + 4);
    if (type === 3) ifd.writeUInt16LE(value, o + 8);
    else ifd.writeUInt32LE(value, o + 8);
  });
  const dpi = Buffer.concat([u32(300), u32(1), u32(300), u32(1)]);
  return Buffer.concat([
    Buffer.from([0x49, 0x49, 0x2a, 0x00]),
    u32(ifdOffset),
    data,
    Buffer.alloc(data.length % 2),
    ifd,
    dpi,
  ]);
}

export function svg(width, height, body) {
  return Buffer.from(
    `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">\n${body}\n</svg>\n`,
  );
}

// ---------- documents ----------

/** Text-only PDF 1.4; `pages` is an array of arrays of lines. */
export function pdf(pages, title) {
  const esc = (s) => s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const objects = [];
  const add = (body) => objects.push(body) && objects.length;
  const catalog = add(null);
  const pagesObj = add(null);
  const font = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  const info = add(`<< /Title (${esc(title)}) /Producer (BDEPS sample generator) >>`);
  const kids = [];
  for (const lines of pages) {
    const text = lines.map((l) => `(${esc(l)}) '`).join("\n");
    const stream = `BT /F1 10 Tf 14 TL 60 780 Td\n${text}\nET`;
    const content = add(
      `<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}\nendstream`,
    );
    kids.push(
      add(
        `<< /Type /Page /Parent ${pagesObj} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${font} 0 R >> >> /Contents ${content} 0 R >>`,
      ),
    );
  }
  objects[catalog - 1] = `<< /Type /Catalog /Pages ${pagesObj} 0 R >>`;
  objects[pagesObj - 1] =
    `<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(" ")}] /Count ${kids.length} >>`;

  let out = "%PDF-1.4\n%\xe2\xe3\xcf\xd3\n";
  const offsets = [];
  objects.forEach((body, i) => {
    offsets.push(Buffer.byteLength(out, "latin1"));
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = Buffer.byteLength(out, "latin1");
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const o of offsets) out += `${String(o).padStart(10, "0")} 00000 n \n`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root ${catalog} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}

// ---------- archives ----------

const DOS_TIME = (12 << 11) | (0 << 5); // 12:00:00
const DOS_DATE = ((2026 - 1980) << 9) | (11 << 5) | 1; // 2026-11-01

/** ZIP writer; entries: { name, data, store? } (deflate unless store is true). */
export function zip(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const { name, data, store } of entries) {
    const nameBuf = Buffer.from(name, "utf8");
    const content = store ? data : zlib.deflateRawSync(data, { level: 9 });
    const method = store ? 0 : 8;
    const crc = crc32(data);
    const common = Buffer.concat([
      u16(20),
      u16(0),
      u16(method),
      u16(DOS_TIME),
      u16(DOS_DATE),
      u32(crc),
      u32(content.length),
      u32(data.length),
      u16(nameBuf.length),
      u16(0),
    ]);
    const local = Buffer.concat([u32(0x04034b50), common, nameBuf, content]);
    centrals.push(
      Buffer.concat([
        u32(0x02014b50),
        u16(20),
        common,
        u16(0),
        u16(0),
        u16(0),
        u32(0),
        u32(offset),
        nameBuf,
      ]),
    );
    locals.push(local);
    offset += local.length;
  }
  const cd = Buffer.concat(centrals);
  const end = Buffer.concat([
    u32(0x06054b50),
    u16(0),
    u16(0),
    u16(entries.length),
    u16(entries.length),
    u32(cd.length),
    u32(offset),
    u16(0),
  ]);
  return Buffer.concat([...locals, cd, end]);
}

/** POSIX ustar archive; entries: { name, data }. */
export function tar(entries) {
  const blocks = [];
  const MTIME = Math.floor(Date.UTC(2026, 10, 1, 12) / 1000);
  for (const { name, data } of entries) {
    const h = Buffer.alloc(512);
    const field = (str, off, len) => h.write(str, off, len, "latin1");
    const octal = (n, len) => n.toString(8).padStart(len - 1, "0") + "\0";
    field(name, 0, 100);
    field(octal(0o644, 8), 100, 8);
    field(octal(0, 8), 108, 8);
    field(octal(0, 8), 116, 8);
    field(octal(data.length, 12), 124, 12);
    field(octal(MTIME, 12), 136, 12);
    field("        ", 148, 8);
    field("0", 156, 1);
    field("ustar\0", 257, 6);
    field("00", 263, 2);
    field("bdeps", 265, 32);
    field("bdeps", 297, 32);
    const sum = h.reduce((a, b) => a + b, 0);
    field(sum.toString(8).padStart(6, "0") + "\0 ", 148, 8);
    blocks.push(h, data, Buffer.alloc((512 - (data.length % 512)) % 512));
  }
  blocks.push(Buffer.alloc(1024));
  return Buffer.concat(blocks);
}

export const gzip = (data) => zlib.gzipSync(data, { level: 9 });

// ---------- office documents (Office Open XML and OpenDocument) ----------

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const RELS_NS = "http://schemas.openxmlformats.org/package/2006/relationships";
const OFFICE_DOC_REL =
  "http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument";

/** Word document; paragraphs is an array of strings. */
export function docx(paragraphs) {
  const body = paragraphs
    .map((p) => `<w:p><w:r><w:t xml:space="preserve">${xmlEscape(p)}</w:t></w:r></w:p>`)
    .join("");
  return zip([
    {
      name: "[Content_Types].xml",
      data: Buffer.from(
        `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`,
      ),
    },
    {
      name: "_rels/.rels",
      data: Buffer.from(
        `${XML}<Relationships xmlns="${RELS_NS}"><Relationship Id="rId1" Type="${OFFICE_DOC_REL}" Target="word/document.xml"/></Relationships>`,
      ),
    },
    {
      name: "word/document.xml",
      data: Buffer.from(
        `${XML}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr/></w:body></w:document>`,
      ),
    },
  ]);
}

/** Single-sheet workbook; rows is an array of arrays (numbers stay numeric). */
export function xlsx(sheetName, rows) {
  const col = (i) => String.fromCharCode(65 + i);
  const cell = (v, r, c) =>
    typeof v === "number"
      ? `<c r="${col(c)}${r}"><v>${v}</v></c>`
      : `<c r="${col(c)}${r}" t="inlineStr"><is><t>${xmlEscape(String(v))}</t></is></c>`;
  const sheetData = rows
    .map((row, i) => `<row r="${i + 1}">${row.map((v, c) => cell(v, i + 1, c)).join("")}</row>`)
    .join("");
  const SHEET_NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
  return zip([
    {
      name: "[Content_Types].xml",
      data: Buffer.from(
        `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
      ),
    },
    {
      name: "_rels/.rels",
      data: Buffer.from(
        `${XML}<Relationships xmlns="${RELS_NS}"><Relationship Id="rId1" Type="${OFFICE_DOC_REL}" Target="xl/workbook.xml"/></Relationships>`,
      ),
    },
    {
      name: "xl/workbook.xml",
      data: Buffer.from(
        `${XML}<workbook xmlns="${SHEET_NS}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${xmlEscape(sheetName)}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
      ),
    },
    {
      name: "xl/_rels/workbook.xml.rels",
      data: Buffer.from(
        `${XML}<Relationships xmlns="${RELS_NS}"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`,
      ),
    },
    {
      name: "xl/worksheets/sheet1.xml",
      data: Buffer.from(
        `${XML}<worksheet xmlns="${SHEET_NS}"><sheetData>${sheetData}</sheetData></worksheet>`,
      ),
    },
  ]);
}

/** OpenDocument text; the mimetype entry must come first and be stored uncompressed. */
export function odt(paragraphs) {
  const MIME = "application/vnd.oasis.opendocument.text";
  const body = paragraphs.map((p) => `<text:p>${xmlEscape(p)}</text:p>`).join("");
  return zip([
    { name: "mimetype", data: Buffer.from(MIME), store: true },
    {
      name: "META-INF/manifest.xml",
      data: Buffer.from(
        `${XML}<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2"><manifest:file-entry manifest:full-path="/" manifest:version="1.2" manifest:media-type="${MIME}"/><manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/></manifest:manifest>`,
      ),
    },
    {
      name: "content.xml",
      data: Buffer.from(
        `${XML}<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" office:version="1.2"><office:body><office:text>${body}</office:text></office:body></office:document-content>`,
      ),
    },
  ]);
}

// ---------- video ----------

/** Uncompressed 24-bit RGB AVI; frame(i) returns a pixel function (x, y) => [r, g, b]. */
export function avi({ width, height, fps, frames, frame }) {
  const frameSize = Math.ceil((width * 3) / 4) * 4 * height;
  const fourcc = (s) => Buffer.from(s, "latin1");
  const chunk = (id, data) =>
    Buffer.concat([fourcc(id), u32(data.length), data, Buffer.alloc(data.length % 2)]);
  const list = (type, parts) => {
    const body = Buffer.concat([fourcc(type), ...parts]);
    return Buffer.concat([fourcc("LIST"), u32(body.length), body]);
  };

  const avih = Buffer.concat([
    u32(Math.round(1e6 / fps)),
    u32(frameSize * fps),
    u32(0),
    u32(0x10), // AVIF_HASINDEX
    u32(frames),
    u32(0),
    u32(1),
    u32(frameSize),
    u32(width),
    u32(height),
    Buffer.alloc(16),
  ]);
  const strh = Buffer.concat([
    fourcc("vids"),
    fourcc("DIB "),
    u32(0),
    u16(0),
    u16(0),
    u32(0),
    u32(1),
    u32(fps),
    u32(0),
    u32(frames),
    u32(frameSize),
    u32(0xffffffff),
    u32(frameSize),
    u16(0),
    u16(0),
    u16(width),
    u16(height),
  ]);
  const strf = Buffer.concat([
    u32(40),
    u32(width),
    u32(height),
    u16(1),
    u16(24),
    u32(0),
    u32(frameSize),
    u32(0),
    u32(0),
    u32(0),
    u32(0),
  ]);
  const hdrl = list("hdrl", [
    chunk("avih", avih),
    list("strl", [chunk("strh", strh), chunk("strf", strf)]),
  ]);

  const movieChunks = [];
  const index = [];
  let offset = 4; // idx1 offsets are relative to the 'movi' fourcc
  for (let i = 0; i < frames; i++) {
    const data = rgbRows(width, height, frame(i), { bottomUp: true, bgr: true, pad: 4 });
    const c = chunk("00db", data);
    index.push(Buffer.concat([fourcc("00db"), u32(0x10), u32(offset), u32(data.length)]));
    movieChunks.push(c);
    offset += c.length;
  }
  const movi = list("movi", movieChunks);
  const idx1 = chunk("idx1", Buffer.concat(index));
  const body = Buffer.concat([fourcc("AVI "), hdrl, movi, idx1]);
  return Buffer.concat([fourcc("RIFF"), u32(body.length), body]);
}
