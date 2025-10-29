import React, { useState, useEffect } from 'react';
import StatsCard from './components/StatsCard';
import AttacksTable from './components/AttacksTable';
import './App.css';

const API_URL = 'http://localhost:3001/api';

function App() {
  const [stats, setStats] = useState(null);
  const [attacks, setAttacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isMonitoring, setIsMonitoring] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, attacksRes] = await Promise.all([
          fetch(`${API_URL}/stats`),
          fetch(`${API_URL}/attacks?limit=10`)
        ]);

        const statsData = await statsRes.json();
        const attacksData = await attacksRes.json();

        setStats(statsData);
        setAttacks(attacksData);
        setIsMonitoring(statsData.isMonitoring);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching data:', error);
        setLoading(false);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 5000);

    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="loading">
        <h2>Loading MEV Shield...</h2>
      </div>
    );
  }

  return (
    <div className="App">
      {/* Header */}
      <header>
        <h1>🛡️ MEV Shield</h1>
        <p className="subtitle">Real-time MEV Attack Detection & Prevention</p>
        <div className="status">
          <div className={`status-dot ${isMonitoring ? 'active' : ''}`}></div>
          <span>{isMonitoring ? 'Monitoring Ethereum Mainnet' : 'Offline'}</span>
        </div>
      </header>

      {/* Stats Cards */}
      <div className="stats-grid">
        <StatsCard
          title="Total Detected"
          value={stats?.totalAttacks || 0}
          subtitle="All time"
          color="blue"
        />
        <StatsCard
          title="Last Hour"
          value={stats?.lastHour || 0}
          subtitle="Recent activity"
          color="green"
        />
        <StatsCard
          title="Sandwich Attacks"
          value={stats?.sandwiches || 0}
          subtitle="Last 24h"
          color="red"
        />
        <StatsCard
          title="Front-runs"
          value={stats?.frontruns || 0}
          subtitle="Last 24h"
          color="yellow"
        />
      </div>

      {/* Attacks Table */}
      <AttacksTable attacks={attacks} />

      {/* Contract Info */}
      <div className="contract-info">
        <h2>📋 Smart Contract</h2>
        <div className="info-grid">
          <div className="info-item">
            <span className="info-label">Network:</span>
            <span className="info-value success">Sepolia Testnet</span>
          </div>
          <div className="info-item">
            <span className="info-label">Address:</span>
            <span className="info-value mono">0xe3FB0D4D7D05De1B6Db1B4D2124C1763C72F5D81</span>
          </div>
          <div className="info-item">
            <span className="info-label">Security Score:</span>
            <span className="info-value warning">71.25/100 (SecureDApp Audit)</span>
          </div>
          <div className="info-item">
            <span className="info-label">Features:</span>
            <span className="info-value">Batch Swaps, Emergency Withdraw, Pausable</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;