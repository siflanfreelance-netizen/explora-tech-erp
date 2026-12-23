import React, { useMemo, useState } from 'react';
import {
  Search,
  ScanBarcode,
  Plus,
  Minus,
  Trash2,
  UserPlus,
  ShoppingBag,
  FileText,
  CreditCard,
  Banknote,
  Building2,
  Clock,
  CheckCircle2,
  X,
  ArrowRightCircle,
  Receipt,
  ReceiptText,
  FileDown,
} from 'lucide-react';
import { formatLKR, getTodayISO } from '../data/initialData.js';
import { exportInvoicePdf } from '../utils/invoicePdf.js';
import SalesInvoiceModal from './SalesInvoiceModal.jsx';

const PAYMENT_MODES = [
  { id: 'Cash', label: 'Cash', icon: Banknote },
  { id: 'Card', label: 'Card', icon: CreditCard },
  { id: 'Bank Transfer', label: 'Bank Transfer', icon: Building2 },
  { id: 'Credit', label: 'Credit', icon: Clock },
];

export default function PosModule({
  data,
  subTab,
  onSubTabChange,
  onCompleteSale,
  onSaveQuote,
  onConvertQuote,
  onDeleteQuote,
  onAddCustomer,
  onUpdateCustomerContact,
  onSettleCredit,
  onOpenReceipt,
  showToast,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [cart, setCart] = useState([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState(data.customers[0]?.id || 'c-walkin');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [discountInput, setDiscountInput] = useState('');
  const [showScanner, setShowScanner] = useState(false);
  const [scanInput, setScanInput] = useState('');
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '', email: '' });
  const [showSalesInvoice, setShowSalesInvoice] = useState(false);
  const [quotePaymentModes, setQuotePaymentModes] = useState({});
  const [settlementState, setSettlementState] = useState({});

  const categories = useMemo(() => {
    const unique = Array.from(new Set(data.products.map((p) => p.category)));
    return ['All', ...unique];
  }, [data.products]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return data.products.filter((p) => {
      const matchesCat = categoryFilter === 'All' || p.category === categoryFilter;
      const matchesQuery =
        !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [data.products, searchTerm, categoryFilter]);

  const addToCart = (product) => {
    if (product.stock <= 0) {
      showToast(`${product.name} is out of stock`, 'error');
      return;
    }
    setCart((prev) => {
      const existing = prev.find((item) => item.productId === product.id);
      if (existing) {
        if (existing.qty >= product.stock) {
          showToast(`Only ${product.stock} pcs available in stock`, 'error');
          return prev;
        }
        return prev.map((item) =>
          item.productId === product.id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          sku: product.sku,
          name: product.name,
          cost: Number(product.cost) || 0,
          price: Number(product.price) || 0,
          qty: 1,
          maxStock: product.stock,
        },
      ];
    });
  };

  const updateCartQty = (productId, delta) => {
    const product = data.products.find((p) => p.id === productId);
    const maxStock = product ? product.stock : 999;
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId !== productId) return item;
          const nextQty = item.qty + delta;
          if (nextQty > maxStock) {
            showToast(`Only ${maxStock} pcs available`, 'error');
            return item;
          }
          return { ...item, qty: nextQty };
        })
        .filter((item) => item.qty > 0)
    );
  };

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cart]
  );
  const discount = Math.min(Math.max(0, Number(discountInput) || 0), subtotal);
  const total = Math.max(0, subtotal - discount);

  const selectedCustomer =
    data.customers.find((c) => c.id === selectedCustomerId) || data.customers[0] || { id: 'c-walkin', name: 'Walk-in Customer', phone: '' };

  const handleCheckout = () => {
    if (cart.length === 0) {
      showToast('Add at least one product to the cart', 'error');
      return;
    }
    const ok = onCompleteSale({
      items: cart,
      subtotal,
      discount,
      total,
      customer: selectedCustomer,
      paymentMethod,
    });
    if (ok) {
      setCart([]);
      setDiscountInput('');
      setPaymentMethod('Cash');
    }
  };

  const handleSaveAsQuote = () => {
    if (cart.length === 0) {
      showToast('Add items to save a quotation', 'error');
      return;
    }
    onSaveQuote({
      items: cart,
      subtotal,
      discount,
      total,
      customer: selectedCustomer,
    });
    setCart([]);
    setDiscountInput('');
  };

  const handleScanSubmit = (e) => {
    e.preventDefault();
    const query = scanInput.trim().toLowerCase();
    if (!query) return;
    const match = data.products.find(
      (p) => p.sku.toLowerCase() === query || p.name.toLowerCase().includes(query)
    );
    if (!match) {
      showToast(`No product found for "${scanInput}"`, 'error');
      return;
    }
    addToCart(match);
    showToast(`Added ${match.name}`);
    setScanInput('');
    setShowScanner(false);
  };

  const handleCreateCustomer = (e) => {
    e.preventDefault();
    if (!newCustomer.name.trim()) return;
    const createdId = onAddCustomer({
      name: newCustomer.name.trim(),
      phone: newCustomer.phone.trim(),
      email: newCustomer.email.trim(),
    });
    if (createdId) {
      setSelectedCustomerId(createdId);
    }
    setNewCustomer({ name: '', phone: '', email: '' });
    setShowNewCustomer(false);
  };

  const handleQuickPdfExport = async (e, doc, isQuote = false) => {
    e.stopPropagation();
    try {
      const result = await exportInvoicePdf(doc, data.business, { isQuote });
      showToast(
        result.mode === 'native-share'
          ? `PDF ready to save or share: ${result.fileName}`
          : `Downloaded ${result.fileName}`
      );
    } catch (err) {
      console.error('Quick PDF export failed:', err);
      showToast('Could not generate PDF. Open the invoice to print instead.', 'error');
    }
  };

  const unpaidInvoices = data.sales.filter((s) => s.balanceDue > 0);
  const openQuotes = data.quotations.filter((q) => q.status === 'Open');

  const tabs = [
    { id: 'register', label: 'Register', badge: cart.length || null },
    { id: 'quotes', label: 'Quotes', badge: openQuotes.length || null },
    { id: 'credit', label: 'Credit', badge: unpaidInvoices.length || null },
    { id: 'invoices', label: 'Invoices', badge: data.sales.length || null },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900">POS &amp; Sales</h1>
          <p className="text-xs text-slate-500">Net LKR pricing · Non-VAT retail invoices</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            id="btn-new-sales-invoice"
            type="button"
            onClick={() => setShowSalesInvoice(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white rounded-2xl text-xs font-extrabold shadow-sm transition"
          >
            <ReceiptText className="w-4 h-4" /> New Sales Invoice
          </button>
          <button
            id="btn-open-scanner"
            type="button"
            onClick={() => setShowScanner(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-bold transition"
          >
            <ScanBarcode className="w-4 h-4" /> SKU Scanner
          </button>
        </div>
      </div>

      {/* Sub-navigation pills */}
      <div className="grid grid-cols-4 gap-1 bg-white p-1.5 rounded-2xl border border-slate-200">
        {tabs.map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`pos-subtab-${tab.id}`}
              type="button"
              onClick={() => onSubTabChange(tab.id)}
              className={`py-2 px-1 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1 ${
                active ? 'bg-teal-700 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <span className="truncate">{tab.label}</span>
              {tab.badge ? (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full leading-none tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {tab.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* REGISTER SUB-TAB */}
      {subTab === 'register' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Product Catalog */}
          <div className="lg:col-span-7 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="pos-search-input"
                type="text"
                placeholder="Search products by name or SKU (e.g. ET-GAN65)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-2xl text-sm focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              />
            </div>

            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition border ${
                    categoryFilter === cat
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {filteredProducts.map((product) => {
                const isLow = product.stock <= product.minStock && product.stock > 0;
                const isOut = product.stock <= 0;
                const inCart = cart.find((c) => c.productId === product.id);
                return (
                  <button
                    key={product.id}
                    id={`pos-product-${product.sku}`}
                    type="button"
                    disabled={isOut}
                    onClick={() => addToCart(product)}
                    className={`bg-white border rounded-2xl p-3 text-left transition flex flex-col justify-between min-h-[126px] ${
                      isOut
                        ? 'opacity-50 border-slate-200 cursor-not-allowed'
                        : inCart
                        ? 'border-teal-600 ring-1 ring-teal-200 shadow-sm'
                        : 'border-slate-200 hover:border-teal-400 hover:shadow-sm'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-1">
                        <span className="text-[10px] font-mono font-semibold text-slate-500">{product.sku}</span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full tabular-nums ${
                            isOut
                              ? 'bg-rose-100 text-rose-700'
                              : isLow
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {isOut ? 'Out' : `${product.stock} qty`}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-slate-900 mt-1.5 line-clamp-2 leading-snug">
                        {product.name}
                      </div>
                    </div>
                    <div className="pt-2.5 flex items-center justify-between gap-1">
                      <span className="text-xs font-extrabold text-teal-800 tabular-nums">
                        {formatLKR(product.price)}
                      </span>
                      {inCart ? (
                        <span className="w-6 h-6 rounded-full bg-teal-700 text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
                          {inCart.qty}
                        </span>
                      ) : (
                        <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center">
                          <Plus className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cart & Checkout */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-teal-700" />
                <h2 className="text-sm font-bold text-slate-900">Active Cart</h2>
              </div>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCart([]);
                    setDiscountInput('');
                  }}
                  className="text-xs font-semibold text-rose-600 hover:underline"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Customer picker */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="pos-customer-select" className="text-[11px] font-semibold text-slate-500">
                  Customer
                </label>
                <button
                  type="button"
                  onClick={() => setShowNewCustomer((v) => !v)}
                  className="text-[11px] font-bold text-teal-700 inline-flex items-center gap-1 hover:underline"
                >
                  <UserPlus className="w-3.5 h-3.5" /> New Customer
                </button>
              </div>
              <select
                id="pos-customer-select"
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900"
              >
                {data.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.phone ? `(${c.phone})` : ''}
                  </option>
                ))}
              </select>

              {showNewCustomer && (
                <form onSubmit={handleCreateCustomer} className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                  <input
                    type="text"
                    required
                    placeholder="Customer Name"
                    value={newCustomer.name}
                    onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs"
                  />
                  <input
                    type="tel"
                    placeholder="WhatsApp Phone (e.g. +94771234567)"
                    value={newCustomer.phone}
                    onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs"
                  />
                  <input
                    type="email"
                    placeholder="Email Address (optional)"
                    value={newCustomer.email}
                    onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs"
                  />
                  <div className="flex gap-2">
                    <button type="submit" className="flex-1 py-1.5 bg-teal-700 text-white rounded-xl text-xs font-bold">
                      Save Customer
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowNewCustomer(false)}
                      className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-600"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Cart items */}
            <div className="border-t border-b border-slate-100 py-2.5 max-h-60 overflow-y-auto space-y-2">
              {cart.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">
                  Tap any product or use the SKU Scanner to start billing.
                </p>
              ) : (
                cart.map((item) => (
                  <div key={item.productId} className="flex items-center justify-between gap-2 bg-slate-50 rounded-2xl p-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-900 truncate">{item.name}</div>
                      <div className="text-[11px] text-slate-500 tabular-nums">{formatLKR(item.price)} each</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        aria-label={`Decrease quantity for ${item.name}`}
                        onClick={() => updateCartQty(item.productId, -1)}
                        className="w-7 h-7 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-700"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center text-xs font-extrabold tabular-nums">{item.qty}</span>
                      <button
                        type="button"
                        aria-label={`Increase quantity for ${item.name}`}
                        onClick={() => updateCartQty(item.productId, 1)}
                        className="w-7 h-7 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-700"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${item.name}`}
                        onClick={() => setCart((prev) => prev.filter((c) => c.productId !== item.productId))}
                        className="w-7 h-7 rounded-xl text-rose-500 hover:bg-rose-50 flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Discount & Payment Mode */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="pos-discount-input" className="text-xs font-semibold text-slate-600">
                  Flat Discount (LKR)
                </label>
                <input
                  id="pos-discount-input"
                  type="number"
                  min="0"
                  step="50"
                  placeholder="0.00"
                  value={discountInput}
                  onChange={(e) => setDiscountInput(e.target.value)}
                  className="w-32 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-right tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-slate-500">Payment Mode</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {PAYMENT_MODES.map((mode) => {
                    const Icon = mode.icon;
                    const active = paymentMethod === mode.id;
                    return (
                      <button
                        key={mode.id}
                        id={`pos-pay-${mode.id.toLowerCase().replace(/\s+/g, '-')}`}
                        type="button"
                        onClick={() => setPaymentMethod(mode.id)}
                        className={`py-2 px-2.5 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition ${
                          active
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {mode.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="bg-slate-50 rounded-2xl p-3 space-y-1 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatLKR(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount</span>
                    <span className="tabular-nums">-{formatLKR(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-1 border-t border-slate-200">
                  <span>Net Total</span>
                  <span className="tabular-nums">{formatLKR(total)}</span>
                </div>
              </div>

              <div className="grid grid-cols-5 gap-2">
                <button
                  id="btn-save-quote"
                  type="button"
                  onClick={handleSaveAsQuote}
                  className="col-span-2 py-3 px-2 bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <FileText className="w-4 h-4" /> Save Quote
                </button>
                <button
                  id="btn-complete-sale"
                  type="button"
                  onClick={handleCheckout}
                  className="col-span-3 py-3 px-3 bg-teal-700 hover:bg-teal-800 text-white rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition"
                >
                  <CheckCircle2 className="w-4 h-4" /> Complete Sale
                </button>
              </div>
              {cart.length > 0 && (
                <button
                  id="btn-cart-open-invoice"
                  type="button"
                  onClick={() => setShowSalesInvoice(true)}
                  className="w-full py-2.5 px-3 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <ReceiptText className="w-4 h-4" /> Open in Sales Invoice ({cart.length} item{cart.length === 1 ? '' : 's'})
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* QUOTATIONS SUB-TAB */}
      {subTab === 'quotes' && (
        <div className="space-y-3">
          {data.quotations.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center text-xs text-slate-500">
              No quotations saved yet. Build a cart in Register and tap Save Quote.
            </div>
          ) : (
            data.quotations.map((quote) => {
              const selectedMode = quotePaymentModes[quote.id] || 'Cash';
              return (
                <div key={quote.id} className="bg-white border border-slate-200 rounded-3xl p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900">{quote.id}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            quote.status === 'Converted'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-sky-50 text-sky-700'
                          }`}
                        >
                          {quote.status}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-slate-900 mt-0.5">{quote.customerName}</div>
                      <div className="text-[11px] text-slate-500">
                        Issued {quote.date} · Valid until {quote.validUntil}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-extrabold text-slate-900 tabular-nums">{formatLKR(quote.total)}</div>
                      {quote.discount > 0 && (
                        <div className="text-[11px] text-emerald-700 tabular-nums">Disc -{formatLKR(quote.discount)}</div>
                      )}
                    </div>
                  </div>

                  <div className="bg-slate-50 rounded-2xl p-2.5 space-y-1 text-xs">
                    {quote.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span className="text-slate-700">
                          {item.name} × {item.qty}
                        </span>
                        <span className="font-semibold tabular-nums">{formatLKR(item.price * item.qty)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenReceipt({ type: 'quote', doc: quote })}
                      className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold inline-flex items-center gap-1"
                    >
                      <Receipt className="w-3.5 h-3.5" /> View / Share
                    </button>

                    {quote.status === 'Open' && (
                      <>
                        <select
                          aria-label={`Payment mode for quote ${quote.id}`}
                          value={selectedMode}
                          onChange={(e) =>
                            setQuotePaymentModes((prev) => ({ ...prev, [quote.id]: e.target.value }))
                          }
                          className="px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold"
                        >
                          {PAYMENT_MODES.map((m) => (
                            <option key={m.id} value={m.id}>{m.label}</option>
                          ))}
                        </select>
                        <button
                          id={`btn-convert-${quote.id}`}
                          type="button"
                          onClick={() => onConvertQuote(quote.id, selectedMode)}
                          className="px-3 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1 ml-auto"
                        >
                          <ArrowRightCircle className="w-3.5 h-3.5" /> Convert to Sale
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete quote ${quote.id}`}
                          onClick={() => onDeleteQuote(quote.id)}
                          className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* CUSTOMER CREDIT SUB-TAB */}
      {subTab === 'credit' && (
        <div className="space-y-3">
          {unpaidInvoices.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center text-xs text-slate-500">
              All customer credit invoices are fully settled!
            </div>
          ) : (
            unpaidInvoices.map((inv) => {
              const draft = settlementState[inv.id] || {
                amount: String(inv.balanceDue),
                method: 'Cash',
              };
              return (
                <div key={inv.id} className="bg-white border border-slate-200 rounded-3xl p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-mono text-xs font-bold text-slate-900">{inv.id}</div>
                      <div className="text-sm font-bold text-slate-900">{inv.customerName}</div>
                      <div className="text-[11px] text-slate-500">Issued {inv.date} · Total {formatLKR(inv.total)}</div>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700">
                        {inv.status}
                      </span>
                      <div className="text-sm font-extrabold text-rose-700 tabular-nums mt-1">
                        Due {formatLKR(inv.balanceDue)}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
                    <input
                      type="number"
                      min="1"
                      max={inv.balanceDue}
                      step="0.01"
                      aria-label={`Settlement amount for ${inv.id}`}
                      value={draft.amount}
                      onChange={(e) =>
                        setSettlementState((prev) => ({
                          ...prev,
                          [inv.id]: { ...draft, amount: e.target.value },
                        }))
                      }
                      className="sm:col-span-5 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold tabular-nums"
                    />
                    <select
                      aria-label={`Settlement account for ${inv.id}`}
                      value={draft.method}
                      onChange={(e) =>
                        setSettlementState((prev) => ({
                          ...prev,
                          [inv.id]: { ...draft, method: e.target.value },
                        }))
                      }
                      className="sm:col-span-3 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                    >
                      <option value="Cash">Cash</option>
                      <option value="Bank">Bank</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        const amount = Number(draft.amount) || 0;
                        if (amount <= 0 || amount > inv.balanceDue) {
                          showToast('Enter a valid amount up to the balance due', 'error');
                          return;
                        }
                        onSettleCredit(inv.id, amount, draft.method);
                      }}
                      className="sm:col-span-4 py-2 px-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold"
                    >
                      Receive Payment
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* INVOICES SUB-TAB */}
      {subTab === 'invoices' && (
        <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden">
          {data.sales.length === 0 ? (
            <p className="p-8 text-center text-xs text-slate-500">No invoices recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.sales.map((inv) => (
                <div
                  key={inv.id}
                  className="p-4 hover:bg-slate-50/70 transition flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => onOpenReceipt({ type: 'invoice', doc: inv })}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-900">{inv.id}</span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          inv.status === 'Partial'
                            ? 'bg-amber-100 text-amber-800'
                            : inv.balanceDue > 0
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {inv.status}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-slate-700 truncate mt-0.5">{inv.customerName}</div>
                    <div className="text-[11px] text-slate-500">
                      {inv.date} {inv.date === getTodayISO() ? '(Today)' : ''} · {inv.paymentMethod}
                    </div>
                  </button>

                  <div className="flex items-center gap-2.5 shrink-0 ml-auto">
                    <div className="text-right">
                      <div className="text-sm font-extrabold text-slate-900 tabular-nums">{formatLKR(inv.total)}</div>
                      {Number(inv.balanceDue) > 0 && (
                        <div className="text-[10px] font-bold text-rose-600 tabular-nums">
                          Due {formatLKR(inv.balanceDue)}
                        </div>
                      )}
                    </div>
                    <button
                      id={`btn-history-pdf-${inv.id}`}
                      type="button"
                      onClick={(e) => handleQuickPdfExport(e, inv, false)}
                      className="px-3 py-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 transition"
                    >
                      <FileDown className="w-3.5 h-3.5" /> Export PDF
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SALES INVOICE MODAL */}
      <SalesInvoiceModal
        isOpen={showSalesInvoice}
        data={data}
        initialItems={cart}
        initialDiscount={discountInput}
        initialCustomerId={selectedCustomerId}
        onClose={(didIssue) => {
          setShowSalesInvoice(false);
          if (didIssue) {
            setCart([]);
            setDiscountInput('');
            setPaymentMethod('Cash');
          }
        }}
        onAddCustomer={onAddCustomer}
        onUpdateCustomerContact={onUpdateCustomerContact}
        onIssueInvoice={onCompleteSale}
        showToast={showToast}
      />

      {/* BARCODE / SKU SCANNER MODAL */}
      {showScanner && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Barcode and SKU quick entry scanner"
        >
          <div className="bg-white w-full max-w-sm rounded-3xl p-5 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ScanBarcode className="w-5 h-5 text-teal-700" />
                <h3 className="text-sm font-bold text-slate-900">Barcode / SKU Quick Entry</h3>
              </div>
              <button
                type="button"
                aria-label="Close scanner"
                onClick={() => setShowScanner(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleScanSubmit} className="space-y-2.5">
              <input
                type="text"
                autoFocus
                placeholder="Scan or type SKU (e.g. ET-GAN65)"
                value={scanInput}
                onChange={(e) => setScanInput(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-mono focus:outline-none focus:border-teal-600"
              />
              <button type="submit" className="w-full py-2.5 bg-teal-700 hover:bg-teal-800 text-white rounded-2xl text-xs font-bold">
                Add Matching SKU to Cart
              </button>
            </form>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-slate-500">Quick-Tap SKUs</p>
              <div className="max-h-48 overflow-y-auto space-y-1.5">
                {data.products.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      addToCart(p);
                      setShowScanner(false);
                      showToast(`Added ${p.name}`);
                    }}
                    className="w-full px-3 py-2 bg-slate-50 hover:bg-teal-50 rounded-xl flex items-center justify-between text-left transition"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-[11px] font-bold text-teal-800">{p.sku}</span>
                      <div className="text-xs text-slate-800 truncate">{p.name}</div>
                    </div>
                    <span className="text-xs font-bold text-slate-900 tabular-nums shrink-0">{formatLKR(p.price)}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
