import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'sonner';
import { Phone, Clock, CheckCircle, XCircle, RefreshCw, Loader2, DollarSign, Copy, AlertCircle } from 'lucide-react';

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
      const interval = setInterval(loadNumbers, 3000); // More aggressive polling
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
        // Force reload
        setTimeout(() => loadNumbers(), 1000);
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
  
  const copyCode = (code) => {
    navigator.clipboard.writeText(code);
    toast.success('Código copiado!');
  };
  
  const getTimeRemaining = (expiresAt) => {
    if (!expiresAt) return null;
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
      <div className="flex items-center justify-center h-64" data-testid="loading">
        <div className="text-center">
          <Loader2 className="animate-spin text-cyan-400 mx-auto mb-4" size={48} />
          <p className="text-zinc-400">Carregando números...</p>
        </div>
      </div>
    );
  }
  
  return (
    <div data-testid="my-numbers-page" className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold mb-2" style={{fontFamily: 'Montserrat'}}>Meus Números</h1>
        <p className="text-zinc-400">Histórico completo de números comprados nas últimas 24 horas</p>
      </div>
      
      {numbers.length === 0 ? (
        <div className="card-glass text-center py-16" data-testid="empty-state">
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
            const allCodes = num.sms_codes || [];
            const hasActivePending = num.status === 'pending';
            const hasAnyCode = allCodes.length > 0;
            const canReactivate = (num.status === 'completed' || num.status === 'expired') && !hasActivePending;
            
            // Check if any reactivation is pending
            const hasReactivationPending = num.reactivations?.some(r => r.status === 'pending');
            
            return (
              <div
                key={num.id}
                className={`card-glass p-6 transition-all ${
                  hasActivePending || hasReactivationPending ? 'border-2 border-yellow-500/30 animate-pulse-glow' : ''
                }`}
                data-testid={`number-card-${num.id}`}
              >
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Phone className="text-cyan-400" size={20} />
                      <span className="text-2xl font-mono font-bold text-white">{num.phone_number}</span>
                    </div>
                    <p className="text-sm text-zinc-500">
                      {num.service} • {num.platform}
                    </p>
                    <p className="text-xs text-zinc-600 mt-1">
                      ID: {num.id.slice(0, 8)}
                    </p>
                  </div>
                  
                  <div className="text-right">
                    {num.status === 'completed' && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-green-500/10 text-green-500">
                        <CheckCircle size={14} />
                        Concluído
                      </span>
                    )}
                    {hasActivePending && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-yellow-500/10 text-yellow-500">
                        <Clock size={14} />
                        Aguardando
                      </span>
                    )}
                    {num.status === 'expired' && !hasActivePending && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-red-500/10 text-red-500">
                        <XCircle size={14} />
                        Expirado
                      </span>
                    )}
                  </div>
                </div>
                
                {/* SMS Codes Section */}
                <div className="space-y-3 mb-4">
                  {hasAnyCode ? (
                    allCodes.map((code, idx) => (
                      <div key={idx} className="terminal-style p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-xs text-cyan-400 mb-1">CÓDIGO SMS {idx + 1}</p>
                            <p className="text-3xl font-bold font-mono text-green-400">{code}</p>
                          </div>
                          <button
                            onClick={() => copyCode(code)}
                            className="p-2 bg-cyan-500/10 hover:bg-cyan-500/20 rounded transition-all"
                            data-testid={`copy-code-${idx}`}
                          >
                            <Copy className="text-cyan-400" size={20} />
                          </button>
                        </div>
                      </div>
                    ))
                  ) : hasActivePending ? (
                    <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-yellow-500">Aguardando SMS...</span>
                        <span className="text-lg font-mono font-bold text-yellow-400">
                          {getTimeRemaining(num.expires_at)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-zinc-500">
                        <Clock className="animate-spin" size={12} />
                        Verificando a cada 5 segundos
                      </div>
                    </div>
                  ) : (
                    <div className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-4 text-center">
                      <AlertCircle className="mx-auto mb-2 text-zinc-600" size={32} />
                      <p className="text-sm text-zinc-500">Nenhum código recebido</p>
                    </div>
                  )}
                  
                  {/* Show reactivation codes */}
                  {num.reactivations?.map((react, idx) => (
                    <div key={idx}>
                      {react.sms_codes?.map((code, codeIdx) => (
                        <div key={codeIdx} className="terminal-style p-4 border-purple-500/20">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-xs text-purple-400 mb-1">CÓDIGO REATIVAÇÃO {allCodes.length + idx + codeIdx + 1}</p>
                              <p className="text-3xl font-bold font-mono text-green-400">{code}</p>
                            </div>
                            <button
                              onClick={() => copyCode(code)}
                              className="p-2 bg-purple-500/10 hover:bg-purple-500/20 rounded transition-all"
                            >
                              <Copy className="text-purple-400" size={20} />
                            </button>
                          </div>
                        </div>
                      ))}
                      
                      {react.status === 'pending' && (
                        <div className="bg-purple-500/10 border border-purple-500/20 rounded-lg p-4">
                          <div className="flex items-center gap-2 text-sm text-purple-400">
                            <Clock className="animate-spin" size={16} />
                            Aguardando código de reativação...
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                
                {/* Actions */}
                <div className="flex gap-3 pt-4 border-t border-zinc-800">
                  {canReactivate && !hasReactivationPending && (
                    <button
                      onClick={() => handleReactivate(num.id)}
                      disabled={reactivating === num.id}
                      className="flex-1 py-3 bg-purple-500/10 border border-purple-500/30 text-purple-400 hover:bg-purple-500/20 rounded-lg font-semibold transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                      data-testid={`reactivate-${num.id}`}
                    >
                      {reactivating === num.id ? (
                        <Loader2 className="animate-spin" size={20} />
                      ) : (
                        <RefreshCw size={20} />
                      )}
                      Solicitar Novo Código (50%)
                    </button>
                  )}
                  
                  {hasActivePending && (
                    <button
                      onClick={() => handleRefund(num.id)}
                      disabled={refunding === num.id}
                      className="flex-1 py-3 bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 rounded-lg font-semibold transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                      data-testid={`refund-${num.id}`}
                    >
                      {refunding === num.id ? (
                        <Loader2 className="animate-spin" size={20} />
                      ) : (
                        <DollarSign size={20} />
                      )}
                      Estornar Agora
                    </button>
                  )}
                </div>
                
                {/* Timestamp */}
                <div className="mt-4 pt-4 border-t border-zinc-800">
                  <p className="text-xs text-zinc-600">
                    Criado: {new Date(num.created_at).toLocaleString('pt-BR')}
                  </p>
                  {num.completed_at && (
                    <p className="text-xs text-green-600 mt-1">
                      Concluído: {new Date(num.completed_at).toLocaleString('pt-BR')}
                    </p>
                  )}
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
