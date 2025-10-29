import React from 'react';
import './AttacksTable.css';

function AttacksTable({ attacks }) {
  const formatTime = (timestamp) => {
    const diff = Date.now() - timestamp;
    const seconds = Math.floor(diff / 1000);
    
    if (seconds < 60) return `${seconds}s ago`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    return `${Math.floor(seconds / 86400)}d ago`;
  };

  return (
    <div className="attacks-section">
      <h2>Recent Attacks</h2>
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Type</th>
              <th>Victim</th>
              <th>Transaction</th>
              <th>Time</th>
            </tr>
          </thead>
          <tbody>
            {attacks.length === 0 ? (
              <tr>
                <td colSpan="4" className="no-data">
                  No attacks detected yet. Monitoring...
                </td>
              </tr>
            ) : (
              attacks.map((attack) => (
                <tr key={attack.id}>
                  <td>
                    <span className={`attack-badge ${attack.type.toLowerCase()}`}>
                      {attack.type}
                    </span>
                  </td>
                  <td className="mono">
                    {attack.victim.substring(0, 10)}...
                    {attack.victim.substring(attack.victim.length - 8)}
                  </td>
                  <td>
                    <a
                      href={`https://etherscan.io/tx/${attack.victimTx}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="tx-link mono"
                    >
                      {attack.victimTx.substring(0, 20)}...
                    </a>
                  </td>
                  <td className="time-ago">{formatTime(attack.timestamp)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default AttacksTable;