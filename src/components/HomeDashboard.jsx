import React from 'react';
import {
  TrendingUp,
  Banknote,
  Building2,
  ArrowDownLeft,
  ArrowUpRight,
  AlertTriangle,
  ShoppingCart,
  Receipt,
  PackagePlus,
  FileBarChart2,
  ChevronRight,
  CheckCircle2,
} from 'lucide-react';
import { formatLKR, getTodayISO } from '../data/initialData.js';

export default function HomeDashboard({ data, summary, role, onNavigate, onOpenReceipt }) {
  const today = getTodayISO();
  const todaysSales = data.sales
    .filter((s) => s.date === today)
    .reduce((sum, s) => sum + (Number(s.total) || 0), 0);
  const todaysCount = data.sales.filter((s) => s.date === today).length;
  const lowStockItems = data.products.filter((p) => p.stock <= p.minStock);

  const kpis = [
    {
      id: 'kpi-today-sales',
      label: "Today's Sales",
      value: formatLKR(todaysSales),
      sub: `${todaysCount} invoice${todaysCount === 1 ? '' : 's'} today`,
      icon: TrendingUp,
      tone: 'bg-slate-900 text-white',
      iconTone: 'bg-white/15 text-teal-200',
      subTone: 'text-slate-300',
      action: () => onNavigate('pos', 'invoices'),
    },
    {
      id: 'kpi-cash',
      label: 'Cash in Hand',
      value: formatLKR(summary.balances['1000']),
      sub: 'Account 1000',
      icon: Banknote,
      tone: 'bg-white text-slate-900 border border-slate-200',
      iconTone: 'bg-emerald-50 text-emerald-700',
      subTone: 'text-slate-500',
      action: () => onNavigate('accounts', 'cashbook'),
    },
    {
      id: 'kpi-bank',
      label: 'Bank Balance',
      value: formatLKR(summary.balances['1010']),
      sub: 'Account 1010',
      icon: Building2,
      tone: 'bg-white text-slate-900 border border-slate-200',
      iconTone: 'bg-teal-50 text-teal-700',
      subTone: 'text-slate-500',
      action: () => onNavigate('accounts', 'cashbook'),
    },
    {
      id: 'kpi-ar',
      label: 'Accounts Receivable',
      value: formatLKR(summary.balances['1100']),
      sub: `${data.sales.filter((s) => s.balanceDue > 0).length} unpaid credit invoice(s)`,
      icon: ArrowDownLeft,
      tone: 'bg-white text-slate-900 border border-slate-200',
      iconTone: 'bg-sky-50 text-sky-700',
      subTone: 'text-slate-500',
      action: () => onNavigate('pos', 'credit'),
    },
    {
      id: 'kpi-ap',
      label: 'Accounts Payable',
      value: formatLKR(summary.balances['2000']),
      sub: `${data.purchases.filter((p) => p.balanceDue > 0).length} unpaid supplier bill(s)`,
      icon: ArrowUpRight,
      tone: 'bg-white text-slate-900 border border-slate-200',
      iconTone: 'bg-rose-50 text-rose-700',
      subTone: 'text-slate-500',
      action: () => onNavigate('inventory', 'bills'),
    },
    {
      id: 'kpi-low-stock',
      label: 'Low-Stock Alerts',
      value: `${lowStockItems.length} item${lowStockItems.length === 1 ? '' : 's'}`,
      sub: lowStockItems.length > 0 ? 'Reorder recommended' : 'All stock healthy',
      icon: AlertTriangle,
      tone: lowStockItems.length > 0 ? 'bg-amber-50 text-amber-950 border border-amber-200' : 'bg-white text-slate-900 border border-slate-200',
      iconTone: lowStockItems.length > 0 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-50 text-emerald-700',
      subTone: lowStockItems.length > 0 ? 'text-amber-800' : 'text-slate-500',
      action: () => onNavigate('inventory', 'stock'),
    },
  ];

  const quickActions = [
    { id: 'qa-new-sale', label: 'New POS Sale', desc: 'Open register', icon: ShoppingCart, color: 'bg-teal-700 text-white', onClick: () => onNavigate('pos', 'register') },
    { id: 'qa-expense', label: 'Record Expense', desc: 'Cash or Bank', icon: Receipt, color: 'bg-slate-900 text-white', onClick: () => onNavigate('accounts', 'expenses') },
    { id: 'qa-purchase', label: 'Add Purchase', desc: 'Restock goods', icon: PackagePlus, color: 'bg-emerald-700 text-white', onClick: () => onNavigate('inventory', 'purchase') },
    { id: 'qa-pnl', label: 'View P&L', desc: 'Live statements', icon: FileBarChart2, color: 'bg-sky-700 text-white', onClick: () => onNavigate('accounts', 'reports') },
  ];

  return (
    <div className="space-y-5">
      {/* Greeting & Status */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900">Dashboard</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {data.business.name} · Net LKR (Non-VAT) · Signed in as <span className="font-semibold text-slate-700">{role}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('accounts', 'reports')}
          className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border transition ${
            summary.balanceSheet.isBalanced
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          {summary.balanceSheet.isBalanced ? 'Books Balanced' : 'Check Balance Sheet'}
        </button>
      </div>

      {/* 6 KPI Cards */}
      <section aria-label="Key Performance Indicators" className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.id}
              id={kpi.id}
              type="button"
              onClick={kpi.action}
              className={`${kpi.tone} rounded-3xl p-4 text-left transition hover:shadow-md active:scale-[0.99] flex flex-col justify-between min-h-[118px]`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold opacity-85 leading-snug">{kpi.label}</span>
                <span className={`w-8 h-8 rounded-2xl flex items-center justify-center shrink-0 ${kpi.iconTone}`}>
                  <Icon className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-3">
                <div className="text-base sm:text-lg font-extrabold tracking-tight tabular-nums leading-tight">
                  {kpi.value}
                </div>
                <div className={`text-[11px] mt-1 ${kpi.subTone}`}>{kpi.sub}</div>
              </div>
            </button>
          );
        })}
      </section>

      {/* Quick Actions */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {quickActions.map((qa) => {
            const Icon = qa.icon;
            return (
              <button
                key={qa.id}
                id={qa.id}
                type="button"
                onClick={qa.onClick}
                className="bg-white border border-slate-200 hover:border-teal-300 rounded-2xl p-3.5 text-left transition hover:shadow-sm active:scale-[0.99] flex items-center gap-3"
              >
                <span className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${qa.color}`}>
                  <Icon className="w-4.5 h-4.5" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 truncate">{qa.label}</div>
                  <div className="text-[11px] text-slate-500 truncate">{qa.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Watchlist & Recent Sales */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-white border border-slate-200 rounded-3xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Low-Stock Watchlist</h2>
            <button
              type="button"
              onClick={() => onNavigate('inventory', 'stock')}
              className="text-xs font-semibold text-teal-700 hover:text-teal-800 inline-flex items-center gap-0.5"
            >
              Inventory <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {lowStockItems.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">All products are above their minimum stock threshold.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {lowStockItems.map((item) => (
                <div key={item.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">{item.name}</div>
                    <div className="text-[11px] text-slate-500 font-mono">{item.sku} · Min {item.minStock}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-bold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-full tabular-nums">
                      {item.stock} left
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('inventory', 'purchase')}
                      className="text-[11px] font-semibold text-teal-700 hover:underline"
                    >
                      Restock
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-3xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Recent Sales Invoices</h2>
            <button
              type="button"
              onClick={() => onNavigate('pos', 'invoices')}
              className="text-xs font-semibold text-teal-700 hover:text-teal-800 inline-flex items-center gap-0.5"
            >
              View All <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {data.sales.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">No sales recorded yet. Start from POS.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.sales.slice(0, 5).map((sale) => (
                <button
                  key={sale.id}
                  type="button"
                  onClick={() => onOpenReceipt({ type: 'invoice', doc: sale })}
                  className="w-full py-2.5 flex items-center justify-between gap-2 text-left hover:bg-slate-50/80 rounded-xl px-1 transition"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">
                      {sale.id} · {sale.customerName}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {sale.date} · {sale.paymentMethod}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-extrabold text-slate-900 tabular-nums">{formatLKR(sale.total)}</div>
                    <span
                      className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                        sale.balanceDue > 0
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {sale.balanceDue > 0 ? `Due ${formatLKR(sale.balanceDue)}` : 'Paid'}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
