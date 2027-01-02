import { useEffect, useState } from 'react';
import { PlusCircle, Trash2, ArrowUpRight, ArrowDownRight, LayoutGrid, Table as TableIcon, AlertTriangle } from 'lucide-react';
import { api } from '../api';

const EXPENSE_CATEGORIES = [
  'Food',
  'Petrol',
  'Mobile Recharge',
  'Transport',
  'Shopping',
  'Bills',
  'Medical',
  'Fee',
  'Education',
  'Penalty',
  'Entertainment',
  'Groceries',
  'Rent',
  'Electricity',
  'Travel',
  'Other',
];

const PAYMENT_MODES = [
  { value: 'online', label: 'Online (UPI)' },
  { value: 'cash', label: 'Cash' },
  { value: 'netbanking', label: 'Netbanking' },
  { value: 'credit', label: 'Credit' },
  { value: 'debit', label: 'Debit' },
  { value: 'cheque', label: 'Cheque' },
];

const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Bonus', 'Investment', 'Gift', 'Other'];

const formatDateTime = (value) => {
  const d = new Date(value);
  const datePart = d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const timePart = d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
  return `${datePart}, ${timePart}`;
};

export default function TransactionsPage({ defaultType = 'expense', onAuthError }) {
  const [transactions, setTransactions] = useState([]);
  const [filterMode, setFilterMode] = useState('');
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(
    defaultType === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]
  );
  const [paymentMode, setPaymentMode] = useState('online');
  const [date, setDate] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [viewMode, setViewMode] = useState('card');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const categories = defaultType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await api.getTransactions({
        type: defaultType,
        paymentMode: filterMode,
      });
      setTransactions(data);
    } catch (err) {
      if (err.status === 401) onAuthError();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setCategory(defaultType === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
    loadData();
  }, [defaultType, filterMode]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!title || !amount) return;
    setSubmitting(true);
    try {
      await api.createTransaction({
        type: defaultType,
        title,
        amount: Number(amount),
        category,
        paymentMode,
        date: date ? new Date(date).toISOString() : new Date().toISOString(),
        notes,
      });
      setTitle('');
      setAmount('');
      setDate('');
      setNotes('');
      await loadData();
    } catch (err) {
      if (err.status === 401) onAuthError();
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteTransaction(deleteTarget._id);
      setTransactions((prev) => prev.filter((t) => t._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      if (err.status === 401) onAuthError();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>{defaultType === 'income' ? 'Income & Salary' : 'Daily Expenses'}</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            {defaultType === 'income'
              ? 'Record your monthly salary or occasional income'
              : 'Add your daily online or offline cash expenses'}
          </p>
        </div>

        <div className="range-pills">
          <button
            className={`pill ${filterMode === '' ? 'active' : ''}`}
            onClick={() => setFilterMode('')}
          >
            All Modes
          </button>
          {PAYMENT_MODES.map((mode) => (
            <button
              key={mode.value}
              className={`pill ${filterMode === mode.value ? 'active' : ''}`}
              onClick={() => setFilterMode(mode.value)}
            >
              {mode.label.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-title">
          Add {defaultType === 'income' ? 'Income' : 'Expense'}
        </div>
        <form onSubmit={handleAdd}>
          <div className="form-grid">
            <div className="form-group">
              <label>Title</label>
              <input
                type="text"
                className="form-control"
                placeholder={defaultType === 'income' ? 'e.g. Monthly Salary' : 'e.g. Lunch / Petrol'}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Amount (₹)</label>
              <input
                type="number"
                min="1"
                step="any"
                className="form-control"
                placeholder="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Category</label>
              <select
                className="form-control"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Payment Mode</label>
              <select
                className="form-control"
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value)}
              >
                {PAYMENT_MODES.map((mode) => (
                  <option key={mode.value} value={mode.value}>
                    {mode.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Date & Time (Optional)</label>
              <input
                type="datetime-local"
                className="form-control"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>Notes (Optional)</label>
              <input
                type="text"
                className="form-control"
                placeholder="Any details..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ marginTop: 8, width: 'auto' }}
            disabled={submitting}
          >
            <PlusCircle size={18} />
            {submitting
              ? 'Saving...'
              : `Add ${defaultType === 'income' ? 'Income' : 'Expense'}`}
          </button>
        </form>
      </div>

      <div className="card">
        <div
          className="card-title"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <span>
            {defaultType === 'income' ? 'Income History' : 'Expense History'} ({transactions.length})
          </span>
          <div className="range-pills">
            <button
              type="button"
              className={`pill ${viewMode === 'card' ? 'active' : ''}`}
              onClick={() => setViewMode('card')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <LayoutGrid size={14} /> Cards
            </button>
            <button
              type="button"
              className={`pill ${viewMode === 'table' ? 'active' : ''}`}
              onClick={() => setViewMode('table')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <TableIcon size={14} /> Table
            </button>
          </div>
        </div>

        {loading ? (
          <p style={{ color: 'var(--text-muted)' }}>Loading...</p>
        ) : transactions.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No entries found.</p>
        ) : viewMode === 'table' ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '10px 8px', minWidth: 160, whiteSpace: 'nowrap' }}>Title</th>
                  <th style={{ padding: '10px 8px' }}>Category</th>
                  <th style={{ padding: '10px 8px' }}>Mode</th>
                  <th style={{ padding: '10px 8px' }}>Date & Time</th>
                  <th style={{ padding: '10px 8px', textAlign: 'right' }}>Amount</th>
                  <th style={{ padding: '10px 8px', textAlign: 'center' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx._id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '10px 8px', fontWeight: 600, minWidth: 160, whiteSpace: 'nowrap' }}>
                      <div>{tx.title}</div>
                      {tx.notes && (
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 400 }}>
                          {tx.notes}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '10px 8px' }}>{tx.category}</td>
                    <td style={{ padding: '10px 8px' }}>
                      <span className={`mode-tag ${tx.paymentMode}`}>{tx.paymentMode}</span>
                    </td>
                    <td style={{ padding: '10px 8px', whiteSpace: 'nowrap', color: 'var(--text-muted)' }}>
                      {formatDateTime(tx.date)}
                    </td>
                    <td
                      style={{
                        padding: '10px 8px',
                        textAlign: 'right',
                        fontWeight: 700,
                        whiteSpace: 'nowrap',
                      }}
                      className={`tx-amount ${tx.type}`}
                    >
                      {tx.type === 'income' ? '+' : '-'}₹{Number(tx.amount).toLocaleString('en-IN')}
                    </td>
                    <td style={{ padding: '10px 8px', textAlign: 'center' }}>
                      <button
                        className="btn btn-danger"
                        onClick={() => setDeleteTarget(tx)}
                        title="Delete"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {transactions.map((tx) => (
              <div
                key={tx._id}
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  padding: 14,
                  background: 'var(--bg-card, #ffffff)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <div className={`tx-badge ${tx.type}`}>
                      {tx.type === 'income' ? (
                        <ArrowUpRight size={18} />
                      ) : (
                        <ArrowDownRight size={18} />
                      )}
                    </div>
                    <div
                      className="tx-title"
                      style={{ fontWeight: 700, fontSize: '0.98rem', wordBreak: 'break-word' }}
                    >
                      {tx.title}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                    <div className={`tx-amount ${tx.type}`} style={{ fontWeight: 700 }}>
                      {tx.type === 'income' ? '+' : '-'}₹{Number(tx.amount).toLocaleString('en-IN')}
                    </div>
                    <button
                      className="btn btn-danger"
                      onClick={() => setDeleteTarget(tx)}
                      title="Delete"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                    paddingTop: 8,
                    borderTop: '1px solid var(--border)',
                    fontSize: '0.84rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Category</span>
                    <span style={{ fontWeight: 600 }}>{tx.category}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Payment Mode</span>
                    <span className={`mode-tag ${tx.paymentMode}`}>{tx.paymentMode}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span style={{ color: 'var(--text-muted)', flexShrink: 0 }}>Date & Time</span>
                    <span style={{ textAlign: 'right', whiteSpace: 'nowrap', fontSize: '0.82rem' }}>
                      {formatDateTime(tx.date)}
                    </span>
                  </div>
                  {tx.notes && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <span style={{ color: 'var(--text-muted)' }}>Notes</span>
                      <span style={{ textAlign: 'right', wordBreak: 'break-word' }}>{tx.notes}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {deleteTarget && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            zIndex: 1000,
          }}
        >
          <div
            className="card"
            style={{
              maxWidth: 400,
              width: '100%',
              padding: 24,
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#e11d48' }}>
              <AlertTriangle size={22} />
              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Confirm Delete</h3>
            </div>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.92rem' }}>
              Are you sure want to delete?
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="pill"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={confirmDelete}
                disabled={deleting}
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
