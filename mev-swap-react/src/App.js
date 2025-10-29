import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import './App.css';

const CONTRACT_ADDRESS = '0xe3FB0D4D7D05De1B6Db1B4D2124C1763C72F5D81';
const CONTRACT_ABI = [
  "function submitSwap(address tokenOut, uint256 minAmountOut) external payable",
  "function executeBatch() external",
  "function getBatchInfo() external view returns (uint256, uint256, uint256, uint256)",
  "function getCurrentBatch() external view returns (tuple(address user, address tokenOut, uint256 amountIn, uint256 minAmountOut, uint256 timestamp, uint256 blockNum)[])"
];

function App() {
  const [account, setAccount] = useState(null);
  const [contract, setContract] = useState(null);
  const [provider, setProvider] = useState(null);
  const [batchInfo, setBatchInfo] = useState(null);
  const [currentBatch, setCurrentBatch] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  
  // Form state
  const [tokenAddress, setTokenAddress] = useState('');
  const [ethAmount, setEthAmount] = useState('');
  const [minTokens, setMinTokens] = useState('');

  // Connect Wallet
  const connectWallet = async () => {
    try {
      if (!window.ethereum) {
        alert('Please install MetaMask!');
        return;
      }

      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

      // Check network
      const network = await provider.getNetwork();
      if (network.chainId !== 11155111n) {
        alert('Please switch to Sepolia testnet!');
        return;
      }

      setAccount(accounts[0]);
      setProvider(provider);
      setContract(contract);
      setMessage('Wallet connected successfully!');
      
      // Start fetching batch info
      fetchBatchInfo(contract);
    } catch (error) {
      console.error('Error connecting wallet:', error);
      setMessage('Error connecting wallet: ' + error.message);
    }
  };

  // Fetch Batch Info
  const fetchBatchInfo = async (contractInstance) => {
    try {
      const info = await contractInstance.getBatchInfo();
      setBatchInfo({
        batchId: info[0].toString(),
        swapCount: info[1].toString(),
        deadline: info[2].toString(),
        timeRemaining: info[3].toString()
      });

      const batch = await contractInstance.getCurrentBatch();
      setCurrentBatch(batch);
    } catch (error) {
      console.error('Error fetching batch info:', error);
    }
  };

  // Submit Swap
  const submitSwap = async (e) => {
    e.preventDefault();
    
    if (!contract) {
      setMessage('Please connect wallet first!');
      return;
    }

    setLoading(true);
    setMessage('Submitting swap to batch...');

    try {
      const tx = await contract.submitSwap(
        tokenAddress,
        ethers.parseUnits(minTokens, 18),
        { value: ethers.parseEther(ethAmount) }
      );

      setMessage('Transaction sent! Waiting for confirmation...');
      await tx.wait();

      setMessage('✅ Swap successfully submitted to batch!');
      
      // Reset form
      setTokenAddress('');
      setEthAmount('');
      setMinTokens('');
      
      // Refresh batch info
      fetchBatchInfo(contract);
    } catch (error) {
      console.error('Error submitting swap:', error);
      setMessage('❌ Error: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Execute Batch
  const executeBatch = async () => {
    if (!contract) return;

    setLoading(true);
    setMessage('Executing batch...');

    try {
      const tx = await contract.executeBatch();
      setMessage('Transaction sent! Waiting for confirmation...');
      await tx.wait();
      setMessage('✅ Batch executed successfully!');
      fetchBatchInfo(contract);
    } catch (error) {
      console.error('Error executing batch:', error);
      setMessage('❌ Error: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Auto-refresh batch info
  useEffect(() => {
    if (!contract) return;

    const interval = setInterval(() => {
      fetchBatchInfo(contract);
    }, 5000);

    return () => clearInterval(interval);
  }, [contract]);

  return (
    <div className="App">
      {/* Header */}
      <header>
        <h1>🛡️ MEV Shield - Protected Swaps</h1>
        <p className="subtitle">Submit swaps protected from MEV attacks</p>
        
        {/* Wallet Connection */}
        <div className="wallet-section">
          {!account ? (
            <button onClick={connectWallet} className="btn-primary">
              Connect Wallet
            </button>
          ) : (
            <div className="wallet-info">
              <span className="wallet-badge">🟢 Connected</span>
              <span className="wallet-address">
                {account.substring(0, 6)}...{account.substring(38)}
              </span>
            </div>
          )}
        </div>
      </header>

      <div className="main-grid">
        {/* Submit Swap Form */}
        <div className="card">
          <h2>Submit Protected Swap</h2>
          <form onSubmit={submitSwap}>
            <div className="form-group">
              <label>Token Address</label>
              <input
                type="text"
                placeholder="0x..."
                value={tokenAddress}
                onChange={(e) => setTokenAddress(e.target.value)}
                required
                className="input"
              />
              <small>Enter ERC20 token address to receive</small>
            </div>

            <div className="form-group">
              <label>ETH Amount</label>
              <input
                type="number"
                placeholder="0.01"
                step="0.001"
                min="0.001"
                max="100"
                value={ethAmount}
                onChange={(e) => setEthAmount(e.target.value)}
                required
                className="input"
              />
              <small>Min: 0.001 ETH | Max: 100 ETH</small>
            </div>

            <div className="form-group">
              <label>Min Tokens Expected</label>
              <input
                type="number"
                placeholder="100"
                step="0.01"
                value={minTokens}
                onChange={(e) => setMinTokens(e.target.value)}
                required
                className="input"
              />
              <small>Slippage protection - minimum tokens you'll accept</small>
            </div>

            <button type="submit" className="btn-submit" disabled={loading || !account}>
              {loading ? 'Processing...' : 'Submit to Batch'}
            </button>
          </form>

          {message && (
            <div className={`message ${message.includes('✅') ? 'success' : message.includes('❌') ? 'error' : ''}`}>
              {message}
            </div>
          )}
        </div>

        {/* Batch Status */}
        <div className="card">
          <h2>Current Batch Status</h2>
          {batchInfo ? (
            <>
              <div className="batch-info">
                <div className="info-row">
                  <span>Batch ID:</span>
                  <strong>{batchInfo.batchId}</strong>
                </div>
                <div className="info-row">
                  <span>Swaps in Batch:</span>
                  <strong>{batchInfo.swapCount}</strong>
                </div>
                <div className="info-row">
                  <span>Time Remaining:</span>
                  <strong>
                    {batchInfo.timeRemaining === '0' ? 'Ready to execute' : `${batchInfo.timeRemaining}s`}
                  </strong>
                </div>
              </div>

              <button 
                onClick={executeBatch} 
                className="btn-execute"
                disabled={loading || !account || batchInfo.timeRemaining !== '0' || batchInfo.swapCount === '0'}
              >
                Execute Batch
              </button>

              <div className="batch-swaps">
                <h3>Pending Swaps ({currentBatch.length})</h3>
                <div className="swaps-list">
                  {currentBatch.length === 0 ? (
                    <p className="no-data">No swaps in current batch</p>
                  ) : (
                    currentBatch.map((swap, i) => (
                      <div key={i} className="swap-item">
                        <strong>Swap #{i + 1}</strong>
                        <div>User: {swap.user.substring(0, 10)}...</div>
                        <div>Amount: {ethers.formatEther(swap.amountIn)} ETH</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          ) : (
            <p className="no-data">Connect wallet to view batch info</p>
          )}
        </div>
      </div>

      {/* Contract Info */}
      <div className="card contract-card">
        <h2>📋 Contract Information</h2>
        <div className="contract-grid">
          <div className="info-item">
            <span>Network:</span>
            <strong className="success">Sepolia Testnet</strong>
          </div>
          <div className="info-item">
            <span>Contract:</span>
            <strong className="mono">{CONTRACT_ADDRESS}</strong>
          </div>
          <div className="info-item">
            <span>Batch Duration:</span>
            <strong>30 seconds</strong>
          </div>
          <div className="info-item">
            <span>Security Score:</span>
            <strong className="warning">71.25/100 (SecureDApp Audited)</strong>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;