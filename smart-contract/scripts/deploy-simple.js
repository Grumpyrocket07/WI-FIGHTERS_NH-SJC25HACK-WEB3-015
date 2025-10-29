async function main() {
  const { ethers } = require("ethers");
  
  // Connect to local hardhat node
  const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
  
  // Get the first signer (account 0)
  const signer = await provider.getSigner(0);
  
  console.log("Deploying with account:", await signer.getAddress());
  
  // Contract bytecode (we'll get this from artifacts)
  const fs = require('fs');
  const contractJson = JSON.parse(
    fs.readFileSync('./artifacts/contracts/BatchSwap.sol/BatchSwap.json', 'utf8')
  );
  
  // Deploy
  const factory = new ethers.ContractFactory(
    contractJson.abi,
    contractJson.bytecode,
    signer
  );
  
  const UNISWAP_ROUTER = "0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D";
  
  console.log("Deploying BatchSwap...");
  const contract = await factory.deploy(UNISWAP_ROUTER);
  await contract.waitForDeployment();
  
  const address = await contract.getAddress();
  console.log("✅ BatchSwap deployed to:", address);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});