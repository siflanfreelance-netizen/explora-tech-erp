import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Calculator,
  LogOut,
  Store,
  Download,
  Upload,
  RefreshCw,
  Lock,
  Save,
  AlertTriangle,
} from 'lucide-react';

export default function MoreModule({
  data,
  role,
  onSwitchRole,
  onSignOut,
  onUpdateBusiness,
  onExportJson,
  onImportJson,
  onResetDemoData,
}) {
  const isAdmin = role === 'Admin';
  const [form, setForm] = useState(data.business);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setForm(data.business);
  }, [data.business]);

  const handleSaveSettings = (e) => {
    e.preventDefault();
    if (!isAdmin) return;
    onUpdateBusiness(form);
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight text-slate-900">More &amp; Settings</h1>
        <p className="text-xs text-slate-500">Role switching, shop profile, offline JSON backups, and demo data</p>
      </div>

      {/* Role & Access */}
      <section className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900">Role &amp; Access</h2>
          <button
            type="button"
            onClick={onSignOut}
            className="text-xs font-bold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1"
          >
            <LogOut className="w-3.5 h-3.5" /> Login Screen
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            id="switch-role-admin"
            type="button"
            onClick={() => onSwitchRole('Admin')}
            className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 transition ${
              isAdmin
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-slate-300'
            }`}
          >
            <ShieldCheck className="w-5 h-5 shrink-0" />
            <div>
              <div className="text-xs font-bold">Admin (Shop Owner)</div>
              <div className={`text-[11px] ${isAdmin ? 'text-slate-300' : 'text-slate-500'}`}>Full edit &amp; settings access</div>
            </div>
          </button>

          <button
            id="switch-role-accountant"
            type="button"
            onClick={() => onSwitchRole('Accountant')}
            className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 transition ${
              !isAdmin
                ? 'bg-teal-700 text-white border-teal-700'
                : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-slate-300'
            }`}
          >
            <Calculator className="w-5 h-5 shrink-0" />
            <div>
              <div className="text-xs font-bold">Accountant</div>
              <div className={`text-[11px] ${!isAdmin ? 'text-teal-100' : 'text-slate-500'}`}>Read-only pricing &amp; settings</div>
            </div>
          </button>
        </div>
      </section>

      {/* Shop Settings */}
      <form onSubmit={handleSaveSettings} className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Store className="w-4 h-4 text-teal-700" />
            <h2 className="text-sm font-bold text-slate-900">Shop Settings</h2>
          </div>
          {!isAdmin && (
            <span
              id="settings-readonly-badge"
              className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600"
            >
              <Lock className="w-3 h-3" /> Read-only
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] font-semibold text-slate-600">Shop Name</label>
            <input
              type="text"
              disabled={!isAdmin}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs disabled:opacity-70"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-600">Tagline</label>
            <input
              type="text"
              disabled={!isAdmin}
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs disabled:opacity-70"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-600">Phone (WhatsApp)</label>
            <input
              type="text"
              disabled={!isAdmin}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs disabled:opacity-70"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-600">Tax Mode &amp; Currency</label>
            <input
              type="text"
              disabled
              value={`${form.currency} · ${form.taxMode}`}
              className="w-full mt-1 px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-600"
            />
          </div>
        </div>

        <div>
          <label className="text-[11px] font-semibold text-slate-600">Address</label>
          <input
            type="text"
            disabled={!isAdmin}
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs disabled:opacity-70"
          />
        </div>

        <div>
          <label className="text-[11px] font-semibold text-slate-600">Receipt Footer Message</label>
          <textarea
            rows={2}
            disabled={!isAdmin}
            value={form.receiptFooter}
            onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })}
            className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs disabled:opacity-70"
          />
        </div>

        {isAdmin && (
          <button
            type="submit"
            className="px-4 py-2.5 bg-teal-700 hover:bg-teal-800 text-white rounded-2xl text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" /> Save Shop Settings
          </button>
        )}
      </form>

      {/* Backup & Restore */}
      <section className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 space-y-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Offline Backup &amp; Restore</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Data is saved automatically on this device. Export JSON backups regularly or restore onto another device.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            id="btn-export-json"
            type="button"
            onClick={onExportJson}
            className="py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Download className="w-4 h-4" /> Export JSON Backup
          </button>
          <label
            htmlFor="input-import-json"
            className="py-3 px-4 bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-200 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-4 h-4" /> Import JSON Restore
            <input id="input-import-json" type="file" accept="application/json,.json" onChange={onImportJson} className="hidden" />
          </label>
        </div>
      </section>

      {/* Reset Demo Data (Admin Only) */}
      {isAdmin && (
        <section className="bg-rose-50/60 border border-rose-200 rounded-3xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-rose-950">Reset Demo Data</h2>
            <p className="text-xs text-rose-800/80">Restore all 6 sample products, opening balances, and demo transactions.</p>
          </div>
          <button
            id="btn-reset-demo"
            type="button"
            onClick={() => setConfirmReset(true)}
            className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl text-xs font-bold inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-4 h-4" /> Reset Demo Data
          </button>
        </section>
      )}

      {/* Confirmation Modal */}
      {confirmReset && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm demo data reset"
        >
          <div className="bg-white w-full max-w-xs rounded-3xl p-5 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Reset All Data?</h3>
                <p className="text-xs text-slate-600 mt-1">
                  This replaces all current invoices, purchases, expenses, and journal entries with Explora Tech&apos;s default demo dataset.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-2xl text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetDemoData();
                  setConfirmReset(false);
                }}
                className="py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl text-xs font-bold"
              >
                Yes, Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
