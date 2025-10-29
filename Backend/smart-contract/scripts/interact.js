const { ethers } = require("ethers");

const CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
const CONTRACT_ABI = [
    "function submitSwap(address tokenOut, uint256 minAmountOut) external payable",
    "function executeBatch() external",
    "function getBatchInfo() external view returns (uint256, uint256, uint256, uint256)",
    "function getCurrentBatch() external view returns (tuple(address user, address tokenOut, uint256 amountIn, uint256 minAmountOut, uint256 timestamp, uint256 blockNum)[])"
];

async function main() {
    const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
    
    // Get signers (test accounts)
    const user1 = await provider.getSigner(0);
    const user2 = await provider.getSigner(1);
    const user3 = await provider.getSigner(2);
    
    const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, user1);
    
    console.log("🛡️ MEV Shield - Batch Swap Test\n");
    
    // Check initial batch info
    console.log("📊 Initial Batch Info:");
    let [batchId, swapCount, deadline, timeRemaining] = await contract.getBatchInfo();
    console.log(`   Batch ID: ${batchId}`);
    console.log(`   Swaps in batch: ${swapCount}`);
    console.log(`   Time remaining: ${timeRemaining}s\n`);
    
    // Submit 3 swaps from different users
    const DAI = "0x6B175474E89094C44Da98b954EedeAC495271d0F";
    
    console.log("📝 Submitting swaps to batch...\n");
    
    console.log("   User 1: Submitting 0.01 ETH swap...");
    await contract.connect(user1).submitSwap(
        DAI,
        ethers.parseUnits("10", 18),
        { value: ethers.parseEther("0.01") }
    );
    console.log("   ✅ User 1 swap submitted");
    
    console.log("   User 2: Submitting 0.02 ETH swap...");
    await contract.connect(user2).submitSwap(
        DAI,
        ethers.parseUnits("20", 18),
        { value: ethers.parseEther("0.02") }
    );
    console.log("   ✅ User 2 swap submitted");
    
    console.log("   User 3: Submitting 0.015 ETH swap...");
    await contract.connect(user3).submitSwap(
        DAI,
        ethers.parseUnits("15", 18),
        { value: ethers.parseEther("0.015") }
    );
    console.log("   ✅ User 3 swap submitted\n");
    
    // Check batch after submissions
    [batchId, swapCount, deadline, timeRemaining] = await contract.getBatchInfo();
    console.log("📊 Updated Batch Info:");
    console.log(`   Batch ID: ${batchId}`);
    console.log(`   Swaps in batch: ${swapCount}`);
    console.log(`   Time remaining: ${timeRemaining}s\n`);
    
    // Get current batch details
    const batch = await contract.getCurrentBatch();
    console.log("📋 Batch Contents:");
    batch.forEach((swap, i) => {
        console.log(`   Swap #${i + 1}:`);
        console.log(`      User: ${swap.user}`);
        console.log(`      Amount: ${ethers.formatEther(swap.amountIn)} ETH`);
    });
    
    // Wait for batch deadline
    console.log(`\n⏳ Waiting ${timeRemaining} seconds for batch deadline...\n`);
    await new Promise(resolve => setTimeout(resolve, Number(timeRemaining) * 1000 + 1000));
    
    // Execute batch
    console.log("🚀 Executing batch...");
    const tx = await contract.executeBatch();
    await tx.wait();
    console.log("✅ Batch executed successfully!\n");
    
    // Check final state
    [batchId, swapCount] = await contract.getBatchInfo();
    console.log("📊 Final State:");
    console.log(`   New Batch ID: ${batchId}`);
    console.log(`   Swaps in new batch: ${swapCount}`);
    
    console.log("\n🎉 Demo Complete!");
}

main().catch(console.error);