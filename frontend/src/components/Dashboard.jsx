import { useEffect, useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  CreditCard,
  Banknote,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { api } from '../api';

const RANGES = [
  { key: 'day', label: 'Today' },
  { key: 'week', label: '1 Week' },
  { key: 'month', label: 'Current Month' },
  { key: 'lastMonth', label: 'Last Month' },
  { key: '3month', label: '3 Months' },
  { key: '6month', label: '6 Months' },
  { key: 'year', label: '1 Year' },
];

const PIE_COLORS = ['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#0ea5e9', '#8b5cf6', '#f43f5e'];

const formatINR = (num) =>
  `₹${Number(num || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export default function Dashboard({ onAuthError }) {
  const [range, setRange] = useState('lastMonth');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getDashboardStats(range)
      .then((data) => {
        if (active) setStats(data);
      })
      .catch((err) => {
        if (err.status === 401) onAuthError();
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [range, onAuthError]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Financial Dashboard</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Track your income, daily expenses, and cash vs online spending
          </p>
        </div>

        <div className="range-pills">
          {RANGES.map((r) => (
            <button
              key={r.key}
              className={`pill ${range === r.key ? 'active' : ''}`}
              onClick={() => setRange(r.key)}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {loading && !stats ? (
        <div className="card">Loading dashboard...</div>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-card income">
              <div className="stat-label">
                <span>Total Income</span>
                <TrendingUp size={20} />
              </div>
              <div className="stat-value">{formatINR(stats?.totalIncome)}</div>
              <div className="stat-sub">
                Online: {formatINR(stats?.onlineIncome)} · Cash: {formatINR(stats?.cashIncome)}
                {stats?.monthlySalary > 0 && ` · Salary: ${formatINR(stats.monthlySalary)}/mo`}
              </div>
            </div>

            <div className="stat-card expense">
              <div className="stat-label">
                <span>Total Cost / Expense</span>
                <TrendingDown size={20} />
              </div>
              <div className="stat-value">{formatINR(stats?.totalExpense)}</div>
              <div className="stat-sub">
                Online: {formatINR(stats?.onlineExpense)} · Cash: {formatINR(stats?.cashExpense)}
              </div>
            </div>

            <div className="stat-card balance">
              <div className="stat-label">
                <span>Net Balance</span>
                <Wallet size={20} />
              </div>
              <div className="stat-value">{formatINR(stats?.balance)}</div>
              <div className="stat-sub">
                {stats?.balance >= 0 ? 'Surplus in selected period' : 'Deficit in selected period'}
              </div>
            </div>

            <div className="stat-card modes">
              <div className="stat-label">
                <span>Payment Split (Cost)</span>
                <CreditCard size={20} />
              </div>
              <div className="stat-value">
                {stats?.totalExpense > 0
                  ? `${Math.round((stats.onlineExpense / stats.totalExpense) * 100)}% Online`
                  : '0% Online'}
              </div>
              <div className="stat-sub">
                <Banknote size={13} style={{ verticalAlign: 'middle' }} /> Cash:{' '}
                {formatINR(stats?.cashExpense)}
              </div>
            </div>
          </div>

          <div className="charts-grid">
            <div className="card">
              <div className="card-title">Income vs Cost Timeline</div>
              {stats?.timeline?.length ? (
                <div style={{ width: '100%', height: 260 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.timeline} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `₹${v}`} />
                      <Tooltip formatter={(value) => formatINR(value)} />
                      <Legend />
                      <Bar dataKey="income" name="Income" fill="#10b981" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="expense" name="Cost" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p style={{ color: 'var(--text-muted)', padding: '40px 0', textAlign: 'center' }}>
                  No transactions in this period yet.
                </p>
              )}
            </div>

            <div className="card">
              <div className="card-title">Cost by Category</div>
              {stats?.categoryBreakdown?.length ? (
                <div style={{ width: '100%', height: 260 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={stats.categoryBreakdown}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={90}
                        paddingAngle={3}
                      >
                        {stats.categoryBreakdown.map((entry, idx) => (
                          <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => formatINR(value)} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p style={{ color: 'var(--text-muted)', padding: '40px 0', textAlign: 'center' }}>
                  No expenses recorded in this period.
                </p>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-title">Recent Activity</div>
            {stats?.recentTransactions?.length ? (
              <div className="tx-list">
                {stats.recentTransactions.map((tx) => (
                  <div className="tx-item" key={tx._id}>
                    <div className="tx-left">
                      <div className={`tx-badge ${tx.type}`}>
                        {tx.type === 'income' ? (
                          <ArrowUpRight size={20} />
                        ) : (
                          <ArrowDownRight size={20} />
                        )}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div className="tx-title">{tx.title}</div>
                        <div className="tx-meta">
                          <span>{tx.category}</span>
                          <span>•</span>
                          <span>{new Date(tx.date).toLocaleDateString('en-IN')}</span>
                          <span className={`mode-tag ${tx.paymentMode}`}>{tx.paymentMode}</span>
                        </div>
                      </div>
                    </div>
                    <div className={`tx-amount ${tx.type}`}>
                      {tx.type === 'income' ? '+' : '-'}
                      {formatINR(tx.amount)}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: 'var(--text-muted)' }}>No recent transactions.</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
