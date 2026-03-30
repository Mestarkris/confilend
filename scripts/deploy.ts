import { artifacts } from "hardhat";
import { JsonRpcProvider, ContractFactory, Wallet } from "ethers";

const RPC = "https://ethereum-sepolia-rpc.publicnode.com";
const PRIVATE_KEY = process.env.PRIVATE_KEY || "";

async function main() {
  const provider = new JsonRpcProvider(RPC);
  const signer = new Wallet(PRIVATE_KEY, provider);

  console.log("Deploying with account:", signer.address);
  const balance = await provider.getBalance(signer.address);
  console.log("Balance:", Number(balance) / 1e18, "ETH");

  // Deploy ConfidentialToken
  console.log("\n📦 Deploying ConfidentialToken...");
  const tokenArtifact = await artifacts.readArtifact("ConfidentialToken");
  const TokenFactory = new ContractFactory(tokenArtifact.abi, tokenArtifact.bytecode, signer);
  const token = await TokenFactory.deploy();
  await token.waitForDeployment();
  const tokenAddress = await token.getAddress();
  console.log("✅ ConfidentialToken deployed to:", tokenAddress);

  // Deploy ConfiLend
  console.log("\n📦 Deploying ConfiLend...");
  const lendArtifact = await artifacts.readArtifact("ConfiLend");
  const LendFactory = new ContractFactory(lendArtifact.abi, lendArtifact.bytecode, signer);
  const lend = await LendFactory.deploy(tokenAddress);
  await lend.waitForDeployment();
  const lendAddress = await lend.getAddress();
  console.log("✅ ConfiLend deployed to:", lendAddress);

  console.log("\n🚀 Deployment Summary");
  console.log("-----------------------------");
  console.log("Network:          Sepolia Testnet");
  console.log("ConfidentialToken:", tokenAddress);
  console.log("ConfiLend:        ", lendAddress);
  console.log("-----------------------------");
  console.log(`Verify on Etherscan: https://sepolia.etherscan.io/address/${lendAddress}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
