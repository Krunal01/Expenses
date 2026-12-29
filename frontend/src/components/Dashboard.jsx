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
import { api } from '../api';

const RANGES = [
  { key: 'day', label: 'Today' },
  { key: 'week', label: '1 Week' },
  { key: 'month', label: '1 Month' },
  { key: '3month', label: '3 Months' },
  { key: '6month', label: '6 Months' },
  { key: 'year', label: '1 Year' },
];

const PIE_COLORS = ['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#0ea5e9', '#8b5cf6', '#f43f5e'];

const formatINR = (num) =>
  `₹${Number(num || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export default function Dashboard({ onAuthError }) {
  const [range, setRange] = useState('month');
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
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', gap: 16, fontSize: '0.82rem', fontWeight: 600 }}>
                    <span style={{ color: '#10b981' }}>● Income</span>
                    <span style={{ color: '#f43f5e' }}>● Cost</span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-end',
                      gap: 10,
                      height: 220,
                      overflowX: 'auto',
                      paddingBottom: 8,
                      borderBottom: '1px solid var(--border)',
                    }}
                  >
                    {(() => {
                      const maxVal = Math.max(
                        1,
                        ...stats.timeline.flatMap((d) => [d.income, d.expense])
                      );
                      return stats.timeline.map((d) => (
                        <div
                          key={d.date}
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            minWidth: 44,
                            flex: 1,
                            height: '100%',
                            justifyContent: 'flex-end',
                            gap: 4,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: '85%' }}>
                            <div
                              title={`Income: ${formatINR(d.income)}`}
                              style={{
                                width: 14,
                                height: `${Math.max(4, (d.income / maxVal) * 100)}%`,
                                background: 'linear-gradient(180deg, #10b981, #059669)',
                                borderRadius: '6px 6px 0 0',
                              }}
                            />
                            <div
                              title={`Cost: ${formatINR(d.expense)}`}
                              style={{
                                width: 14,
                                height: `${Math.max(4, (d.expense / maxVal) * 100)}%`,
                                background: 'linear-gradient(180deg, #fb7185, #e11d48)',
                                borderRadius: '6px 6px 0 0',
                              }}
                            />
                          </div>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                            {d.date}
                          </span>
                        </div>
                      ));
                    })()}
                  </div>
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
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {(() => {
                    const total = stats.categoryBreakdown.reduce((s, c) => s + c.value, 0) || 1;
                    return stats.categoryBreakdown.map((c, idx) => {
                      const pct = Math.round((c.value / total) * 100);
                      const color = PIE_COLORS[idx % PIE_COLORS.length];
                      return (
                        <div key={c.name}>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              fontSize: '0.85rem',
                              fontWeight: 600,
                              marginBottom: 4,
                            }}
                          >
                            <span>{c.name}</span>
                            <span>
                              {formatINR(c.value)} ({pct}%)
                            </span>
                          </div>
                          <div
                            style={{
                              height: 10,
                              borderRadius: 999,
                              background: '#f1f5f9',
                              overflow: 'hidden',
                            }}
                          >
                            <div
                              style={{
                                width: `${pct}%`,
                                height: '100%',
                                background: color,
                                borderRadius: 999,
                              }}
                            />
                          </div>
                        </div>
                      );
                    });
                  })()}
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
