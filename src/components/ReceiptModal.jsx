import React from 'react';
import { X, Printer, Share2, CheckCircle2, FileText } from 'lucide-react';
import { formatLKR } from '../data/initialData.js';

export default function ReceiptModal({ business, payload, onClose }) {
  if (!payload || !payload.doc) return null;

  const isQuote = payload.type === 'quote';
  const doc = payload.doc;

  const handleShareWhatsApp = () => {
    const header = isQuote ? 'QUOTATION' : 'TAX-FREE INVOICE (Non-VAT)';
    const lines = (doc.items || [])
      .map((item) => `• ${item.name} (${item.qty} × ${formatLKR(item.price)}) = ${formatLKR(item.price * item.qty)}`)
      .join('\n');

    const discountLine = doc.discount > 0 ? `\nDiscount: -${formatLKR(doc.discount)}` : '';
    const paymentLine = isQuote
      ? `\nValid Until: ${doc.validUntil || '7 days'}`
      : `\nPayment Mode: ${doc.paymentMethod}\nPaid: ${formatLKR(doc.amountPaid)}\nBalance Due: ${formatLKR(doc.balanceDue)}`;

    const message = `*${business.name}*\n${business.tagline}\n${business.address}\nTel: ${business.phone}\n\n*${header}*\nRef: ${doc.id}\nDate: ${doc.date}\nCustomer: ${doc.customerName}\n\n${lines}\n\nSubtotal: ${formatLKR(doc.subtotal)}${discountLine}\n*Total: ${formatLKR(doc.total)}*${paymentLine}\n\n${business.receiptFooter}`;

    const cleanedPhone = String(doc.customerPhone || '').replace(/\D/g, '');
    const waUrl = cleanedPhone
      ? `https://wa.me/${cleanedPhone}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isQuote ? 'Quotation preview' : 'Invoice receipt preview'}
    >
      <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between no-print">
          <div className="flex items-center gap-2">
            {isQuote ? (
              <FileText className="w-4 h-4 text-sky-700" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            )}
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
              {isQuote ? 'Quotation Preview' : 'Invoice Receipt'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt modal"
            className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <div className="printable-area p-5 overflow-y-auto space-y-4">
          <div className="text-center border-b border-dashed border-slate-300 pb-3.5 space-y-0.5">
            <div className="text-lg font-extrabold tracking-tight text-slate-900">{business.name}</div>
            <div className="text-xs text-slate-600">{business.tagline}</div>
            <div className="text-[11px] text-slate-500">{business.address}</div>
            <div className="text-[11px] text-slate-500">{business.phone}</div>
            <div className="pt-2">
              <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                {isQuote ? 'Quotation (Non-VAT)' : 'Retail Invoice (Non-VAT)'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-y-1 text-xs">
            <span className="text-slate-500">{isQuote ? 'Quote No.' : 'Invoice No.'}</span>
            <span className="text-right font-mono font-semibold text-slate-900">{doc.id}</span>
            <span className="text-slate-500">Date</span>
            <span className="text-right text-slate-900">{doc.date}</span>
            <span className="text-slate-500">Customer</span>
            <span className="text-right font-semibold text-slate-900">{doc.customerName}</span>
            {doc.customerPhone && (
              <>
                <span className="text-slate-500">Phone</span>
                <span className="text-right font-mono text-slate-700">{doc.customerPhone}</span>
              </>
            )}
            {isQuote && doc.validUntil && (
              <>
                <span className="text-slate-500">Valid Until</span>
                <span className="text-right text-slate-900">{doc.validUntil}</span>
              </>
            )}
          </div>

          <div className="border-t border-b border-dashed border-slate-300 py-3 space-y-2">
            {(doc.items || []).map((item, idx) => (
              <div key={`${item.sku || item.productId}-${idx}`} className="flex justify-between gap-2 text-xs">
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

          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatLKR(doc.subtotal)}</span>
            </div>
            {Number(doc.discount) > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount (Flat LKR)</span>
                <span className="tabular-nums">-{formatLKR(doc.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-1.5 border-t border-slate-200">
              <span>Net Total</span>
              <span className="tabular-nums">{formatLKR(doc.total)}</span>
            </div>
            {!isQuote && (
              <>
                <div className="flex justify-between text-slate-600 pt-1">
                  <span>Payment Mode</span>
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

        <div className="p-4 bg-slate-50 border-t border-slate-200 grid grid-cols-2 gap-2.5 no-print">
          <button
            type="button"
            onClick={handleShareWhatsApp}
            className="py-2.5 px-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
          >
            <Share2 className="w-4 h-4" /> WhatsApp
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="py-2.5 px-3 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
          >
            <Printer className="w-4 h-4" /> Print / PDF
          </button>
        </div>
      </div>
    </div>
  );
}
