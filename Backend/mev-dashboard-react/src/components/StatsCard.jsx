import React from 'react';
import './StatsCard.css';

function StatsCard({ title, value, subtitle, color }) {
  return (
    <div className={`stat-card ${color}`}>
      <h3>{title}</h3>
      <p className="stat-value">{value}</p>
      <span className="stat-label">{subtitle}</span>
    </div>
  );
}

export default StatsCard;