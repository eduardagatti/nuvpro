import React, { useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Smartphone, Loader2, CheckCircle, Clock, Copy } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const BuyNumbers = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [selectedService, setSelectedService] = useState('telegram');
  const [selectedCountry, setSelectedCountry] = useState(0);
  const [purchaseResult, setPurchaseResult] = useState(null);
  const [pollingStatus, setPollingStatus] = useState(null);
  
  const services = [
    { id: 'telegram', name: 'Telegram', icon: '📱', color: 'cyan' },
    { id: 'whatsapp', name: 'WhatsApp', icon: '💬', color: 'green' },
    { id: 'both', name: 'Ambos', icon: '🔄', color: 'purple' }
  ];
  
  const countries = [
    { id: 0, name: 'Rússia', flag: '🇷🇺', code: '+7' },
    { id: 1, name: 'Ucrânia', flag: '🇺🇦', code: '+380' },
    { id: 22, name: 'Índia', flag: '🇮🇳', code: '+91' },
    { id: 6, name: 'Indonésia', flag: '🇮🇩', code: '+62' },
  ];
  
  const handleBuy = async () => {
    setLoading(true);
    setPurchaseResult(null);
    try {
      const response = await axios.post(`${API}/numbers/buy?user_id=${user.id}`, {
        service: selectedService,
        country: selectedCountry,
        platform: selectedService
      });
      
      if (response.data.success) {
        const result = response.data;
        setPurchaseResult(result);
        setPollingStatus('waiting');
        
        toast.success('Número adquirido com sucesso!', {
          description: `Número: ${result.phone_number}`
        });
        
        // Start polling for SMS code
        startPolling(result.activation_id);
      } else {
        toast.error(response.data.error || 'Erro ao comprar número');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao processar compra');
    } finally {
      setLoading(false);
    }
  };
  
  const startPolling = async (activationId) => {
    const maxAttempts = 180; // 15 minutes
    let attempts = 0;
    
    const pollInterval = setInterval(async () => {
      try {
        const response = await axios.get(`${API}/activations/${activationId}`);
        const activation = response.data;
        
        if (activation.status === 'completed' && activation.sms_codes && activation.sms_codes.length > 0) {
          setPollingStatus('completed');
          setPurchaseResult(prev => ({ ...prev, sms_code: activation.sms_codes[0] }));
          clearInterval(pollInterval);
          toast.success('Código SMS recebido!', {
            description: `Código: ${activation.sms_codes[0]}`
          });
        } else if (activation.status === 'expired') {
          setPollingStatus('expired');
          clearInterval(pollInterval);
          toast.error('Número expirou', {
            description: 'Saldo estornado automaticamente'
          });
        }
        
        attempts++;
        if (attempts >= maxAttempts) {
          clearInterval(pollInterval);
          setPollingStatus('timeout');
        }
      } catch (error) {
        console.error('Polling error:', error);
      }
    }, 5000);
  };
  
  const handleRefund = async () => {
    if (!purchaseResult) return;
    
    try {
      await axios.post(`${API}/activations/${purchaseResult.activation_id}/refund`);
      toast.success('Estorno realizado com sucesso!');
      setPurchaseResult(null);
      setPollingStatus(null);
    } catch (error) {
      toast.error('Erro ao processar estorno');
    }
  };
  
  const copyCode = () => {
    if (purchaseResult?.sms_code) {
      navigator.clipboard.writeText(purchaseResult.sms_code);
      toast.success('Código copiado!');
    }
  };
  
  return (
    <div data-testid="buy-numbers-page" className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold mb-2" style={{fontFamily: 'Montserrat'}}>Comprar Número</h1>
        <p className="text-zinc-400">Selecione o serviço e país para adquirir seu número virtual</p>
      </div>
      
      {purchaseResult ? (
        <div className="card-glass border-2 border-cyan-500/30 glow-cyan" data-testid="purchase-result">
          <div className="text-center mb-6">
            <CheckCircle className="mx-auto mb-4 text-green-500" size={64} strokeWidth={1.5} />
            <h2 className="text-3xl font-bold mb-2">Número Adquirido!</h2>
            <p className="text-zinc-400">Aguardando recebimento do código SMS</p>
          </div>
          
          <div className="terminal-style p-6 mb-6">
            <div className="mb-4">
              <p className="text-xs text-cyan-400 mb-1">NÚMERO</p>
              <p className="text-3xl font-bold font-mono text-white">{purchaseResult.phone_number}</p>
            </div>
            
            {purchaseResult.sms_code ? (
              <div className="mt-4 pt-4 border-t border-cyan-500/20">
                <p className="text-xs text-green-400 mb-1">CÓDIGO SMS RECEBIDO</p>
                <div className="flex items-center justify-between">
                  <p className="text-4xl font-bold font-mono text-green-400">{purchaseResult.sms_code}</p>
                  <button
                    onClick={copyCode}
                    className="neon-button py-2 px-4"
                    data-testid="copy-code-button"
                  >
                    <Copy size={20} />
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 pt-4 border-t border-cyan-500/20">
                <div className="flex items-center justify-center gap-3 text-yellow-400">
                  <Clock className="animate-spin" size={20} />
                  <span className="text-sm">Aguardando SMS... (até 15 minutos)</span>
                </div>
              </div>
            )}
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => navigate('/my-numbers')}
              className="py-3 bg-cyan-500 text-black font-semibold rounded-lg hover:bg-cyan-400 transition-all"
              data-testid="view-my-numbers-button"
            >
              Ver Meus Números
            </button>
            
            {pollingStatus !== 'completed' && (
              <button
                onClick={handleRefund}
                className="py-3 bg-red-500/10 border border-red-500/30 text-red-400 font-semibold rounded-lg hover:bg-red-500/20 transition-all"
                data-testid="refund-button"
              >
                Estornar Agora
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="card-glass" data-testid="service-selection">
            <h2 className="text-xl font-semibold mb-4 text-cyan-400">Selecione o Serviço</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {services.map((service) => (
                <button
                  key={service.id}
                  data-testid={`service-${service.id}`}
                  onClick={() => setSelectedService(service.id)}
                  className={`
                    p-6 rounded-xl border-2 transition-all card-hover-effect
                    ${
                      selectedService === service.id
                        ? 'border-cyan-500 bg-cyan-500/10 glow-cyan'
                        : 'border-zinc-800 hover:border-zinc-700 bg-black/30'
                    }
                  `}
                >
                  <div className="text-4xl mb-3">{service.icon}</div>
                  <h3 className="text-lg font-semibold text-white">{service.name}</h3>
                  <p className="text-sm text-zinc-500 mt-1">Verificação por SMS</p>
                </button>
              ))}
            </div>
          </div>
          
          <div className="card-glass" data-testid="country-selection">
            <h2 className="text-xl font-semibold mb-4 text-cyan-400">Selecione o País</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {countries.map((country) => (
                <button
                  key={country.id}
                  data-testid={`country-${country.id}`}
                  onClick={() => setSelectedCountry(country.id)}
                  className={`
                    p-4 rounded-lg border transition-all
                    ${
                      selectedCountry === country.id
                        ? 'border-cyan-500 bg-cyan-500/10'
                        : 'border-zinc-800 hover:border-zinc-700 bg-black/30'
                    }
                  `}
                >
                  <div className="text-3xl mb-2">{country.flag}</div>
                  <h3 className="font-medium text-white">{country.name}</h3>
                  <p className="text-sm text-zinc-500 mt-1">{country.code}</p>
                </button>
              ))}
            </div>
          </div>
          
          <div className="card-glass bg-gradient-to-br from-cyan-500/5 to-purple-500/5 border-cyan-500/20">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-2xl font-bold text-white mb-2">Pronto para comprar?</h3>
                <p className="text-zinc-400">Custo estimado: R$ 2.50 - R$ 5.00</p>
                <p className="text-xs text-zinc-600 mt-1">Reembolso automático se SMS não for recebido em 15 minutos</p>
              </div>
              <button
                data-testid="buy-button"
                onClick={handleBuy}
                disabled={loading}
                className="neon-button flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" size={20} />
                    Processando...
                  </>
                ) : (
                  <>
                    <Smartphone size={20} />
                    Comprar Agora
                  </>
                )}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default BuyNumbers;