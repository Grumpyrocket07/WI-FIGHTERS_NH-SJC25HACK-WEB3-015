'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { LineChart, Line, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export default function Dashboard() {
  const router = useRouter();
  const [stats, setStats] = useState(null);
  const [walletAddress, setWalletAddress] = useState('');
  const [loading, setLoading] = useState(true);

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
        const res = await fetch('/api/stats');
        const data = await res.json();
        setStats(data);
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

  // Mock time series data (in real app, track hourly)
  const timeData = [
    { time: '6h', attacks: 12, losses: 1200 },
    { time: '5h', attacks: 18, losses: 2400 },
    { time: '4h', attacks: 15, losses: 1800 },
    { time: '3h', attacks: 22, losses: 3200 },
    { time: '2h', attacks: 19, losses: 2600 },
    { time: '1h', attacks: stats?.lastHour || 8, losses: parseFloat(stats?.totalLossHour || 0) },
    { time: 'Now', attacks: stats?.lastHour || 5, losses: parseFloat(stats?.totalLossHour || 0) }
  ];

  const pieData = [
    { name: 'Sandwich', value: stats?.sandwiches || 0, color: '#ef4444' },
    { name: 'Frontrun', value: stats?.frontruns || 0, color: '#f59e0b' }
  ];

  const riskData = [
    { risk: 'High', count: stats?.highRiskTransactions || 0, color: '#ef4444' },
    { risk: 'Medium', count: Math.floor((stats?.last24h || 0) * 0.3), color: '#f59e0b' },
    { risk: 'Low', count: Math.floor((stats?.last24h || 0) * 0.2), color: '#10b981' }
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-2xl">Loading Dashboard...</div>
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
              <h1 className="text-xl font-bold text-white">📊 Analytics Dashboard</h1>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-sm text-gray-300 font-mono">{walletAddress.substring(0, 6)}...{walletAddress.substring(38)}</div>
              <button onClick={disconnect} className="text-red-400 hover:text-red-300 text-sm">Disconnect</button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-gradient-to-br from-red-500/20 to-red-600/20 backdrop-blur-lg rounded-2xl p-6 border border-red-500/30">
            <div className="text-red-400 text-sm font-semibold mb-2">💸 TOTAL LOSSES (24h)</div>
            <div className="text-4xl font-bold text-white mb-1">${stats?.totalLoss24h || '0.00'}</div>
            <div className="text-xs text-gray-400">Stolen by MEV bots</div>
          </div>

          <div className="bg-gradient-to-br from-green-500/20 to-green-600/20 backdrop-blur-lg rounded-2xl p-6 border border-green-500/30">
            <div className="text-green-400 text-sm font-semibold mb-2">🛡️ ESTIMATED SAVED</div>
            <div className="text-4xl font-bold text-white mb-1">${stats?.estimatedSaved || '0.00'}</div>
            <div className="text-xs text-gray-400">Protected users saved</div>
          </div>

          <div className="bg-gradient-to-br from-orange-500/20 to-orange-600/20 backdrop-blur-lg rounded-2xl p-6 border border-orange-500/30">
            <div className="text-orange-400 text-sm font-semibold mb-2">⚠️ HIGH RISK</div>
            <div className="text-4xl font-bold text-white mb-1">{stats?.highRiskTransactions || 0}</div>
            <div className="text-xs text-gray-400">Dangerous transactions</div>
          </div>

          <div className="bg-gradient-to-br from-blue-500/20 to-blue-600/20 backdrop-blur-lg rounded-2xl p-6 border border-blue-500/30">
            <div className="text-blue-400 text-sm font-semibold mb-2">📈 AVG SLIPPAGE</div>
            <div className="text-4xl font-bold text-white mb-1">{stats?.avgSlippage || '0'}%</div>
            <div className="text-xs text-gray-400">Average victim loss</div>
          </div>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* Attack Frequency */}
          <div className="bg-white/5 backdrop-blur-lg rounded-xl p-6 border border-white/10">
            <h3 className="text-xl font-bold text-white mb-4">Attack Frequency</h3>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={timeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#444" />
                <XAxis dataKey="time" stroke="#888" />
                <YAxis stroke="#888" />
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #444' }} />
                <Legend />
                <Line type="monotone" dataKey="attacks" stroke="#3b82f6" strokeWidth={2} name="Attacks" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Attack Types */}
          <div className="bg-white/5 backdrop-blur-lg rounded-xl p-6 border border-white/10">
            <h3 className="text-xl font-bold text-white mb-4">Attack Distribution</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" labelLine={false} label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`} outerRadius={80} fill="#8884d8" dataKey="value">
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #444' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Loss Trend */}
          <div className="bg-white/5 backdrop-blur-lg rounded-xl p-6 border border-white/10">
            <h3 className="text-xl font-bold text-white mb-4">Loss Trend (USD)</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={timeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#444" />
                <XAxis dataKey="time" stroke="#888" />
                <YAxis stroke="#888" />
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #444' }} />
                <Bar dataKey="losses" fill="#ef4444" name="Loss ($)" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Risk Levels */}
          <div className="bg-white/5 backdrop-blur-lg rounded-xl p-6 border border-white/10">
            <h3 className="text-xl font-bold text-white mb-4">Risk Levels</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={riskData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#444" />
                <XAxis type="number" stroke="#888" />
                <YAxis type="category" dataKey="risk" stroke="#888" />
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #444' }} />
                <Bar dataKey="count" name="Transactions">
                  {riskData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="bg-white/5 backdrop-blur-lg rounded-xl p-6 border border-white/10">
          <h3 className="text-xl font-bold text-white mb-4">System Performance</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-400">{stats?.totalAttacks || 0}</div>
              <div className="text-sm text-gray-400">Total Detected</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-green-400">{stats?.protectionRate || '0%'}</div>
              <div className="text-sm text-gray-400">Protection Rate</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-yellow-400">{stats?.avgRiskScore || 0}/100</div>
              <div className="text-sm text-gray-400">Avg Risk Score</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-purple-400">{stats?.last24h || 0}</div>
              <div className="text-sm text-gray-400">Last 24 Hours</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}