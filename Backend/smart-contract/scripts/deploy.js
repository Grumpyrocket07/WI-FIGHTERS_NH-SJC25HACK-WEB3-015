const hre = require("hardhat");

async function main() {
  // Uniswap V2 Router address (mainnet address, works for local testing)
  const UNISWAP_ROUTER = "0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D";
  
  console.log("Deploying BatchSwap...");
  
  const BatchSwap = await hre.ethers.getContractFactory("BatchSwap");
  const batchSwap = await BatchSwap.deploy(UNISWAP_ROUTER);
  
  await batchSwap.waitForDeployment();
  
  const address = await batchSwap.getAddress();
  
  console.log("✅ BatchSwap deployed to:", address);
  console.log("\nCopy this address to swap-interface/app.js");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});