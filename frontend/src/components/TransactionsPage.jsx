import { useEffect, useState } from 'react';
import { PlusCircle, Trash2, ArrowUpRight, ArrowDownRight } from 'lucide-react';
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
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
        date: new Date().toISOString(),
        notes,
      });
      setTitle('');
      setAmount('');
      setNotes('');
      await loadData();
    } catch (err) {
      if (err.status === 401) onAuthError();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteTransaction(id);
      setTransactions((prev) => prev.filter((t) => t._id !== id));
    } catch (err) {
      if (err.status === 401) onAuthError();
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
        <div className="card-title">
          {defaultType === 'income' ? 'Income History' : 'Expense History'} ({transactions.length})
        </div>
        {loading ? (
          <p style={{ color: 'var(--text-muted)' }}>Loading...</p>
        ) : transactions.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No entries found.</p>
        ) : (
          <div className="tx-list">
            {transactions.map((tx) => (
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
                      <span>{new Date(tx.date).toLocaleString('en-IN')}</span>
                      <span className={`mode-tag ${tx.paymentMode}`}>{tx.paymentMode}</span>
                      {tx.notes && <span>• {tx.notes}</span>}
                    </div>
                  </div>
                </div>

                <div className="tx-right">
                  <div className={`tx-amount ${tx.type}`}>
                    {tx.type === 'income' ? '+' : '-'}₹
                    {Number(tx.amount).toLocaleString('en-IN')}
                  </div>
                  <button
                    className="btn btn-danger"
                    onClick={() => handleDelete(tx._id)}
                    title="Delete"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
