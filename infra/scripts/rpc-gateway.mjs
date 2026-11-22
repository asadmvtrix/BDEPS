// JSON-RPC gateway in front of the Hardhat node for LAN mode.
// Hardhat Network is a development chain: it accepts unsigned eth_sendTransaction for its
// unlocked test accounts and hardhat_* / evm_* methods that rewrite state. Remote machines
// only get standard reads and *signed* transactions (what MetaMask sends).
// Usage: node infra/scripts/rpc-gateway.mjs [--host=0.0.0.0] [--port=8546] [--upstream=http://127.0.0.1:8545]
import http from "node:http";
import { pathToFileURL } from "node:url";

export const ALLOWED_METHODS = new Set([
  "eth_chainId",
  "net_version",
  "net_listening",
  "web3_clientVersion",
  "eth_syncing",
  "eth_blockNumber",
  "eth_gasPrice",
  "eth_maxPriorityFeePerGas",
  "eth_feeHistory",
  "eth_estimateGas",
  "eth_call",
  "eth_getBalance",
  "eth_getCode",
  "eth_getStorageAt",
  "eth_getTransactionCount",
  "eth_getTransactionByHash",
  "eth_getTransactionReceipt",
  "eth_getBlockByNumber",
  "eth_getBlockByHash",
  "eth_getLogs",
  "eth_newFilter",
  "eth_newBlockFilter",
  "eth_getFilterChanges",
  "eth_getFilterLogs",
  "eth_uninstallFilter",
  "eth_sendRawTransaction",
]);

const MAX_BODY = 2 * 1024 * 1024;

/** Splits a JSON-RPC payload into calls to forward and error replies for blocked calls. */
export function screen(payload) {
  const calls = Array.isArray(payload) ? payload : [payload];
  const allowed = [];
  const rejected = [];
  for (const call of calls) {
    if (call && typeof call === "object" && ALLOWED_METHODS.has(call.method)) allowed.push(call);
    else {
      rejected.push({
        jsonrpc: "2.0",
        id: call?.id ?? null,
        error: {
          code: -32601,
          message: `Method ${call?.method ?? "(none)"} is not available through the BDEPS gateway`,
        },
      });
    }
  }
  return { batch: Array.isArray(payload), allowed, rejected };
}

function send(res, status, body) {
  res.writeHead(status, {
    "content-type": "application/json",
    "access-control-allow-origin": "*",
    "access-control-allow-headers": "content-type",
    "access-control-allow-methods": "POST, OPTIONS",
  });
  res.end(body === null ? undefined : JSON.stringify(body));
}

export function createGateway(upstream) {
  return http.createServer((req, res) => {
    if (req.method === "OPTIONS") return send(res, 204, null);
    if (req.method !== "POST") return send(res, 405, { error: "POST JSON-RPC only" });

    const chunks = [];
    let size = 0;
    req.on("data", (c) => {
      size += c.length;
      if (size > MAX_BODY) req.destroy();
      else chunks.push(c);
    });
    req.on("end", async () => {
      let payload;
      try {
        payload = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      } catch {
        return send(res, 400, {
          jsonrpc: "2.0",
          id: null,
          error: { code: -32700, message: "Parse error" },
        });
      }
      const { batch, allowed, rejected } = screen(payload);
      let forwarded = [];
      if (allowed.length) {
        try {
          const r = await fetch(upstream, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(batch ? allowed : allowed[0]),
          });
          const out = await r.json();
          forwarded = Array.isArray(out) ? out : [out];
        } catch {
          return send(res, 502, {
            jsonrpc: "2.0",
            id: null,
            error: { code: -32603, message: "Chain unreachable" },
          });
        }
      }
      const replies = [...forwarded, ...rejected];
      send(res, 200, batch ? replies : replies[0]);
    });
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = (name, fallback) =>
    process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1] ?? fallback;
  const host = arg("host", "0.0.0.0");
  const port = Number(arg("port", 8546));
  const upstream = arg("upstream", "http://127.0.0.1:8545");
  createGateway(upstream).listen(port, host, () =>
    console.log(
      `RPC gateway on http://${host}:${port} -> ${upstream} (reads and signed transactions only)`,
    ),
  );
}
