require('dotenv').config();
const { ethers } = require("ethers");

async function main() {
  // Connect to Sepolia
  const provider = new ethers.JsonRpcProvider(
    `https://eth-sepolia.g.alchemy.com/v2/${process.env.ALCHEMY_API_KEY}`
  );
  
  // Create wallet from private key
  const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);
  
  console.log("Deploying to Sepolia...");
  console.log("Deploying from account:", wallet.address);
  
  // Check balance
  const balance = await provider.getBalance(wallet.address);
  console.log("Account balance:", ethers.formatEther(balance), "ETH\n");
  
  // Load contract artifacts
  const fs = require('fs');
  const contractJson = JSON.parse(
    fs.readFileSync('./artifacts/contracts/BatchSwap.sol/BatchSwap.json', 'utf8')
  );
  
  // Create contract factory
  const factory = new ethers.ContractFactory(
    contractJson.abi,
    contractJson.bytecode,
    wallet
  );
  
  // Uniswap V2 Router on Sepolia
  const UNISWAP_ROUTER = "0xC532a74256D3Db42D0Bf7a0400fEFDbad7694008";
  
  console.log("Deploying BatchSwap contract...");
  const contract = await factory.deploy(UNISWAP_ROUTER);
  
  console.log("Waiting for deployment transaction...");
  await contract.waitForDeployment();
  
  const address = await contract.getAddress();
  
  console.log("\n✅ BatchSwap deployed successfully!");
  console.log("📍 Contract Address:", address);
  console.log("🔍 View on Etherscan:", `https://sepolia.etherscan.io/address/${address}`);
  console.log("\n⚠️  IMPORTANT: Copy this address to update your frontend!");
}

main().catch((error) => {
  console.error("Deployment failed:", error);
  process.exitCode = 1;
});