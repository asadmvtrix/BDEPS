// Builds the synthetic evaluation set (plan §6): 20 original files across the proposal's
// supported inputs, plus three one-byte variants of each. Output is deterministic.
// Usage: npm run samples
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  avi,
  bmp,
  docx,
  gzip,
  odt,
  pdf,
  png,
  rng,
  svg,
  tar,
  tiffGray,
  xlsx,
  zip,
} from "./lib/formats.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "data", "samples");
const ORIGINALS = path.join(OUT, "originals");
const VARIANTS = path.join(OUT, "variants");
const MAX_BYTES = 50 * 1024 * 1024;
const NOTICE =
  "SYNTHETIC SAMPLE - generated for BDEPS testing. Contains no real case or personal data.";

// ---------- synthetic content ----------

const WORDS = (
  "evidence item seized recorded scene officer analyst laboratory report custody sealed bag device " +
  "photograph timestamp location reference witness statement examined verified storage transfer " +
  "integrity review case file exhibit label checked noted handed received logged copy original"
).split(" ");

function sentences(seed, count) {
  const r = rng(seed);
  return Array.from({ length: count }, () => {
    const n = 8 + Math.floor(r() * 10);
    const words = Array.from({ length: n }, () => WORDS[Math.floor(r() * WORDS.length)]);
    words[0] = words[0][0].toUpperCase() + words[0].slice(1);
    return words.join(" ") + ".";
  });
}

function wrap(text, width = 90) {
  const lines = [];
  let line = "";
  for (const word of text.split(" ")) {
    if ((line + " " + word).trim().length > width) {
      lines.push(line);
      line = word;
    } else line = (line + " " + word).trim();
  }
  if (line) lines.push(line);
  return lines;
}

function pdfPages(seed, pageCount, heading) {
  return Array.from({ length: pageCount }, (_, p) => [
    heading,
    `Page ${p + 1} of ${pageCount}`,
    NOTICE,
    "",
    ...wrap(sentences(seed + p, 18).join(" ")),
  ]);
}

const noisy = (seed, base) => {
  const r = rng(seed);
  return (x, y) => base(x, y).map((v) => Math.max(0, Math.min(255, v + Math.floor(r() * 24) - 12)));
};

function textFiles(seed, count, prefix) {
  const r = rng(seed);
  return Array.from({ length: count }, (_, i) => ({
    name: `${prefix}/record-${String(i + 1).padStart(3, "0")}.txt`,
    data: Buffer.from(`${NOTICE}\n${sentences(seed + i, 6 + Math.floor(r() * 10)).join("\n")}\n`),
  }));
}

function callRows(seed, count) {
  const r = rng(seed);
  const rows = [["Call ID", "Caller", "Receiver", "Start (UTC)", "Duration (s)", "Cell ID"]];
  for (let i = 1; i <= count; i++) {
    const t = new Date(Date.UTC(2026, 9, 1) + Math.floor(r() * 30 * 86400) * 1000);
    rows.push([
      i,
      `+92-300-000${String(Math.floor(r() * 10000)).padStart(4, "0")}`,
      `+92-301-000${String(Math.floor(r() * 10000)).padStart(4, "0")}`,
      t.toISOString().replace(".000Z", "Z"),
      Math.floor(r() * 900),
      `MUL-${Math.floor(r() * 400)}`,
    ]);
  }
  return rows;
}

function videoFrame(seed, width, height) {
  return (i) => {
    const bx = (i * 7) % (width - 40);
    const by = Math.floor(height / 2 + Math.sin((i + seed) / 6) * (height / 4)) - 20;
    return (x, y) => {
      if (x >= bx && x < bx + 40 && y >= by && y < by + 40) return [230, 60, 40];
      if (y < 8) return x < ((i % 100) / 100) * width ? [255, 255, 255] : [40, 40, 40];
      return [(x * 255) / width, (y * 255) / height, (seed * 37 + i) % 256];
    };
  };
}

// ---------- the 20 originals ----------

const SAMPLES = [
  // Images
  [
    "scene-photo-01.png",
    "image",
    () =>
      png(
        1280,
        720,
        noisy(101, (x, y) => [(x / 1280) * 200 + 30, (y / 720) * 160 + 40, 120]),
      ),
  ],
  [
    "cctv-still-02.png",
    "image",
    () =>
      png(
        640,
        480,
        noisy(102, (x, y) => [((x ^ y) & 0xff) * 0.6, 90, (y / 480) * 255]),
      ),
  ],
  [
    "fingerprint-scan-03.bmp",
    "image",
    () =>
      bmp(512, 512, (x, y) => {
        const v = 128 + 120 * Math.sin(Math.hypot(x - 256, y - 256) / 4);
        return [v, v, v];
      }),
  ],
  [
    "document-scan-04.tiff",
    "image",
    () =>
      tiffGray(1240, 1754, (x, y) =>
        y % 40 < 2 && x > 100 && x < 1140 ? 40 : 245 - ((x * y) % 7),
      ),
  ],
  [
    "floor-plan-05.svg",
    "image",
    () =>
      svg(
        800,
        600,
        [
          '<rect x="20" y="20" width="760" height="560" fill="#fafafa" stroke="#333" stroke-width="4"/>',
          '<rect x="20" y="20" width="360" height="280" fill="none" stroke="#333" stroke-width="3"/>',
          '<rect x="380" y="20" width="400" height="280" fill="none" stroke="#333" stroke-width="3"/>',
          '<circle cx="520" cy="420" r="14" fill="#c5221f"/>',
          '<text x="540" y="425" font-family="Arial" font-size="16">Exhibit E-07 location</text>',
          `<text x="30" y="570" font-family="Arial" font-size="12" fill="#666">${NOTICE}</text>`,
        ].join("\n"),
      ),
  ],
  // Videos (uncompressed AVI; the last one is close to the 50 MB limit)
  [
    "bodycam-clip-06.avi",
    "video",
    () => avi({ width: 160, height: 120, fps: 10, frames: 50, frame: videoFrame(6, 160, 120) }),
  ],
  [
    "dashcam-clip-07.avi",
    "video",
    () => avi({ width: 320, height: 240, fps: 10, frames: 60, frame: videoFrame(7, 320, 240) }),
  ],
  [
    "cctv-recording-08.avi",
    "video",
    () => avi({ width: 320, height: 240, fps: 10, frames: 210, frame: videoFrame(8, 320, 240) }),
  ],
  // PDF documents
  [
    "incident-report-09.pdf",
    "document",
    () => pdf(pdfPages(9, 2, "Incident Report IR-2026-0091"), "Incident Report"),
  ],
  [
    "lab-analysis-10.pdf",
    "document",
    () => pdf(pdfPages(10, 5, "Laboratory Analysis LA-2026-0107"), "Lab Analysis"),
  ],
  [
    "witness-statement-11.pdf",
    "document",
    () => pdf(pdfPages(11, 1, "Witness Statement WS-2026-0113"), "Witness Statement"),
  ],
  [
    "case-summary-12.pdf",
    "document",
    () => pdf(pdfPages(12, 12, "Case Summary CASE-2026-0412"), "Case Summary"),
  ],
  // Office files
  [
    "forensic-notes-13.docx",
    "document",
    () => docx([NOTICE, "Forensic examination notes", ...sentences(13, 40)]),
  ],
  [
    "interview-transcript-14.docx",
    "document",
    () =>
      docx([
        NOTICE,
        "Interview transcript",
        ...sentences(14, 400).map((s, i) => `${i % 2 ? "Q" : "A"}: ${s}`),
      ]),
  ],
  ["call-records-15.xlsx", "document", () => xlsx("Call records", callRows(15, 500))],
  [
    "exhibit-inventory-16.odt",
    "document",
    () =>
      odt([
        NOTICE,
        "Exhibit inventory",
        ...sentences(16, 60).map((s, i) => `E-${String(i + 1).padStart(2, "0")} ${s}`),
      ]),
  ],
  // Compressed archives
  [
    "device-extraction-17.zip",
    "archive",
    () =>
      zip([
        ...textFiles(17, 30, "messages"),
        {
          name: "contacts.csv",
          data: Buffer.from(
            callRows(170, 200)
              .map((r) => r.join(","))
              .join("\n"),
          ),
        },
        { name: "README.txt", data: Buffer.from(NOTICE) },
      ]),
  ],
  [
    "chat-export-18.zip",
    "archive",
    () => zip(textFiles(18, 12, "chat").map((e) => ({ ...e, store: true }))),
  ],
  ["system-logs-19.tar", "archive", () => tar(textFiles(19, 20, "logs"))],
  ["server-logs-20.tar.gz", "archive", () => gzip(tar(textFiles(20, 40, "var/log")))],
];

// ---------- one-byte variants ----------

export const VARIANT_KINDS = {
  flip: {
    label: "one byte flipped",
    apply: (b) => {
      const out = Buffer.from(b);
      const at = Math.floor(b.length / 2);
      out[at] ^= 0xff;
      return { data: out, detail: `byte ${at} XOR 0xFF` };
    },
  },
  append: {
    label: "one byte appended",
    apply: (b) => ({ data: Buffer.concat([b, Buffer.from([0x00])]), detail: "0x00 appended" }),
  },
  remove: {
    label: "one byte removed",
    apply: (b) => ({
      data: b.subarray(0, b.length - 1),
      detail: `last byte (offset ${b.length - 1}) removed`,
    }),
  },
};

const sha256 = (b) => "0x" + createHash("sha256").update(b).digest("hex");

function variantName(name, kind) {
  const dot = name.indexOf(".");
  return `${name.slice(0, dot)}.${kind}${name.slice(dot)}`;
}

function main() {
  fs.rmSync(ORIGINALS, { recursive: true, force: true });
  fs.rmSync(VARIANTS, { recursive: true, force: true });
  fs.mkdirSync(ORIGINALS, { recursive: true });
  fs.mkdirSync(VARIANTS, { recursive: true });

  const manifest = [];
  for (const [name, evidenceType, build] of SAMPLES) {
    const data = build();
    if (data.length > MAX_BYTES)
      throw new Error(`${name} is ${data.length} bytes, above the 50 MB limit`);
    fs.writeFileSync(path.join(ORIGINALS, name), data);
    const variants = Object.entries(VARIANT_KINDS).map(([kind, v]) => {
      const { data: changed, detail } = v.apply(data);
      const file = variantName(name, kind);
      fs.writeFileSync(path.join(VARIANTS, file), changed);
      return { kind, file, detail, size: changed.length, sha256: sha256(changed) };
    });
    manifest.push({ name, evidenceType, size: data.length, sha256: sha256(data), variants });
    console.log(`${name.padEnd(30)} ${String(data.length).padStart(10)} bytes`);
  }

  fs.writeFileSync(
    path.join(OUT, "manifest.json"),
    JSON.stringify(
      { generator: "tools/generate-samples.mjs", notice: NOTICE, files: manifest },
      null,
      2,
    ) + "\n",
  );
  const total = manifest.reduce((a, f) => a + f.size, 0);
  console.log(
    `\n${manifest.length} originals (${(total / 1048576).toFixed(1)} MB) and ${manifest.length * 3} variants`,
  );
  console.log(`Written to ${path.relative(ROOT, OUT)}; manifest: data/samples/manifest.json`);
}

main();
