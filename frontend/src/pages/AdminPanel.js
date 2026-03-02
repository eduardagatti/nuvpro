import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Settings, Users, TrendingUp, Database, AlertTriangle } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AdminPanel = () => {
  const [stats, setStats] = useState({
    total_users: 0,
    total_activations: 0,
    total_revenue: 0
  });
  const [settings, setSettings] = useState({
    profit_margin: 0.20,
    low_balance_threshold: 100
  });
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  
  useEffect(() => {
    loadAdminData();
  }, []);
  
  const loadAdminData = async () => {
    try {
      const [statsRes, settingsRes, usersRes, logsRes] = await Promise.all([
        axios.get(`${API}/admin/stats`),
        axios.get(`${API}/admin/settings`),
        axios.get(`${API}/admin/users`),
        axios.get(`${API}/admin/logs`)
      ]);
      
      setStats(statsRes.data);
      setSettings(settingsRes.data);
      setUsers(usersRes.data);
      setLogs(logsRes.data);
    } catch (error) {
      console.error('Error loading admin data:', error);
    }
  };
  
  const handleUpdateSettings = async () => {
    try {
      await axios.post(`${API}/admin/settings`, settings);
      toast.success('Configurações atualizadas com sucesso!');
    } catch (error) {
      toast.error('Erro ao atualizar configurações');
    }
  };
  
  return (
    <div data-testid="admin-panel" className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-2" style={{fontFamily: 'Montserrat'}}>Painel Admin</h1>
          <p className="text-zinc-400">Gestão completa do sistema NUV PRO</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-red-500/10 border border-red-500/20 rounded-lg">
          <AlertTriangle className="text-red-500" size={20} />
          <span className="text-sm text-red-500 font-semibold">Admin Access</span>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="stat-card" data-testid="admin-users-stat">
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-zinc-500 uppercase tracking-wider">Usuários</span>
              <Users className="text-cyan-400" size={24} strokeWidth={1.5} />
            </div>
            <p className="text-3xl font-bold text-white mb-1">{stats.total_users}</p>
            <p className="text-xs text-zinc-500">Cadastrados</p>
          </div>
        </div>
        
        <div className="stat-card" data-testid="admin-activations-stat">
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-zinc-500 uppercase tracking-wider">Ativações</span>
              <Database className="text-cyan-400" size={24} strokeWidth={1.5} />
            </div>
            <p className="text-3xl font-bold text-white mb-1">{stats.total_activations}</p>
            <p className="text-xs text-zinc-500">Total processadas</p>
          </div>
        </div>
        
        <div className="stat-card" data-testid="admin-revenue-stat">
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-zinc-500 uppercase tracking-wider">Receita</span>
              <TrendingUp className="text-cyan-400" size={24} strokeWidth={1.5} />
            </div>
            <p className="text-3xl font-bold text-white mb-1">R$ {stats.total_revenue.toFixed(2)}</p>
            <p className="text-xs text-green-500">Lucro líquido</p>
          </div>
        </div>
      </div>
      
      <div className="card-glass" data-testid="admin-settings">
        <h2 className="text-2xl font-semibold mb-6 flex items-center gap-2">
          <Settings className="text-cyan-400" size={24} />
          Configurações do Sistema
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm text-zinc-400 mb-2">Margem de Lucro (%)</label>
            <input
              type="number"
              data-testid="profit-margin-input"
              value={settings.profit_margin * 100}
              onChange={(e) => setSettings({...settings, profit_margin: parseFloat(e.target.value) / 100})}
              className="w-full px-4 py-3 bg-black/50 border border-zinc-800 rounded-lg text-white focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 outline-none transition-all"
            />
            <p className="text-xs text-zinc-600 mt-2">Percentual adicionado sobre o custo do provedor</p>
          </div>
          
          <div>
            <label className="block text-sm text-zinc-400 mb-2">Limite de Alerta (R$)</label>
            <input
              type="number"
              data-testid="threshold-input"
              value={settings.low_balance_threshold}
              onChange={(e) => setSettings({...settings, low_balance_threshold: parseFloat(e.target.value)})}
              className="w-full px-4 py-3 bg-black/50 border border-zinc-800 rounded-lg text-white focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 outline-none transition-all"
            />
            <p className="text-xs text-zinc-600 mt-2">Alerta quando saldo do provedor estiver baixo</p>
          </div>
        </div>
        
        <button
          data-testid="save-settings-button"
          onClick={handleUpdateSettings}
          className="neon-button mt-6"
        >
          Salvar Configurações
        </button>
      </div>
      
      <div className="card-glass" data-testid="admin-logs">
        <h2 className="text-2xl font-semibold mb-6">Logs Recentes</h2>
        
        {logs.length === 0 ? (
          <div className="text-center py-12">
            <Database className="mx-auto mb-4 text-zinc-600" size={48} strokeWidth={1.5} />
            <p className="text-zinc-400">Nenhum log ainda</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {logs.map((log) => (
              <div key={log.id} className="flex items-start gap-3 p-3 bg-black/30 rounded-lg border border-zinc-800/50 text-sm">
                <div className="flex-1">
                  <p className="font-mono text-cyan-400">{log.phone_number}</p>
                  <p className="text-zinc-500 mt-1">{log.service} • {log.platform} • {log.status}</p>
                </div>
                <span className="text-xs text-zinc-600">{new Date(log.created_at).toLocaleString('pt-BR')}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPanel;