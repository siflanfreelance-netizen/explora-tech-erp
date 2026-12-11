
import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ShoppingCart, Package, BookOpen, BarChart3, Settings, Plus, Minus,
  Trash2, Search, ScanBarcode, Share2, Printer, CheckCircle2, AlertTriangle,
  Users, Wallet, ArrowUpRight, ArrowDownLeft, ShieldCheck, LogOut,
  Download, Upload, X, CreditCard, Banknote, Building2, RefreshCw
} from 'lucide-react';

const STORAGE_KEY = 'explora_tech_erp_v1';

const formatLKR = (amount) => {
  const num = Number(amount) || 0;
  return `Rs. ${num.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const INITIAL_STATE = {
  business: {
    name: 'Explora Tech',
    tagline: 'Tech & Mobile Accessories',
    phone: '+94 77 000 0000',
    address: 'Colombo, Sri Lanka',
  },
  products: [
    { id: 'p1', sku: 'ET-1001', name: 'Anker 20W USB-C Fast Charger', category: 'Chargers', cost: 2800, price: 4200, stock: 24, minStock: 5 },
    { id: 'p2', sku: 'ET-1002', name: 'Baseus 20000mAh Power Bank', category: 'Power Banks', cost: 6500, price: 9500, stock: 12, minStock: 4 },
    { id: 'p3', sku: 'ET-1003', name: 'TWS Bluetooth Earbuds Pro', category: 'Audio', cost: 3400, price: 5800, stock: 18, minStock: 5 },
    { id: 'p4', sku: 'ET-1004', name: 'Braided Type-C Cable 2m', category: 'Cables', cost: 650, price: 1350, stock: 45, minStock: 10 },
    { id: 'p5', sku: 'ET-1005', name: 'Tempered Glass 9H Privacy', category: 'Protection', cost: 400, price: 1200, stock: 4, minStock: 10 },
    { id: 'p6', sku: 'ET-1006', name: 'MagSafe Silicone Case', category: 'Cases', cost: 1100, price: 2400, stock: 15, minStock: 5 },
  ],
  customers: [
    { id: 'c1', name: 'Walk-in Customer', phone: '', balance: 0 },
    { id: 'c2', name: 'K. Perera', phone: '94771234567', balance: 4500 },
    { id: 'c3', name: 'N. Fernando', phone: '94719876543', balance: 0 },
  ],
  suppliers: [
    { id: 's1', name: 'Lanka Tech Distributors', phone: '94112345678', payable: 15000 },
    { id: 's2', name: 'Colombo Mobile Wholesale', phone: '94775551234', payable: 0 },
  ],
  sales: [],
  purchases: [],
  expenses: [],
  accounts: {
    '1000': { code: '1000', name: 'Cash in Hand', type: 'Asset', balance: 150000 },
    '1010': { code: '1010', name: 'Bank Account', type: 'Asset', balance: 350000 },
    '1100': { code: '1100', name: 'Accounts Receivable', type: 'Asset', balance: 4500 },
    '1200': { code: '1200', name: 'Inventory', type: 'Asset', balance: 254050 },
    '2000': { code: '2000', name: 'Accounts Payable', type: 'Liability', balance: 15000 },
    '3000': { code: '3000', name: 'Owner Equity', type: 'Equity', balance: 743550 },
    '4000': { code: '4000', name: 'Sales Revenue', type: 'Revenue', balance: 0 },
    '5000': { code: '5000', name: 'Cost of Goods Sold', type: 'Expense', balance: 0 },
    '5100': { code: '5100', name: 'Operating Expenses', type: 'Expense', balance: 0 },
  },
  journal: [
    {
      id: 'j-init',
      date: new Date().toISOString().slice(0, 10),
      ref: 'OPENING',
      description: 'Opening Balances - Explora Tech',
      lines: [
        { code: '1000', name: 'Cash in Hand', debit: 150000, credit: 0 },
        { code: '1010', name: 'Bank Account', debit: 350000, credit: 0 },
        { code: '1100', name: 'Accounts Receivable', debit: 4500, credit: 0 },
        { code: '1200', name: 'Inventory', debit: 254050, credit: 0 },
        { code: '2000', name: 'Accounts Payable', debit: 0, credit: 15000 },
        { code: '3000', name: 'Owner Equity', debit: 0, credit: 743550 },
      ],
    },
  ],
};

export default function App() {
  const [data, setData] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : INITIAL_STATE;
    } catch {
      return INITIAL_STATE;
    }
  });

  const [role, setRole] = useState(null); // null | 'Admin' | 'Accountant'
  const [activeTab, setActiveTab] = useState('pos');
  const [toast, setToast] = useState(null);

  // POS State
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState('c1');
  const [paymentMethod, setPaymentMethod] = useState('Cash'); // Cash | Bank | Credit
  const [discount, setDiscount] = useState(0);
  const [lastReceipt, setLastReceipt] = useState(null);
  const [showScanner, setShowScanner] = useState(false);
  const [scanInput, setScanInput] = useState('');

  // Inventory & Purchase State
  const [invSubTab, setInvSubTab] = useState('stock'); // stock | purchase | suppliers
  const [showProductModal, setShowProductModal] = useState(false);
  const [newProduct, setNewProduct] = useState({ sku: '', name: '', category: 'Accessories', cost: '', price: '', stock: '', minStock: '5' });
  const [purchaseForm, setPurchaseForm] = useState({ supplierId: 's1', productId: 'p1', qty: '5', unitCost: '', payment: 'Cash' });

  // Accounting State
  const [accSubTab, setAccSubTab] = useState('cashbook'); // cashbook | expenses | ledger | credit
  const [expenseForm, setExpenseForm] = useState({ category: 'Rent', description: '', amount: '', method: 'Cash' });

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error('Storage error:', e);
    }
  }, [data]);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2800);
  };

  // Double-Entry Posting Helper
  const postJournal = (prevData, { ref, description, lines }) => {
    const updatedAccounts = { ...prevData.accounts };
    lines.forEach(({ code, debit, credit }) => {
      const acc = updatedAccounts[code];
      if (!acc) return;
      const isDebitNormal = acc.type === 'Asset' || acc.type === 'Expense';
      const delta = isDebitNormal ? debit - credit : credit - debit;
      updatedAccounts[code] = { ...acc, balance: acc.balance + delta };
    });

    const entry = {
      id: `j-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      ref,
      description,
      lines: lines.map((l) => ({
        ...l,
        name: prevData.accounts[l.code]?.name || l.code,
      })),
    };

    return {
      accounts: updatedAccounts,
      journal: [entry, ...prevData.journal],
    };
  };

  // Cart Calculations
  const cartSubtotal = useMemo(() => cart.reduce((sum, item) => sum + item.price * item.qty, 0), [cart]);
  const cartTotal = Math.max(0, cartSubtotal - (Number(discount) || 0));

  const addToCart = (product) => {
    if (product.stock <= 0) {
      showToast('Out of stock!', 'error');
      return;
    }
    setCart((prev) => {
      const exists = prev.find((i) => i.id === product.id);
      if (exists) {
        if (exists.qty >= product.stock) {
          showToast('Max available stock reached', 'error');
          return prev;
        }
        return prev.map((i) => (i.id === product.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { ...product, qty: 1 }];
    });
  };

  const updateCartQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((i) => {
          if (i.id !== id) return i;
          const nextQty = i.qty + delta;
          if (nextQty > i.stock) {
            showToast('Exceeds available stock', 'error');
            return i;
          }
          return { ...i, qty: nextQty };
        })
        .filter((i) => i.qty > 0)
    );
  };

  const handleCompleteSale = () => {
    if (cart.length === 0) return;
    if (paymentMethod === 'Credit' && selectedCustomerId === 'c1') {
      showToast('Select a named customer for Credit sales', 'error');
      return;
    }

    const totalCost = cart.reduce((sum, i) => sum + i.cost * i.qty, 0);
    const invoiceNo = `INV-${String(data.sales.length + 1001)}`;
    const customer = data.customers.find((c) => c.id === selectedCustomerId);

    const saleRecord = {
      id: invoiceNo,
      date: new Date().toLocaleString('en-LK'),
      customerId: selectedCustomerId,
      customerName: customer?.name || 'Walk-in Customer',
      customerPhone: customer?.phone || '',
      items: cart,
      subtotal: cartSubtotal,
      discount: Number(discount) || 0,
      total: cartTotal,
      cost: totalCost,
      paymentMethod,
    };

    const debitAcc = paymentMethod === 'Cash' ? '1000' : paymentMethod === 'Bank' ? '1010' : '1100';

    setData((prev) => {
      const updatedProducts = prev.products.map((p) => {
        const sold = cart.find((c) => c.id === p.id);
        return sold ? { ...p, stock: Math.max(0, p.stock - sold.qty) } : p;
      });

      const updatedCustomers = prev.customers.map((c) =>
        c.id === selectedCustomerId && paymentMethod === 'Credit'
          ? { ...c, balance: c.balance + cartTotal }
          : c
      );

      const { accounts, journal } = postJournal(prev, {
        ref: invoiceNo,
        description: `POS Sale (${paymentMethod}) - ${saleRecord.customerName}`,
        lines: [
          { code: debitAcc, debit: cartTotal, credit: 0 },
          { code: '4000', debit: 0, credit: cartTotal },
          { code: '5000', debit: totalCost, credit: 0 },
          { code: '1200', debit: 0, credit: totalCost },
        ],
      });

      return {
        ...prev,
        products: updatedProducts,
        customers: updatedCustomers,
        sales: [saleRecord, ...prev.sales],
        accounts,
        journal,
      };
    });

    setLastReceipt(saleRecord);
    setCart([]);
    setDiscount(0);
    showToast(`Sale ${invoiceNo} completed!`);
  };

  const shareWhatsApp = (receipt) => {
    const itemsText = receipt.items
      .map((i) => `• ${i.name} x${i.qty} = ${formatLKR(i.price * i.qty)}`)
      .join('\n');
    const text = `*${data.business.name}*\n${data.business.tagline}\nInvoice: ${receipt.id}\nDate: ${receipt.date}\nCustomer: ${receipt.customerName}\n\n${itemsText}\n\n*Total: ${formatLKR(receipt.total)}*\nPayment: ${receipt.paymentMethod}\n(Non-VAT Invoice)\nThank you for shopping with us!`;
    const phone = receipt.customerPhone ? receipt.customerPhone.replace(/\D/g, '') : '';
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const handleBarcodeLookup = (e) => {
    e.preventDefault();
    const found = data.products.find(
      (p) => p.sku.toLowerCase() === scanInput.trim().toLowerCase()
    );
    if (found) {
      addToCart(found);
      showToast(`Added ${found.name}`);
      setScanInput('');
      setShowScanner(false);
    } else {
      showToast('SKU not found', 'error');
    }
  };

  const handleAddProduct = (e) => {
    e.preventDefault();
    if (!newProduct.name || !newProduct.price) return;
    const cost = Number(newProduct.cost) || 0;
    const stock = Number(newProduct.stock) || 0;
    const item = {
      id: `p-${Date.now()}`,
      sku: newProduct.sku || `ET-${Math.floor(1000 + Math.random() * 9000)}`,
      name: newProduct.name,
      category: newProduct.category || 'General',
      cost,
      price: Number(newProduct.price) || 0,
      stock,
      minStock: Number(newProduct.minStock) || 5,
    };

    setData((prev) => {
      let accounts = prev.accounts;
      let journal = prev.journal;
      if (cost * stock > 0) {
        const posted = postJournal(prev, {
          ref: item.sku,
          description: `Opening Stock Added: ${item.name}`,
          lines: [
            { code: '1200', debit: cost * stock, credit: 0 },
            { code: '3000', debit: 0, credit: cost * stock },
          ],
        });
        accounts = posted.accounts;
        journal = posted.journal;
      }
      return { ...prev, products: [item, ...prev.products], accounts, journal };
    });

    setNewProduct({ sku: '', name: '', category: 'Accessories', cost: '', price: '', stock: '', minStock: '5' });
    setShowProductModal(false);
    showToast('Product added!');
  };

  const handlePurchase = (e) => {
    e.preventDefault();
    const product = data.products.find((p) => p.id === purchaseForm.productId);
    const supplier = data.suppliers.find((s) => s.id === purchaseForm.supplierId);
    const qty = Number(purchaseForm.qty) || 0;
    const unitCost = Number(purchaseForm.unitCost) || product?.cost || 0;
    const total = qty * unitCost;
    if (!product || qty <= 0 || total <= 0) return;

    const poRef = `PO-${data.purchases.length + 101}`;
    const creditAcc = purchaseForm.payment === 'Cash' ? '1000' : purchaseForm.payment === 'Bank' ? '1010' : '2000';

    setData((prev) => {
      const updatedProducts = prev.products.map((p) =>
        p.id === product.id ? { ...p, stock: p.stock + qty, cost: unitCost } : p
      );
      const updatedSuppliers = prev.suppliers.map((s) =>
        s.id === supplier.id && purchaseForm.payment === 'Credit'
          ? { ...s, payable: s.payable + total }
          : s
      );
      const { accounts, journal } = postJournal(prev, {
        ref: poRef,
        description: `Stock Purchase (${purchaseForm.payment}) - ${product.name} x${qty}`,
        lines: [
          { code: '1200', debit: total, credit: 0 },
          { code: creditAcc, debit: 0, credit: total },
        ],
      });

      return {
        ...prev,
        products: updatedProducts,
        suppliers: updatedSuppliers,
        purchases: [{ id: poRef, date: new Date().toISOString().slice(0, 10), supplier: supplier.name, product: product.name, qty, total, payment: purchaseForm.payment }, ...prev.purchases],
        accounts,
        journal,
      };
    });

    showToast(`Stock updated (+${qty} ${product.name})`);
  };

  const handleAddExpense = (e) => {
    e.preventDefault();
    const amount = Number(expenseForm.amount) || 0;
    if (amount <= 0) return;

    const expRef = `EXP-${data.expenses.length + 101}`;
    const creditAcc = expenseForm.method === 'Cash' ? '1000' : '1010';

    setData((prev) => {
      const { accounts, journal } = postJournal(prev, {
        ref: expRef,
        description: `Expense: ${expenseForm.category} - ${expenseForm.description || 'General'}`,
        lines: [
          { code: '5100', debit: amount, credit: 0 },
          { code: creditAcc, debit: 0, credit: amount },
        ],
      });

      return {
        ...prev,
        expenses: [{ id: expRef, date: new Date().toISOString().slice(0, 10), ...expenseForm, amount }, ...prev.expenses],
        accounts,
        journal,
      };
    });

    setExpenseForm({ category: 'Rent', description: '', amount: '', method: 'Cash' });
    showToast('Expense recorded!');
  };

  const handleSettleCustomer = (customer) => {
    if (customer.balance <= 0) return;
    const amt = customer.balance;
    setData((prev) => {
      const updatedCustomers = prev.customers.map((c) => (c.id === customer.id ? { ...c, balance: 0 } : c));
      const { accounts, journal } = postJournal(prev, {
        ref: `RCPT-${Date.now().toString().slice(-4)}`,
        description: `Credit Settlement from ${customer.name}`,
        lines: [
          { code: '1000', debit: amt, credit: 0 },
          { code: '1100', debit: 0, credit: amt },
        ],
      });
      return { ...prev, customers: updatedCustomers, accounts, journal };
    });
    showToast(`Received ${formatLKR(amt)} from ${customer.name}`);
  };

  const handlePaySupplier = (supplier) => {
    if (supplier.payable <= 0) return;
    const amt = supplier.payable;
    setData((prev) => {
      const updatedSuppliers = prev.suppliers.map((s) => (s.id === supplier.id ? { ...s, payable: 0 } : s));
      const { accounts, journal } = postJournal(prev, {
        ref: `PAY-${Date.now().toString().slice(-4)}`,
        description: `Supplier Payment to ${supplier.name}`,
        lines: [
          { code: '2000', debit: amt, credit: 0 },
          { code: '1000', debit: 0, credit: amt },
        ],
      });
      return { ...prev, suppliers: updatedSuppliers, accounts, journal };
    });
    showToast(`Paid ${formatLKR(amt)} to ${supplier.name}`);
  };

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `explora-tech-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    showToast('Backup downloaded!');
  };

  const importBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (parsed.accounts && parsed.products) {
          setData(parsed);
          showToast('Backup restored successfully!');
        }
      } catch {
        showToast('Invalid backup file', 'error');
      }
    };
    reader.readAsText(file);
  };

  // Financial Metrics
  const revenue = data.accounts['4000']?.balance || 0;
  const cogs = data.accounts['5000']?.balance || 0;
  const opex = data.accounts['5100']?.balance || 0;
  const grossProfit = revenue - cogs;
  const netProfit = grossProfit - opex;

  const totalAssets =
    (data.accounts['1000']?.balance || 0) +
    (data.accounts['1010']?.balance || 0) +
    (data.accounts['1100']?.balance || 0) +
    (data.accounts['1200']?.balance || 0);
  const totalLiabilities = data.accounts['2000']?.balance || 0;
  const totalEquity = (data.accounts['3000']?.balance || 0) + netProfit;

  // Role Selection Screen
  if (!role) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl">
          <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center mb-4 mx-auto shadow-lg shadow-indigo-500/30">
            <Building2 className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-center">{data.business.name} ERP</h1>
          <p className="text-slate-400 text-xs text-center mt-1 mb-6">
            LKR • Non-VAT Retail & Double-Entry Accounting
          </p>

          <div className="space-y-3">
            <button
              onClick={() => { setRole('Admin'); setActiveTab('pos'); }}
              className="w-full flex items-center justify-between p-4 bg-indigo-600 hover:bg-indigo-500 rounded-2xl transition font-semibold"
            >
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-5 h-5" />
                <div className="text-left">
                  <div>Admin Login</div>
                  <div className="text-xs text-indigo-200 font-normal">Full POS, Stock, Accounting & Settings</div>
                </div>
              </div>
              <ArrowUpRight className="w-5 h-5" />
            </button>

            <button
              onClick={() => { setRole('Accountant'); setActiveTab('accounting'); }}
              className="w-full flex items-center justify-between p-4 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-2xl transition font-semibold"
            >
              <div className="flex items-center gap-3">
                <BookOpen className="w-5 h-5 text-emerald-400" />
                <div className="text-left">
                  <div>Accountant Login</div>
                  <div className="text-xs text-slate-400 font-normal">Cash Book, Expenses, Ledger & Reports</div>
                </div>
              </div>
              <ArrowUpRight className="w-5 h-5 text-slate-400" />
            </button>
          </div>

          <p className="text-[11px] text-slate-500 text-center mt-6">
            Offline-First Mode • Data stored securely on device
          </p>
        </div>
      </div>
    );
  }

  const filteredProducts = data.products.filter(
    (p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 pb-24 max-w-md mx-auto shadow-xl relative">
      {/* Top Header */}
      <header className="bg-slate-900 text-white px-4 py-3.5 sticky top-0 z-30 flex items-center justify-between shadow-md">
        <div>
          <h1 className="font-bold text-base leading-tight">{data.business.name}</h1>
          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <span className="px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-medium">{role}</span>
            <span>LKR • Non-VAT</span>
          </div>
        </div>
        <button
          onClick={() => setRole(null)}
          className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white"
          title="Switch Role"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full text-xs font-semibold shadow-lg flex items-center gap-2 ${
            toast.type === 'error' ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
          }`}
        >
          {toast.type === 'error' ? <AlertTriangle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
          {toast.msg}
        </div>
      )}

      {/* MAIN CONTENT */}
      <main className="p-3.5 space-y-4">
        {/* ================= POS TAB ================= */}
        {activeTab === 'pos' && (
          <div className="space-y-3">
            {/* Search & Barcode */}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Search item or SKU..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-white rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <button
                onClick={() => setShowScanner(true)}
                className="px-3.5 bg-slate-900 text-white rounded-xl flex items-center justify-center"
                title="Scan Barcode / SKU"
              >
                <ScanBarcode className="w-5 h-5" />
              </button>
            </div>

            {/* Product Grid */}
            <div className="grid grid-cols-2 gap-2.5">
              {filteredProducts.map((p) => (
                <button
                  key={p.id}
                  onClick={() => addToCart(p)}
                  className="bg-white p-3 rounded-2xl border border-slate-200 text-left hover:border-indigo-400 active:scale-[0.98] transition shadow-xs"
                >
                  <div className="flex justify-between items-start gap-1">
                    <span className="text-[10px] font-mono text-slate-400">{p.sku}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
                        p.stock <= p.minStock ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {p.stock} left
                    </span>
                  </div>
                  <div className="font-semibold text-xs text-slate-800 mt-1 line-clamp-2 min-h-[32px]">
                    {p.name}
                  </div>
                  <div className="text-indigo-600 font-bold text-sm mt-1.5">{formatLKR(p.price)}</div>
                </button>
              ))}
            </div>

            {/* Cart Section */}
            {cart.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h3 className="font-bold text-sm flex items-center gap-1.5">
                    <ShoppingCart className="w-4 h-4 text-indigo-600" /> Current Bill ({cart.length})
                  </h3>
                  <button onClick={() => setCart([])} className="text-xs text-rose-500 font-medium">
                    Clear
                  </button>
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {cart.map((item) => (
                    <div key={item.id} className="flex items-center justify-between text-xs bg-slate-50 p-2 rounded-xl">
                      <div className="flex-1 pr-2">
                        <div className="font-semibold text-slate-800">{item.name}</div>
                        <div className="text-slate-500">{formatLKR(item.price)}</div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button onClick={() => updateCartQty(item.id, -1)} className="p-1 bg-white border rounded-lg">
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-5 text-center font-bold">{item.qty}</span>
                        <button onClick={() => updateCartQty(item.id, 1)} className="p-1 bg-white border rounded-lg">
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Customer & Payment */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <select
                    value={selectedCustomerId}
                    onChange={(e) => setSelectedCustomerId(e.target.value)}
                    className="p-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    {data.customers.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    placeholder="Discount (Rs.)"
                    value={discount || ''}
                    onChange={(e) => setDiscount(e.target.value)}
                    className="p-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {['Cash', 'Bank', 'Credit'].map((m) => (
                    <button
                      key={m}
                      onClick={() => setPaymentMethod(m)}
                      className={`py-2 rounded-xl text-xs font-semibold border transition ${
                        paymentMethod === m
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <div>
                    <div className="text-[11px] text-slate-500">Net Payable (Non-VAT)</div>
                    <div className="text-lg font-extrabold text-slate-900">{formatLKR(cartTotal)}</div>
                  </div>
                  <button
                    onClick={handleCompleteSale}
                    className="px-5 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-sm shadow-md"
                  >
                    Complete Sale
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= INVENTORY & PURCHASES TAB ================= */}
        {activeTab === 'inventory' && (
          <div className="space-y-3">
            <div className="flex bg-white p-1 rounded-xl border border-slate-200">
              {[
                { id: 'stock', label: 'Stock' },
                { id: 'purchase', label: 'Purchase' },
                { id: 'suppliers', label: 'Suppliers' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setInvSubTab(t.id)}
                  className={`flex-1 py-2 text-xs font-semibold rounded-lg ${
                    invSubTab === t.id ? 'bg-slate-900 text-white' : 'text-slate-600'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {invSubTab === 'stock' && (
              <div className="space-y-2.5">
                {role === 'Admin' && (
                  <button
                    onClick={() => setShowProductModal(true)}
                    className="w-full py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" /> Add New Product
                  </button>
                )}

                {data.products.map((p) => (
                  <div key={p.id} className="bg-white p-3 rounded-2xl border border-slate-200 flex justify-between items-center">
                    <div>
                      <div className="text-[10px] font-mono text-slate-400">{p.sku} • {p.category}</div>
                      <div className="font-semibold text-sm">{p.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        Cost: {formatLKR(p.cost)} | Sell: <span className="text-indigo-600 font-semibold">{formatLKR(p.price)}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`text-sm font-bold ${p.stock <= p.minStock ? 'text-rose-600' : 'text-emerald-600'}`}>
                        {p.stock} pcs
                      </div>
                      {p.stock <= p.minStock && (
                        <span className="text-[10px] bg-rose-100 text-rose-700 px-1.5 py-0.5 rounded font-semibold">Low Stock</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {invSubTab === 'purchase' && (
              <form onSubmit={handlePurchase} className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
                <h3 className="font-bold text-sm">Record Stock Purchase</h3>
                <div>
                  <label className="text-xs text-slate-500">Supplier</label>
                  <select
                    value={purchaseForm.supplierId}
                    onChange={(e) => setPurchaseForm({ ...purchaseForm, supplierId: e.target.value })}
                    className="w-full mt-1 p-2.5 text-sm bg-slate-50 border rounded-xl"
                  >
                    {data.suppliers.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-500">Product</label>
                  <select
                    value={purchaseForm.productId}
                    onChange={(e) => setPurchaseForm({ ...purchaseForm, productId: e.target.value })}
                    className="w-full mt-1 p-2.5 text-sm bg-slate-50 border rounded-xl"
                  >
                    {data.products.map((p) => (
                      <option key={p.id} value={p.id}>{p.name} (Current: {p.stock})</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-slate-500">Quantity</label>
                    <input
                      type="number"
                      required
                      value={purchaseForm.qty}
                      onChange={(e) => setPurchaseForm({ ...purchaseForm, qty: e.target.value })}
                      className="w-full mt-1 p-2.5 text-sm bg-slate-50 border rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-500">Unit Cost (LKR)</label>
                    <input
                      type="number"
                      placeholder="Default cost"
                      value={purchaseForm.unitCost}
                      onChange={(e) => setPurchaseForm({ ...purchaseForm, unitCost: e.target.value })}
                      className="w-full mt-1 p-2.5 text-sm bg-slate-50 border rounded-xl"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-slate-500">Payment Mode</label>
                  <select
                    value={purchaseForm.payment}
                    onChange={(e) => setPurchaseForm({ ...purchaseForm, payment: e.target.value })}
                    className="w-full mt-1 p-2.5 text-sm bg-slate-50 border rounded-xl"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Bank">Bank Transfer</option>
                    <option value="Credit">Supplier Credit (Payable)</option>
                  </select>
                </div>
                <button type="submit" className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold text-sm">
                  Save Purchase & Post Ledger
                </button>
              </form>
            )}

            {invSubTab === 'suppliers' && (
              <div className="space-y-2.5">
                {data.suppliers.map((s) => (
                  <div key={s.id} className="bg-white p-3.5 rounded-2xl border border-slate-200 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-sm">{s.name}</div>
                      <div className="text-xs text-slate-500">{s.phone}</div>
                      <div className="text-xs font-semibold text-rose-600 mt-1">
                        Payable: {formatLKR(s.payable)}
                      </div>
                    </div>
                    {s.payable > 0 && (
                      <button
                        onClick={() => handlePaySupplier(s)}
                        className="px-3 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold"
                      >
                        Pay Cash
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= ACCOUNTING TAB ================= */}
        {activeTab === 'accounting' && (
          <div className="space-y-3">
            <div className="grid grid-cols-4 bg-white p-1 rounded-xl border border-slate-200 gap-1">
              {[
                { id: 'cashbook', label: 'Cash' },
                { id: 'expenses', label: 'Expenses' },
                { id: 'credit', label: 'Credit' },
                { id: 'ledger', label: 'Ledger' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setAccSubTab(t.id)}
                  className={`py-2 text-xs font-semibold rounded-lg ${
                    accSubTab === t.id ? 'bg-slate-900 text-white' : 'text-slate-600'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {accSubTab === 'cashbook' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="bg-emerald-600 text-white p-3.5 rounded-2xl">
                    <div className="text-xs text-emerald-100">Cash in Hand</div>
                    <div className="text-base font-extrabold mt-1">{formatLKR(data.accounts['1000']?.balance)}</div>
                  </div>
                  <div className="bg-indigo-600 text-white p-3.5 rounded-2xl">
                    <div className="text-xs text-indigo-100">Bank Balance</div>
                    <div className="text-base font-extrabold mt-1">{formatLKR(data.accounts['1010']?.balance)}</div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-3.5">
                  <h3 className="font-bold text-sm mb-2">Recent Sales</h3>
                  {data.sales.length === 0 ? (
                    <p className="text-xs text-slate-400">No sales recorded yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {data.sales.slice(0, 8).map((s) => (
                        <div key={s.id} className="flex justify-between items-center text-xs border-b border-slate-100 pb-2">
                          <div>
                            <div className="font-bold">{s.id} • {s.customerName}</div>
                            <div className="text-slate-400">{s.date} ({s.paymentMethod})</div>
                          </div>
                          <div className="text-right">
                            <div className="font-bold text-emerald-600">{formatLKR(s.total)}</div>
                            <button onClick={() => setLastReceipt(s)} className="text-[10px] text-indigo-600 underline">
                              Receipt
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {accSubTab === 'expenses' && (
              <div className="space-y-3">
                <form onSubmit={handleAddExpense} className="bg-white p-4 rounded-2xl border border-slate-200 space-y-2.5">
                  <h3 className="font-bold text-sm">Record Operating Expense</h3>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={expenseForm.category}
                      onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
                      className="p-2.5 text-xs bg-slate-50 border rounded-xl"
                    >
                      <option>Rent</option>
                      <option>Electricity & Water</option>
                      <option>Transport</option>
                      <option>Staff Allowance</option>
                      <option>Marketing</option>
                      <option>Other</option>
                    </select>
                    <select
                      value={expenseForm.method}
                      onChange={(e) => setExpenseForm({ ...expenseForm, method: e.target.value })}
                      className="p-2.5 text-xs bg-slate-50 border rounded-xl"
                    >
                      <option value="Cash">Cash</option>
                      <option value="Bank">Bank</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    placeholder="Description (e.g. Shop Electricity Bill)"
                    value={expenseForm.description}
                    onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
                    className="w-full p-2.5 text-xs bg-slate-50 border rounded-xl"
                  />
                  <input
                    type="number"
                    required
                    placeholder="Amount (LKR)"
                    value={expenseForm.amount}
                    onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                    className="w-full p-2.5 text-sm bg-slate-50 border rounded-xl"
                  />
                  <button type="submit" className="w-full py-2.5 bg-rose-600 text-white rounded-xl font-bold text-xs">
                    Post Expense
                  </button>
                </form>

                <div className="bg-white p-3.5 rounded-2xl border border-slate-200 space-y-2">
                  <h4 className="font-bold text-xs text-slate-500">Expense History</h4>
                  {data.expenses.length === 0 ? (
                    <p className="text-xs text-slate-400">No expenses recorded.</p>
                  ) : (
                    data.expenses.map((ex) => (
                      <div key={ex.id} className="flex justify-between text-xs border-b border-slate-100 pb-2">
                        <div>
                          <div className="font-semibold">{ex.category} - {ex.description}</div>
                          <div className="text-slate-400">{ex.date} • {ex.method}</div>
                        </div>
                        <div className="font-bold text-rose-600">{formatLKR(ex.amount)}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {accSubTab === 'credit' && (
              <div className="space-y-2.5">
                {data.customers
                  .filter((c) => c.id !== 'c1')
                  .map((c) => (
                    <div key={c.id} className="bg-white p-3.5 rounded-2xl border border-slate-200 flex justify-between items-center">
                      <div>
                        <div className="font-bold text-sm">{c.name}</div>
                        <div className="text-xs text-slate-400">{c.phone || 'No phone'}</div>
                        <div className="text-xs font-bold text-amber-600 mt-1">Due: {formatLKR(c.balance)}</div>
                      </div>
                      {c.balance > 0 && (
                        <button
                          onClick={() => handleSettleCustomer(c)}
                          className="px-3 py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold"
                        >
                          Receive Cash
                        </button>
                      )}
                    </div>
                  ))}
              </div>
            )}

            {accSubTab === 'ledger' && (
              <div className="space-y-2.5">
                {data.journal.map((j) => (
                  <div key={j.id} className="bg-white p-3 rounded-2xl border border-slate-200 text-xs">
                    <div className="flex justify-between font-bold text-slate-800 mb-1.5">
                      <span>{j.ref}</span>
                      <span className="text-slate-400 font-normal">{j.date}</span>
                    </div>
                    <div className="text-slate-500 mb-2">{j.description}</div>
                    <div className="space-y-1 border-t border-slate-100 pt-1.5">
                      {j.lines.map((l, idx) => (
                        <div key={idx} className="flex justify-between">
                          <span className={l.credit > 0 ? 'pl-3 text-slate-500' : 'font-medium text-slate-800'}>
                            {l.code} {l.name}
                          </span>
                          <span className="font-mono">
                            {l.debit > 0 ? `Dr ${l.debit.toLocaleString()}` : `Cr ${l.credit.toLocaleString()}`}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= REPORTS TAB ================= */}
        {activeTab === 'reports' && (
          <div className="space-y-3.5">
            {/* Profit & Loss */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-2">
              <h3 className="font-bold text-sm border-b pb-2">Profit & Loss Statement (LKR)</h3>
              <div className="flex justify-between text-xs">
                <span className="text-slate-600">Sales Revenue</span>
                <span className="font-semibold">{formatLKR(revenue)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-600">Less: Cost of Goods Sold</span>
                <span className="text-rose-600">({formatLKR(cogs)})</span>
              </div>
              <div className="flex justify-between text-xs font-bold border-t pt-1.5">
                <span>Gross Profit</span>
                <span>{formatLKR(grossProfit)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-600">Less: Operating Expenses</span>
                <span className="text-rose-600">({formatLKR(opex)})</span>
              </div>
              <div className="flex justify-between text-sm font-extrabold border-t pt-2 text-indigo-700">
                <span>Net Profit</span>
                <span>{formatLKR(netProfit)}</span>
              </div>
            </div>

            {/* Balance Sheet */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-2">
              <h3 className="font-bold text-sm border-b pb-2">Balance Sheet (LKR)</h3>
              <div className="text-[11px] font-bold text-slate-400 uppercase">Assets</div>
              {['1000', '1010', '1100', '1200'].map((code) => (
                <div key={code} className="flex justify-between text-xs">
                  <span>{data.accounts[code].name}</span>
                  <span>{formatLKR(data.accounts[code].balance)}</span>
                </div>
              ))}
              <div className="flex justify-between text-xs font-bold border-t pt-1.5">
                <span>Total Assets</span>
                <span>{formatLKR(totalAssets)}</span>
              </div>

              <div className="text-[11px] font-bold text-slate-400 uppercase pt-2">Liabilities & Equity</div>
              <div className="flex justify-between text-xs">
                <span>Accounts Payable</span>
                <span>{formatLKR(totalLiabilities)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span>Owner Equity + Net Profit</span>
                <span>{formatLKR(totalEquity)}</span>
              </div>
              <div className="flex justify-between text-xs font-bold border-t pt-1.5">
                <span>Total Liabilities & Equity</span>
                <span>{formatLKR(totalLiabilities + totalEquity)}</span>
              </div>
            </div>
          </div>
        )}

        {/* ================= MORE / SETTINGS TAB ================= */}
        {activeTab === 'more' && (
          <div className="space-y-3">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
              <h3 className="font-bold text-sm">Backup & Offline Sync</h3>
              <p className="text-xs text-slate-500">
                Export your Explora Tech ERP database to JSON for safe backup or transfer to another device.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={exportBackup}
                  className="py-2.5 bg-slate-900 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Download className="w-4 h-4" /> Export JSON
                </button>
                <label className="py-2.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer">
                  <Upload className="w-4 h-4" /> Restore JSON
                  <input type="file" accept=".json" onChange={importBackup} className="hidden" />
                </label>
              </div>
            </div>

            {role === 'Admin' && (
              <button
                onClick={() => {
                  if (window.confirm('Reset all Explora Tech data to default demo values?')) {
                    setData(INITIAL_STATE);
                    showToast('Data reset to defaults');
                  }
                }}
                className="w-full py-3 bg-rose-50 text-rose-600 border border-rose-200 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-4 h-4" /> Reset Demo Data
              </button>
            )}
          </div>
        )}
      </main>

      {/* RECEIPT MODAL */}
      {lastReceipt && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-xs rounded-3xl p-5 space-y-3 shadow-2xl">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-emerald-600 uppercase">Invoice Saved</span>
              <button onClick={() => setLastReceipt(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="text-center border-b border-dashed pb-3">
              <div className="font-extrabold text-lg">{data.business.name}</div>
              <div className="text-[11px] text-slate-500">{lastReceipt.id} • {lastReceipt.date}</div>
              <div className="text-xs font-medium mt-1">Customer: {lastReceipt.customerName}</div>
            </div>
            <div className="space-y-1.5 text-xs">
              {lastReceipt.items.map((i) => (
                <div key={i.id} className="flex justify-between">
                  <span>{i.name} x{i.qty}</span>
                  <span className="font-semibold">{formatLKR(i.price * i.qty)}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-dashed pt-2 flex justify-between font-extrabold text-sm">
              <span>Total ({lastReceipt.paymentMethod})</span>
              <span>{formatLKR(lastReceipt.total)}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                onClick={() => shareWhatsApp(lastReceipt)}
                className="py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Share2 className="w-4 h-4" /> WhatsApp
              </button>
              <button
                onClick={() => window.print()}
                className="py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4" /> Print / PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BARCODE / SKU MODAL */}
      {showScanner && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleBarcodeLookup} className="bg-white w-full max-w-xs rounded-3xl p-5 space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-sm">Quick SKU / Barcode Entry</h3>
              <button type="button" onClick={() => setShowScanner(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <input
              type="text"
              autoFocus
              placeholder="Enter SKU (e.g. ET-1001)"
              value={scanInput}
              onChange={(e) => setScanInput(e.target.value)}
              className="w-full p-3 border rounded-xl text-sm"
            />
            <button type="submit" className="w-full py-2.5 bg-indigo-600 text-white rounded-xl font-bold text-xs">
              Add to Cart
            </button>
          </form>
        </div>
      )}

      {/* ADD PRODUCT MODAL */}
      {showProductModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleAddProduct} className="bg-white w-full max-w-xs rounded-3xl p-5 space-y-2.5">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-sm">New Product</h3>
              <button type="button" onClick={() => setShowProductModal(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <input type="text" placeholder="SKU (optional)" value={newProduct.sku} onChange={(e) => setNewProduct({ ...newProduct, sku: e.target.value })} className="w-full p-2.5 text-xs border rounded-xl" />
            <input type="text" required placeholder="Product Name" value={newProduct.name} onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })} className="w-full p-2.5 text-xs border rounded-xl" />
            <div className="grid grid-cols-2 gap-2">
              <input type="number" required placeholder="Cost (LKR)" value={newProduct.cost} onChange={(e) => setNewProduct({ ...newProduct, cost: e.target.value })} className="p-2.5 text-xs border rounded-xl" />
              <input type="number" required placeholder="Sell Price" value={newProduct.price} onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })} className="p-2.5 text-xs border rounded-xl" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" required placeholder="Opening Stock" value={newProduct.stock} onChange={(e) => setNewProduct({ ...newProduct, stock: e.target.value })} className="p-2.5 text-xs border rounded-xl" />
              <input type="number" placeholder="Min Alert" value={newProduct.minStock} onChange={(e) => setNewProduct({ ...newProduct, minStock: e.target.value })} className="p-2.5 text-xs border rounded-xl" />
            </div>
            <button type="submit" className="w-full py-2.5 bg-indigo-600 text-white rounded-xl font-bold text-xs">
              Save Product
            </button>
          </form>
        </div>
      )}

      {/* BOTTOM NAVIGATION */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white border-t border-slate-200 px-2 py-2 flex justify-around z-30">
        {[
          { id: 'pos', label: 'POS', icon: ShoppingCart },
          { id: 'inventory', label: 'Stock', icon: Package },
          { id: 'accounting', label: 'Accounts', icon: BookOpen },
          { id: 'reports', label: 'Reports', icon: BarChart3 },
          { id: 'more', label: 'More', icon: Settings },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl transition ${
                active ? 'text-indigo-600 font-bold' : 'text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px]">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
