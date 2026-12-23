import React, { useEffect, useMemo, useState } from 'react';
import {
  Home,
  ShoppingCart,
  Package,
  BookOpen,
  Settings,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Calculator,
} from 'lucide-react';
import {
  STORAGE_KEY,
  createInitialState,
  getDaysAgoISO,
  getTodayISO,
  loadStoredState,
  normalizeState,
  formatLKR,
} from './data/initialData.js';
import { computeLedgerSummary, createJournalEntry, round2 } from './utils/accounting.js';
import LoginScreen from './components/LoginScreen.jsx';
import HomeDashboard from './components/HomeDashboard.jsx';
import PosModule from './components/PosModule.jsx';
import InventoryModule from './components/InventoryModule.jsx';
import AccountingModule from './components/AccountingModule.jsx';
import MoreModule from './components/MoreModule.jsx';
import ReceiptModal from './components/ReceiptModal.jsx';

export default function App() {
  const [data, setData] = useState(loadStoredState);
  const [role, setRole] = useState(null); // null | 'Admin' | 'Accountant'
  const [activeTab, setActiveTab] = useState('home');
  const [posSubTab, setPosSubTab] = useState('register');
  const [invSubTab, setInvSubTab] = useState('stock');
  const [accSubTab, setAccSubTab] = useState('cashbook');
  const [receiptPayload, setReceiptPayload] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (err) {
      console.error('Failed to persist ERP state:', err);
    }
  }, [data]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    window.setTimeout(() => {
      setToast((current) => (current && current.message === message ? null : current));
    }, 3000);
  };

  const summary = useMemo(() => computeLedgerSummary(data.journal), [data.journal]);

  const handleNavigate = (tab, subTab) => {
    setActiveTab(tab);
    if (tab === 'pos' && subTab) setPosSubTab(subTab);
    if (tab === 'inventory' && subTab) setInvSubTab(subTab);
    if (tab === 'accounts' && subTab) setAccSubTab(subTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectRole = (nextRole) => {
    setRole(nextRole);
    setActiveTab('home');
    showToast(`Signed in as ${nextRole}`);
  };

  const handleAddCustomer = ({ name, phone = '', email = '' }) => {
    const newId = `c-${Date.now()}`;
    setData((prev) => ({
      ...prev,
      customers: [...prev.customers, { id: newId, name, phone, email }],
    }));
    showToast(`Customer "${name}" added`);
    return newId;
  };

  const handleUpdateCustomerContact = (customerId, { phone, email }) => {
    setData((prev) => ({
      ...prev,
      customers: prev.customers.map((c) =>
        c.id === customerId
          ? {
              ...c,
              phone: phone !== undefined ? phone : c.phone || '',
              email: email !== undefined ? email : c.email || '',
            }
          : c
      ),
    }));
  };

  const handleAddSupplier = ({ name, phone, contact }) => {
    const newId = `s-${Date.now()}`;
    setData((prev) => ({
      ...prev,
      suppliers: [...prev.suppliers, { id: newId, name, phone, contact }],
    }));
    showToast(`Supplier "${name}" added`);
    return newId;
  };

  const handleCompleteSale = ({
    items,
    subtotal,
    discount,
    total,
    customer,
    paymentMethod,
    paymentStatus,
    amountPaidInput,
    quoteId,
    fromSalesInvoice = false,
  }) => {
    try {
      for (const item of items) {
        if (!item.productId) continue; // Custom non-inventory line item
        const stockItem = data.products.find((p) => p.id === item.productId);
        if (!stockItem || stockItem.stock < item.qty) {
          showToast(`Insufficient stock for ${item.name}`, 'error');
          return null;
        }
      }

      const invoiceNo = `INV-${data.counters.invoice}`;
      const today = getTodayISO();
      const roundedTotal = round2(total);
      const totalCost = round2(
        items.reduce((sum, item) => {
          if (!item.productId) return sum;
          const prod = data.products.find((p) => p.id === item.productId);
          return sum + (Number(prod?.cost ?? item.cost) || 0) * item.qty;
        }, 0)
      );

      // Resolve payment status ('Paid' | 'Partial' | 'Unpaid') while preserving legacy Credit behavior
      const resolvedStatus = paymentStatus || (paymentMethod === 'Credit' ? 'Unpaid' : 'Paid');
      const isUnpaid = resolvedStatus === 'Unpaid';
      const isPartial = resolvedStatus === 'Partial';
      const amountPaid = isUnpaid
        ? 0
        : isPartial
        ? round2(Math.min(Math.max(0, Number(amountPaidInput) || 0), roundedTotal))
        : roundedTotal;
      const balanceDue = round2(Math.max(0, roundedTotal - amountPaid));
      const finalStatus = balanceDue <= 0 ? 'Paid' : amountPaid > 0 ? 'Partial' : 'Unpaid';
      const effectiveMethod = finalStatus === 'Unpaid' ? 'Credit' : paymentMethod === 'Credit' ? 'Cash' : paymentMethod;
      const cashOrBankCode = effectiveMethod === 'Cash' ? '1000' : '1010';

      const saleRecord = {
        id: invoiceNo,
        date: today,
        customerId: customer.id,
        customerName: customer.name,
        customerPhone: customer.phone || '',
        customerEmail: customer.email || '',
        items: items.map((i) => ({ ...i })),
        subtotal: round2(subtotal),
        discount: round2(discount),
        total: roundedTotal,
        totalCost,
        paymentMethod: effectiveMethod,
        amountPaid,
        balanceDue,
        status: finalStatus,
        payments: amountPaid > 0 ? [{ date: today, amount: amountPaid, method: effectiveMethod }] : [],
      };

      const journalLines = [];
      if (amountPaid > 0) {
        journalLines.push({ code: cashOrBankCode, debit: amountPaid, credit: 0 });
      }
      if (balanceDue > 0) {
        journalLines.push({ code: '1100', debit: balanceDue, credit: 0 });
      }
      journalLines.push({ code: '4000', debit: 0, credit: roundedTotal });
      if (totalCost > 0) {
        journalLines.push({ code: '5000', debit: totalCost, credit: 0 });
        journalLines.push({ code: '1200', debit: 0, credit: totalCost });
      }

      const journalEntry = createJournalEntry({
        ref: invoiceNo,
        date: today,
        module: fromSalesInvoice ? 'Invoice' : 'POS',
        description: `${fromSalesInvoice ? 'Sales Invoice' : 'POS Sale'} (${finalStatus} · ${effectiveMethod}) — ${customer.name}`,
        lines: journalLines,
      });

      setData((prev) => ({
        ...prev,
        products: prev.products.map((p) => {
          const sold = items.find((i) => i.productId === p.id);
          return sold ? { ...p, stock: Math.max(0, p.stock - sold.qty) } : p;
        }),
        sales: [saleRecord, ...prev.sales],
        quotations: quoteId
          ? prev.quotations.map((q) => (q.id === quoteId ? { ...q, status: 'Converted', convertedInvoiceId: invoiceNo } : q))
          : prev.quotations,
        journal: [...prev.journal, journalEntry],
        counters: { ...prev.counters, invoice: prev.counters.invoice + 1 },
      }));

      setReceiptPayload({ type: 'invoice', doc: saleRecord, justIssued: true });
      showToast(`Invoice #${invoiceNo} issued! Ready to send or download PDF.`);
      return saleRecord;
    } catch (err) {
      showToast(err.message || 'Could not complete sale', 'error');
      return null;
    }
  };

  const handleSaveQuote = ({ items, subtotal, discount, total, customer }) => {
    const quoteNo = `QT-${data.counters.quote}`;
    const quoteRecord = {
      id: quoteNo,
      date: getTodayISO(),
      validUntil: getDaysAgoISO(-7),
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone || '',
      customerEmail: customer.email || '',
      items: items.map((i) => ({ ...i })),
      subtotal: round2(subtotal),
      discount: round2(discount),
      total: round2(total),
      status: 'Open',
    };

    setData((prev) => ({
      ...prev,
      quotations: [quoteRecord, ...prev.quotations],
      counters: { ...prev.counters, quote: prev.counters.quote + 1 },
    }));
    setReceiptPayload({ type: 'quote', doc: quoteRecord });
    showToast(`Saved quotation ${quoteNo}`);
  };

  const handleConvertQuote = (quoteId, paymentMethod) => {
    const quote = data.quotations.find((q) => q.id === quoteId);
    if (!quote || quote.status !== 'Open') return;
    handleCompleteSale({
      items: quote.items,
      subtotal: quote.subtotal,
      discount: quote.discount,
      total: quote.total,
      customer: {
        id: quote.customerId,
        name: quote.customerName,
        phone: quote.customerPhone,
        email: quote.customerEmail || '',
      },
      paymentMethod,
      quoteId,
    });
  };

  const handleDeleteQuote = (quoteId) => {
    setData((prev) => ({
      ...prev,
      quotations: prev.quotations.filter((q) => q.id !== quoteId),
    }));
    showToast(`Removed quotation ${quoteId}`);
  };

  const handleSettleCredit = (invoiceId, amount, method) => {
    try {
      const inv = data.sales.find((s) => s.id === invoiceId);
      if (!inv || inv.balanceDue <= 0) return;
      const payAmt = round2(Math.min(Number(amount) || 0, inv.balanceDue));
      if (payAmt <= 0) return;

      const debitCode = method === 'Bank' ? '1010' : '1000';
      const today = getTodayISO();
      const entry = createJournalEntry({
        ref: `REC-${invoiceId.replace('INV-', '')}`,
        date: today,
        module: 'Credit',
        description: `Credit Settlement (${method}) — ${inv.customerName} (${invoiceId})`,
        lines: [
          { code: debitCode, debit: payAmt, credit: 0 },
          { code: '1100', debit: 0, credit: payAmt },
        ],
      });

      setData((prev) => ({
        ...prev,
        sales: prev.sales.map((s) => {
          if (s.id !== invoiceId) return s;
          const nextPaid = round2((s.amountPaid || 0) + payAmt);
          const nextDue = round2(Math.max(0, s.total - nextPaid));
          return {
            ...s,
            amountPaid: nextPaid,
            balanceDue: nextDue,
            status: nextDue <= 0 ? 'Paid' : 'Partial',
            payments: [...(s.payments || []), { date: today, amount: payAmt, method }],
          };
        }),
        journal: [...prev.journal, entry],
      }));
      showToast(`Received ${formatLKR(payAmt)} via ${method}`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveProduct = ({ mode, existingId, sku, name, category, cost, price, stock, minStock }) => {
    if (role !== 'Admin') {
      showToast('Only Admin can modify products and pricing', 'error');
      return;
    }
    try {
      const today = getTodayISO();
      if (mode === 'add') {
        const newProduct = {
          id: `p-${Date.now()}`,
          sku,
          name,
          category,
          cost: round2(cost),
          price: round2(price),
          stock,
          minStock,
        };
        const initValue = round2(newProduct.cost * newProduct.stock);
        const newEntries = [];
        if (initValue > 0) {
          newEntries.push(
            createJournalEntry({
              ref: `STK-${sku}`,
              date: today,
              module: 'Inventory',
              description: `Opening Stock Added — ${name} (${stock} pcs)`,
              lines: [
                { code: '1200', debit: initValue, credit: 0 },
                { code: '3000', debit: 0, credit: initValue },
              ],
            })
          );
        }
        setData((prev) => ({
          ...prev,
          products: [newProduct, ...prev.products],
          journal: [...prev.journal, ...newEntries],
        }));
        showToast(`Added ${name}`);
      } else {
        const existing = data.products.find((p) => p.id === existingId);
        if (!existing) return;
        const oldVal = round2(existing.cost * existing.stock);
        const newVal = round2(cost * stock);
        const delta = round2(newVal - oldVal);
        const newEntries = [];
        if (Math.abs(delta) >= 0.01) {
          newEntries.push(
            createJournalEntry({
              ref: `ADJ-${sku}`,
              date: today,
              module: 'Inventory',
              description: `Inventory Valuation Adjustment — ${name}`,
              lines:
                delta > 0
                  ? [
                      { code: '1200', debit: delta, credit: 0 },
                      { code: '3000', debit: 0, credit: delta },
                    ]
                  : [
                      { code: '3000', debit: Math.abs(delta), credit: 0 },
                      { code: '1200', debit: 0, credit: Math.abs(delta) },
                    ],
            })
          );
        }
        setData((prev) => ({
          ...prev,
          products: prev.products.map((p) =>
            p.id === existingId
              ? { ...p, sku, name, category, cost: round2(cost), price: round2(price), stock, minStock }
              : p
          ),
          journal: [...prev.journal, ...newEntries],
        }));
        showToast(`Updated ${name}`);
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleRecordPurchase = ({ supplierId, productId, qty, unitCost, paymentMethod, note }) => {
    try {
      const product = data.products.find((p) => p.id === productId);
      const supplier = data.suppliers.find((s) => s.id === supplierId);
      if (!product || !supplier) return;

      const total = round2(qty * unitCost);
      const billNo = `BILL-${data.counters.purchase}`;
      const today = getTodayISO();
      const isCredit = paymentMethod === 'Credit';
      const creditCode = paymentMethod === 'Cash' ? '1000' : paymentMethod === 'Bank' ? '1010' : '2000';

      const prevStockVal = product.stock * product.cost;
      const newQty = product.stock + qty;
      const weightedAvgCost = newQty > 0 ? round2((prevStockVal + total) / newQty) : round2(unitCost);

      const entry = createJournalEntry({
        ref: billNo,
        date: today,
        module: 'Purchase',
        description: `Stock Purchase (${paymentMethod}) — ${product.name} ×${qty} from ${supplier.name}`,
        lines: [
          { code: '1200', debit: total, credit: 0 },
          { code: creditCode, debit: 0, credit: total },
        ],
      });

      const billRecord = {
        id: billNo,
        date: today,
        supplierId: supplier.id,
        supplierName: supplier.name,
        productId: product.id,
        productName: product.name,
        qty,
        unitCost: round2(unitCost),
        total,
        paymentMethod,
        amountPaid: isCredit ? 0 : total,
        balanceDue: isCredit ? total : 0,
        status: isCredit ? 'Unpaid' : 'Paid',
        payments: isCredit ? [] : [{ date: today, amount: total, method: paymentMethod }],
        note,
      };

      setData((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === product.id ? { ...p, stock: newQty, cost: weightedAvgCost } : p
        ),
        purchases: [billRecord, ...prev.purchases],
        journal: [...prev.journal, entry],
        counters: { ...prev.counters, purchase: prev.counters.purchase + 1 },
      }));
      showToast(`Recorded ${billNo} (+${qty} ${product.sku})`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handlePaySupplierBill = (billId, amount, method) => {
    try {
      const bill = data.purchases.find((b) => b.id === billId);
      if (!bill || bill.balanceDue <= 0) return;
      const payAmt = round2(Math.min(Number(amount) || 0, bill.balanceDue));
      if (payAmt <= 0) return;

      const creditCode = method === 'Bank' ? '1010' : '1000';
      const today = getTodayISO();
      const entry = createJournalEntry({
        ref: `PAY-${billId.replace('BILL-', '')}`,
        date: today,
        module: 'Payable',
        description: `Supplier Payment (${method}) — ${bill.supplierName} (${billId})`,
        lines: [
          { code: '2000', debit: payAmt, credit: 0 },
          { code: creditCode, debit: 0, credit: payAmt },
        ],
      });

      setData((prev) => ({
        ...prev,
        purchases: prev.purchases.map((b) => {
          if (b.id !== billId) return b;
          const nextPaid = round2((b.amountPaid || 0) + payAmt);
          const nextDue = round2(Math.max(0, b.total - nextPaid));
          return {
            ...b,
            amountPaid: nextPaid,
            balanceDue: nextDue,
            status: nextDue <= 0 ? 'Paid' : 'Partial',
            payments: [...(b.payments || []), { date: today, amount: payAmt, method }],
          };
        }),
        journal: [...prev.journal, entry],
      }));
      showToast(`Paid ${formatLKR(payAmt)} to ${bill.supplierName}`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleRecordExpense = ({ category, description, amount, method, date }) => {
    try {
      const expId = `EXP-${data.counters.expense}`;
      const creditCode = method === 'Bank' ? '1010' : '1000';
      const entry = createJournalEntry({
        ref: expId,
        date,
        module: 'Expense',
        description: `Operating Expense: ${category} — ${description}`,
        lines: [
          { code: '5100', debit: round2(amount), credit: 0 },
          { code: creditCode, debit: 0, credit: round2(amount) },
        ],
      });

      setData((prev) => ({
        ...prev,
        expenses: [{ id: expId, date, category, description, amount: round2(amount), method }, ...prev.expenses],
        journal: [...prev.journal, entry],
        counters: { ...prev.counters, expense: prev.counters.expense + 1 },
      }));
      showToast(`Posted expense ${expId} (${formatLKR(amount)})`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handlePostManualJournal = ({ date, ref, description, lines }) => {
    try {
      const jeRef = ref || `JE-${data.counters.manual}`;
      const entry = createJournalEntry({
        ref: jeRef,
        date,
        module: 'Manual',
        description,
        lines,
      });
      setData((prev) => ({
        ...prev,
        journal: [...prev.journal, entry],
        counters: { ...prev.counters, manual: prev.counters.manual + 1 },
      }));
      showToast(`Posted balanced journal ${jeRef}`);
      return true;
    } catch (err) {
      showToast(err.message, 'error');
      return false;
    }
  };

  const handleUpdateBusiness = (nextBusiness) => {
    setData((prev) => ({ ...prev, business: nextBusiness }));
    showToast('Shop settings saved');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `explora-tech-erp-backup-${getTodayISO()}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('JSON backup exported');
  };

  const handleImportJson = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || ''));
        if (!parsed || !Array.isArray(parsed.products) || !Array.isArray(parsed.journal)) {
          throw new Error('Invalid backup structure');
        }
        setData(normalizeState(parsed));
        showToast('Backup restored successfully');
      } catch {
        showToast('Invalid Explora Tech ERP JSON backup file', 'error');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleResetDemoData = () => {
    setData(createInitialState());
    showToast('Demo data restored');
  };

  if (!role) {
    return <LoginScreen business={data.business} onSelectRole={handleSelectRole} />;
  }

  const navItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'pos', label: 'POS', icon: ShoppingCart },
    { id: 'inventory', label: 'Inventory', icon: Package },
    { id: 'accounts', label: 'Accounts', icon: BookOpen },
    { id: 'more', label: 'More', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col">
      {/* Top App Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 no-print">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="./icons/icon-192.svg" alt="Explora Tech" className="w-9 h-9 rounded-xl shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-extrabold tracking-tight text-slate-900 truncate">
                {data.business.name} ERP
              </div>
              <div className="text-[11px] text-slate-500 truncate">Colombo · LKR Non-VAT</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleNavigate('more')}
            className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full border shrink-0 transition ${
              role === 'Admin'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-teal-50 text-teal-900 border-teal-200'
            }`}
          >
            {role === 'Admin' ? <ShieldCheck className="w-3.5 h-3.5" /> : <Calculator className="w-3.5 h-3.5" />}
            {role}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-4 pb-24">
        {activeTab === 'home' && (
          <HomeDashboard
            data={data}
            summary={summary}
            role={role}
            onNavigate={handleNavigate}
            onOpenReceipt={setReceiptPayload}
          />
        )}

        {activeTab === 'pos' && (
          <PosModule
            data={data}
            subTab={posSubTab}
            onSubTabChange={setPosSubTab}
            onCompleteSale={handleCompleteSale}
            onSaveQuote={handleSaveQuote}
            onConvertQuote={handleConvertQuote}
            onDeleteQuote={handleDeleteQuote}
            onAddCustomer={handleAddCustomer}
            onUpdateCustomerContact={handleUpdateCustomerContact}
            onSettleCredit={handleSettleCredit}
            onOpenReceipt={setReceiptPayload}
            showToast={showToast}
          />
        )}

        {activeTab === 'inventory' && (
          <InventoryModule
            data={data}
            role={role}
            subTab={invSubTab}
            onSubTabChange={setInvSubTab}
            onSaveProduct={handleSaveProduct}
            onRecordPurchase={handleRecordPurchase}
            onAddSupplier={handleAddSupplier}
            onPaySupplierBill={handlePaySupplierBill}
            showToast={showToast}
          />
        )}

        {activeTab === 'accounts' && (
          <AccountingModule
            data={data}
            summary={summary}
            subTab={accSubTab}
            onSubTabChange={setAccSubTab}
            onRecordExpense={handleRecordExpense}
            onPostManualJournal={handlePostManualJournal}
            onSettleCredit={handleSettleCredit}
            onPaySupplierBill={handlePaySupplierBill}
            showToast={showToast}
          />
        )}

        {activeTab === 'more' && (
          <MoreModule
            data={data}
            role={role}
            onSwitchRole={(nextRole) => {
              setRole(nextRole);
              showToast(`Switched role to ${nextRole}`);
            }}
            onSignOut={() => setRole(null)}
            onUpdateBusiness={handleUpdateBusiness}
            onExportJson={handleExportJson}
            onImportJson={handleImportJson}
            onResetDemoData={handleResetDemoData}
          />
        )}
      </main>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl shadow-lg text-xs font-bold flex items-center gap-2 no-print max-w-[90vw] ${
            toast.type === 'error' ? 'bg-rose-700 text-white' : 'bg-slate-900 text-white'
          }`}
        >
          {toast.type === 'error' ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
          <span className="truncate">{toast.message}</span>
        </div>
      )}

      {/* Receipt / Quotation Modal */}
      <ReceiptModal
        business={data.business}
        payload={receiptPayload}
        onClose={() => setReceiptPayload(null)}
        showToast={showToast}
      />

      {/* Fixed Bottom Navigation Bar (Material 3) */}
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-slate-200 safe-bottom no-print"
      >
        <div className="max-w-lg mx-auto px-2 py-1.5 grid grid-cols-5 gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`nav-${item.id}`}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className="flex flex-col items-center justify-center gap-0.5 py-1 rounded-2xl transition"
              >
                <span
                  className={`px-4 py-1 rounded-full transition ${
                    active ? 'bg-teal-100 text-teal-900' : 'text-slate-500'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </span>
                <span className={`text-[10px] leading-tight ${active ? 'font-extrabold text-teal-900' : 'font-semibold text-slate-500'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
