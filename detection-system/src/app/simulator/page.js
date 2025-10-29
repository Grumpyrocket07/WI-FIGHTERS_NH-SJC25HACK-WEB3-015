'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function Simulator() {
  const router = useRouter();
  const [walletAddress, setWalletAddress] = useState('');
  const [formData, setFormData] = useState({
    amount: '',
    tokenAddress: '',
    gasPrice: '30'
  });
  const [simulation, setSimulation] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const connected = localStorage.getItem('walletConnected');
    const address = localStorage.getItem('walletAddress');
    
    if (connected !== 'true') {
      router.push('/');
      return;
    }
    
    setWalletAddress(address);
  }, [router]);

  const disconnect = () => {
    localStorage.removeItem('walletConnected');
    localStorage.removeItem('walletAddress');
    router.push('/');
  };

  const handleSimulate = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch('http://localhost:3001/api/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      
      const data = await res.json();
      setSimulation(data);
    } catch (error) {
      console.error('Simulation error:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRiskColor = (score) => {
    if (score > 70) return { bg: 'bg-red-500/20', text: 'text-red-400', border: 'border-red-500' };
    if (score > 40) return { bg: 'bg-yellow-500/20', text: 'text-yellow-400', border: 'border-yellow-500' };
    return { bg: 'bg-green-500/20', text: 'text-green-400', border: 'border-green-500' };
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Nav */}
      <nav className="bg-white/5 backdrop-blur-lg border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-4">
              <Link href="/hub" className="text-gray-400 hover:text-white">← Hub</Link>
              <div className="h-6 w-px bg-white/20"></div>
              <h1 className="text-xl font-bold text-white">🧪 Transaction Simulator</h1>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-sm text-gray-300 font-mono">{walletAddress.substring(0, 6)}...{walletAddress.substring(38)}</div>
              <button onClick={disconnect} className="text-red-400 hover:text-red-300 text-sm">Disconnect</button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h2 className="text-4xl font-bold text-white mb-4">Test Before You Swap</h2>
          <p className="text-xl text-gray-300">Predict MEV risks and potential losses before submitting your transaction</p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Input Form */}
          <div className="bg-white/5 backdrop-blur-lg rounded-xl p-6 border border-white/10">
            <h3 className="text-2xl font-bold text-white mb-6">Transaction Details</h3>
            
            <form onSubmit={handleSimulate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  ETH Amount
                </label>
                <input
                  type="number"
                  placeholder="1.0"
                  step="0.01"
                  value={formData.amount}
                  onChange={(e) => setFormData({...formData, amount: e.target.value})}
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 text-lg"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">Amount of ETH to swap</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Token Address (Optional)
                </label>
                <input
                  type="text"
                  placeholder="0x..."
                  value={formData.tokenAddress}
                  onChange={(e) => setFormData({...formData, tokenAddress: e.target.value})}
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                />
                <p className="text-xs text-gray-500 mt-1">Target token contract address</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Gas Price (gwei)
                </label>
                <input
                  type="number"
                  placeholder="30"
                  value={formData.gasPrice}
                  onChange={(e) => setFormData({...formData, gasPrice: e.target.value})}
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                />
                <p className="text-xs text-gray-500 mt-1">Higher gas = Lower MEV risk</p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white font-bold py-4 rounded-xl transition-all disabled:opacity-50"
              >
                {loading ? 'Simulating...' : '🧪 Run Simulation'}
              </button>
            </form>
          </div>

          {/* Results */}
          <div className="space-y-6">
            {!simulation ? (
              <div className="bg-white/5 backdrop-blur-lg rounded-xl p-12 border border-white/10 text-center">
                <div className="text-6xl mb-4">🧪</div>
                <h3 className="text-xl font-bold text-white mb-2">Ready to Simulate</h3>
                <p className="text-gray-400">Enter your transaction details and click "Run Simulation" to see potential risks</p>
              </div>
            ) : (
              <>
                {/* Risk Score */}
                <div className={`${getRiskColor(simulation.riskScore).bg} backdrop-blur-lg rounded-xl p-6 border-2 ${getRiskColor(simulation.riskScore).border}`}>
                  <div className="text-center">
                    <div className="text-sm font-semibold text-gray-300 mb-2">OVERALL RISK SCORE</div>
                    <div className={`text-6xl font-bold ${getRiskColor(simulation.riskScore).text} mb-2`}>
                      {simulation.riskScore}/100
                    </div>
                    <div className={`text-2xl font-bold ${getRiskColor(simulation.riskScore).text}`}>
                      {simulation.riskLevel} RISK
                    </div>
                  </div>
                </div>

                {/* Scenarios Comparison */}
                <div className="bg-white/5 backdrop-blur-lg rounded-xl p-6 border border-white/10">
                  <h3 className="text-xl font-bold text-white mb-4">📊 Scenario Analysis</h3>
                  
                  {/* Unprotected */}
                  <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 mb-4">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-bold text-red-400">⚠️ WITHOUT Protection</h4>
                      <span className="text-xs bg-red-500/20 px-2 py-1 rounded text-red-300">DANGEROUS</span>
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Expected Slippage:</span>
                        <span className="text-red-400 font-bold">{simulation.scenarios.unprotected.expectedSlippage}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Potential Loss:</span>
                        <span className="text-red-400 font-bold text-lg">${simulation.scenarios.unprotected.potentialLoss}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">MEV Probability:</span>
                        <span className="text-red-400 font-bold">{simulation.scenarios.unprotected.mevProbability}%</span>
                      </div>
                      <div className="mt-3 pt-3 border-t border-red-500/30">
                        <div className="text-red-300 font-semibold">{simulation.scenarios.unprotected.recommendation}</div>
                      </div>
                    </div>
                  </div>

                  {/* Protected */}
                  <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-bold text-green-400">✅ WITH Protection</h4>
                      <span className="text-xs bg-green-500/20 px-2 py-1 rounded text-green-300">SAFE</span>
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Expected Slippage:</span>
                        <span className="text-green-400 font-bold">{simulation.scenarios.protected.expectedSlippage}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Potential Loss:</span>
                        <span className="text-green-400 font-bold text-lg">${simulation.scenarios.protected.potentialLoss}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">MEV Probability:</span>
                        <span className="text-green-400 font-bold">{simulation.scenarios.protected.mevProbability}%</span>
                      </div>
                      <div className="mt-3 pt-3 border-t border-green-500/30">
                        <div className="text-green-300 font-semibold">{simulation.scenarios.protected.recommendation}</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Savings */}
                <div className="bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/30 rounded-xl p-6">
                  <div className="text-center">
                    <div className="text-sm font-semibold text-gray-300 mb-2">💰 POTENTIAL SAVINGS</div>
                    <div className="text-5xl font-bold text-green-400 mb-2">
                      ${simulation.scenarios.savings}
                    </div>
                    <p className="text-gray-300">by using MEV Shield protection</p>
                  </div>
                </div>

                {/* Action Button */}
                <Link href="/swap">
                  <button className="w-full bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white font-bold py-4 rounded-xl transition-all">
                    🛡️ Proceed with Protected Swap →
                  </button>
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Info Section */}
        <div className="mt-12 bg-white/5 backdrop-blur-lg rounded-xl p-6 border border-white/10">
          <h3 className="text-xl font-bold text-white mb-4">How It Works</h3>
          <div className="grid md:grid-cols-3 gap-6">
            <div>
              <div className="text-3xl mb-2">🔍</div>
              <h4 className="font-bold text-white mb-2">Risk Analysis</h4>
              <p className="text-sm text-gray-400">We analyze gas prices, token volatility, DEX liquidity, and historical attack patterns</p>
            </div>
            <div>
              <div className="text-3xl mb-2">📊</div>
              <h4 className="font-bold text-white mb-2">Scenario Modeling</h4>
              <p className="text-sm text-gray-400">Simulate best, likely, and worst-case outcomes based on current mempool conditions</p>
            </div>
            <div>
              <div className="text-3xl mb-2">🛡️</div>
              <h4 className="font-bold text-white mb-2">Protection Options</h4>
              <p className="text-sm text-gray-400">Get recommendations and access to batching or private relay protection</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}