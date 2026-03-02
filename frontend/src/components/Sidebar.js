import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Home, ShoppingCart, List, Wallet, Users, Settings, MessageCircle, LogOut, User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const Sidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, isAdmin } = useAuth();
  
  const menuItems = [
    { path: '/', icon: Home, label: 'Início' },
    { path: '/buy', icon: ShoppingCart, label: 'Compra' },
    { path: '/my-numbers', icon: List, label: 'Meus Números' },
    { path: '/affiliates', icon: Users, label: 'Afiliados' },
    { path: '/wallet', icon: Wallet, label: 'Carteira' },
    { path: '/support', icon: MessageCircle, label: 'Suporte' },
  ];
  
  if (isAdmin()) {
    menuItems.splice(5, 0, { path: '/admin', icon: Settings, label: 'Admin' });
  }
  
  const handleLogout = () => {
    logout();
    navigate('/login');
  };
  
  return (
    <aside 
      data-testid="sidebar"
      className="fixed left-0 top-0 h-full w-64 glass-effect border-r border-white/5 z-50 flex flex-col"
    >
      <div className="p-6">
        <h1 className="text-3xl font-bold text-cyan-400 text-glow mb-2" style={{fontFamily: 'Montserrat'}}>NUV PRO</h1>
        <p className="text-xs text-zinc-500 uppercase tracking-widest">Números Virtuais</p>
      </div>
      
      <nav className="mt-4 px-4 flex-1">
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
      
      {/* User Info */}
      <div className="p-4 border-t border-zinc-800">
        <div className="card-glass p-4 mb-3">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-cyan-500/20 flex items-center justify-center">
              <User className="text-cyan-400" size={20} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
              <p className="text-xs text-zinc-500 truncate">{user?.email}</p>
            </div>
          </div>
          {isAdmin() && (
            <div className="flex items-center gap-2 px-2 py-1 bg-red-500/10 border border-red-500/20 rounded text-xs text-red-500 font-semibold">
              <Settings size={12} />
              ADMIN
            </div>
          )}
        </div>
        
        <button
          onClick={handleLogout}
          data-testid="logout-button"
          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-md transition-all text-sm"
        >
          <LogOut size={16} />
          Sair
        </button>
      </div>
      
      <div className="p-4 border-t border-zinc-800">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_10px_#22c55e]" data-testid="status-online"></div>
          <span className="text-xs text-zinc-400">Sistema Online</span>
        </div>
        <p className="text-xs text-zinc-600 mt-2">v2.0.0 • 2026</p>
      </div>
    </aside>
  );
};

export default Sidebar;