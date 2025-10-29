'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function Hub() {
  const router = useRouter();
  const [walletAddress, setWalletAddress] = useState('');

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

  const cards = [
    {
      icon: '📊',
      title: 'Dashboard',
      desc: 'Overview with graphs and metrics',
      features: ['Total losses tracked', 'Attack frequency charts', 'Risk analytics', 'Live statistics'],
      color: 'from-blue-500 to-cyan-500',
      link: '/dashboard'
    },
    {
      icon: '🔍',
      title: 'Detection',
      desc: 'Real-time attack monitoring',
      features: ['Live attack feed', 'Actual loss amounts', 'Victim addresses', 'Gas overpay data'],
      color: 'from-purple-500 to-pink-500',
      link: '/detection'
    },
    {
      icon: '🧪',
      title: 'Simulator',
      desc: 'Test transactions before submitting',
      features: ['Risk score calculation', '3 scenario analysis', 'Slippage prediction', 'Protection comparison'],
      color: 'from-orange-500 to-red-500',
      link: '/simulator'
    },
    {
      icon: '🔒',
      title: 'Protected Swaps',
      desc: 'Batch swaps with MEV protection',
      features: ['30-second batching', 'Track your savings', 'Execute safely', 'Zero MEV risk'],
      color: 'from-green-500 to-emerald-500',
      link: '/swap'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <nav className="bg-white/5 backdrop-blur-lg border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <h1 className="text-2xl font-bold text-white">🛡️ MEV Shield</h1>
            <div className="flex items-center gap-4">
              <div className="text-sm text-gray-300 font-mono bg-white/5 px-4 py-2 rounded-lg">
                {walletAddress.substring(0, 6)}...{walletAddress.substring(38)}
              </div>
              <button 
                onClick={disconnect}
                className="text-red-400 hover:text-red-300 text-sm px-4 py-2 rounded-lg hover:bg-red-500/10"
              >
                Disconnect
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-12">
          <h2 className="text-5xl font-bold text-white mb-4">Choose Your Tool</h2>
          <p className="text-xl text-gray-300">Monitor, analyze, simulate, or protect</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {cards.map((card, idx) => (
            <Link key={idx} href={card.link}>
              <div className="bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-white/10 hover:border-white/30 transition-all group cursor-pointer">
                <div className="flex items-start gap-4 mb-4">
                  <div className="text-5xl">{card.icon}</div>
                  <div className="flex-1">
                    <h3 className="text-2xl font-bold text-white mb-2">{card.title}</h3>
                    <p className="text-gray-300">{card.desc}</p>
                  </div>
                </div>

                <div className="bg-black/20 rounded-lg p-4 mb-4">
                  <ul className="space-y-2">
                    {card.features.map((feature, i) => (
                      <li key={i} className="text-sm text-gray-300 flex items-center gap-2">
                        <span className="text-green-400">✓</span>
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>

                <button className={`w-full bg-gradient-to-r ${card.color} text-white font-semibold py-3 rounded-xl transform group-hover:scale-105 transition-all`}>
                  Open {card.title} →
                </button>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}