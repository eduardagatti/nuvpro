import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, ShoppingCart, Calendar, Wallet, Settings, MessageCircle } from 'lucide-react';

const Sidebar = () => {
  const location = useLocation();
  
  const menuItems = [
    { path: '/', icon: Home, label: 'Início' },
    { path: '/buy', icon: ShoppingCart, label: 'Compra' },
    { path: '/rent', icon: Calendar, label: 'Aluguel' },
    { path: '/wallet', icon: Wallet, label: 'Carteira' },
    { path: '/admin', icon: Settings, label: 'Admin' },
    { path: '/support', icon: MessageCircle, label: 'Suporte' },
  ];
  
  return (
    <aside 
      data-testid="sidebar"
      className="fixed left-0 top-0 h-full w-64 glass-effect border-r border-white/5 z-50"
    >
      <div className="p-6">
        <h1 className="text-3xl font-bold text-cyan-400 text-glow mb-2" style={{fontFamily: 'Montserrat'}}>NUV PRO</h1>
        <p className="text-xs text-zinc-500 uppercase tracking-widest">Números Virtuais</p>
      </div>
      
      <nav className="mt-8 px-4">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          
          return (
            <Link
              key={item.path}
              to={item.path}
              data-testid={`nav-${item.label.toLowerCase()}`}
              className={`
                flex items-center gap-3 px-4 py-3 mb-2 rounded-md transition-all
                ${
                  isActive
                    ? 'bg-cyan-500/10 text-cyan-400 border-l-2 border-cyan-500'
                    : 'text-zinc-400 hover:text-white hover:bg-white/5'
                }
              `}
            >
              <Icon size={20} strokeWidth={1.5} />
              <span className="font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>
      
      <div className="absolute bottom-6 left-6 right-6">
        <div className="card-glass p-4">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_10px_#22c55e]" data-testid="status-online"></div>
            <span className="text-xs text-zinc-400">Sistema Online</span>
          </div>
          <p className="text-xs text-zinc-600 mt-2">v1.0.0 • 2026</p>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;