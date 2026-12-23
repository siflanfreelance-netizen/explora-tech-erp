import React, { useState } from 'react';
import {
  X,
  Printer,
  MessageCircle,
  Mail,
  FileDown,
  CheckCircle2,
  FileText,
  Loader2,
} from 'lucide-react';
import { formatLKR } from '../data/initialData.js';
import {
  triggerWhatsAppDelivery,
  triggerEmailDelivery,
} from '../utils/invoiceDelivery.js';
import { exportInvoicePdf } from '../utils/invoicePdf.js';

const getStatusBadgeClasses = (status) => {
  if (status === 'Unpaid') return 'bg-rose-100 text-rose-800 border-rose-200';
  if (status === 'Partial') return 'bg-amber-100 text-amber-900 border-amber-200';
  if (status === 'Open' || status === 'Converted') return 'bg-sky-100 text-sky-800 border-sky-200';
  return 'bg-emerald-100 text-emerald-800 border-emerald-200';
};

export default function ReceiptModal({ business, payload, onClose, showToast }) {
  const [exportingPdf, setExportingPdf] = useState(false);

  if (!payload || !payload.doc) return null;

  const isQuote = payload.type === 'quote';
  const doc = payload.doc;
  const justIssued = Boolean(payload.justIssued);
  const statusLabel = isQuote
    ? doc.status || 'Open'
    : doc.status || (Number(doc.balanceDue) <= 0 ? 'Paid' : Number(doc.amountPaid) > 0 ? 'Partial' : 'Unpaid');

  const handleExportPdf = async () => {
    try {
      setExportingPdf(true);
      const result = await exportInvoicePdf(doc, business, { isQuote });
      if (showToast) {
        showToast(
          result.mode === 'native-share'
            ? `PDF ready to save or share: ${result.fileName}`
            : `Downloaded ${result.fileName}`
        );
      }
    } catch (err) {
      console.error('PDF export failed:', err);
      if (showToast) {
        showToast('Could not generate PDF. Try Print instead.', 'error');
      }
    } finally {
      setExportingPdf(false);
    }
  };

  const handleShareWhatsApp = () => {
    triggerWhatsAppDelivery(doc, business, { isQuote });
  };

  const handleShareEmail = () => {
    triggerEmailDelivery(doc, business, { isQuote });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isQuote ? 'Quotation preview' : 'Invoice receipt preview'}
    >
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
        {/* Top Modal Header */}
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between no-print">
          <div className="flex items-center gap-2">
            {isQuote ? (
              <FileText className="w-4.5 h-4.5 text-sky-700" />
            ) : (
              <CheckCircle2 className="w-4.5 h-4.5 text-emerald-700" />
            )}
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
              {isQuote ? 'Quotation Preview' : justIssued ? 'Invoice Issued' : 'View Invoice'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close invoice modal"
            className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Friendly Confirmation Banner */}
        {!isQuote && justIssued && (
          <div
            id="invoice-issued-banner"
            className="mx-4 mt-3 px-3.5 py-2.5 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-2 text-xs font-bold text-emerald-900 no-print"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Invoice #{doc.id} issued! Ready to send or download PDF.</span>
          </div>
        )}

        {/* Printable Invoice Content */}
        <div className="printable-area p-5 overflow-y-auto space-y-4">
          <div className="text-center border-b border-dashed border-slate-300 pb-3.5 space-y-0.5">
            <div className="text-lg font-extrabold tracking-tight text-slate-900">{business.name}</div>
            <div className="text-xs text-slate-600">{business.tagline}</div>
            <div className="text-[11px] text-slate-500">{business.address}</div>
            <div className="text-[11px] text-slate-500">
              {[business.phone, business.email].filter(Boolean).join(' · ')}
            </div>
            <div className="pt-2 flex items-center justify-center gap-2">
              <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                {isQuote ? 'Quotation (Non-VAT)' : 'Sales Invoice (Non-VAT)'}
              </span>
              <span
                id="modal-payment-status-badge"
                className={`inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${getStatusBadgeClasses(statusLabel)}`}
              >
                {statusLabel}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-y-1.5 text-xs">
            <span className="text-slate-500">{isQuote ? 'Quote No.' : 'Invoice No.'}</span>
            <span className="text-right font-mono font-bold text-slate-900">{doc.id}</span>
            <span className="text-slate-500">Date</span>
            <span className="text-right text-slate-900">{doc.date}</span>
            <span className="text-slate-500">Customer</span>
            <span className="text-right font-bold text-slate-900">{doc.customerName}</span>
            {doc.customerPhone && (
              <>
                <span className="text-slate-500">WhatsApp</span>
                <span className="text-right font-mono text-slate-700">{doc.customerPhone}</span>
              </>
            )}
            {doc.customerEmail && (
              <>
                <span className="text-slate-500">Email</span>
                <span className="text-right text-slate-700 truncate">{doc.customerEmail}</span>
              </>
            )}
            {isQuote && doc.validUntil && (
              <>
                <span className="text-slate-500">Valid Until</span>
                <span className="text-right text-slate-900">{doc.validUntil}</span>
              </>
            )}
          </div>

          {/* Itemized Table */}
          <div className="border-t border-b border-dashed border-slate-300 py-3 space-y-2">
            {(doc.items || []).map((item, idx) => (
              <div key={`${item.sku || item.productId || item.name}-${idx}`} className="flex justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900">{item.name}</div>
                  <div className="text-[11px] text-slate-500 tabular-nums">
                    {item.qty} × {formatLKR(item.price)}
                  </div>
                </div>
                <div className="font-bold text-slate-900 tabular-nums shrink-0">
                  {formatLKR(item.qty * item.price)}
                </div>
              </div>
            ))}
          </div>

          {/* Totals Summary */}
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatLKR(doc.subtotal)}</span>
            </div>
            {Number(doc.discount) > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span className="tabular-nums">-{formatLKR(doc.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-1.5 border-t border-slate-200">
              <span>Grand Total</span>
              <span className="tabular-nums">{formatLKR(doc.total)}</span>
            </div>
            {!isQuote && (
              <>
                <div className="flex justify-between text-slate-600 pt-1">
                  <span>Payment Method</span>
                  <span className="font-semibold text-slate-900">{doc.paymentMethod}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Amount Paid</span>
                  <span className="tabular-nums font-semibold text-emerald-700">{formatLKR(doc.amountPaid)}</span>
                </div>
                {Number(doc.balanceDue) > 0 && (
                  <div className="flex justify-between text-rose-700 font-bold">
                    <span>Balance Due</span>
                    <span className="tabular-nums">{formatLKR(doc.balanceDue)}</span>
                  </div>
                )}
              </>
            )}
          </div>

          <p className="text-[11px] text-center text-slate-500 pt-2 border-t border-slate-100 leading-relaxed">
            {business.receiptFooter}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-2 no-print">
          <button
            id="btn-modal-export-pdf"
            type="button"
            disabled={exportingPdf}
            onClick={handleExportPdf}
            className="w-full py-2.5 px-4 bg-white hover:bg-slate-100 text-slate-900 border border-slate-300 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            {exportingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileDown className="w-4 h-4" />}
            {exportingPdf ? 'Generating PDF...' : 'Export / Download PDF'}
          </button>

          <div className="grid grid-cols-3 gap-2">
            <button
              id="btn-modal-whatsapp"
              type="button"
              onClick={handleShareWhatsApp}
              className="py-2.5 px-2 bg-[#25D366] hover:bg-[#1fb858] text-white rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
            >
              <MessageCircle className="w-4 h-4" /> WhatsApp
            </button>
            <button
              id="btn-modal-email"
              type="button"
              onClick={handleShareEmail}
              className="py-2.5 px-2 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
            >
              <Mail className="w-4 h-4" /> Email
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="py-2.5 px-2 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
            >
              <Printer className="w-4 h-4" /> Print
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
