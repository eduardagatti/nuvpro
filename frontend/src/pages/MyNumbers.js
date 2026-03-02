import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'sonner';
import { Phone, Clock, CheckCircle, XCircle, RefreshCw, Loader2, DollarSign } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const MyNumbers = () => {
  const { user } = useAuth();
  const [numbers, setNumbers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reactivating, setReactivating] = useState(null);
  const [refunding, setRefunding] = useState(null);
  
  useEffect(() => {
    if (user) {
      loadNumbers();
      const interval = setInterval(loadNumbers, 5000);
      return () => clearInterval(interval);
    }
  }, [user]);
  
  const loadNumbers = async () => {
    try {
      const response = await axios.get(`${API}/activations/user/${user.id}?hours=24`);
      setNumbers(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error loading numbers:', error);
      setLoading(false);
    }
  };
  
  const handleReactivate = async (activationId) => {
    setReactivating(activationId);
    try {
      const response = await axios.post(`${API}/numbers/reactivate/${activationId}`);
      if (response.data.success) {
        toast.success('Número reativado com sucesso!', {
          description: `Custo: R$ ${response.data.cost.toFixed(2)}`
        });
        loadNumbers();
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao reativar número');
    } finally {
      setReactivating(null);
    }
  };
  
  const handleRefund = async (activationId) => {
    setRefunding(activationId);
    try {
      await axios.post(`${API}/activations/${activationId}/refund`);
      toast.success('Estorno realizado com sucesso!');
      loadNumbers();
    } catch (error) {
      toast.error('Erro ao processar estorno');
    } finally {
      setRefunding(null);
    }
  };
  
  const getTimeRemaining = (expiresAt) => {
    const now = new Date();
    const expiry = new Date(expiresAt);
    const diff = expiry - now;
    
    if (diff <= 0) return 'Expirado';
    
    const minutes = Math.floor(diff / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-cyan-400" size={48} />
      </div>
    );
  }
  
  return (
    <div data-testid="my-numbers-page" className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold mb-2" style={{fontFamily: 'Montserrat'}}>Meus Números</h1>
        <p className="text-zinc-400">Histórico de números comprados nas últimas 24 horas</p>
      </div>
      
      {numbers.length === 0 ? (
        <div className="card-glass text-center py-16">
          <Phone className="mx-auto mb-4 text-zinc-600" size={64} strokeWidth={1.5} />
          <h2 className="text-xl font-semibold mb-2">Nenhum número ainda</h2>
          <p className="text-zinc-500 mb-6">Comece comprando seu primeiro número virtual</p>
          <a href="/buy" className="neon-button inline-flex items-center gap-2">
            <Phone size={20} />
            Comprar Número
          </a>
        </div>
      ) : (
        <div className="card-glass overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-zinc-800">
                <th className="text-left py-4 px-4 text-sm font-semibold text-zinc-400 uppercase tracking-wider">ID</th>
                <th className="text-left py-4 px-4 text-sm font-semibold text-zinc-400 uppercase tracking-wider">Número</th>
                <th className="text-left py-4 px-4 text-sm font-semibold text-zinc-400 uppercase tracking-wider">Código</th>
                <th className="text-left py-4 px-4 text-sm font-semibold text-zinc-400 uppercase tracking-wider">Serviço</th>
                <th className="text-left py-4 px-4 text-sm font-semibold text-zinc-400 uppercase tracking-wider">Status</th>
                <th className="text-left py-4 px-4 text-sm font-semibold text-zinc-400 uppercase tracking-wider">Ações</th>
              </tr>
            </thead>
            <tbody>
              {numbers.map((num) => {
                const isPending = num.status === 'pending';
                const isCompleted = num.status === 'completed';
                const isExpired = num.status === 'expired';
                
                return (
                  <tr key={num.id} className="border-b border-zinc-800/50 hover:bg-white/5 transition-colors">
                    <td className="py-4 px-4">
                      <span className="font-mono text-xs text-zinc-500">{num.id.slice(0, 8)}</span>
                    </td>
                    <td className="py-4 px-4">
                      <div>
                        <span className="font-mono font-bold text-cyan-400">{num.phone_number}</span>
                        {num.is_reactivation && (
                          <span className="ml-2 text-xs text-purple-400">(Reativação)</span>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      {num.sms_code ? (
                        <span className="font-mono text-xl font-bold text-green-400">{num.sms_code}</span>
                      ) : isPending ? (
                        <div className="flex items-center gap-2 text-yellow-400">
                          <Clock className="animate-spin" size={16} />
                          <span className="text-sm">{getTimeRemaining(num.expires_at)}</span>
                        </div>
                      ) : (
                        <span className="text-zinc-600">—</span>
                      )}
                    </td>
                    <td className="py-4 px-4">
                      <span className="text-white">{num.service}</span>
                      <span className="text-zinc-600 text-sm"> • {num.platform}</span>
                    </td>
                    <td className="py-4 px-4">
                      {isCompleted && (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-green-500/10 text-green-500">
                          <CheckCircle size={14} />
                          Concluído
                        </span>
                      )}
                      {isPending && (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-yellow-500/10 text-yellow-500">
                          <Clock size={14} />
                          Aguardando
                        </span>
                      )}
                      {isExpired && (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-red-500/10 text-red-500">
                          <XCircle size={14} />
                          Expirado
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex gap-2">
                        {(isExpired || isCompleted) && (
                          <button
                            onClick={() => handleReactivate(num.id)}
                            disabled={reactivating === num.id}
                            className="px-3 py-1.5 bg-purple-500/10 border border-purple-500/30 text-purple-400 hover:bg-purple-500/20 rounded text-xs font-semibold transition-all flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
                            data-testid={`reactivate-${num.id}`}
                          >
                            {reactivating === num.id ? (
                              <Loader2 className="animate-spin" size={14} />
                            ) : (
                              <RefreshCw size={14} />
                            )}
                            50% OFF
                          </button>
                        )}
                        
                        {isPending && (
                          <button
                            onClick={() => handleRefund(num.id)}
                            disabled={refunding === num.id}
                            className="px-3 py-1.5 bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 rounded text-xs font-semibold transition-all flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
                            data-testid={`refund-${num.id}`}
                          >
                            {refunding === num.id ? (
                              <Loader2 className="animate-spin" size={14} />
                            ) : (
                              <DollarSign size={14} />
                            )}
                            Estornar
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      
      <div className="card-glass bg-yellow-500/5 border-yellow-500/20">
        <div className="flex gap-4">
          <Clock className="text-yellow-500 flex-shrink-0" size={24} />
          <div>
            <h3 className="text-lg font-semibold text-white mb-2">Como funciona?</h3>
            <ul className="text-zinc-400 text-sm space-y-1">
              <li>• Aguarde até 15 minutos para receber o código SMS</li>
              <li>• Se não receber, clique em "Estornar" para devolução imediata</li>
              <li>• Use "50% OFF" para solicitar novo código no mesmo número</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MyNumbers;
