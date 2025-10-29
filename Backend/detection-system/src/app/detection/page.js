'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function Detection() {
  const router = useRouter();
  const [attacks, setAttacks] = useState([]);
  const [stats, setStats] = useState(null);
  const [walletAddress, setWalletAddress] = useState('');
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');

  useEffect(() => {
    const connected = localStorage.getItem('walletConnected');
    const address = localStorage.getItem('walletAddress');
    
    if (connected !== 'true') {
      router.push('/');
      return;
    }
    
    setWalletAddress(address);

    const fetchData = async () => {
      try {
        const [attacksRes, statsRes] = await Promise.all([
          fetch('/api/attacks?limit=20'),
          fetch('/api/stats')
        ]);

        const attacksData = await attacksRes.json();
        const statsData = await statsRes.json();

        setAttacks(attacksData);
        setStats(statsData);
        setLoading(false);
      } catch (error) {
        console.error('Error:', error);
        setLoading(false);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, [router]);

  const disconnect = () => {
    localStorage.removeItem('walletConnected');
    localStorage.removeItem('walletAddress');
    router.push('/');
  };

  const formatTime = (timestamp) => {
    const diff = Date.now() - timestamp;
    const seconds = Math.floor(diff / 1000);
    
    if (seconds < 60) return `${seconds}s ago`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    return `${Math.floor(seconds / 86400)}d ago`;
  };

  const filteredAttacks = filter === 'ALL' 
    ? attacks 
    : attacks.filter(a => a.type === filter);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-2xl">Loading Attacks...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Nav */}
      <nav className="bg-white/5 backdrop-blur-lg border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-4">
              <Link href="/hub" className="text-gray-400 hover:text-white">← Hub</Link>
              <div className="h-6 w-px bg-white/20"></div>
              <h1 className="text-xl font-bold text-white">🔍 Live Attack Detection</h1>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-sm text-gray-300 font-mono">{walletAddress.substring(0, 6)}...{walletAddress.substring(38)}</div>
              <button onClick={disconnect} className="text-red-400 hover:text-red-300 text-sm">Disconnect</button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Status Banner */}
        <div className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-500/30 rounded-xl p-6 mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className={`w-4 h-4 rounded-full ${stats?.isMonitoring ? 'bg-green-500 animate-pulse' : 'bg-gray-500'}`}></div>
              <div>
                <h3 className="text-white font-semibold text-lg">
                  {stats?.isMonitoring ? '🟢 Monitoring Active' : '🔴 Offline'}
                </h3>
                <p className="text-gray-400 text-sm">Scanning Ethereum mainnet mempool in real-time</p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold text-red-400">${stats?.totalLossHour || '0.00'}</div>
              <div className="text-sm text-gray-400">Lost in last hour</div>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white/5 backdrop-blur-lg rounded-lg p-4 border border-white/10">
            <div className="text-2xl font-bold text-white">{filteredAttacks.length}</div>
            <div className="text-sm text-gray-400">Attacks Detected</div>
          </div>
          <div className="bg-white/5 backdrop-blur-lg rounded-lg p-4 border border-white/10">
            <div className="text-2xl font-bold text-red-400">
              ${filteredAttacks.reduce((sum, a) => sum + (a.loss || 0), 0).toFixed(2)}
            </div>
            <div className="text-sm text-gray-400">Total Losses</div>
          </div>
          <div className="bg-white/5 backdrop-blur-lg rounded-lg p-4 border border-white/10">
            <div className="text-2xl font-bold text-yellow-400">
              {filteredAttacks.filter(a => a.riskScore > 70).length}
            </div>
            <div className="text-sm text-gray-400">High Risk</div>
          </div>
          <div className="bg-white/5 backdrop-blur-lg rounded-lg p-4 border border-white/10">
            <div className="text-2xl font-bold text-orange-400">
              {filteredAttacks.length > 0 ? (filteredAttacks.reduce((sum, a) => sum + (a.riskScore || 0), 0) / filteredAttacks.length).toFixed(0) : 0}
            </div>
            <div className="text-sm text-gray-400">Avg Risk Score</div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setFilter('ALL')}
            className={`px-4 py-2 rounded-lg font-semibold transition-all ${
              filter === 'ALL' 
                ? 'bg-blue-500 text-white' 
                : 'bg-white/5 text-gray-400 hover:bg-white/10'
            }`}
          >
            All ({attacks.length})
          </button>
          <button
            onClick={() => setFilter('SANDWICH')}
            className={`px-4 py-2 rounded-lg font-semibold transition-all ${
              filter === 'SANDWICH' 
                ? 'bg-red-500 text-white' 
                : 'bg-white/5 text-gray-400 hover:bg-white/10'
            }`}
          >
            Sandwich ({attacks.filter(a => a.type === 'SANDWICH').length})
          </button>
          <button
            onClick={() => setFilter('FRONTRUN')}
            className={`px-4 py-2 rounded-lg font-semibold transition-all ${
              filter === 'FRONTRUN' 
                ? 'bg-yellow-500 text-white' 
                : 'bg-white/5 text-gray-400 hover:bg-white/10'
            }`}
          >
            Frontrun ({attacks.filter(a => a.type === 'FRONTRUN').length})
          </button>
        </div>

        {/* Attacks List */}
        <div className="space-y-4">
          {filteredAttacks.length === 0 ? (
            <div className="bg-white/5 backdrop-blur-lg rounded-xl p-12 border border-white/10 text-center">
              <div className="text-6xl mb-4">🔍</div>
              <h3 className="text-xl font-bold text-white mb-2">No Attacks Detected Yet</h3>
              <p className="text-gray-400">Monitoring mempool... attacks will appear here in real-time</p>
            </div>
          ) : (
            filteredAttacks.map((attack) => (
              <div key={attack.id} className="bg-white/5 backdrop-blur-lg rounded-xl p-6 border border-white/10 hover:border-white/20 transition-all">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-start gap-4">
                    <div className={`px-3 py-1 rounded-full text-xs font-bold ${
                      attack.type === 'SANDWICH' 
                        ? 'bg-red-500/20 text-red-300 border border-red-500/50' 
                        : 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/50'
                    }`}>
                      {attack.type}
                    </div>
                    <div>
                      <div className="text-white font-semibold mb-1">
                        Attack #{attack.id.substring(0, 8)}
                      </div>
                      <div className="text-gray-400 text-sm">{formatTime(attack.timestamp)}</div>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <div className="text-2xl font-bold text-red-400 mb-1">
                      ${attack.loss?.toFixed(2) || '0.00'}
                    </div>
                    <div className={`text-xs font-semibold px-2 py-1 rounded ${
                      attack.riskScore > 70 ? 'bg-red-500/20 text-red-300' :
                      attack.riskScore > 40 ? 'bg-yellow-500/20 text-yellow-300' :
                      'bg-green-500/20 text-green-300'
                    }`}>
                      Risk: {attack.riskScore}/100
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div className="bg-black/20 rounded-lg p-3">
                    <div className="text-xs text-gray-500 mb-1">Victim</div>
                    <div className="font-mono text-sm text-gray-300">
                      {attack.victim.substring(0, 12)}...{attack.victim.substring(attack.victim.length - 10)}
                    </div>
                  </div>
                  <div className="bg-black/20 rounded-lg p-3">
                    <div className="text-xs text-gray-500 mb-1">DEX</div>
                    <div className="text-sm text-gray-300">{attack.targetDEX || 'Unknown'}</div>
                  </div>
                  <div className="bg-black/20 rounded-lg p-3">
                    <div className="text-xs text-gray-500 mb-1">Gas Overpay</div>
                    <div className="text-sm text-orange-400 font-semibold">{attack.gasOverpay || 'N/A'}</div>
                  </div>
                  <div className="bg-black/20 rounded-lg p-3">
                    <div className="text-xs text-gray-500 mb-1">Transaction</div>
                    <a 
                      href={`https://etherscan.io/tx/${attack.victimTx}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-blue-400 hover:text-blue-300 font-mono truncate block"
                    >
                      {attack.victimTx.substring(0, 20)}...
                    </a>
                  </div>
                </div>

                <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
                  <div className="flex items-center gap-2">
                    <span className="text-red-400">⚠️</span>
                    <span className="text-sm text-red-300">
                      <strong>Loss:</strong> Victim lost approximately <strong>${attack.loss?.toFixed(2)}</strong> due to {attack.type.toLowerCase()} attack
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}