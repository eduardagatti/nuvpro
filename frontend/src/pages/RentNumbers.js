import React, { useState } from 'react';
import { Calendar, Check } from 'lucide-react';
import { toast } from 'sonner';

const RentNumbers = () => {
  const [selectedPlan, setSelectedPlan] = useState('monthly');
  
  const plans = [
    {
      id: 'monthly',
      name: 'Mensal',
      price: 'R$ 45,00',
      duration: '30 dias',
      features: ['1 número dedicado', 'Renovação automática', 'SMS ilimitados', 'Suporte prioritário']
    },
    {
      id: 'quarterly',
      name: 'Trimestral',
      price: 'R$ 120,00',
      duration: '90 dias',
      savings: '10% de desconto',
      features: ['1 número dedicado', 'Renovação automática', 'SMS ilimitados', 'Suporte premium', 'Garantia de estabilidade']
    },
    {
      id: 'annual',
      name: 'Anual',
      price: 'R$ 450,00',
      duration: '12 meses',
      savings: '20% de desconto',
      features: ['1 número dedicado', 'Renovação automática', 'SMS ilimitados', 'Suporte 24/7', 'API access', 'Número VIP']
    }
  ];
  
  const handleRent = (planId) => {
    toast.info('Funcionalidade de aluguel em desenvolvimento');
  };
  
  return (
    <div data-testid="rent-numbers-page" className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold mb-2" style={{fontFamily: 'Montserrat'}}>Aluguel de Números</h1>
        <p className="text-zinc-400">Mantenha um número dedicado por meses com renovação recorrente</p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((plan) => (
          <div
            key={plan.id}
            data-testid={`plan-${plan.id}`}
            className={`
              card-glass p-6 transition-all cursor-pointer card-hover-effect relative
              ${
                selectedPlan === plan.id
                  ? 'border-2 border-cyan-500 glow-cyan'
                  : 'border border-zinc-800 hover:border-zinc-700'
              }
            `}
            onClick={() => setSelectedPlan(plan.id)}
          >
            {plan.savings && (
              <div className="absolute top-4 right-4 bg-green-500/20 text-green-500 text-xs font-bold px-3 py-1 rounded-full">
                {plan.savings}
              </div>
            )}
            
            <div className="mb-6">
              <h3 className="text-2xl font-bold text-white mb-2">{plan.name}</h3>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-bold text-cyan-400">{plan.price}</span>
                <span className="text-zinc-500">/{plan.duration}</span>
              </div>
            </div>
            
            <ul className="space-y-3 mb-6">
              {plan.features.map((feature, idx) => (
                <li key={idx} className="flex items-start gap-2 text-sm text-zinc-300">
                  <Check size={16} className="text-cyan-400 mt-0.5 flex-shrink-0" strokeWidth={2.5} />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
            
            <button
              data-testid={`rent-button-${plan.id}`}
              onClick={() => handleRent(plan.id)}
              className={`
                w-full py-3 rounded-lg font-semibold transition-all
                ${
                  selectedPlan === plan.id
                    ? 'bg-cyan-500 text-black hover:bg-cyan-400'
                    : 'bg-zinc-800 text-white hover:bg-zinc-700'
                }
              `}
            >
              Alugar Agora
            </button>
          </div>
        ))}
      </div>
      
      <div className="card-glass border-yellow-500/20 bg-yellow-500/5">
        <div className="flex gap-4">
          <Calendar className="text-yellow-500 flex-shrink-0" size={24} />
          <div>
            <h3 className="text-lg font-semibold text-white mb-2">Como funciona o aluguel?</h3>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Ao alugar um número, ele fica dedicado exclusivamente para você pelo período contratado. 
              A renovação é automática e você pode cancelar a qualquer momento. 
              Ideal para empresas que precisam de números permanentes para automação.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RentNumbers;