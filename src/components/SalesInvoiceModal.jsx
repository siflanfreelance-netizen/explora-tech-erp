import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  ReceiptText,
  Search,
  UserPlus,
  Plus,
  Minus,
  Trash2,
  MessageCircle,
  Mail,
  Check,
  ChevronDown,
  PackagePlus,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { formatLKR } from '../data/initialData.js';
import { round2 } from '../utils/accounting.js';
import {
  isWalkInCustomer,
  triggerWhatsAppDelivery,
  triggerEmailDelivery,
} from '../utils/invoiceDelivery.js';

const PAYMENT_STATUSES = [
  { id: 'Paid', label: 'Paid', activeClass: 'bg-emerald-600 text-white border-emerald-600 shadow-sm' },
  { id: 'Partial', label: 'Partial', activeClass: 'bg-amber-500 text-white border-amber-500 shadow-sm' },
  { id: 'Unpaid', label: 'Unpaid', activeClass: 'bg-rose-600 text-white border-rose-600 shadow-sm' },
];

const PAYMENT_CHANNELS = ['Cash', 'Card', 'Bank Transfer'];

const mapCartToRows = (items = []) =>
  items.map((item, idx) => ({
    rowId: `row-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    productId: item.productId || null,
    sku: item.sku || '',
    name: item.name || '',
    qty: Number(item.qty) || 1,
    price: Number(item.price) || 0,
    cost: Number(item.cost) || 0,
    maxStock: item.maxStock ?? null,
  }));

export default function SalesInvoiceModal({
  isOpen,
  data,
  initialItems = [],
  initialDiscount = '',
  initialCustomerId = 'c-walkin',
  onClose,
  onAddCustomer,
  onUpdateCustomerContact,
  onIssueInvoice,
  showToast,
}) {
  const [customerId, setCustomerId] = useState('c-walkin');
  const [customerDropdownOpen, setCustomerDropdownOpen] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '', email: '' });

  const [rows, setRows] = useState([]);
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [productSearch, setProductSearch] = useState('');

  const [discountInput, setDiscountInput] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('Paid'); // 'Paid' | 'Partial' | 'Unpaid'
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [partialPaidInput, setPartialPaidInput] = useState('');

  const [autoWhatsApp, setAutoWhatsApp] = useState(false);
  const [autoEmail, setAutoEmail] = useState(false);
  const [inlinePhone, setInlinePhone] = useState('');
  const [inlineEmail, setInlineEmail] = useState('');

  // Initialize fresh state each time the modal opens
  useEffect(() => {
    if (!isOpen) return;
    const startingId = data.customers.some((c) => c.id === initialCustomerId)
      ? initialCustomerId
      : data.customers[0]?.id || 'c-walkin';
    const customer = data.customers.find((c) => c.id === startingId);

    setCustomerId(startingId);
    setCustomerDropdownOpen(false);
    setCustomerSearch('');
    setShowAddCustomer(false);
    setNewCustomer({ name: '', phone: '', email: '' });

    setRows(mapCartToRows(initialItems));
    setShowProductPicker(false);
    setProductSearch('');

    setDiscountInput(initialDiscount ? String(initialDiscount) : '');
    setPaymentStatus('Paid');
    setPaymentMethod('Cash');
    setPartialPaidInput('');

    if (customer && !isWalkInCustomer(customer)) {
      setAutoWhatsApp(Boolean(customer.phone?.trim()));
      setAutoEmail(Boolean(customer.email?.trim()));
      setInlinePhone(customer.phone || '');
      setInlineEmail(customer.email || '');
    } else {
      setAutoWhatsApp(false);
      setAutoEmail(false);
      setInlinePhone('');
      setInlineEmail('');
    }
  }, [isOpen]);

  const selectedCustomer = useMemo(
    () =>
      data.customers.find((c) => c.id === customerId) ||
      data.customers[0] || { id: 'c-walkin', name: 'Walk-in Customer', phone: '', email: '' },
    [data.customers, customerId]
  );

  const isWalkIn = isWalkInCustomer(selectedCustomer);

  // Sync auto-send toggles whenever the selected customer changes
  const selectCustomer = (customer) => {
    setCustomerId(customer.id);
    setCustomerDropdownOpen(false);
    setCustomerSearch('');
    if (isWalkInCustomer(customer)) {
      setAutoWhatsApp(false);
      setAutoEmail(false);
      setInlinePhone('');
      setInlineEmail('');
    } else {
      setAutoWhatsApp(Boolean(customer.phone?.trim()));
      setAutoEmail(Boolean(customer.email?.trim()));
      setInlinePhone(customer.phone || '');
      setInlineEmail(customer.email || '');
    }
  };

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return data.customers;
    return data.customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        String(c.phone || '').toLowerCase().includes(q) ||
        String(c.email || '').toLowerCase().includes(q)
    );
  }, [data.customers, customerSearch]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return data.products;
    return data.products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [data.products, productSearch]);

  const handleSaveNewCustomer = (e) => {
    e.preventDefault();
    if (!newCustomer.name.trim()) {
      showToast('Please enter a customer name', 'error');
      return;
    }
    const created = {
      name: newCustomer.name.trim(),
      phone: newCustomer.phone.trim(),
      email: newCustomer.email.trim(),
    };
    const createdId = onAddCustomer(created);
    if (createdId) {
      selectCustomer({ id: createdId, ...created });
    }
    setNewCustomer({ name: '', phone: '', email: '' });
    setShowAddCustomer(false);
  };

  const addCatalogProduct = (product) => {
    if (product.stock <= 0) {
      showToast(`${product.name} is out of stock`, 'error');
      return;
    }
    setRows((prev) => {
      const existing = prev.find((r) => r.productId === product.id);
      if (existing) {
        if (existing.qty >= product.stock) {
          showToast(`Only ${product.stock} in stock`, 'error');
          return prev;
        }
        return prev.map((r) => (r.productId === product.id ? { ...r, qty: r.qty + 1 } : r));
      }
      return [
        ...prev,
        {
          rowId: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          productId: product.id,
          sku: product.sku,
          name: product.name,
          qty: 1,
          price: Number(product.price) || 0,
          cost: Number(product.cost) || 0,
          maxStock: product.stock,
        },
      ];
    });
    setShowProductPicker(false);
    setProductSearch('');
  };

  const addCustomRow = () => {
    setRows((prev) => [
      ...prev,
      {
        rowId: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        productId: null,
        sku: '',
        name: '',
        qty: 1,
        price: 0,
        cost: 0,
        maxStock: null,
      },
    ]);
  };

  const updateRow = (rowId, field, value) => {
    setRows((prev) =>
      prev.map((row) => {
        if (row.rowId !== rowId) return row;
        if (field === 'qty') {
          const parsed = Math.max(1, Math.floor(Number(value) || 1));
          if (row.productId && row.maxStock !== null && parsed > row.maxStock) {
            showToast(`Only ${row.maxStock} in stock for ${row.name}`, 'error');
            return { ...row, qty: row.maxStock };
          }
          return { ...row, qty: parsed };
        }
        if (field === 'price') {
          return { ...row, price: Math.max(0, Number(value) || 0) };
        }
        return { ...row, [field]: value };
      })
    );
  };

  const stepRowQty = (rowId, delta) => {
    setRows((prev) =>
      prev.map((row) => {
        if (row.rowId !== rowId) return row;
        const nextQty = Math.max(1, row.qty + delta);
        if (row.productId && row.maxStock !== null && nextQty > row.maxStock) {
          showToast(`Only ${row.maxStock} in stock for ${row.name}`, 'error');
          return row;
        }
        return { ...row, qty: nextQty };
      })
    );
  };

  const removeRow = (rowId) => {
    setRows((prev) => prev.filter((r) => r.rowId !== rowId));
  };

  const subtotal = useMemo(
    () => round2(rows.reduce((sum, r) => sum + (Number(r.qty) || 0) * (Number(r.price) || 0), 0)),
    [rows]
  );
  const discount = Math.min(Math.max(0, Number(discountInput) || 0), subtotal);
  const grandTotal = round2(Math.max(0, subtotal - discount));
  const partialAmount = round2(Math.min(Math.max(0, Number(partialPaidInput) || 0), grandTotal));
  const partialBalanceDue = round2(Math.max(0, grandTotal - partialAmount));

  const handleSubmit = (e) => {
    e.preventDefault();

    if (rows.length === 0) {
      showToast('Add at least one item to issue the invoice', 'error');
      return;
    }

    const cleanedItems = rows.map((r) => ({
      productId: r.productId,
      sku: r.sku,
      name: String(r.name || '').trim(),
      qty: Math.max(1, Math.floor(Number(r.qty) || 0)),
      price: round2(Math.max(0, Number(r.price) || 0)),
      cost: round2(Math.max(0, Number(r.cost) || 0)),
    }));

    if (cleanedItems.some((item) => !item.name)) {
      showToast('Please enter a name for every item row', 'error');
      return;
    }
    if (grandTotal <= 0) {
      showToast('Grand total must be greater than Rs. 0.00', 'error');
      return;
    }

    if (paymentStatus === 'Partial') {
      if (partialAmount <= 0 || partialAmount >= grandTotal) {
        showToast('For Partial payment, enter an amount paid between Rs. 1 and the Grand Total', 'error');
        return;
      }
    }

    const effectivePhone = isWalkIn ? '' : inlinePhone.trim();
    const effectiveEmail = isWalkIn ? '' : inlineEmail.trim();

    if (!isWalkIn && autoWhatsApp && !effectivePhone) {
      showToast('Enter a WhatsApp number or turn off Auto-send via WhatsApp', 'error');
      return;
    }
    if (!isWalkIn && autoEmail && !effectiveEmail) {
      showToast('Enter an email address or turn off Auto-send via Email', 'error');
      return;
    }

    // Persist newly added WhatsApp/email back to the saved customer profile
    if (
      !isWalkIn &&
      onUpdateCustomerContact &&
      (effectivePhone !== (selectedCustomer.phone || '') || effectiveEmail !== (selectedCustomer.email || ''))
    ) {
      onUpdateCustomerContact(selectedCustomer.id, {
        phone: effectivePhone,
        email: effectiveEmail,
      });
    }

    const customerSnapshot = {
      id: selectedCustomer.id,
      name: selectedCustomer.name,
      phone: effectivePhone,
      email: effectiveEmail,
    };

    const createdInvoice = onIssueInvoice({
      items: cleanedItems,
      subtotal,
      discount,
      total: grandTotal,
      customer: customerSnapshot,
      paymentMethod: paymentStatus === 'Unpaid' ? 'Credit' : paymentMethod,
      paymentStatus,
      amountPaidInput: paymentStatus === 'Partial' ? partialAmount : undefined,
      fromSalesInvoice: true,
    });

    if (!createdInvoice) return;

    // Trigger selected delivery channels automatically for saved customers
    if (!isWalkIn) {
      if (autoWhatsApp && effectivePhone) {
        triggerWhatsAppDelivery(createdInvoice, data.business, { overridePhone: effectivePhone });
      }
      if (autoEmail && effectiveEmail) {
        if (autoWhatsApp && effectivePhone) {
          window.setTimeout(() => {
            triggerEmailDelivery(createdInvoice, data.business, { overrideEmail: effectiveEmail });
          }, 250);
        } else {
          triggerEmailDelivery(createdInvoice, data.business, { overrideEmail: effectiveEmail });
        }
      }
    }

    onClose(true);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="New Sales Invoice"
    >
      <div className="bg-white w-full sm:max-w-2xl rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 max-h-[95vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-2xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <ReceiptText className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 leading-tight">New Sales Invoice</h2>
              <p className="text-[11px] text-slate-500">Quick billing · Auto-saves &amp; generates PDF</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close Sales Invoice screen"
            onClick={() => onClose(false)}
            className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form id="sales-invoice-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {/* 1. Customer Selector */}
          <section className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-700">Customer</label>
              <button
                id="btn-invoice-add-customer"
                type="button"
                onClick={() => {
                  setShowAddCustomer((v) => !v);
                  setCustomerDropdownOpen(false);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition"
              >
                <UserPlus className="w-3.5 h-3.5" /> + Add Customer
              </button>
            </div>

            <div className="relative">
              <button
                id="invoice-customer-trigger"
                type="button"
                onClick={() => setCustomerDropdownOpen((v) => !v)}
                className="w-full px-3.5 py-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-2xl flex items-center justify-between gap-2 text-left transition"
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 truncate">{selectedCustomer.name}</div>
                  {!isWalkIn ? (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500 mt-0.5">
                      {selectedCustomer.phone && (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                          <MessageCircle className="w-3 h-3" /> {selectedCustomer.phone}
                        </span>
                      )}
                      {selectedCustomer.email && (
                        <span className="inline-flex items-center gap-1 text-blue-700 font-medium">
                          <Mail className="w-3 h-3" /> {selectedCustomer.email}
                        </span>
                      )}
                      {!selectedCustomer.phone && !selectedCustomer.email && (
                        <span>No WhatsApp or email saved yet</span>
                      )}
                    </div>
                  ) : (
                    <div className="text-[11px] text-slate-500">Tap to search saved customers</div>
                  )}
                </div>
                <ChevronDown className={`w-4 h-4 text-slate-500 shrink-0 transition ${customerDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {customerDropdownOpen && (
                <div className="absolute z-20 mt-1.5 w-full bg-white border border-slate-200 rounded-2xl shadow-xl p-2 space-y-2">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="invoice-customer-search"
                      type="text"
                      autoFocus
                      placeholder="Search name, phone, or email..."
                      value={customerSearch}
                      onChange={(e) => setCustomerSearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div className="max-h-48 overflow-y-auto divide-y divide-slate-100">
                    {filteredCustomers.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-4">No matching customers found.</p>
                    ) : (
                      filteredCustomers.map((c) => {
                        const selected = c.id === customerId;
                        return (
                          <button
                            key={c.id}
                            id={`invoice-customer-option-${c.id}`}
                            type="button"
                            onClick={() => selectCustomer(c)}
                            className={`w-full px-3 py-2.5 text-left rounded-xl transition flex items-center justify-between gap-2 ${
                              selected ? 'bg-blue-50 text-blue-900' : 'hover:bg-slate-50 text-slate-900'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold truncate">{c.name}</div>
                              <div className="text-[11px] text-slate-500 truncate">
                                {[c.phone, c.email].filter(Boolean).join(' · ') || 'Walk-in / No contact saved'}
                              </div>
                            </div>
                            {selected && <Check className="w-4 h-4 text-blue-600 shrink-0" />}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {showAddCustomer && (
              <div className="p-3.5 bg-blue-50/60 border border-blue-200 rounded-2xl space-y-2.5">
                <div className="text-xs font-bold text-blue-950">Add New Customer</div>
                <input
                  id="new-customer-name"
                  type="text"
                  placeholder="Customer Name *"
                  value={newCustomer.name}
                  onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    id="new-customer-phone"
                    type="tel"
                    placeholder="WhatsApp Number (e.g. 0771234567)"
                    value={newCustomer.phone}
                    onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                  />
                  <input
                    id="new-customer-email"
                    type="email"
                    placeholder="Email Address (optional)"
                    value={newCustomer.email}
                    onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    id="btn-save-invoice-customer"
                    type="button"
                    onClick={handleSaveNewCustomer}
                    className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold"
                  >
                    Save &amp; Select
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddCustomer(false)}
                    className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-600"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* 2. Line Items */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-700">
                Items ({rows.length})
              </label>
              <div className="flex items-center gap-2">
                <button
                  id="btn-invoice-add-product"
                  type="button"
                  onClick={() => setShowProductPicker((v) => !v)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-bold transition"
                >
                  <PackagePlus className="w-3.5 h-3.5" /> Add Product
                </button>
                <button
                  id="btn-invoice-add-custom"
                  type="button"
                  onClick={addCustomRow}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Custom Item
                </button>
              </div>
            </div>

            {showProductPicker && (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    autoFocus
                    placeholder="Search inventory products..."
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                  />
                </div>
                <div className="max-h-44 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {filteredProducts.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      disabled={p.stock <= 0}
                      onClick={() => addCatalogProduct(p)}
                      className="p-2.5 bg-white hover:bg-teal-50 disabled:opacity-50 border border-slate-200 rounded-xl text-left flex items-center justify-between gap-2 transition"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">{p.name}</div>
                        <div className="text-[10px] text-slate-500">{p.stock} available</div>
                      </div>
                      <span className="text-xs font-extrabold text-teal-800 tabular-nums shrink-0">
                        {formatLKR(p.price)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {rows.length === 0 ? (
              <div className="border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center space-y-1">
                <p className="text-xs font-semibold text-slate-600">No items added yet</p>
                <p className="text-[11px] text-slate-400">Tap &ldquo;Add Product&rdquo; or &ldquo;Custom Item&rdquo; above to start.</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {rows.map((row) => (
                  <div
                    key={row.rowId}
                    className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-2.5"
                  >
                    <div className="flex items-start gap-2">
                      <div className="flex-1">
                        <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide">
                          Item Name
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Fast Charger or Screen Guard"
                          value={row.name}
                          onChange={(e) => updateRow(row.rowId, 'name', e.target.value)}
                          className="w-full mt-0.5 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                        />
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${row.name || 'item'}`}
                        onClick={() => removeRow(row.rowId)}
                        className="mt-4 w-9 h-9 rounded-xl bg-white border border-slate-200 text-rose-500 hover:bg-rose-50 flex items-center justify-center shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-12 gap-2 items-end">
                      <div className="col-span-5">
                        <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide">
                          Quantity
                        </label>
                        <div className="mt-0.5 flex items-center gap-1">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            onClick={() => stepRowQty(row.rowId, -1)}
                            className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-700 shrink-0"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <input
                            type="number"
                            min="1"
                            value={row.qty}
                            onChange={(e) => updateRow(row.rowId, 'qty', e.target.value)}
                            className="w-full h-9 px-1 bg-white border border-slate-200 rounded-xl text-xs font-extrabold text-center tabular-nums"
                          />
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            onClick={() => stepRowQty(row.rowId, 1)}
                            className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-700 shrink-0"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="col-span-4">
                        <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide">
                          Unit Price (Rs.)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={row.price}
                          onChange={(e) => updateRow(row.rowId, 'price', e.target.value)}
                          className="w-full h-9 mt-0.5 px-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-right tabular-nums"
                        />
                      </div>

                      <div className="col-span-3 text-right pb-1">
                        <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide">Total</div>
                        <div className="text-xs font-extrabold text-slate-900 tabular-nums leading-tight mt-1">
                          {formatLKR(row.qty * row.price)}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 3. Payment Status */}
          <section className="space-y-2.5">
            <label className="text-xs font-bold text-slate-700">Payment Status</label>
            <div className="grid grid-cols-3 gap-2">
              {PAYMENT_STATUSES.map((st) => {
                const active = paymentStatus === st.id;
                return (
                  <button
                    key={st.id}
                    id={`status-${st.id.toLowerCase()}`}
                    type="button"
                    onClick={() => {
                      setPaymentStatus(st.id);
                      if (st.id === 'Partial' && !partialPaidInput && grandTotal > 0) {
                        setPartialPaidInput(String(Math.round(grandTotal / 2)));
                      }
                    }}
                    className={`py-2.5 rounded-2xl text-xs font-bold border transition ${
                      active ? st.activeClass : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>

            {paymentStatus !== 'Unpaid' && (
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                {PAYMENT_CHANNELS.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setPaymentMethod(ch)}
                    className={`py-2 rounded-xl text-[11px] font-bold border transition ${
                      paymentMethod === ch
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {ch}
                  </button>
                ))}
              </div>
            )}

            {paymentStatus === 'Partial' && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl grid grid-cols-2 gap-3 items-center">
                <div>
                  <label htmlFor="partial-amount-input" className="text-[11px] font-bold text-amber-900">
                    Amount Paid Now (Rs.)
                  </label>
                  <input
                    id="partial-amount-input"
                    type="number"
                    min="1"
                    max={grandTotal}
                    step="0.01"
                    value={partialPaidInput}
                    onChange={(e) => setPartialPaidInput(e.target.value)}
                    className="w-full mt-1 px-3 py-2 bg-white border border-amber-300 rounded-xl text-xs font-extrabold text-right tabular-nums"
                  />
                </div>
                <div className="text-right">
                  <div className="text-[11px] font-semibold text-amber-900">Balance Due</div>
                  <div className="text-base font-extrabold text-rose-700 tabular-nums mt-0.5">
                    {formatLKR(partialBalanceDue)}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* 4. Totals Summary */}
          <section className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Subtotal</span>
              <span className="font-bold text-slate-900 tabular-nums">{formatLKR(subtotal)}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="invoice-discount-input" className="text-xs text-slate-600">
                Discount (Optional, Rs.)
              </label>
              <input
                id="invoice-discount-input"
                type="number"
                min="0"
                step="10"
                placeholder="0.00"
                value={discountInput}
                onChange={(e) => setDiscountInput(e.target.value)}
                className="w-32 px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-right tabular-nums"
              />
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 pt-2.5">
              <span className="text-sm font-extrabold text-slate-900">Grand Total</span>
              <span className="text-lg font-extrabold text-blue-700 tabular-nums">{formatLKR(grandTotal)}</span>
            </div>
          </section>

          {/* 5. Smart Auto-Send Bar (Hidden for Walk-in Customer) */}
          {!isWalkIn && (
            <section
              id="autosend-delivery-bar"
              className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-3"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                Send Automatically to {selectedCustomer.name}
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="toggle-autosend-whatsapp"
                  className={`flex items-center justify-between gap-3 p-3 rounded-xl border cursor-pointer transition ${
                    autoWhatsApp
                      ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <input
                      id="toggle-autosend-whatsapp"
                      type="checkbox"
                      checked={autoWhatsApp}
                      onChange={(e) => setAutoWhatsApp(e.target.checked)}
                      className="w-4 h-4 accent-emerald-600 shrink-0"
                    />
                    <MessageCircle className={`w-4 h-4 shrink-0 ${autoWhatsApp ? 'text-emerald-600' : 'text-slate-400'}`} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold">Auto-send via WhatsApp</div>
                      <div className="text-[11px] opacity-80 truncate">
                        {inlinePhone ? inlinePhone : 'Add WhatsApp number below'}
                      </div>
                    </div>
                  </div>
                </label>

                {autoWhatsApp && !selectedCustomer.phone && (
                  <input
                    id="autosend-inline-phone"
                    type="tel"
                    placeholder="Enter WhatsApp number (e.g. 0771234567)"
                    value={inlinePhone}
                    onChange={(e) => setInlinePhone(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-xl text-xs"
                  />
                )}

                <label
                  htmlFor="toggle-autosend-email"
                  className={`flex items-center justify-between gap-3 p-3 rounded-xl border cursor-pointer transition ${
                    autoEmail
                      ? 'bg-blue-50 border-blue-400 text-blue-950'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <input
                      id="toggle-autosend-email"
                      type="checkbox"
                      checked={autoEmail}
                      onChange={(e) => setAutoEmail(e.target.checked)}
                      className="w-4 h-4 accent-blue-600 shrink-0"
                    />
                    <Mail className={`w-4 h-4 shrink-0 ${autoEmail ? 'text-blue-600' : 'text-slate-400'}`} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold">Auto-send via Email</div>
                      <div className="text-[11px] opacity-80 truncate">
                        {inlineEmail ? inlineEmail : 'Add email address below'}
                      </div>
                    </div>
                  </div>
                </label>

                {autoEmail && !selectedCustomer.email && (
                  <input
                    id="autosend-inline-email"
                    type="email"
                    placeholder="Enter customer email (e.g. name@example.com)"
                    value={inlineEmail}
                    onChange={(e) => setInlineEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-blue-300 rounded-xl text-xs"
                  />
                )}
              </div>
            </section>
          )}

        </form>

        {/* Fixed Footer Submit Action */}
        <div className="px-4 sm:px-5 py-3.5 bg-white border-t border-slate-200 shrink-0 safe-bottom">
          <button
            id="btn-issue-invoice"
            type="submit"
            form="sales-invoice-form"
            className="w-full py-3.5 px-4 bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2 shadow-md transition"
          >
            <CheckCircle2 className="w-5 h-5" />
            Issue Invoice · {formatLKR(grandTotal)}
          </button>
        </div>
      </div>
    </div>
  );
}
