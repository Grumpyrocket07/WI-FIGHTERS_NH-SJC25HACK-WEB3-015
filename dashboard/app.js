const API_URL = 'http://localhost:3001/api';

// Update stats
async function updateStats() {
    try {
        const response = await fetch(`${API_URL}/stats`);
        const stats = await response.json();

        document.getElementById('total-attacks').textContent = stats.totalAttacks;
        document.getElementById('last-hour').textContent = stats.lastHour;
        document.getElementById('sandwiches').textContent = stats.sandwiches;
        document.getElementById('frontruns').textContent = stats.frontruns;

        // Update status
        const statusDot = document.getElementById('status-dot');
        const statusText = document.getElementById('status-text');
        if (stats.isMonitoring) {
            statusDot.classList.add('active');
            statusText.textContent = 'Monitoring Ethereum Mainnet';
        }
    } catch (error) {
        console.error('Error fetching stats:', error);
    }
}

// Update attacks table
async function updateAttacks() {
    try {
        const response = await fetch(`${API_URL}/attacks?limit=10`);
        const attacks = await response.json();

        const tbody = document.getElementById('attacks-table');
        
        if (attacks.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="no-data">No attacks detected yet...</td></tr>';
            return;
        }

        tbody.innerHTML = attacks.map(attack => `
            <tr>
                <td>
                    <span class="attack-badge ${attack.type.toLowerCase()}">
                        ${attack.type}
                    </span>
                </td>
                <td class="mono">${attack.victim.substring(0, 10)}...${attack.victim.substring(attack.victim.length - 8)}</td>
                <td>
                    <a href="https://etherscan.io/tx/${attack.victimTx}" 
                       target="_blank" 
                       class="tx-link mono">
                        ${attack.victimTx.substring(0, 20)}...
                    </a>
                </td>
                <td class="time-ago">${formatTime(attack.timestamp)}</td>
            </tr>
        `).join('');
    } catch (error) {
        console.error('Error fetching attacks:', error);
    }
}

// Format timestamp
function formatTime(timestamp) {
    const diff = Date.now() - timestamp;
    const seconds = Math.floor(diff / 1000);
    
    if (seconds < 60) return `${seconds}s ago`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    return `${Math.floor(seconds / 86400)}d ago`;
}

// Initialize
updateStats();
updateAttacks();

// Update every 5 seconds
setInterval(updateStats, 5000);
setInterval(updateAttacks, 5000);