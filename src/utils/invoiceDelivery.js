import { Capacitor } from '@capacitor/core';
import { formatLKR } from '../data/initialData.js';

export const isWalkInCustomer = (customer) => {
  if (!customer) return true;
  if (customer.id === 'c-walkin') return true;
  return String(customer.name || '').trim().toLowerCase() === 'walk-in customer';
};

export const normalizeWhatsAppNumber = (rawPhone) => {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  // Convert Sri Lankan local format (e.g. 0771234567) to international format (94771234567)
  if (digits.length === 10 && digits.startsWith('0')) {
    return `94${digits.slice(1)}`;
  }
  // Convert 9-digit Sri Lankan mobile shorthand (e.g. 771234567) to 94771234567
  if (digits.length === 9 && digits.startsWith('7')) {
    return `94${digits}`;
  }
  return digits;
};

export const getPaymentStatusLabel = (doc) => {
  const status = doc.status || (Number(doc.balanceDue) <= 0 ? 'Paid' : Number(doc.amountPaid) > 0 ? 'Partial' : 'Unpaid');
  if (status === 'Partial') {
    return `Partial — Paid ${formatLKR(doc.amountPaid)} | Balance Due ${formatLKR(doc.balanceDue)}`;
  }
  if (status === 'Unpaid') {
    return `Unpaid — Balance Due ${formatLKR(doc.balanceDue ?? doc.total)}`;
  }
  return 'Paid';
};

export const buildInvoiceMessage = (doc, business, { isQuote = false } = {}) => {
  const customerName = doc.customerName || 'Valued Customer';
  const greeting = `Hello ${customerName},`;
  const intro = isQuote
    ? `Thank you for your interest in ${business.name}. Here is your quotation:`
    : `Thank you for shopping with ${business.name}! Here is your invoice summary:`;

  const lines = (doc.items || [])
    .map((item) => `• ${item.name} (${item.qty} × ${formatLKR(item.price)}) = ${formatLKR(item.qty * item.price)}`)
    .join('\n');

  const discountLine = Number(doc.discount) > 0 ? `\nDiscount: -${formatLKR(doc.discount)}` : '';
  const tail = isQuote
    ? `Valid Until: ${doc.validUntil || '7 days'}`
    : `Payment Status: ${getPaymentStatusLabel(doc)}\nPayment Method: ${doc.paymentMethod || 'Cash'}`;

  return [
    greeting,
    '',
    intro,
    '',
    `${isQuote ? 'Quotation' : 'Invoice'} No: ${doc.id}`,
    `Date: ${doc.date}`,
    '',
    lines,
    '',
    `Subtotal: ${formatLKR(doc.subtotal)}${discountLine}`,
    `Total Amount: ${formatLKR(doc.total)}`,
    tail,
    '',
    `${business.name}`,
    business.address,
    `Tel: ${business.phone}`,
  ].join('\n');
};

const launchExternalUrl = (url, { preferNewTab = true } = {}) => {
  if (Capacitor.isNativePlatform()) {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.target = '_self';
    anchor.rel = 'noopener noreferrer';
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    window.setTimeout(() => anchor.remove(), 250);
    return;
  }

  if (preferNewTab) {
    window.open(url, '_blank', 'noopener,noreferrer');
  } else {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    window.setTimeout(() => anchor.remove(), 250);
  }
};

export const buildWhatsAppUrl = (doc, business, { isQuote = false, overridePhone } = {}) => {
  const phone = normalizeWhatsAppNumber(overridePhone ?? doc.customerPhone);
  const message = buildInvoiceMessage(doc, business, { isQuote });
  const encoded = encodeURIComponent(message);
  return phone ? `https://wa.me/${phone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
};

export const triggerWhatsAppDelivery = (doc, business, options = {}) => {
  const url = buildWhatsAppUrl(doc, business, options);
  launchExternalUrl(url, { preferNewTab: true });
  return url;
};

export const buildEmailMailtoUrl = (doc, business, { isQuote = false, overrideEmail } = {}) => {
  const recipient = String(overrideEmail ?? doc.customerEmail ?? '').trim();
  const label = isQuote ? 'Quotation' : 'Sales Invoice';
  const subject = `${label} ${doc.id} from ${business.name}`;
  const body = `${buildInvoiceMessage(doc, business, { isQuote })}\n\nNote: You can save or share the PDF copy directly from Explora Tech ERP.`;
  return `mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
};

export const triggerEmailDelivery = (doc, business, options = {}) => {
  const url = buildEmailMailtoUrl(doc, business, options);
  launchExternalUrl(url, { preferNewTab: false });
  return url;
};
