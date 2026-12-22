import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Plus,
  Trash2,
  Printer,
  BookOpen,
  Banknote,
  Building2,
  Scale,
} from 'lucide-react';
import { CHART_OF_ACCOUNTS, EXPENSE_CATEGORIES, formatLKR, getTodayISO } from '../data/initialData.js';
import { getLineTotals } from '../utils/accounting.js';

export default function AccountingModule({
  data,
  summary,
  subTab,
  onSubTabChange,
  onRecordExpense,
  onPostManualJournal,
  onSettleCredit,
  onPaySupplierBill,
  showToast,
}) {
  const [bookView, setBookView] = useState('1000'); // '1000' Cash | '1010' Bank
  const [expenseForm, setExpenseForm] = useState({
    category: EXPENSE_CATEGORIES[0],
    description: '',
    amount: '',
    method: 'Cash',
    date: getTodayISO(),
  });

  const [manualDate, setManualDate] = useState(getTodayISO());
  const [manualRef, setManualRef] = useState('');
  const [manualDesc, setManualDesc] = useState('');
  const [manualLines, setManualLines] = useState([
    { code: '5100', debit: '', credit: '' },
    { code: '1000', debit: '', credit: '' },
  ]);

  const manualTotals = getLineTotals(manualLines);

  const handleExpenseSubmit = (e) => {
    e.preventDefault();
    const amount = Number(expenseForm.amount) || 0;
    if (amount <= 0) {
      showToast('Enter a valid expense amount', 'error');
      return;
    }
    onRecordExpense({
      category: expenseForm.category,
      description: expenseForm.description.trim() || expenseForm.category,
      amount,
      method: expenseForm.method,
      date: expenseForm.date || getTodayISO(),
    });
    setExpenseForm({
      category: EXPENSE_CATEGORIES[0],
      description: '',
      amount: '',
      method: 'Cash',
      date: getTodayISO(),
    });
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!manualTotals.isBalanced) {
      showToast('Journal debits and credits must match and exceed zero', 'error');
      return;
    }
    const ok = onPostManualJournal({
      date: manualDate || getTodayISO(),
      ref: manualRef.trim(),
      description: manualDesc.trim() || 'Manual Journal Adjustment',
      lines: manualLines,
    });
    if (ok) {
      setManualRef('');
      setManualDesc('');
      setManualLines([
        { code: '5100', debit: '', credit: '' },
        { code: '1000', debit: '', credit: '' },
      ]);
    }
  };

  const updateLine = (idx, field, value) => {
    setManualLines((prev) =>
      prev.map((line, i) => {
        if (i !== idx) return line;
        if (field === 'debit' && value !== '' && Number(value) > 0) {
          return { ...line, debit: value, credit: '' };
        }
        if (field === 'credit' && value !== '' && Number(value) > 0) {
          return { ...line, credit: value, debit: '' };
        }
        return { ...line, [field]: value };
      })
    );
  };

  const activeBookRows = bookView === '1000' ? summary.cashBook : summary.bankBook;
  const activeBookBalance = summary.balances[bookView] || 0;
  const unpaidInvoices = data.sales.filter((s) => s.balanceDue > 0);
  const unpaidBills = data.purchases.filter((p) => p.balanceDue > 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900">Accounts &amp; Ledger</h1>
          <p className="text-xs text-slate-500">Automated double-entry bookkeeping · Non-VAT LKR</p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full border ${
            summary.balanceSheet.isBalanced
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          {summary.balanceSheet.isBalanced ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
          {summary.balanceSheet.isBalanced ? 'Balanced' : 'Out of Balance'}
        </span>
      </div>

      {/* Sub-navigation */}
      <div className="flex gap-1 overflow-x-auto no-scrollbar bg-white p-1.5 rounded-2xl border border-slate-200">
        {[
          { id: 'cashbook', label: 'Cash & Bank' },
          { id: 'expenses', label: 'Expenses' },
          { id: 'ledger', label: 'General Ledger' },
          { id: 'reports', label: 'P&L & Balance' },
          { id: 'reconcile', label: `Reconcile (${unpaidInvoices.length + unpaidBills.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            id={`acc-subtab-${tab.id}`}
            type="button"
            onClick={() => onSubTabChange(tab.id)}
            className={`py-2 px-3 rounded-xl text-xs font-bold whitespace-nowrap transition flex-1 ${
              subTab === tab.id ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* CASH & BANK BOOK */}
      {subTab === 'cashbook' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setBookView('1000')}
              className={`rounded-3xl p-4 text-left border transition ${
                bookView === '1000'
                  ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm'
                  : 'bg-white text-slate-900 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold opacity-90">1000 Cash Book</span>
                <Banknote className="w-4 h-4 opacity-80" />
              </div>
              <div className="text-lg font-extrabold mt-2 tabular-nums">{formatLKR(summary.balances['1000'])}</div>
              <div className="text-[11px] opacity-80 mt-0.5">{summary.cashBook.length} transaction(s)</div>
            </button>

            <button
              type="button"
              onClick={() => setBookView('1010')}
              className={`rounded-3xl p-4 text-left border transition ${
                bookView === '1010'
                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                  : 'bg-white text-slate-900 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold opacity-90">1010 Bank Book</span>
                <Building2 className="w-4 h-4 opacity-80" />
              </div>
              <div className="text-lg font-extrabold mt-2 tabular-nums">{formatLKR(summary.balances['1010'])}</div>
              <div className="text-[11px] opacity-80 mt-0.5">{summary.bankBook.length} transaction(s)</div>
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">
                {bookView === '1000' ? 'Cash Book (Account 1000)' : 'Bank Book (Account 1010)'}
              </h2>
              <span className="text-xs font-bold text-teal-800 tabular-nums">
                Closing: {formatLKR(activeBookBalance)}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-500 text-left">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Date / Ref</th>
                    <th className="py-2.5 px-3 font-semibold">Description</th>
                    <th className="py-2.5 px-3 font-semibold text-right">In (Dr)</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Out (Cr)</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Running Bal.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeBookRows.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        No transactions posted to this account yet.
                      </td>
                    </tr>
                  ) : (
                    activeBookRows.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <div className="font-mono font-bold text-slate-800">{row.ref}</div>
                          <div className="text-[10px] text-slate-500">{row.date}</div>
                        </td>
                        <td className="py-2.5 px-3 text-slate-700 min-w-[180px]">{row.description}</td>
                        <td className="py-2.5 px-3 text-right font-semibold text-emerald-700 tabular-nums whitespace-nowrap">
                          {row.debit > 0 ? formatLKR(row.debit) : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-semibold text-rose-700 tabular-nums whitespace-nowrap">
                          {row.credit > 0 ? formatLKR(row.credit) : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-extrabold text-slate-900 tabular-nums whitespace-nowrap">
                          {formatLKR(row.runningBalance)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* OPERATING EXPENSES */}
      {subTab === 'expenses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <form onSubmit={handleExpenseSubmit} className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Record Operating Expense</h2>
            <div>
              <label className="text-[11px] font-semibold text-slate-600">Category</label>
              <select
                value={expenseForm.category}
                onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
                className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-600">Description</label>
              <input
                type="text"
                required
                placeholder="e.g. Monthly shop rent or electricity bill"
                value={expenseForm.description}
                onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
                className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-semibold text-slate-600">Amount (LKR)</label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  required
                  placeholder="0.00"
                  value={expenseForm.amount}
                  onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600">Date</label>
                <input
                  type="date"
                  value={expenseForm.date}
                  onChange={(e) => setExpenseForm({ ...expenseForm, date: e.target.value })}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-600">Paid From</label>
              <div className="grid grid-cols-2 gap-2 mt-1">
                {['Cash', 'Bank'].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setExpenseForm({ ...expenseForm, method: m })}
                    className={`py-2 rounded-xl text-xs font-bold border ${
                      expenseForm.method === m ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    {m} ({m === 'Cash' ? '1000' : '1010'})
                  </button>
                ))}
              </div>
            </div>

            <button type="submit" className="w-full py-3 bg-teal-700 hover:bg-teal-800 text-white rounded-2xl text-xs font-bold">
              Post Expense (Dr 5100)
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Operating Expenses Log</h2>
              <span className="text-xs font-extrabold text-rose-700 tabular-nums">
                Total: {formatLKR(summary.profitAndLoss.operatingExpenses)}
              </span>
            </div>
            <div className="divide-y divide-slate-100">
              {data.expenses.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">No expenses logged yet.</p>
              ) : (
                data.expenses.map((exp) => (
                  <div key={exp.id} className="px-4 py-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-slate-900">{exp.description}</div>
                      <div className="text-[11px] text-slate-500">
                        <span className="font-mono">{exp.id}</span> · {exp.category} · {exp.date} · {exp.method}
                      </div>
                    </div>
                    <div className="text-xs font-extrabold text-rose-700 tabular-nums shrink-0">
                      {formatLKR(exp.amount)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* GENERAL LEDGER + MANUAL JOURNAL FORM */}
      {subTab === 'ledger' && (
        <div className="space-y-4">
          {/* Chart of Accounts */}
          <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-teal-700" />
              <h2 className="text-sm font-bold text-slate-900">Chart of Accounts</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 divide-y sm:divide-y-0 sm:gap-px bg-slate-100">
              {summary.accounts.map((acc) => (
                <div key={acc.code} className="bg-white p-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[11px] font-bold text-teal-800">{acc.code}</span>
                      <span className="text-[10px] font-semibold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                        {acc.type}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-900 truncate mt-0.5">{acc.name}</div>
                  </div>
                  <div className="text-xs font-extrabold text-slate-900 tabular-nums shrink-0">
                    {formatLKR(acc.balance)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Manual Journal Entry Form */}
          <form onSubmit={handleManualSubmit} className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900">Manual Balanced Journal Entry</h2>
              <span
                className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                  manualTotals.isBalanced ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
                }`}
              >
                {manualTotals.isBalanced ? 'Balanced & Ready' : `Diff: ${formatLKR(manualTotals.diff)}`}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="date"
                value={manualDate}
                onChange={(e) => setManualDate(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
              <input
                type="text"
                placeholder="Reference (optional, e.g. ADJ-01)"
                value={manualRef}
                onChange={(e) => setManualRef(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
              />
              <input
                type="text"
                required
                placeholder="Description (e.g. Owner capital deposit)"
                value={manualDesc}
                onChange={(e) => setManualDesc(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>

            <div className="space-y-2">
              {manualLines.map((line, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <select
                    value={line.code}
                    onChange={(e) => updateLine(idx, 'code', e.target.value)}
                    className="col-span-5 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                  >
                    {CHART_OF_ACCOUNTS.map((acc) => (
                      <option key={acc.code} value={acc.code}>
                        {acc.code} {acc.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Debit"
                    value={line.debit}
                    onChange={(e) => updateLine(idx, 'debit', e.target.value)}
                    className="col-span-3 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-right tabular-nums"
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Credit"
                    value={line.credit}
                    onChange={(e) => updateLine(idx, 'credit', e.target.value)}
                    className="col-span-3 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-right tabular-nums"
                  />
                  <button
                    type="button"
                    aria-label="Remove journal line"
                    disabled={manualLines.length <= 2}
                    onClick={() => setManualLines((prev) => prev.filter((_, i) => i !== idx))}
                    className="col-span-1 flex justify-center text-slate-400 hover:text-rose-600 disabled:opacity-30"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => setManualLines((prev) => [...prev, { code: '1000', debit: '', credit: '' }])}
                className="text-xs font-bold text-teal-700 inline-flex items-center gap-1 hover:underline"
              >
                <Plus className="w-3.5 h-3.5" /> Add Line
              </button>
              <div className="flex items-center gap-4 text-xs font-bold tabular-nums">
                <span>Dr: {formatLKR(manualTotals.debit)}</span>
                <span>Cr: {formatLKR(manualTotals.credit)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={!manualTotals.isBalanced}
              className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white rounded-2xl text-xs font-bold transition"
            >
              Post Balanced Journal Entry
            </button>
          </form>

          {/* Journal Entries History */}
          <div className="space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
              Journal Entries ({summary.sortedJournal.length})
            </h2>
            {[...summary.sortedJournal].reverse().map((entry) => (
              <div key={entry.id} className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-teal-800">{entry.ref}</span>
                      <span className="text-[10px] font-semibold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                        {entry.module || 'General'}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-slate-900 mt-0.5">{entry.description}</div>
                  </div>
                  <span className="text-[11px] text-slate-500 whitespace-nowrap">{entry.date}</span>
                </div>
                <div className="border-t border-slate-100 pt-2 space-y-1 text-[11px]">
                  {entry.lines.map((line, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2">
                      <span className="col-span-6 text-slate-700 truncate">
                        <span className="font-mono text-slate-500">{line.code}</span> {line.name}
                      </span>
                      <span className="col-span-3 text-right font-semibold text-emerald-700 tabular-nums">
                        {line.debit > 0 ? formatLKR(line.debit) : ''}
                      </span>
                      <span className="col-span-3 text-right font-semibold text-slate-800 tabular-nums">
                        {line.credit > 0 ? formatLKR(line.credit) : ''}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* P&L & BALANCE SHEET */}
      {subTab === 'reports' && (
        <div className="space-y-4">
          <div className="flex justify-end no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 text-white rounded-2xl text-xs font-bold"
            >
              <Printer className="w-4 h-4" /> Print Statements
            </button>
          </div>

          <div className="printable-area grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Profit & Loss Statement */}
            <section className="bg-white border border-slate-200 rounded-3xl p-5 space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-base font-extrabold text-slate-900">Profit &amp; Loss Statement</h2>
                <p className="text-xs text-slate-500">{data.business.name} · Net LKR (Non-VAT)</p>
              </div>
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600">4000 Sales Revenue</span>
                  <span className="font-bold text-slate-900 tabular-nums">{formatLKR(summary.profitAndLoss.salesRevenue)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">5000 Cost of Goods Sold (COGS)</span>
                  <span className="font-semibold text-rose-700 tabular-nums">({formatLKR(summary.profitAndLoss.cogs)})</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2">
                  <span className="font-bold text-slate-900">
                    Gross Profit ({summary.profitAndLoss.grossMarginPct}%)
                  </span>
                  <span className="font-extrabold text-slate-900 tabular-nums">{formatLKR(summary.profitAndLoss.grossProfit)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">5100 Operating Expenses</span>
                  <span className="font-semibold text-rose-700 tabular-nums">({formatLKR(summary.profitAndLoss.operatingExpenses)})</span>
                </div>
                <div
                  className={`flex justify-between items-center p-3.5 rounded-2xl mt-2 ${
                    summary.profitAndLoss.netProfit >= 0 ? 'bg-emerald-50 text-emerald-950' : 'bg-rose-50 text-rose-950'
                  }`}
                >
                  <span className="font-extrabold">Net Profit / (Loss)</span>
                  <span className="text-base font-extrabold tabular-nums">{formatLKR(summary.profitAndLoss.netProfit)}</span>
                </div>
              </div>
            </section>

            {/* Balance Sheet */}
            <section className="bg-white border border-slate-200 rounded-3xl p-5 space-y-4">
              <div className="border-b border-slate-100 pb-3 flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">Balance Sheet</h2>
                  <p className="text-xs text-slate-500">Assets = Liabilities + Equity</p>
                </div>
                <span
                  id="balance-sheet-status-badge"
                  className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full ${
                    summary.balanceSheet.isBalanced
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  <Scale className="w-3.5 h-3.5" />
                  {summary.balanceSheet.isBalanced ? 'Balanced' : 'Unbalanced'}
                </span>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <div className="font-bold uppercase tracking-wider text-slate-500 mb-1.5">Assets</div>
                  <div className="space-y-1.5">
                    {summary.balanceSheet.assets.map((acc) => (
                      <div key={acc.code} className="flex justify-between">
                        <span className="text-slate-700">{acc.code} {acc.name}</span>
                        <span className="font-semibold text-slate-900 tabular-nums">{formatLKR(acc.balance)}</span>
                      </div>
                    ))}
                    <div className="flex justify-between font-extrabold text-sm border-t border-slate-200 pt-2 text-slate-900">
                      <span>Total Assets</span>
                      <span className="tabular-nums">{formatLKR(summary.balanceSheet.totalAssets)}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="font-bold uppercase tracking-wider text-slate-500 mb-1.5">Liabilities &amp; Equity</div>
                  <div className="space-y-1.5">
                    {summary.balanceSheet.liabilities.map((acc) => (
                      <div key={acc.code} className="flex justify-between">
                        <span className="text-slate-700">{acc.code} {acc.name}</span>
                        <span className="font-semibold text-slate-900 tabular-nums">{formatLKR(acc.balance)}</span>
                      </div>
                    ))}
                    <div className="flex justify-between">
                      <span className="text-slate-700">3000 Owner&apos;s Equity</span>
                      <span className="font-semibold text-slate-900 tabular-nums">{formatLKR(summary.balanceSheet.ownerEquity)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-700">Current Period Net Profit</span>
                      <span className="font-semibold text-emerald-700 tabular-nums">{formatLKR(summary.balanceSheet.netProfit)}</span>
                    </div>
                    <div className="flex justify-between font-extrabold text-sm border-t border-slate-200 pt-2 text-slate-900">
                      <span>Total Liabilities &amp; Equity</span>
                      <span className="tabular-nums">{formatLKR(summary.balanceSheet.totalLiabilitiesAndEquity)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* RECONCILIATION HUB */}
      {subTab === 'reconcile' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="bg-white border border-slate-200 rounded-3xl p-4 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Customer Receivables (1100)</h2>
            {unpaidInvoices.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No pending customer receivables.</p>
            ) : (
              unpaidInvoices.map((inv) => (
                <div key={inv.id} className="p-3 bg-slate-50 rounded-2xl space-y-2">
                  <div className="flex justify-between text-xs">
                    <div>
                      <span className="font-mono font-bold text-slate-900">{inv.id}</span> · {inv.customerName}
                    </div>
                    <span className="font-extrabold text-rose-700 tabular-nums">{formatLKR(inv.balanceDue)}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onSettleCredit(inv.id, inv.balanceDue, 'Cash')}
                      className="py-1.5 bg-emerald-700 text-white rounded-xl text-[11px] font-bold"
                    >
                      Settle Full (Cash)
                    </button>
                    <button
                      type="button"
                      onClick={() => onSettleCredit(inv.id, inv.balanceDue, 'Bank')}
                      className="py-1.5 bg-slate-900 text-white rounded-xl text-[11px] font-bold"
                    >
                      Settle Full (Bank)
                    </button>
                  </div>
                </div>
              ))
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-3xl p-4 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Supplier Payables (2000)</h2>
            {unpaidBills.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No pending supplier bills.</p>
            ) : (
              unpaidBills.map((bill) => (
                <div key={bill.id} className="p-3 bg-slate-50 rounded-2xl space-y-2">
                  <div className="flex justify-between text-xs">
                    <div>
                      <span className="font-mono font-bold text-slate-900">{bill.id}</span> · {bill.supplierName}
                    </div>
                    <span className="font-extrabold text-rose-700 tabular-nums">{formatLKR(bill.balanceDue)}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onPaySupplierBill(bill.id, bill.balanceDue, 'Cash')}
                      className="py-1.5 bg-teal-700 text-white rounded-xl text-[11px] font-bold"
                    >
                      Pay Full (Cash)
                    </button>
                    <button
                      type="button"
                      onClick={() => onPaySupplierBill(bill.id, bill.balanceDue, 'Bank')}
                      className="py-1.5 bg-slate-900 text-white rounded-xl text-[11px] font-bold"
                    >
                      Pay Full (Bank)
                    </button>
                  </div>
                </div>
              ))
            )}
          </section>
        </div>
      )}
    </div>
  );
}
