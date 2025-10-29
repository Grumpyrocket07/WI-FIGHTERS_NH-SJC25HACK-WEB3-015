require('dotenv').config();
const express = require('express');
const cors = require('cors');
const MEVDetector = require('./detector');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// Initialize detector
const detector = new MEVDetector(process.env.ALCHEMY_API_KEY);
detector.startMonitoring();

// API Routes
app.get('/api/stats', (req, res) => {
  res.json(detector.getStats());
});

app.get('/api/attacks', (req, res) => {
  const limit = parseInt(req.query.limit) || 20;
  res.json(detector.getRecentAttacks(limit));
});

// NEW: Simulation endpoint
app.post('/api/simulate', (req, res) => {
  const { amount, tokenAddress, gasPrice } = req.body;
  const simulation = detector.simulateTransaction({ amount, tokenAddress, gasPrice });
  res.json(simulation);
});

app.get('/health', (req, res) => {
  res.json({ status: 'OK', monitoring: detector.isMonitoring });
});

app.listen(PORT, () => {
  console.log(`🚀 MEV Detection API running on http://localhost:${PORT}`);
  console.log(`✅ Enhanced detection with realistic loss calculation`);
  console.log(`🔍 Simulation mode enabled`);
});