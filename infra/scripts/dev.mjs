// One command for the full local stack: Hardhat node -> deploy -> IPFS -> web.
// Usage: npm run dev            (add -- --verbose to see every JSON-RPC call)
//        npm run dev:lan        (reachable by other machines on the LAN; add -- --host=<ip> to pick the address)
import { spawn, spawnSync } from "node:child_process";
import dgram from "node:dgram";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { kuboAvailable } from "./ipfs.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const RPC_URL = "http://127.0.0.1:8545";
const IPFS_API = "http://127.0.0.1:5001";
const GATEWAY_PORT = 8546;
const VERBOSE = process.argv.includes("--verbose");
const LAN = process.argv.includes("--lan");
const RPC_NOISE = /^\s*(eth_|net_|web3_|evm_|hardhat_)\w*( \(\d+\))?\s*$|^\s{2,}\S|^\s*$/;
const ANSI = /\x1b\[[0-9;]*m/g;

const children = [];
let stopping = false;

function log(tag, line) {
  console.log(`[${tag.padEnd(5)}] ${line}`);
}

// The address of the default route; a UDP connect only selects a route, it sends nothing.
function defaultRouteAddress() {
  return new Promise((resolve) => {
    const socket = dgram.createSocket("udp4");
    socket.on("error", () => resolve(null));
    socket.connect(53, "192.0.2.1", () => {
      const { address } = socket.address();
      socket.close();
      resolve(address);
    });
  });
}

async function lanAddress() {
  const flag = process.argv.find((a) => a.startsWith("--host="));
  if (flag) return flag.slice("--host=".length);
  const candidates = Object.values(os.networkInterfaces())
    .flat()
    .filter((i) => i.family === "IPv4" && !i.internal && !i.address.startsWith("169.254."))
    .map((i) => i.address);
  const routed = await defaultRouteAddress();
  if (routed && candidates.includes(routed)) return routed;
  if (!candidates.length) throw new Error("No LAN IPv4 address found. Pass -- --host=<ip>.");
  log(
    "lan",
    `No default route; using ${candidates[0]} (others: ${candidates.slice(1).join(", ") || "none"})`,
  );
  return candidates[0];
}

function start(tag, command, filter, extraEnv) {
  const child = spawn(command, {
    cwd: ROOT,
    shell: true,
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, ...extraEnv },
  });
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

const chainUpAt = (url) =>
  isUp(url, JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_chainId", params: [] }));
const chainUp = () => chainUpAt(RPC_URL);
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
  const host = LAN ? await lanAddress() : null;
  const walletRpc = LAN ? `http://${host}:${GATEWAY_PORT}` : RPC_URL;

  if (await chainUp()) log("chain", `reusing running node at ${RPC_URL}`);
  else start("chain", "npm run chain", RPC_NOISE);
  await waitFor(chainUp, "Hardhat node");

  if (LAN) {
    start("rpc", `node infra/scripts/rpc-gateway.mjs --host=0.0.0.0 --port=${GATEWAY_PORT}`);
    await waitFor(() => chainUpAt(`http://127.0.0.1:${GATEWAY_PORT}`), "RPC gateway");
  }

  runStep("setup", "npm run deploy");

  if (await ipfsUp()) log("ipfs", `reusing running node at ${IPFS_API}`);
  else {
    if (!kuboAvailable()) throw new Error("Kubo not installed. Run `npm run ipfs:install` once.");
    start("ipfs", "node infra/scripts/ipfs.mjs daemon");
  }
  await waitFor(ipfsUp, "IPFS daemon");

  if (LAN) {
    start("web", "npm run web", null, {
      BDEPS_LAN: "1",
      VITE_SAME_ORIGIN: "1",
      VITE_WALLET_RPC_URL: walletRpc,
    });
    log(
      "ready",
      `Web https://${host}:5173 (self-signed certificate; accept the browser warning once)`,
    );
    log("ready", `MetaMask network on every machine: RPC ${walletRpc}, chain ID 31337`);
    log(
      "ready",
      "The Hardhat node and IPFS stay bound to this machine. Other machines get chain reads and",
    );
    log(
      "ready",
      `signed transactions through the gateway on :${GATEWAY_PORT}, and IPFS through the web server.`,
    );
  } else {
    start("web", "npm run web");
    log("ready", "Chain 127.0.0.1:8545 · IPFS 127.0.0.1:5001 · Web http://localhost:5173");
  }
  log("ready", "Press Ctrl+C to stop all services.");
}

main().catch((err) => {
  console.error(`\n${err.message}`);
  stop(1);
});
