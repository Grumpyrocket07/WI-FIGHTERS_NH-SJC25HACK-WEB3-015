import { ethers } from 'ethers';

export class MEVDetector {
  constructor(alchemyApiKey) {
    this.provider = new ethers.WebSocketProvider(
      `wss://eth-mainnet.g.alchemy.com/v2/${alchemyApiKey}`
    );
    this.detectedAttacks = [];
    this.pendingTxs = [];
    this.isMonitoring = false;
  }

  async startMonitoring() {
    if (this.isMonitoring) return;
    
    this.isMonitoring = true;
    
    this.provider.on('pending', async (txHash) => {
      try {
        const tx = await this.provider.getTransaction(txHash);
        if (tx && tx.to) {
          this.analyzeTx(tx);
        }
      } catch (err) {}
    });
  }

  analyzeTx(tx) {
    const txData = {
      hash: tx.hash,
      from: tx.from,
      to: tx.to,
      gasPrice: tx.gasPrice ? tx.gasPrice.toString() : '0',
      value: tx.value ? tx.value.toString() : '0',
      timestamp: Date.now(),
    };

    this.pendingTxs.push(txData);
    if (this.pendingTxs.length > 100) this.pendingTxs.shift();

    this.detectSandwich();
    this.detectFrontrun();
  }

  detectSandwich() {
    if (this.pendingTxs.length < 3) return;
    const recent = this.pendingTxs.slice(-10);

    for (let i = 0; i < recent.length - 2; i++) {
      const tx1 = recent[i];
      const tx2 = recent[i + 1];
      const tx3 = recent[i + 2];

      if (tx1.to === tx2.to && tx2.to === tx3.to) {
        const gas1 = BigInt(tx1.gasPrice);
        const gas2 = BigInt(tx2.gasPrice);
        const gas3 = BigInt(tx3.gasPrice);

        if (gas1 > gas2 * BigInt(15) / BigInt(10) && 
            gas3 > gas2 * BigInt(15) / BigInt(10)) {
          
          const attack = {
            id: `sandwich-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            type: 'SANDWICH',
            victim: tx2.from,
            victimTx: tx2.hash,
            estimatedLoss: '0.00',
            timestamp: Date.now(),
          };

          if (!this.isDuplicate(attack)) {
            this.detectedAttacks.push(attack);
            if (this.detectedAttacks.length > 100) this.detectedAttacks.shift();
          }
        }
      }
    }
  }

  detectFrontrun() {
    if (this.pendingTxs.length < 2) return;
    const recent = this.pendingTxs.slice(-5);

    for (let i = 0; i < recent.length - 1; i++) {
      const tx1 = recent[i];
      const tx2 = recent[i + 1];

      if (tx1.to === tx2.to && tx1.from !== tx2.from) {
        const gas1 = BigInt(tx1.gasPrice);
        const gas2 = BigInt(tx2.gasPrice);

        if (gas2 > gas1 * BigInt(12) / BigInt(10)) {
          const attack = {
            id: `frontrun-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            type: 'FRONTRUN',
            victim: tx1.from,
            victimTx: tx1.hash,
            estimatedLoss: '0.00',
            timestamp: Date.now(),
          };

          if (!this.isDuplicate(attack)) {
            this.detectedAttacks.push(attack);
            if (this.detectedAttacks.length > 100) this.detectedAttacks.shift();
          }
        }
      }
    }
  }

  isDuplicate(attack) {
    return this.detectedAttacks.some(
      a => a.victimTx === attack.victimTx && a.type === attack.type
    );
  }

  getAttacks() {
    return this.detectedAttacks;
  }

  getRecentAttacks(limit = 20) {
    return this.detectedAttacks.slice(-limit).reverse();
  }

  getStats() {
    const now = Date.now();
    const last24h = this.detectedAttacks.filter(
      a => now - a.timestamp < 24 * 60 * 60 * 1000
    );
    const lastHour = this.detectedAttacks.filter(
      a => now - a.timestamp < 60 * 60 * 1000
    );

    return {
      totalAttacks: this.detectedAttacks.length,
      last24h: last24h.length,
      lastHour: lastHour.length,
      sandwiches: last24h.filter(a => a.type === 'SANDWICH').length,
      frontruns: last24h.filter(a => a.type === 'FRONTRUN').length,
      isMonitoring: this.isMonitoring
    };
  }
}