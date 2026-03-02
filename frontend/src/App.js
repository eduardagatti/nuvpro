import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Sidebar from './components/Sidebar';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import BuyNumbers from './pages/BuyNumbers';
import RentNumbers from './pages/RentNumbers';
import Wallet from './pages/Wallet';
import AdminPanel from './pages/AdminPanel';
import Support from './pages/Support';
import './App.css';

function App() {
  return (
    <AuthProvider>
      <div className="App min-h-screen bg-[#050505]">
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            
            <Route path="/*" element={
              <ProtectedRoute>
                <div className="flex">
                  <Sidebar />
                  <main className="flex-1 ml-64 p-8">
                    <Routes>
                      <Route path="/" element={<Dashboard />} />
                      <Route path="/buy" element={<BuyNumbers />} />
                      <Route path="/rent" element={<RentNumbers />} />
                      <Route path="/wallet" element={<Wallet />} />
                      <Route path="/admin" element={
                        <ProtectedRoute adminOnly={true}>
                          <AdminPanel />
                        </ProtectedRoute>
                      } />
                      <Route path="/support" element={<Support />} />
                      <Route path="*" element={<Navigate to="/" />} />
                    </Routes>
                  </main>
                </div>
              </ProtectedRoute>
            } />
          </Routes>
        </BrowserRouter>
        <Toaster theme="dark" position="top-right" />
      </div>
    </AuthProvider>
  );
}

export default App;