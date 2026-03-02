import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'sonner';
import { Users, Link as LinkIcon, DollarSign, TrendingUp, Copy, ExternalLink } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;
const BASE_URL = window.location.origin;

const Affiliates = () => {
  const { user } = useAuth();
  const [affiliate, setAffiliate] = useState(null);
  const [referrals, setReferrals] = useState([]);
  
  useEffect(() => {
    if (user) {
      loadAffiliateData();
    }
  }, [user]);
  
  const loadAffiliateData = async () => {
    try {
      const [affiliateRes, referralsRes] = await Promise.all([
        axios.get(`${API}/affiliates/${user.id}`),
        axios.get(`${API}/affiliates/${user.id}/referrals`)
      ]);
      setAffiliate(affiliateRes.data);
      setReferrals(referralsRes.data);
    } catch (error) {
      console.error('Error loading affiliate data:', error);
    }
  };
  
  const referralLink = affiliate ? `${BASE_URL}/invite?ref=${affiliate.referral_code}` : '';
  
  const copyLink = () => {
    navigator.clipboard.writeText(referralLink);
    toast.success('Link copiado!', {
      description: 'Compartilhe com seus contatos'
    });
  };
  
  return (
    <div data-testid="affiliates-page" className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold mb-2" style={{fontFamily: 'Montserrat'}}>Programa de Afiliados</h1>
        <p className="text-zinc-400">Ganhe 10% de comissão em cada nova compra de seus indicados</p>
      </div>
      
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="stat-card" data-testid="total-referrals">
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-zinc-500 uppercase tracking-wider">Indicados</span>
              <Users className="text-cyan-400" size={24} strokeWidth={1.5} />
            </div>
            <p className="text-3xl font-bold text-white mb-1">{affiliate?.total_referrals || 0}</p>
            <p className="text-xs text-zinc-500">Usuários cadastrados</p>
          </div>
        </div>
        
        <div className="stat-card" data-testid="total-commission">
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-zinc-500 uppercase tracking-wider">Lucro Acumulado</span>
              <TrendingUp className="text-cyan-400" size={24} strokeWidth={1.5} />
            </div>
            <p className="text-3xl font-bold text-white mb-1">R$ {(affiliate?.total_commission || 0).toFixed(2)}</p>
            <p className="text-xs text-green-500">Todas as comissões</p>
          </div>
        </div>
        
        <div className="stat-card" data-testid="pending-commission">
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-zinc-500 uppercase tracking-wider">Saldo de Comissões</span>
              <DollarSign className="text-cyan-400" size={24} strokeWidth={1.5} />
            </div>
            <p className="text-3xl font-bold text-white mb-1">R$ {(affiliate?.pending_commission || 0).toFixed(2)}</p>
            <p className="text-xs text-cyan-400">Disponível na carteira</p>
          </div>
        </div>
      </div>
      
      {/* Referral Link */}
      <div className="card-glass">
        <h2 className="text-2xl font-semibold mb-6 flex items-center gap-2">
          <LinkIcon className="text-cyan-400" size={24} />
          Seu Link Único
        </h2>
        
        <div className="space-y-4">
          <div className="flex gap-3">
            <input
              type="text"
              value={referralLink}
              readOnly
              className="flex-1 px-4 py-3 bg-black/50 border border-zinc-800 rounded-lg text-white font-mono text-sm"
              data-testid="referral-link-input"
            />
            <button
              onClick={copyLink}
              className="neon-button flex items-center gap-2 px-6"
              data-testid="copy-link-button"
            >
              <Copy size={20} />
              Copiar
            </button>
          </div>
          
          <a
            href={referralLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-cyan-400 hover:text-cyan-300 transition-colors text-sm"
          >
            <ExternalLink size={16} />
            Visualizar página de convite
          </a>
        </div>
        
        <div className="mt-6 p-4 bg-cyan-500/5 border border-cyan-500/20 rounded-lg">
          <h3 className="text-sm font-semibold text-cyan-400 mb-2">Como funciona?</h3>
          <ul className="text-sm text-zinc-400 space-y-2">
            <li>• Compartilhe seu link com amigos e contatos</li>
            <li>• Ganhe <strong className="text-white">10% de comissão</strong> em cada <strong className="text-white">nova compra</strong> do seu indicado</li>
            <li>• A comissão é creditada assim que o SMS for entregue com sucesso</li>
            <li>• <strong className="text-yellow-500">Importante:</strong> Reativações não geram comissão</li>
          </ul>
        </div>
      </div>
      
      {/* Referrals List */}
      <div className="card-glass">
        <h2 className="text-2xl font-semibold mb-6">Seus Indicados</h2>
        
        {referrals.length === 0 ? (
          <div className="text-center py-12">
            <Users className="mx-auto mb-4 text-zinc-600" size={48} strokeWidth={1.5} />
            <p className="text-zinc-400">Nenhum indicado ainda</p>
            <p className="text-sm text-zinc-600 mt-2">Comece compartilhando seu link!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {referrals.map((ref) => (
              <div key={ref.id} className="flex items-center justify-between p-4 bg-black/30 rounded-lg border border-zinc-800/50">
                <div>
                  <p className="font-semibold text-white">{ref.referred_user?.name}</p>
                  <p className="text-sm text-zinc-500">{ref.referred_user?.email}</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-green-500">R$ {ref.commission_earned.toFixed(2)}</p>
                  <p className="text-xs text-zinc-600">Comissões ganhas</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Affiliates;