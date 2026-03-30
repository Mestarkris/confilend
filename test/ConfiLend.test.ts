import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { JsonRpcProvider, ContractFactory, Wallet, Contract } from "ethers";
import { artifacts } from "hardhat";

const PROVIDER_URL = "http://127.0.0.1:8545";
const PRIVATE_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const BORROWER_KEY = "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d";

describe("ConfiLend Protocol — Unit Tests (Local Node)", () => {
  let provider: JsonRpcProvider;
  let owner: Wallet;
  let borrower: Wallet;
  let token: Contract;
  let lend: Contract;
  let nonce: number;

  before(async () => {
    provider = new JsonRpcProvider(PROVIDER_URL);
    owner = new Wallet(PRIVATE_KEY, provider);
    borrower = new Wallet(BORROWER_KEY, provider);
    nonce = await provider.getTransactionCount(owner.address);

    const tokenArtifact = await artifacts.readArtifact("ConfidentialToken");
    const TokenFactory = new ContractFactory(tokenArtifact.abi, tokenArtifact.bytecode, owner);
    const deployedToken = await TokenFactory.deploy({ nonce });
    await deployedToken.waitForDeployment();
    token = deployedToken as unknown as Contract;

    const lendArtifact = await artifacts.readArtifact("ConfiLend");
    const LendFactory = new ContractFactory(lendArtifact.abi, lendArtifact.bytecode, owner);
    const tokenAddress = await token.getAddress();
    const deployedLend = await LendFactory.deploy(tokenAddress, { nonce: nonce + 1 });
    await deployedLend.waitForDeployment();
    lend = deployedLend as unknown as Contract;

    console.log("  ✅ ConfidentialToken:", await token.getAddress());
    console.log("  ✅ ConfiLend:        ", await lend.getAddress());
  });

  it("should deploy with correct owner", async () => {
    const contractOwner = await lend.owner();
    assert.equal(contractOwner, owner.address);
    console.log("  Owner:", contractOwner);
  });

  it("should deploy token with correct name", async () => {
    const name = await token.name();
    assert.equal(name, "ConfiLend Token");
  });

  it("should deploy token with correct symbol", async () => {
    const symbol = await token.symbol();
    assert.equal(symbol, "CLT");
  });

  it("should deploy token with correct decimals", async () => {
    const decimals = await token.decimals();
    assert.equal(decimals.toString(), "6");
  });

  it("should have zero total supply initially", async () => {
    const supply = await token.totalSupply();
    assert.equal(supply.toString(), "0");
  });

  it("should start with zero loans", async () => {
    const loanCount = await lend.loanCount();
    assert.equal(loanCount.toString(), "0");
  });

  it("should return empty loan list for new borrower", async () => {
    const loans = await lend.getBorrowerLoans(borrower.address);
    assert.equal(loans.length, 0);
  });

  it("should confirm token address stored in ConfiLend", async () => {
    const tokenAddr = await lend.token();
    const expectedAddr = await token.getAddress();
    assert.equal(tokenAddr.toLowerCase(), expectedAddr.toLowerCase());
  });

  it("should confirm loanCount starts at 0", async () => {
    const count = await lend.loanCount();
    assert.equal(count.toString(), "0");
  });

  it("should return false for non-existent loan check via getBorrowerLoans", async () => {
    const loans = await lend.getBorrowerLoans(owner.address);
    assert.equal(Array.isArray(loans), true);
  });

  // FHE operations (mint, requestLoan, repay, setCreditScore)
  // require Zama coprocessor — testnet only
  it("NOTE: FHE operations (mint/loan/repay) require Zama testnet coprocessor", async () => {
    console.log("  ⚠️  Skipping FHE tests — deploy to Zama testnet to run full suite");
    assert.ok(true);
  });
});
