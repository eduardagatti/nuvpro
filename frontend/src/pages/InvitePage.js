import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Send, Zap, Shield, TrendingUp } from 'lucide-react';

const InvitePage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const referralCode = searchParams.get('ref');
  
  const handleSignup = () => {
    localStorage.setItem('referral_code', referralCode);
    navigate('/login');
  };
  
  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center p-6" data-testid="invite-page">
      <div className="max-w-4xl w-full">
        {/* Hero */}
        <div className="text-center mb-12">
          <h1 className="text-6xl font-bold text-cyan-400 text-glow mb-4" style={{fontFamily: 'Montserrat'}}>
            NUV PRO
          </h1>
          <p className="text-2xl text-white mb-2">Números Virtuais para Telegram & WhatsApp</p>
          <p className="text-lg text-zinc-400">Verificação instantânea com estorno automático</p>
        </div>
        
        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="card-glass p-6 text-center card-hover-effect">
            <Zap className="text-cyan-400 mx-auto mb-4" size={48} strokeWidth={1.5} />
            <h3 className="text-xl font-bold mb-2">Ultra Rápido</h3>
            <p className="text-zinc-400 text-sm">Receba SMS em até 15 minutos</p>
          </div>
          
          <div className="card-glass p-6 text-center card-hover-effect">
            <Shield className="text-cyan-400 mx-auto mb-4" size={48} strokeWidth={1.5} />
            <h3 className="text-xl font-bold mb-2">100% Seguro</h3>
            <p className="text-zinc-400 text-sm">Estorno automático garantido</p>
          </div>
          
          <div className="card-glass p-6 text-center card-hover-effect">
            <TrendingUp className="text-cyan-400 mx-auto mb-4" size={48} strokeWidth={1.5} />
            <h3 className="text-xl font-bold mb-2">Preços Baixos</h3>
            <p className="text-zinc-400 text-sm">A partir de R$ 2,50 por número</p>
          </div>
        </div>
        
        {/* CTA */}
        <div className="card-glass p-8 text-center border-2 border-cyan-500/30 glow-cyan">
          <h2 className="text-3xl font-bold mb-4">Comece Agora com R$ 50 de Bônus!</h2>
          <p className="text-zinc-400 mb-8">Cadastre-se e receba saldo inicial para testar</p>
          
          <button
            onClick={handleSignup}
            className="neon-button text-lg px-12 py-4 inline-flex items-center gap-3"
            data-testid="telegram-signup-button"
          >
            <Send size={24} />
            Entrar com Email
          </button>
          
          {referralCode && (
            <div className="mt-6 p-4 bg-purple-500/10 border border-purple-500/20 rounded-lg">
              <p className="text-sm text-purple-400">
                🎉 Você foi convidado! Cadastre-se agora e ajude seu amigo a ganhar comissões.
              </p>
            </div>
          )}
        </div>
        
        {/* Footer */}
        <div className="text-center mt-12">
          <p className="text-xs text-zinc-600">v2.0.0 • 2026 • NUV PRO - Números Virtuais Profissionais</p>
        </div>
      </div>
    </div>
  );
};

export default InvitePage;