import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'sonner';
import { LogIn, UserPlus, Loader2, Shield } from 'lucide-react';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const Login = () => {
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      let result;
      if (isLogin) {
        result = await login(formData.email, formData.password);
      } else {
        const referralCode = localStorage.getItem('referral_code');
        if (referralCode) {
          const response = await axios.post(`${BACKEND_URL}/api/auth/register-with-referral?referral_code=${referralCode}`, formData);
          const { token, user } = response.data;
          localStorage.setItem('token', token);
          localStorage.setItem('userId', user.id);
          localStorage.removeItem('referral_code');
          result = { success: true };
          window.location.reload();
        } else {
          result = await register(formData.name, formData.email, formData.password);
        }
      }

      if (result.success) {
        toast.success(isLogin ? 'Login realizado com sucesso!' : 'Conta criada com sucesso!');
        navigate('/');
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      toast.error('Erro ao processar requisição');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (role) => {
    setLoading(true);
    const credentials = role === 'admin' 
      ? { email: 'admin@nuvpro.com', password: 'admin123' }
      : { email: 'user@nuvpro.com', password: 'user123' };
    
    const result = await login(credentials.email, credentials.password);
    if (result.success) {
      toast.success(`Login como ${role} realizado!`);
      navigate('/');
    } else {
      toast.error(result.error);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center p-6" data-testid="login-page">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold text-cyan-400 text-glow mb-2" style={{fontFamily: 'Montserrat'}}>NUV PRO</h1>
          <p className="text-sm text-zinc-500 uppercase tracking-widest">Números Virtuais</p>
        </div>

        {/* Form Card */}
        <div className="card-glass p-8">
          <div className="flex gap-2 mb-8">
            <button
              onClick={() => setIsLogin(true)}
              className={`flex-1 py-2 rounded-lg font-semibold transition-all ${
                isLogin
                  ? 'bg-cyan-500 text-black'
                  : 'bg-zinc-900 text-zinc-400 hover:text-white'
              }`}
              data-testid="tab-login"
            >
              Entrar
            </button>
            <button
              onClick={() => setIsLogin(false)}
              className={`flex-1 py-2 rounded-lg font-semibold transition-all ${
                !isLogin
                  ? 'bg-cyan-500 text-black'
                  : 'bg-zinc-900 text-zinc-400 hover:text-white'
              }`}
              data-testid="tab-register"
            >
              Registrar
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div>
                <label className="block text-sm text-zinc-400 mb-2">Nome</label>
                <input
                  type="text"
                  data-testid="input-name"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full px-4 py-3 bg-black/50 border border-zinc-800 rounded-lg text-white focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 outline-none transition-all"
                  required={!isLogin}
                />
              </div>
            )}

            <div>
              <label className="block text-sm text-zinc-400 mb-2">Email</label>
              <input
                type="email"
                data-testid="input-email"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                className="w-full px-4 py-3 bg-black/50 border border-zinc-800 rounded-lg text-white focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 outline-none transition-all"
                required
              />
            </div>

            <div>
              <label className="block text-sm text-zinc-400 mb-2">Senha</label>
              <input
                type="password"
                data-testid="input-password"
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                className="w-full px-4 py-3 bg-black/50 border border-zinc-800 rounded-lg text-white focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 outline-none transition-all"
                required
              />
            </div>

            <button
              type="submit"
              data-testid="submit-button"
              disabled={loading}
              className="neon-button w-full flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  Processando...
                </>
              ) : (
                <>
                  {isLogin ? <LogIn size={20} /> : <UserPlus size={20} />}
                  {isLogin ? 'Entrar' : 'Criar Conta'}
                </>
              )}
            </button>
          </form>

          {/* Demo Logins */}
          <div className="mt-8 pt-6 border-t border-zinc-800">
            <p className="text-sm text-zinc-500 mb-4 text-center">Acesso Demo:</p>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => handleDemoLogin('user')}
                disabled={loading}
                className="py-2 px-4 bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 transition-all text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                data-testid="demo-user-button"
              >
                <LogIn size={16} />
                Usuário
              </button>
              <button
                onClick={() => handleDemoLogin('admin')}
                disabled={loading}
                className="py-2 px-4 bg-red-500/10 text-red-500 border border-red-500/20 rounded-lg hover:bg-red-500/20 transition-all text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                data-testid="demo-admin-button"
              >
                <Shield size={16} />
                Admin
              </button>
            </div>
          </div>

          <p className="text-xs text-zinc-600 text-center mt-6">
            Ao continuar, você concorda com nossos Termos de Uso
          </p>
        </div>

        <div className="mt-6 text-center">
          <p className="text-xs text-zinc-600">v1.0.0 • 2026 • Sistema Online</p>
        </div>
      </div>
    </div>
  );
};

export default Login;