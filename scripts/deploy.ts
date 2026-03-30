import { artifacts } from "hardhat";
import { JsonRpcProvider, ContractFactory, Wallet } from "ethers";

async function main() {
  const provider = new JsonRpcProvider("http://127.0.0.1:8545");
  const privateKey = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
  const signer = new Wallet(privateKey, provider);

  console.log("Deploying with account:", signer.address);
  const balance = await provider.getBalance(signer.address);
  console.log("Balance:", balance.toString(), "wei");

  // Get current nonce
  const nonce = await provider.getTransactionCount(signer.address);
  console.log("Current nonce:", nonce);

  // Deploy ConfidentialToken
  console.log("\n📦 Deploying ConfidentialToken...");
  const tokenArtifact = await artifacts.readArtifact("ConfidentialToken");
  const TokenFactory = new ContractFactory(tokenArtifact.abi, tokenArtifact.bytecode, signer);
  const token = await TokenFactory.deploy({ nonce: nonce });
  await token.waitForDeployment();
  const tokenAddress = await token.getAddress();
  console.log("✅ ConfidentialToken deployed to:", tokenAddress);

  // Deploy ConfiLend
  console.log("\n📦 Deploying ConfiLend...");
  const lendArtifact = await artifacts.readArtifact("ConfiLend");
  const LendFactory = new ContractFactory(lendArtifact.abi, lendArtifact.bytecode, signer);
  const lend = await LendFactory.deploy(tokenAddress, { nonce: nonce + 1 });
  await lend.waitForDeployment();
  const lendAddress = await lend.getAddress();
  console.log("✅ ConfiLend deployed to:", lendAddress);

  console.log("\n🚀 Deployment Summary");
  console.log("-----------------------------");
  console.log("ConfidentialToken:", tokenAddress);
  console.log("ConfiLend:        ", lendAddress);
  console.log("-----------------------------");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
