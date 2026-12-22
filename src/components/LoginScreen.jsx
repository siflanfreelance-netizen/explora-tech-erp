import React from 'react';
import { ShieldCheck, Calculator, ArrowRight, Store, Lock } from 'lucide-react';

export default function LoginScreen({ business, onSelectRole }) {
  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 mx-auto rounded-[22px] bg-slate-900 flex items-center justify-center shadow-lg">
            <img src="./icons/icon-192.svg" alt="Explora Tech" className="w-14 h-14 rounded-[18px]" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{business.name} ERP</h1>
            <p className="text-sm text-slate-600 mt-0.5">{business.tagline}</p>
            <p className="text-xs text-slate-500 mt-1 flex items-center justify-center gap-1">
              <Store className="w-3.5 h-3.5 text-teal-700" />
              {business.address}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-[28px] p-5 shadow-sm border border-slate-200/80 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-bold text-slate-900">Choose Workspace Role</h2>
            <span className="text-[11px] font-semibold text-teal-800 bg-teal-50 px-2.5 py-1 rounded-full">
              LKR · Non-VAT
            </span>
          </div>

          <button
            id="login-role-admin"
            type="button"
            onClick={() => onSelectRole('Admin')}
            className="w-full text-left p-4 rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-teal-50/60 hover:border-teal-300 transition flex items-start gap-3.5 group"
          >
            <div className="w-11 h-11 rounded-2xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-slate-900">Admin (Shop Owner)</span>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-teal-700 group-hover:translate-x-0.5 transition" />
              </div>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Full access to POS, Inventory, Purchases, Accounting, Shop Settings, and Reset Demo Data.
              </p>
            </div>
          </button>

          <button
            id="login-role-accountant"
            type="button"
            onClick={() => onSelectRole('Accountant')}
            className="w-full text-left p-4 rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-emerald-50/60 hover:border-emerald-300 transition flex items-start gap-3.5 group"
          >
            <div className="w-11 h-11 rounded-2xl bg-teal-700 text-white flex items-center justify-center shrink-0">
              <Calculator className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-slate-900">Accountant</span>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-teal-700 group-hover:translate-x-0.5 transition" />
              </div>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Full access to Cash Book, Expenses, General Ledger, Reports, and Payment Reconciliation. Product pricing &amp; settings are read-only.
              </p>
            </div>
          </button>

          <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1.5 pt-2">
            <Lock className="w-3.5 h-3.5 text-slate-400" />
            Switch roles anytime in More → Role &amp; Access.
          </p>
        </div>

        <p className="text-center text-xs text-slate-500">
          Offline-ready retail workspace with automatic JSON backup support.
        </p>
      </div>
    </div>
  );
}
