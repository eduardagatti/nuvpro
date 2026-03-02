import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'sonner';
import { Phone, Clock, CheckCircle, XCircle, RefreshCw, Loader2 } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const MyNumbers = () => {
  const { user } = useAuth();
  const [numbers, setNumbers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reactivating, setReactivating] = useState(null);
  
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {numbers.map((num) => {
            const isPending = num.status === 'pending';
            const isCompleted = num.status === 'completed';
            const isExpired = num.status === 'expired';
            const canReactivate = isExpired || isCompleted;
            
            return (
              <div
                key={num.id}
                className={`card-glass p-6 transition-all ${
                  isPending ? 'border-2 border-yellow-500/30 animate-pulse-glow' : ''
                }`}
                data-testid={`number-${num.id}`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Phone className="text-cyan-400" size={20} />
                      <span className="text-2xl font-mono font-bold text-white">{num.phone_number}</span>
                    </div>
                    <p className="text-sm text-zinc-500">
                      {num.service} • {num.platform}
                      {num.is_reactivation && <span className="ml-2 text-purple-400">(Reativação)</span>}
                    </p>
                  </div>
                  
                  <div className="text-right">
                    {isCompleted && (
                      <div className="flex items-center gap-1 text-green-500 text-sm mb-1">
                        <CheckCircle size={16} />
                        Concluído
                      </div>
                    )}
                    {isPending && (
                      <div className="flex items-center gap-1 text-yellow-500 text-sm mb-1">
                        <Clock size={16} />
                        Aguardando
                      </div>
                    )}
                    {isExpired && (
                      <div className="flex items-center gap-1 text-red-500 text-sm mb-1">
                        <XCircle size={16} />
                        Expirado
                      </div>
                    )}
                    <p className="text-xs text-zinc-600">
                      R$ {num.cost.toFixed(2)}
                    </p>
                  </div>
                </div>
                
                {num.sms_code && (
                  <div className="terminal-style p-4 mb-4 text-center">
                    <p className="text-xs text-cyan-400 mb-1">CÓDIGO SMS</p>
                    <p className="text-3xl font-bold font-mono text-green-400">{num.sms_code}</p>
                  </div>
                )}
                
                {isPending && (
                  <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-3 mb-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-yellow-500">Tempo restante:</span>
                      <span className="text-lg font-mono font-bold text-yellow-400">
                        {getTimeRemaining(num.expires_at)}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500 mt-2">Estorno automático em 15 minutos</p>
                  </div>
                )}
                
                {canReactivate && (
                  <button
                    onClick={() => handleReactivate(num.id)}
                    disabled={reactivating === num.id}
                    className="w-full py-3 bg-purple-500/10 border border-purple-500/30 text-purple-400 hover:bg-purple-500/20 rounded-lg font-semibold transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    data-testid={`reactivate-${num.id}`}
                  >
                    {reactivating === num.id ? (
                      <>
                        <Loader2 className="animate-spin" size={20} />
                        Reativando...
                      </>
                    ) : (
                      <>
                        <RefreshCw size={20} />
                        Solicitar Novo SMS (50% OFF)
                      </>
                    )}
                  </button>
                )}
                
                <div className="mt-4 pt-4 border-t border-zinc-800">
                  <p className="text-xs text-zinc-600">
                    Criado: {new Date(num.created_at).toLocaleString('pt-BR')}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyNumbers;