const { ethers } = require("ethers");

async function main() {
  // YOUR MetaMask address here
  const YOUR_ADDRESS = "0x16b266927751Bf4134F48Fd7f4dCE232bD4F0cA9";
  
  const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
  const signer = await provider.getSigner(0);
  
  console.log("Sending 10 ETH to", YOUR_ADDRESS);
  
  const tx = await signer.sendTransaction({
    to: YOUR_ADDRESS,
    value: ethers.parseEther("10")
  });
  
  await tx.wait();
  console.log("✅ Sent! Transaction:", tx.hash);
}

main().catch(console.error);