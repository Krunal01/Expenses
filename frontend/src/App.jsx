import { useEffect, useState, useCallback } from 'react';
import { LayoutDashboard, ArrowDownCircle, ArrowUpCircle, LogOut, Wallet } from 'lucide-react';
import { api } from './api';
import AuthPage from './components/AuthPage';
import Dashboard from './components/Dashboard';
import TransactionsPage from './components/TransactionsPage';

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [tab, setTab] = useState('dashboard');

  const handleAuthError = useCallback(() => {
    setUser(null);
  }, []);

  useEffect(() => {
    api
      .me()
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setCheckingAuth(false));
  }, []);

  const handleLogout = async () => {
    await api.logout().catch(() => {});
    setUser(null);
  };

  if (checkingAuth) {
    return (
      <div className="auth-wrapper">
        <div
          style={{
            width: 32,
            height: 32,
            border: '3px solid rgba(99, 102, 241, 0.2)',
            borderTopColor: '#6366f1',
            borderRadius: '50%',
            animation: 'spin 0.7s linear infinite',
          }}
        />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (!user) {
    return <AuthPage onLogin={(u) => setUser(u)} />;
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div>
          <div className="brand">
            <div className="brand-icon">
              <Wallet size={20} />
            </div>
            <span>ExpenseTracker</span>
          </div>

          <nav className="nav-list">
            <button
              className={`nav-item ${tab === 'dashboard' ? 'active' : ''}`}
              onClick={() => setTab('dashboard')}
            >
              <LayoutDashboard size={19} />
              Dashboard
            </button>
            <button
              className={`nav-item ${tab === 'expenses' ? 'active' : ''}`}
              onClick={() => setTab('expenses')}
            >
              <ArrowDownCircle size={19} />
              Daily Expenses
            </button>
            <button
              className={`nav-item ${tab === 'income' ? 'active' : ''}`}
              onClick={() => setTab('income')}
            >
              <ArrowUpCircle size={19} />
              Income & Salary
            </button>
          </nav>
        </div>

        <button className="nav-item" onClick={handleLogout} style={{ color: '#e11d48' }}>
          <LogOut size={19} />
          Logout ({user.name || 'Admin'})
        </button>
      </aside>

      <main className="main-content">
        {tab === 'dashboard' && <Dashboard onAuthError={handleAuthError} />}
        {tab === 'expenses' && (
          <TransactionsPage defaultType="expense" onAuthError={handleAuthError} />
        )}
        {tab === 'income' && (
          <TransactionsPage defaultType="income" onAuthError={handleAuthError} />
        )}
      </main>

      <nav className="mobile-nav">
        <button
          className={`mobile-nav-btn ${tab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setTab('dashboard')}
        >
          <LayoutDashboard size={20} />
          Dashboard
        </button>
        <button
          className={`mobile-nav-btn ${tab === 'expenses' ? 'active' : ''}`}
          onClick={() => setTab('expenses')}
        >
          <ArrowDownCircle size={20} />
          Expenses
        </button>
        <button
          className={`mobile-nav-btn ${tab === 'income' ? 'active' : ''}`}
          onClick={() => setTab('income')}
        >
          <ArrowUpCircle size={20} />
          Income
        </button>
        <button className="mobile-nav-btn" onClick={handleLogout} style={{ color: '#e11d48' }}>
          <LogOut size={20} />
          Logout
        </button>
      </nav>
    </div>
  );
}
