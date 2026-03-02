import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { DollarSign, Activity, Clock, TrendingUp } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    balance: 0,
    activeActivations: 0,
    totalActivations: 0,
    successRate: 0
  });
  const [recentActivations, setRecentActivations] = useState([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    if (user) {
      loadDashboardData();
      const interval = setInterval(loadDashboardData, 10000);
      return () => clearInterval(interval);
    }
  }, [user]);
  
  const loadDashboardData = async () => {
    try {
      const [balanceRes, activationsRes] = await Promise.all([
        axios.get(`${API}/wallet/balance/${user.id}`),
        axios.get(`${API}/activations/user/${user.id}`)
      ]);
      
      const activations = activationsRes.data;
      const activeCount = activations.filter(a => a.status === 'pending').length;
      const completedCount = activations.filter(a => a.status === 'completed').length;
      
      setStats({
        balance: balanceRes.data.balance,
        activeActivations: activeCount,
        totalActivations: activations.length,
        successRate: activations.length > 0 ? (completedCount / activations.length * 100).toFixed(0) : 0
      });
      
      setRecentActivations(activations.slice(0, 5));
      setLoading(false);
    } catch (error) {
      console.error('Error loading dashboard:', error);
      setLoading(false);
    }
  };
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-cyan-400">Carregando...</div>
      </div>
    );
  }
  
  return (
    <div data-testid="dashboard" className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold mb-2" style={{fontFamily: 'Montserrat'}}>Dashboard</h1>
        <p className="text-zinc-400">Visão geral do sistema de números virtuais</p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="stat-card" data-testid="balance-card">
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-zinc-500 uppercase tracking-wider">Saldo</span>
              <DollarSign className="text-cyan-400" size={24} strokeWidth={1.5} />
            </div>
            <p className="text-3xl font-bold text-white mb-1">R$ {stats.balance.toFixed(2)}</p>
            <p className="text-xs text-green-500">Disponível para uso</p>
          </div>
        </div>
        
        <div className="stat-card" data-testid="active-card">
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-zinc-500 uppercase tracking-wider">Ativas</span>
              <Activity className="text-cyan-400" size={24} strokeWidth={1.5} />
            </div>
            <p className="text-3xl font-bold text-white mb-1">{stats.activeActivations}</p>
            <p className="text-xs text-yellow-500">Aguardando SMS</p>
          </div>
        </div>
        
        <div className="stat-card" data-testid="total-card">
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-zinc-500 uppercase tracking-wider">Total</span>
              <Clock className="text-cyan-400" size={24} strokeWidth={1.5} />
            </div>
            <p className="text-3xl font-bold text-white mb-1">{stats.totalActivations}</p>
            <p className="text-xs text-zinc-500">Ativações criadas</p>
          </div>
        </div>
        
        <div className="stat-card" data-testid="success-rate-card">
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-zinc-500 uppercase tracking-wider">Taxa de Sucesso</span>
              <TrendingUp className="text-cyan-400" size={24} strokeWidth={1.5} />
            </div>
            <p className="text-3xl font-bold text-white mb-1">{stats.successRate}%</p>
            <p className="text-xs text-green-500">Códigos recebidos</p>
          </div>
        </div>
      </div>
      
      <div className="card-glass" data-testid="recent-activations">
        <h2 className="text-2xl font-semibold mb-6" style={{fontFamily: 'Montserrat'}}>Ativações Recentes</h2>
        
        {recentActivations.length === 0 ? (
          <div className="text-center py-12">
            <Activity className="mx-auto mb-4 text-zinc-600" size={48} strokeWidth={1.5} />
            <p className="text-zinc-400">Nenhuma ativação ainda</p>
            <p className="text-sm text-zinc-600 mt-2">Adicione saldo e compre seu primeiro número</p>
          </div>
        ) : (
          <div className="space-y-3">
            {recentActivations.map((activation) => (
              <div key={activation.id} className="flex items-center justify-between p-4 bg-black/30 rounded-lg border border-zinc-800/50 hover:border-cyan-500/30 transition-colors">
                <div className="flex-1">
                  <p className="font-mono text-cyan-400">{activation.phone_number}</p>
                  <p className="text-sm text-zinc-500 mt-1">{activation.service} • {activation.platform}</p>
                </div>
                <div className="text-right">
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                    activation.status === 'completed' ? 'bg-green-500/10 text-green-500' :
                    activation.status === 'pending' ? 'bg-yellow-500/10 text-yellow-500' :
                    'bg-red-500/10 text-red-500'
                  }`}>
                    {activation.status === 'completed' ? 'Concluído' :
                     activation.status === 'pending' ? 'Aguardando' : 'Expirado'}
                  </span>
                  {activation.sms_code && (
                    <p className="text-lg font-bold text-white mt-2 font-mono">{activation.sms_code}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;