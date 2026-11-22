const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

const OUT_FILE = path.join(__dirname, "..", "..", "web", "src", "abi", "EvidenceRegistry.json");
const ADMIN_NAME = process.env.BDEPS_ADMIN_NAME || "System Administrator";

async function main() {
  const registry = await hre.ethers.deployContract("EvidenceRegistry", [ADMIN_NAME]);
  await registry.waitForDeployment();

  const address = await registry.getAddress();
  const { chainId } = await hre.ethers.provider.getNetwork();
  const artifact = await hre.artifacts.readArtifact("EvidenceRegistry");
  const deployBlock = (await registry.deploymentTransaction().wait()).blockNumber;

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(
    OUT_FILE,
    JSON.stringify(
      {
        contractName: "EvidenceRegistry",
        address,
        chainId: Number(chainId),
        deployBlock,
        deployedAt: new Date().toISOString(),
        abi: artifact.abi,
      },
      null,
      2,
    ),
  );

  console.log(`EvidenceRegistry deployed at ${address} (chain ${chainId}, block ${deployBlock})`);
  console.log(`ABI + address written to ${path.relative(process.cwd(), OUT_FILE)}`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
