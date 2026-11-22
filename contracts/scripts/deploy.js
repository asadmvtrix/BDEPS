const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

const OUT_FILE = path.join(__dirname, "..", "..", "web", "src", "abi", "EvidenceRegistry.json");

async function main() {
  const registry = await hre.ethers.deployContract("EvidenceRegistry");
  await registry.waitForDeployment();

  const address = await registry.getAddress();
  const { chainId } = await hre.ethers.provider.getNetwork();
  const artifact = await hre.artifacts.readArtifact("EvidenceRegistry");

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(
    OUT_FILE,
    JSON.stringify(
      {
        contractName: "EvidenceRegistry",
        address,
        chainId: Number(chainId),
        deployedAt: new Date().toISOString(),
        abi: artifact.abi,
      },
      null,
      2,
    ),
  );

  console.log(`EvidenceRegistry deployed at ${address} (chain ${chainId})`);
  console.log(`ABI + address written to ${path.relative(process.cwd(), OUT_FILE)}`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
