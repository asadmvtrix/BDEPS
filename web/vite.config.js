import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import basicSsl from "@vitejs/plugin-basic-ssl";

// LAN demo mode (npm run dev:lan): other machines need HTTPS for Web Crypto,
// and reach the chain and IPFS through this server so that neither the
// Hardhat RPC reads nor the IPFS admin API have to be exposed directly.
const lan = process.env.BDEPS_LAN === "1";

// Kubo answers 403 to browser-looking requests whose origin it does not know;
// the proxy is the trust boundary here, so it forwards them as plain local calls.
const stripBrowserOrigin = (proxy) =>
  proxy.on("proxyReq", (req) => {
    for (const header of ["origin", "referer", "user-agent"]) req.removeHeader(header);
  });

const lanProxy = {
  "/rpc": {
    target: "http://127.0.0.1:8545",
    rewrite: (p) => p.replace(/^\/rpc/, ""),
  },
  // Only the three IPFS calls the app makes; the rest of the Kubo API stays local.
  "^/api/v0/(add|cat|id)(\\?|$)": {
    target: "http://127.0.0.1:5001",
    configure: stripBrowserOrigin,
  },
  "/ipfs/": { target: "http://127.0.0.1:8080" },
};

export default defineConfig({
  plugins: lan ? [react(), basicSsl()] : [react()],
  server: {
    port: 5173,
    strictPort: true,
    ...(lan && { host: true, proxy: lanProxy }),
  },
});
