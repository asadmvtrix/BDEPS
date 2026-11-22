// Registers demo users on the local network so every role can be tried in MetaMask.
// Uses Hardhat's public test accounts; never use these keys on a real network.
const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

const DEPLOYMENT = path.join(__dirname, "..", "..", "web", "src", "abi", "EvidenceRegistry.json");

const DEMO_USERS = [
  { index: 1, name: "Officer Ahmed (Submitter)", role: "SUBMITTER_ROLE" },
  { index: 2, name: "Analyst Sara (Verifier)", role: "VERIFIER_ROLE" },
  { index: 3, name: "Officer Bilal (Submitter)", role: "SUBMITTER_ROLE" },
  { index: 4, name: "Analyst Hina (Verifier)", role: "VERIFIER_ROLE" },
];
const NO_ROLE_INDEX = 5;

async function main() {
  const { address, abi } = JSON.parse(fs.readFileSync(DEPLOYMENT, "utf8"));
  const signers = await hre.ethers.getSigners();
  const registry = new hre.ethers.Contract(address, abi, signers[0]);

  for (const u of DEMO_USERS) {
    const account = signers[u.index].address;
    const current = await registry.getUser(account);
    if (current.active) continue;
    const role =
      u.role === "SUBMITTER_ROLE"
        ? await registry.SUBMITTER_ROLE()
        : await registry.VERIFIER_ROLE();
    await (await registry.registerUser(account, u.name, role)).wait();
  }

  console.log("Demo accounts (import into MetaMask by private key from `npm run chain` output):");
  console.log(`  #0 ${signers[0].address}  System Administrator`);
  for (const u of DEMO_USERS) console.log(`  #${u.index} ${signers[u.index].address}  ${u.name}`);
  console.log(
    `  #${NO_ROLE_INDEX} ${signers[NO_ROLE_INDEX].address}  (no role: use to test unauthorized access)`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
