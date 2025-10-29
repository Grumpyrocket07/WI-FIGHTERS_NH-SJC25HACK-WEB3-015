const CONTRACT_ADDRESS = '0x5FbDB2315678afecb367f032d93F642f64180aa3';
const CONTRACT_ABI = [
    "function submitSwap(address tokenOut, uint256 minAmountOut) external payable",
    "function executeBatch() external",
    "function getBatchInfo() external view returns (uint256, uint256, uint256, uint256)",
    "function getCurrentBatch() external view returns (tuple(address user, address tokenOut, uint256 amountIn, uint256 minAmountOut, uint256 timestamp, uint256 blockNum)[])"
];

let provider;
let signer;
let contract;
let userAddress;

// Connect Wallet
document.getElementById('connect-wallet').addEventListener('click', async () => {
    if (typeof window.ethereum !== 'undefined') {
        try {
            await window.ethereum.request({ method: 'eth_requestAccounts' });
            provider = new ethers.providers.Web3Provider(window.ethereum);
            signer = provider.getSigner();
            userAddress = await signer.getAddress();
            contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

            // Update UI
            document.getElementById('connect-wallet').style.display = 'none';
            document.getElementById('wallet-info').style.display = 'inline-flex';
            document.getElementById('wallet-address').textContent = 
                userAddress.substring(0, 6) + '...' + userAddress.substring(38);

            showStatus('Wallet connected!', 'success');
            updateBatchInfo();
            setInterval(updateBatchInfo, 5000);
        } catch (error) {
            showStatus('Error connecting wallet: ' + error.message, 'error');
        }
    } else {
        showStatus('Please install MetaMask!', 'error');
    }
});

// Submit Swap
document.getElementById('swap-form').addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!contract) {
        showStatus('Please connect wallet first!', 'error');
        return;
    }

    const tokenAddress = document.getElementById('token-address').value;
    const ethAmount = document.getElementById('eth-amount').value;
    const minTokens = document.getElementById('min-tokens').value;

    try {
        showStatus('Submitting swap to batch...', 'loading');
        
        const tx = await contract.submitSwap(
            tokenAddress,
            ethers.utils.parseUnits(minTokens, 18),
            { value: ethers.utils.parseEther(ethAmount) }
        );

        showStatus('Transaction sent! Waiting for confirmation...', 'loading');
        await tx.wait();

        showStatus('✅ Swap submitted to batch successfully!', 'success');
        document.getElementById('swap-form').reset();
        updateBatchInfo();
    } catch (error) {
        showStatus('Error: ' + error.message, 'error');
    }
});

// Execute Batch
document.getElementById('execute-batch').addEventListener('click', async () => {
    if (!contract) return;

    try {
        showStatus('Executing batch...', 'loading');
        const tx = await contract.executeBatch();
        showStatus('Executing... Please wait...', 'loading');
        await tx.wait();
        showStatus('✅ Batch executed successfully!', 'success');
        updateBatchInfo();
    } catch (error) {
        showStatus('Error executing batch: ' + error.message, 'error');
    }
});

// Update Batch Info
async function updateBatchInfo() {
    if (!contract) return;

    try {
        const [batchId, swapCount, deadline, timeRemaining] = await contract.getBatchInfo();

        document.getElementById('batch-id').textContent = batchId.toString();
        document.getElementById('swap-count').textContent = swapCount.toString();
        document.getElementById('time-remaining').textContent = 
            timeRemaining.toNumber() > 0 ? `${timeRemaining}s` : 'Ready';
        
        const deadlineDate = new Date(deadline.toNumber() * 1000);
        document.getElementById('deadline').textContent = deadlineDate.toLocaleTimeString();

        // Enable execute button if ready
        const executeBtn = document.getElementById('execute-batch');
        if (timeRemaining.toNumber() === 0 && swapCount.toNumber() > 0) {
            executeBtn.disabled = false;
        } else {
            executeBtn.disabled = true;
        }

        // Get current batch swaps
        const swaps = await contract.getCurrentBatch();
        const swapsList = document.getElementById('swaps-list');
        
        if (swaps.length === 0) {
            swapsList.innerHTML = '<p class="no-data">No swaps in current batch</p>';
        } else {
            swapsList.innerHTML = swaps.map((swap, i) => `
                <div class="swap-item">
                    <strong>Swap #${i + 1}</strong><br>
                    User: ${swap.user.substring(0, 10)}...<br>
                    Amount: ${ethers.utils.formatEther(swap.amountIn)} ETH
                </div>
            `).join('');
        }
    } catch (error) {
        console.error('Error updating batch info:', error);
    }
}

// Show Status Message
function showStatus(message, type) {
    const statusDiv = document.getElementById('tx-status');
    statusDiv.textContent = message;
    statusDiv.className = `status-message ${type}`;
    statusDiv.style.display = 'block';

    if (type === 'success' || type === 'error') {
        setTimeout(() => {
            statusDiv.style.display = 'none';
        }, 5000);
    }
}