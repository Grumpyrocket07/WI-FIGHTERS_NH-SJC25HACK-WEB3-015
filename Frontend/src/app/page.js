'use client';

import { useState, useEffect } from 'react';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [attacks, setAttacks] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, attacksRes] = await Promise.all([
          fetch('/api/attacks?action=stats'),
          fetch('/api/attacks?action=recent&limit=10')
        ]);

        const statsData = await statsRes.json();
        const attacksData = await attacksRes.json();

        setStats(statsData);
        setAttacks(attacksData);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 5000); // Update every 5 seconds

    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-2xl">Loading MEV Shield...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2">🛡️ MEV Shield</h1>
        <p className="text-gray-400">Real-time MEV Attack Detection & Prevention</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <StatCard
          title="Total Detected"
          value={stats?.totalAttacks || 0}
          subtitle="All time"
          color="blue"
        />
        <StatCard
          title="Last Hour"
          value={stats?.lastHour || 0}
          subtitle="Recent activity"
          color="green"
        />
        <StatCard
          title="Sandwich Attacks"
          value={stats?.sandwiches || 0}
          subtitle="Last 24h"
          color="red"
        />
        <StatCard
          title="Front-runs"
          value={stats?.frontruns || 0}
          subtitle="Last 24h"
          color="yellow"
        />
      </div>

      {/* Recent Attacks Table */}
      <div className="bg-gray-800 rounded-lg p-6">
        <h2 className="text-2xl font-bold mb-4">Recent Attacks</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="text-left py-3 px-4">Type</th>
                <th className="text-left py-3 px-4">Victim</th>
                <th className="text-left py-3 px-4">Transaction</th>
                <th className="text-left py-3 px-4">Est. Loss</th>
                <th className="text-left py-3 px-4">Time</th>
              </tr>
            </thead>
            <tbody>
              {attacks.length === 0 ? (
                <tr>
                  <td colSpan="5" className="text-center py-8 text-gray-400">
                    No attacks detected yet. Monitoring...
                  </td>
                </tr>
              ) : (
                attacks.map((attack) => (
                  <tr key={attack.id} className="border-b border-gray-700 hover:bg-gray-750">
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded text-xs font-semibold ${
                        attack.type === 'SANDWICH' 
                          ? 'bg-red-900 text-red-200' 
                          : 'bg-yellow-900 text-yellow-200'
                      }`}>
                        {attack.type}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-sm">
                      {attack.victim.substring(0, 10)}...
                    </td>
                    <td className="py-3 px-4">
                      <a
                        href={`https://etherscan.io/tx/${attack.victimTx}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-400 hover:text-blue-300 font-mono text-sm"
                      >
                        {attack.victimTx.substring(0, 16)}...
                      </a>
                    </td>
                    <td className="py-3 px-4">
                      ${attack.estimatedLoss}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-400">
                      {formatTime(attack.timestamp)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Status Indicator */}
      <div className="mt-8 flex items-center justify-center">
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
          <span className="text-gray-400">Monitoring Ethereum Mainnet</span>
        </div>
      </div>
    </div>
  );
}

// Stat Card Component
function StatCard({ title, value, subtitle, color }) {
  const colors = {
    blue: 'from-blue-600 to-blue-800',
    green: 'from-green-600 to-green-800',
    red: 'from-red-600 to-red-800',
    yellow: 'from-yellow-600 to-yellow-800'
  };

  return (
    <div className={`bg-gradient-to-br ${colors[color]} rounded-lg p-6 shadow-lg`}>
      <h3 className="text-sm font-medium text-gray-200 mb-2">{title}</h3>
      <p className="text-3xl font-bold mb-1">{value}</p>
      <p className="text-xs text-gray-300">{subtitle}</p>
    </div>
  );
}

// Format timestamp
function formatTime(timestamp) {
  const now = Date.now();
  const diff = now - timestamp;
  const seconds = Math.floor(diff / 1000);
  
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  return `${Math.floor(seconds / 3600)}h ago`;
}