const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['expense', 'income'],
    required: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
  },
  amount: {
    type: Number,
    required: true,
    min: 0,
  },
  category: {
    type: String,
    required: true,
    trim: true,
  },
  paymentMode: {
    type: String,
    enum: ['online', 'cash', 'netbanking', 'credit', 'debit', 'cheque'],
    default: 'online',
  },
  date: {
    type: Date,
    default: Date.now,
  },
  dateUTC: {
    type: String,
    default: () => new Date().toISOString(),
  },
  notes: {
    type: String,
    trim: true,
    default: '',
  },
}, { timestamps: true });

module.exports = mongoose.model('Transaction', transactionSchema);
