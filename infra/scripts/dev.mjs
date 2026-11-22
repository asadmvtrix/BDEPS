// One command for the full local stack: Hardhat node -> deploy -> IPFS -> web.
// Usage: npm run dev            (add -- --verbose to see every JSON-RPC call)
import { spawn, spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { kuboAvailable } from "./ipfs.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const RPC_URL = "http://127.0.0.1:8545";
const IPFS_API = "http://127.0.0.1:5001";
const VERBOSE = process.argv.includes("--verbose");
const RPC_NOISE = /^\s*(eth_|net_|web3_|evm_|hardhat_)\w*( \(\d+\))?\s*$|^\s{2,}\S|^\s*$/;
const ANSI = /\x1b\[[0-9;]*m/g;

const children = [];
let stopping = false;

function log(tag, line) {
  console.log(`[${tag.padEnd(5)}] ${line}`);
}

function start(tag, command, filter) {
  const child = spawn(command, { cwd: ROOT, shell: true, stdio: ["ignore", "pipe", "pipe"] });
  const pipe = (stream) =>
    stream.on("data", (buf) => {
      for (const line of buf.toString().replace(ANSI, "").split(/\r?\n/)) {
        if (line && (VERBOSE || !filter || !filter.test(line))) log(tag, line);
      }
    });
  pipe(child.stdout);
  pipe(child.stderr);
  child.on("exit", (code) => {
    if (!stopping) {
      log(tag, `exited with code ${code}; stopping everything`);
      stop(1);
    }
  });
  children.push(child);
  return child;
}

function stop(code = 0) {
  stopping = true;
  for (const child of children) {
    if (child.exitCode !== null) continue;
    if (process.platform === "win32") {
      spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    } else {
      child.kill("SIGTERM");
    }
  }
  process.exit(code);
}

async function isUp(url, body) {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: body ? { "content-type": "application/json" } : undefined,
      body,
    });
    return res.ok;
  } catch {
    return false;
  }
}

const chainUp = () =>
  isUp(RPC_URL, JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_chainId", params: [] }));
const ipfsUp = () => isUp(`${IPFS_API}/api/v0/id`);

async function waitFor(check, label, timeoutMs = 60000) {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    if (await check()) return;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`${label} did not start within ${timeoutMs / 1000}s`);
}

function runStep(tag, command) {
  log(tag, `$ ${command}`);
  const r = spawnSync(command, { cwd: ROOT, shell: true, stdio: "inherit" });
  if (r.status !== 0) throw new Error(`${command} failed`);
}

async function main() {
  process.on("SIGINT", () => stop(0));

  if (await chainUp()) log("chain", `reusing running node at ${RPC_URL}`);
  else start("chain", "npm run chain", RPC_NOISE);
  await waitFor(chainUp, "Hardhat node");

  runStep("setup", "npm run deploy");

  if (await ipfsUp()) log("ipfs", `reusing running node at ${IPFS_API}`);
  else {
    if (!kuboAvailable()) throw new Error("Kubo not installed. Run `npm run ipfs:install` once.");
    start("ipfs", "node infra/scripts/ipfs.mjs daemon");
  }
  await waitFor(ipfsUp, "IPFS daemon");

  start("web", "npm run web");
  log("ready", "Chain 127.0.0.1:8545 · IPFS 127.0.0.1:5001 · Web http://localhost:5173");
  log("ready", "Press Ctrl+C to stop all services.");
}

main().catch((err) => {
  console.error(`\n${err.message}`);
  stop(1);
});
