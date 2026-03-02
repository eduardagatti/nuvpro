import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Wallet as WalletIcon, Plus, History, QrCode, Loader2 } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Wallet = () => {
  const [balance, setBalance] = useState(0);
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [qrCode, setQrCode] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const userId = 'demo-user-123';
  
  useEffect(() => {
    loadBalance();
  }, []);
  
  const loadBalance = async () => {
    try {
      // Ensure demo user exists first
      await axios.get(`${API}/auth/demo-user`);
      
      // Small delay to ensure DB write completes
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const response = await axios.get(`${API}/wallet/balance/${userId}`);
      setBalance(response.data.balance);
    } catch (error) {
      console.error('Error loading balance:', error);
    }
  };
  
  const handleAddBalance = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      toast.error('Digite um valor válido');
      return;
    }
    
    setLoading(true);
    try {
      const response = await axios.post(`${API}/wallet/add`, {
        amount: parseFloat(amount),
        user_id: userId
      });
      
      setQrCode(response.data.qr_code);
      toast.success('QR Code PIX gerado com sucesso!', {
        description: 'Escaneie para completar o pagamento'
      });
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao gerar QR Code');
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <div data-testid="wallet-page" className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold mb-2" style={{fontFamily: 'Montserrat'}}>Carteira</h1>
        <p className="text-zinc-400">Gerencie seu saldo e adicione créditos via PIX</p>
      </div>
      
      <div className="card-glass border-2 border-cyan-500/20 glow-cyan" data-testid="balance-card">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-zinc-500 uppercase tracking-wider mb-2">Saldo Atual</p>
            <p className="text-5xl font-bold text-white" style={{fontFamily: 'Montserrat'}}>R$ {balance.toFixed(2)}</p>
            <p className="text-sm text-cyan-400 mt-2">Disponível para compras</p>
          </div>
          <WalletIcon className="text-cyan-400" size={64} strokeWidth={1.5} />
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-glass" data-testid="add-balance-section">
          <h2 className="text-2xl font-semibold mb-6 flex items-center gap-2">
            <Plus className="text-cyan-400" size={24} />
            Adicionar Saldo
          </h2>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-zinc-400 mb-2">Valor (R$)</label>
              <input
                type="number"
                data-testid="amount-input"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="100.00"
                className="w-full px-4 py-3 bg-black/50 border border-zinc-800 rounded-lg text-white focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 outline-none transition-all"
              />
            </div>
            
            <button
              data-testid="generate-qr-button"
              onClick={handleAddBalance}
              disabled={loading}
              className="neon-button w-full flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  Gerando...
                </>
              ) : (
                <>
                  <QrCode size={20} />
                  Gerar QR Code PIX
                </>
              )}
            </button>
            
            <div className="bg-yellow-500/5 border border-yellow-500/20 rounded-lg p-4">
              <p className="text-xs text-yellow-500 leading-relaxed">
                ⚠️ O saldo será creditado automaticamente após a confirmação do pagamento PIX
              </p>
            </div>
          </div>
        </div>
        
        {qrCode && (
          <div className="card-glass animate-pulse-glow" data-testid="qr-code-display">
            <h2 className="text-2xl font-semibold mb-6 flex items-center gap-2">
              <QrCode className="text-cyan-400" size={24} />
              QR Code PIX
            </h2>
            
            <div className="terminal-style p-6 rounded-lg">
              <img
                src={`data:image/png;base64,${qrCode}`}
                alt="QR Code PIX"
                className="w-full max-w-xs mx-auto"
              />
              <p className="text-center text-xs text-cyan-400 mt-4 font-mono">Escaneie para pagar</p>
              <p className="text-center text-xs text-zinc-500 mt-2">Expira em 30 minutos</p>
            </div>
            
            <div className="mt-4 p-4 bg-green-500/5 border border-green-500/20 rounded-lg">
              <p className="text-xs text-green-500 text-center">
                ✅ Aguardando confirmação do pagamento...
              </p>
            </div>
          </div>
        )}
      </div>
      
      <div className="card-glass" data-testid="transaction-history">
        <h2 className="text-2xl font-semibold mb-6 flex items-center gap-2">
          <History className="text-cyan-400" size={24} />
          Histórico de Transações
        </h2>
        
        {transactions.length === 0 ? (
          <div className="text-center py-12">
            <History className="mx-auto mb-4 text-zinc-600" size={48} strokeWidth={1.5} />
            <p className="text-zinc-400">Nenhuma transação ainda</p>
            <p className="text-sm text-zinc-600 mt-2">Seu histórico aparecerá aqui</p>
          </div>
        ) : (
          <div className="space-y-3">
            {transactions.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between p-4 bg-black/30 rounded-lg border border-zinc-800/50">
                <div>
                  <p className="font-semibold text-white">{tx.type}</p>
                  <p className="text-sm text-zinc-500">{tx.date}</p>
                </div>
                <div className="text-right">
                  <p className={`text-lg font-bold ${tx.amount > 0 ? 'text-green-500' : 'text-red-500'}`}>
                    {tx.amount > 0 ? '+' : ''}R$ {Math.abs(tx.amount).toFixed(2)}
                  </p>
                  <span className="text-xs text-zinc-500">{tx.status}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Wallet;