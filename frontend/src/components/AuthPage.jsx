import { useState } from 'react';
import { Wallet, Lock, Mail } from 'lucide-react';
import { api } from '../api';

export default function AuthPage({ onLogin }) {
  const [email, setEmail] = useState('admin@expensetracker.com');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await api.login(email, password);
      onLogin(data.user);
    } catch (err) {
      setError(err.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-logo">
          <Wallet size={28} />
        </div>
        <h1>Expense Tracker</h1>
        <p className="auth-subtitle">Personal Finance & Cashflow Dashboard</p>

        {error && <div className="error-banner">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email</label>
            <div style={{ position: 'relative' }}>
              <input
                type="email"
                className="form-control"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@expensetracker.com"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              className="form-control"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            <Lock size={18} />
            {loading ? 'Signing in...' : 'Sign In (1-Day Session)'}
          </button>
        </form>

        <div className="hint-box">
          Default Admin: <strong>admin@expensetracker.com</strong> / <strong>admin123</strong>
          <br />
          Cookie session automatically expires after 24 hours.
        </div>
      </div>
    </div>
  );
}
