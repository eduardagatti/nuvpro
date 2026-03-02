import React, { useState } from 'react';
import { MessageCircle, Send, HelpCircle, Clock, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

const Support = () => {
  const [message, setMessage] = useState('');
  const [chatOpen, setChatOpen] = useState(false);
  
  const faqs = [
    {
      question: 'Quanto tempo dura um número virtual?',
      answer: 'Números comprados duram 20 minutos para receber o SMS. Se não receber, o valor é estornado automaticamente. Números alugados duram pelo período contratado.'
    },
    {
      question: 'O que acontece se o SMS não chegar?',
      answer: 'Se o SMS não for recebido em 20 minutos, o sistema automaticamente devolve o valor para sua carteira. Não é necessário solicitar reembolso.'
    },
    {
      question: 'Quais serviços são suportados?',
      answer: 'Atualmente suportamos Telegram, WhatsApp e outros serviços populares. Cada número é verificado para compatibilidade antes da compra.'
    },
    {
      question: 'Como funciona o aluguel mensal?',
      answer: 'No aluguel, você recebe um número dedicado que fica ativo pelo período contratado com renovação automática. Ideal para empresas.'
    },
    {
      question: 'Os números funcionam internacionalmente?',
      answer: 'Sim! Oferecemos números de diversos países. Você pode escolher o país de origem na hora da compra.'
    }
  ];
  
  const handleSendMessage = () => {
    if (!message.trim()) {
      toast.error('Digite uma mensagem');
      return;
    }
    
    toast.success('Mensagem enviada!', {
      description: 'Nossa equipe responderá em breve'
    });
    setMessage('');
  };
  
  return (
    <div data-testid="support-page" className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold mb-2" style={{fontFamily: 'Montserrat'}}>Suporte</h1>
        <p className="text-zinc-400">Estamos aqui para ajudar você</p>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card-glass text-center" data-testid="support-card-response">
          <Clock className="mx-auto mb-4 text-cyan-400" size={48} strokeWidth={1.5} />
          <h3 className="text-xl font-semibold mb-2">Resposta Rápida</h3>
          <p className="text-zinc-400 text-sm">Tempo médio de resposta: 2 horas</p>
        </div>
        
        <div className="card-glass text-center" data-testid="support-card-availability">
          <CheckCircle className="mx-auto mb-4 text-cyan-400" size={48} strokeWidth={1.5} />
          <h3 className="text-xl font-semibold mb-2">Disponível 24/7</h3>
          <p className="text-zinc-400 text-sm">Suporte via chat e Telegram</p>
        </div>
        
        <div className="card-glass text-center" data-testid="support-card-telegram">
          <MessageCircle className="mx-auto mb-4 text-cyan-400" size={48} strokeWidth={1.5} />
          <h3 className="text-xl font-semibold mb-2">Chat no Telegram</h3>
          <p className="text-zinc-400 text-sm">@nuvpro_support</p>
        </div>
      </div>
      
      <div className="card-glass" data-testid="faq-section">
        <h2 className="text-2xl font-semibold mb-6 flex items-center gap-2">
          <HelpCircle className="text-cyan-400" size={24} />
          Perguntas Frequentes
        </h2>
        
        <div className="space-y-4">
          {faqs.map((faq, idx) => (
            <details key={idx} className="group" data-testid={`faq-item-${idx}`}>
              <summary className="flex items-center justify-between p-4 bg-black/30 rounded-lg border border-zinc-800 cursor-pointer hover:border-cyan-500/30 transition-colors">
                <span className="font-semibold text-white">{faq.question}</span>
                <HelpCircle className="text-cyan-400 group-open:rotate-180 transition-transform" size={20} />
              </summary>
              <div className="mt-2 p-4 bg-black/20 rounded-lg border border-zinc-900">
                <p className="text-zinc-400 text-sm leading-relaxed">{faq.answer}</p>
              </div>
            </details>
          ))}
        </div>
      </div>
      
      <div className="card-glass" data-testid="contact-form">
        <h2 className="text-2xl font-semibold mb-6 flex items-center gap-2">
          <MessageCircle className="text-cyan-400" size={24} />
          Enviar Mensagem
        </h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-zinc-400 mb-2">Sua Mensagem</label>
            <textarea
              data-testid="message-textarea"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Descreva sua dúvida ou problema..."
              rows={6}
              className="w-full px-4 py-3 bg-black/50 border border-zinc-800 rounded-lg text-white focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 outline-none transition-all resize-none"
            />
          </div>
          
          <button
            data-testid="send-message-button"
            onClick={handleSendMessage}
            className="neon-button flex items-center gap-2"
          >
            <Send size={20} />
            Enviar Mensagem
          </button>
        </div>
      </div>
      
      <div className="fixed bottom-6 right-6 z-50">
        <button
          data-testid="floating-chat-button"
          onClick={() => setChatOpen(!chatOpen)}
          className="neon-button w-14 h-14 rounded-full flex items-center justify-center shadow-2xl animate-pulse-glow"
        >
          <MessageCircle size={24} />
        </button>
      </div>
    </div>
  );
};

export default Support;