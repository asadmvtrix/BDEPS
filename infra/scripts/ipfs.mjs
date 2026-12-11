// Local, team-controlled IPFS (Kubo) node for BDEPS.
// Usage: node infra/scripts/ipfs.mjs <install|setup|daemon>
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const KUBO_VERSION = "v0.43.1";
const BIN_DIR = path.join(ROOT, "infra", "ipfs", "bin");
export const IPFS_PATH = path.join(ROOT, "infra", "ipfs", "repo");
const WEB_ORIGINS = ["http://localhost:5173", "http://127.0.0.1:5173"];

const env = { ...process.env, IPFS_PATH };

export function ipfsBin() {
  const local = path.join(BIN_DIR, "kubo", process.platform === "win32" ? "ipfs.exe" : "ipfs");
  return fs.existsSync(local) ? local : "ipfs";
}

export function kuboAvailable() {
  const r = spawnSync(ipfsBin(), ["version"], { env, encoding: "utf8" });
  return !r.error && r.status === 0;
}

function ipfs(args) {
  const r = spawnSync(ipfsBin(), args, { env, encoding: "utf8" });
  if (r.error?.code === "ENOENT") {
    throw new Error("Kubo (ipfs) not found. Run `npm run ipfs:install` first.");
  }
  if (r.status !== 0) throw new Error(`ipfs ${args.join(" ")} failed:\n${r.stderr}`);
  return r.stdout.trim();
}

export async function install() {
  if (fs.existsSync(path.join(BIN_DIR, "kubo"))) {
    console.log(`Kubo already installed in ${path.relative(ROOT, BIN_DIR)}`);
    return;
  }
  const platform = { win32: "windows", linux: "linux", darwin: "darwin" }[process.platform];
  const arch = { x64: "amd64", arm64: "arm64" }[process.arch];
  if (!platform || !arch)
    throw new Error(`Unsupported platform ${process.platform}/${process.arch}`);
  const ext = platform === "windows" ? "zip" : "tar.gz";
  const name = `kubo_${KUBO_VERSION}_${platform}-${arch}.${ext}`;
  const url = `https://github.com/ipfs/kubo/releases/download/${KUBO_VERSION}/${name}`;

  console.log(`Downloading ${url}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed: HTTP ${res.status}`);
  const archive = path.join(os.tmpdir(), name);
  fs.writeFileSync(archive, Buffer.from(await res.arrayBuffer()));
  fs.mkdirSync(BIN_DIR, { recursive: true });
  // MSYS/Git Bash `tar` treats "C:\..." as a remote host; use PowerShell on Windows.
  let r;
  if (platform === "windows") {
    r = spawnSync(
      "powershell.exe",
      [
        "-NoProfile",
        "-Command",
        `Expand-Archive -LiteralPath '${archive.replace(/'/g, "''")}' -DestinationPath '${BIN_DIR.replace(/'/g, "''")}' -Force`,
      ],
      { stdio: "inherit" },
    );
  } else {
    r = spawnSync("tar", ["-xf", archive, "-C", BIN_DIR], { stdio: "inherit" });
  }
  fs.rmSync(archive, { force: true });
  if (r.status !== 0) throw new Error(`Extracting Kubo failed (${platform === "windows" ? "Expand-Archive" : "tar"}).`);
  console.log(`Installed ${ipfs(["version"])}`);
}

export function setup() {
  if (!fs.existsSync(path.join(IPFS_PATH, "config"))) {
    fs.mkdirSync(IPFS_PATH, { recursive: true });
    ipfs(["init", "--empty-repo"]);
    console.log(`Initialized IPFS repo at ${path.relative(ROOT, IPFS_PATH)}`);
  }
  const settings = [
    ["Addresses.API", "/ip4/127.0.0.1/tcp/5001"],
    ["Addresses.Gateway", "/ip4/127.0.0.1/tcp/8080"],
    ["--json", "Addresses.Swarm", '["/ip4/127.0.0.1/tcp/4001"]'],
    ["--json", "Bootstrap", "[]"],
    ["--json", "Discovery.MDNS.Enabled", "false"],
    ["--json", "API.HTTPHeaders.Access-Control-Allow-Origin", JSON.stringify(WEB_ORIGINS)],
    ["--json", "API.HTTPHeaders.Access-Control-Allow-Methods", '["PUT","POST","GET"]'],
  ];
  for (const s of settings) ipfs(["config", ...s]);
  console.log(
    "IPFS configured: private (no bootstrap peers), API 127.0.0.1:5001, CORS for web app",
  );
}

export function daemon() {
  if (!fs.existsSync(path.join(IPFS_PATH, "config"))) setup();
  return spawn(ipfsBin(), ["daemon", "--offline"], { env, stdio: "inherit" });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const cmd = process.argv[2];
  const actions = { install, setup, daemon };
  if (!actions[cmd]) {
    console.error("Usage: node infra/scripts/ipfs.mjs <install|setup|daemon>");
    process.exit(1);
  }
  Promise.resolve()
    .then(() => actions[cmd]())
    .catch((err) => {
      console.error(err.message);
      process.exit(1);
    });
}
