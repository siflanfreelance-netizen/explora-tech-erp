import React, { useState } from 'react';
import {
  Plus,
  Pencil,
  AlertTriangle,
  Package,
  Truck,
  X,
  Lock,
  Building2,
  CheckCircle2,
} from 'lucide-react';
import { formatLKR, PRODUCT_CATEGORIES } from '../data/initialData.js';

export default function InventoryModule({
  data,
  role,
  subTab,
  onSubTabChange,
  onSaveProduct,
  onRecordPurchase,
  onAddSupplier,
  onPaySupplierBill,
  showToast,
}) {
  const isAdmin = role === 'Admin';

  const [productModal, setProductModal] = useState(null); // null | { mode: 'add' | 'edit', product }
  const [productForm, setProductForm] = useState({
    sku: '',
    name: '',
    category: 'Chargers',
    cost: '',
    price: '',
    stock: '',
    minStock: '5',
  });

  const [purchaseForm, setPurchaseForm] = useState({
    supplierId: data.suppliers[0]?.id || '',
    productId: data.products[0]?.id || '',
    qty: '5',
    unitCost: '',
    paymentMethod: 'Cash',
    note: '',
  });

  const [showNewSupplier, setShowNewSupplier] = useState(false);
  const [supplierForm, setSupplierForm] = useState({ name: '', phone: '', contact: '' });
  const [billPayState, setBillPayState] = useState({});

  const openAddModal = () => {
    setProductForm({
      sku: `ET-${Math.floor(1000 + Math.random() * 9000)}`,
      name: '',
      category: 'Chargers',
      cost: '',
      price: '',
      stock: '10',
      minStock: '5',
    });
    setProductModal({ mode: 'add' });
  };

  const openEditModal = (product) => {
    setProductForm({
      sku: product.sku,
      name: product.name,
      category: product.category,
      cost: String(product.cost),
      price: String(product.price),
      stock: String(product.stock),
      minStock: String(product.minStock),
    });
    setProductModal({ mode: 'edit', product });
  };

  const submitProduct = (e) => {
    e.preventDefault();
    if (!productForm.name.trim()) return;
    onSaveProduct({
      mode: productModal.mode,
      existingId: productModal.product?.id,
      sku: productForm.sku.trim(),
      name: productForm.name.trim(),
      category: productForm.category,
      cost: Number(productForm.cost) || 0,
      price: Number(productForm.price) || 0,
      stock: Math.max(0, Math.floor(Number(productForm.stock) || 0)),
      minStock: Math.max(0, Math.floor(Number(productForm.minStock) || 0)),
    });
    setProductModal(null);
  };

  const selectedPurchaseProduct = data.products.find((p) => p.id === purchaseForm.productId);
  const effectiveUnitCost =
    purchaseForm.unitCost !== '' ? Number(purchaseForm.unitCost) : Number(selectedPurchaseProduct?.cost || 0);
  const purchaseTotal = Math.max(0, Number(purchaseForm.qty) || 0) * Math.max(0, effectiveUnitCost);

  const handleSubmitPurchase = (e) => {
    e.preventDefault();
    if (!purchaseForm.productId || !purchaseForm.supplierId) {
      showToast('Select a supplier and product', 'error');
      return;
    }
    const qty = Math.floor(Number(purchaseForm.qty) || 0);
    if (qty <= 0 || effectiveUnitCost <= 0) {
      showToast('Enter valid quantity and unit cost', 'error');
      return;
    }
    onRecordPurchase({
      supplierId: purchaseForm.supplierId,
      productId: purchaseForm.productId,
      qty,
      unitCost: effectiveUnitCost,
      paymentMethod: purchaseForm.paymentMethod,
      note: purchaseForm.note.trim(),
    });
    setPurchaseForm((prev) => ({ ...prev, qty: '5', unitCost: '', note: '' }));
  };

  const handleCreateSupplier = (e) => {
    e.preventDefault();
    if (!supplierForm.name.trim()) return;
    const newId = onAddSupplier({
      name: supplierForm.name.trim(),
      phone: supplierForm.phone.trim(),
      contact: supplierForm.contact.trim(),
    });
    if (newId) setPurchaseForm((prev) => ({ ...prev, supplierId: newId }));
    setSupplierForm({ name: '', phone: '', contact: '' });
    setShowNewSupplier(false);
  };

  const totalInventoryValue = data.products.reduce((sum, p) => sum + p.stock * p.cost, 0);
  const lowStockCount = data.products.filter((p) => p.stock <= p.minStock).length;
  const unpaidBills = data.purchases.filter((p) => p.balanceDue > 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900">Inventory &amp; Purchases</h1>
          <p className="text-xs text-slate-500">
            Physical Stock Value: <span className="font-bold text-slate-800 tabular-nums">{formatLKR(totalInventoryValue)}</span>
            {lowStockCount > 0 ? ` · ${lowStockCount} low stock` : ''}
          </p>
        </div>
        {isAdmin ? (
          <button
            id="btn-add-product"
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-2xl text-xs font-bold transition"
          >
            <Plus className="w-4 h-4" /> Add Product
          </button>
        ) : (
          <span
            id="inventory-readonly-badge"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-200/80 text-slate-700 rounded-full text-[11px] font-bold"
          >
            <Lock className="w-3.5 h-3.5" /> Read-only pricing
          </span>
        )}
      </div>

      {/* Sub-navigation */}
      <div className="grid grid-cols-3 gap-1 bg-white p-1.5 rounded-2xl border border-slate-200">
        {[
          { id: 'stock', label: `Stock List (${data.products.length})` },
          { id: 'purchase', label: 'Record Purchase' },
          { id: 'bills', label: `Supplier Bills (${unpaidBills.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            id={`inv-subtab-${tab.id}`}
            type="button"
            onClick={() => onSubTabChange(tab.id)}
            className={`py-2 px-2 rounded-xl text-xs font-bold transition truncate ${
              subTab === tab.id ? 'bg-teal-700 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* STOCK LIST */}
      {subTab === 'stock' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {data.products.map((product) => {
            const isLow = product.stock <= product.minStock;
            const margin = product.price > 0 ? Math.round(((product.price - product.cost) / product.price) * 100) : 0;
            return (
              <div
                key={product.id}
                className={`bg-white border rounded-3xl p-4 flex flex-col justify-between gap-3 ${
                  isLow ? 'border-amber-300 bg-amber-50/30' : 'border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-[11px] font-bold text-slate-500">{product.sku}</span>
                      <span className="text-[10px] font-semibold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full">
                        {product.category}
                      </span>
                      {isLow && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full">
                          <AlertTriangle className="w-3 h-3" /> Low Stock
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 mt-1">{product.name}</h3>
                  </div>

                  {isAdmin && (
                    <button
                      type="button"
                      aria-label={`Edit ${product.name}`}
                      onClick={() => openEditModal(product)}
                      className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 shrink-0"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs bg-white/80 rounded-2xl p-2.5 border border-slate-100">
                  <div>
                    <div className="text-[10px] text-slate-500">Cost Price</div>
                    <div className="font-bold text-slate-800 tabular-nums">{formatLKR(product.cost)}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">Sell ({margin}%)</div>
                    <div className="font-bold text-teal-800 tabular-nums">{formatLKR(product.price)}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-slate-500">In Stock (Min {product.minStock})</div>
                    <div className={`font-extrabold tabular-nums ${isLow ? 'text-amber-700' : 'text-emerald-700'}`}>
                      {product.stock} pcs
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* RECORD PURCHASE */}
      {subTab === 'purchase' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <form
            onSubmit={handleSubmitPurchase}
            className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-teal-700" />
                <h2 className="text-sm font-bold text-slate-900">Record Stock Purchase</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowNewSupplier((v) => !v)}
                className="text-xs font-bold text-teal-700 hover:underline inline-flex items-center gap-1"
              >
                <Truck className="w-3.5 h-3.5" /> + Add Supplier
              </button>
            </div>

            {showNewSupplier && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                <input
                  type="text"
                  placeholder="Supplier Company Name"
                  value={supplierForm.name}
                  onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Contact Person"
                    value={supplierForm.contact}
                    onChange={(e) => setSupplierForm({ ...supplierForm, contact: e.target.value })}
                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                  />
                  <input
                    type="tel"
                    placeholder="Phone"
                    value={supplierForm.phone}
                    onChange={(e) => setSupplierForm({ ...supplierForm, phone: e.target.value })}
                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleCreateSupplier}
                    className="flex-1 py-2 bg-teal-700 text-white rounded-xl text-xs font-bold"
                  >
                    Save Supplier
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNewSupplier(false)}
                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-600"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600">Supplier</label>
                <select
                  value={purchaseForm.supplierId}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, supplierId: e.target.value })}
                  className="w-full mt-1 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                >
                  {data.suppliers.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600">Product</label>
                <select
                  value={purchaseForm.productId}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, productId: e.target.value })}
                  className="w-full mt-1 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                >
                  {data.products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.stock} in stock · Avg {formatLKR(p.cost)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={purchaseForm.qty}
                    onChange={(e) => setPurchaseForm({ ...purchaseForm, qty: e.target.value })}
                    className="w-full mt-1 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Unit Cost (LKR)</label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    placeholder={String(selectedPurchaseProduct?.cost || 0)}
                    value={purchaseForm.unitCost}
                    onChange={(e) => setPurchaseForm({ ...purchaseForm, unitCost: e.target.value })}
                    className="w-full mt-1 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600">Payment Mode</label>
                <div className="grid grid-cols-3 gap-2 mt-1">
                  {['Cash', 'Bank', 'Credit'].map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPurchaseForm({ ...purchaseForm, paymentMethod: mode })}
                      className={`py-2 rounded-xl text-xs font-bold border transition ${
                        purchaseForm.paymentMethod === mode
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <input
                type="text"
                placeholder="Note / supplier invoice reference (optional)"
                value={purchaseForm.note}
                onChange={(e) => setPurchaseForm({ ...purchaseForm, note: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>

            <div className="bg-slate-50 rounded-2xl p-3 flex items-center justify-between text-xs">
              <span className="text-slate-600">Total Purchase Cost (Posts Dr 1200 Inventory)</span>
              <span className="text-sm font-extrabold text-slate-900 tabular-nums">{formatLKR(purchaseTotal)}</span>
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-teal-700 hover:bg-teal-800 text-white rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" /> Save Purchase &amp; Update Stock
            </button>
          </form>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-4 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Suppliers Directory</h3>
            <div className="space-y-2">
              {data.suppliers.map((s) => {
                const payable = data.purchases
                  .filter((p) => p.supplierId === s.id)
                  .reduce((sum, p) => sum + p.balanceDue, 0);
                return (
                  <div key={s.id} className="p-3 bg-slate-50 rounded-2xl flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-slate-900">{s.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {s.contact || 'Supplier'} {s.phone ? `· ${s.phone}` : ''}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className={`text-xs font-extrabold tabular-nums ${payable > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
                        {formatLKR(payable)}
                      </div>
                      <div className="text-[10px] text-slate-500">Payable</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SUPPLIER BILLS */}
      {subTab === 'bills' && (
        <div className="space-y-3">
          {data.purchases.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center text-xs text-slate-500">
              No stock purchases or supplier bills recorded yet.
            </div>
          ) : (
            data.purchases.map((bill) => {
              const draft = billPayState[bill.id] || {
                amount: String(bill.balanceDue),
                method: 'Bank',
              };
              return (
                <div key={bill.id} className="bg-white border border-slate-200 rounded-3xl p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900">{bill.id}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            bill.balanceDue > 0 ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {bill.status}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-slate-900 mt-0.5">{bill.supplierName}</div>
                      <div className="text-[11px] text-slate-500">
                        {bill.productName} × {bill.qty} · {bill.date} · {bill.paymentMethod}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-extrabold text-slate-900 tabular-nums">{formatLKR(bill.total)}</div>
                      {bill.balanceDue > 0 && (
                        <div className="text-xs font-bold text-rose-700 tabular-nums">Due {formatLKR(bill.balanceDue)}</div>
                      )}
                    </div>
                  </div>

                  {bill.balanceDue > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
                      <input
                        type="number"
                        min="1"
                        max={bill.balanceDue}
                        step="0.01"
                        aria-label={`Payment amount for bill ${bill.id}`}
                        value={draft.amount}
                        onChange={(e) =>
                          setBillPayState((prev) => ({
                            ...prev,
                            [bill.id]: { ...draft, amount: e.target.value },
                          }))
                        }
                        className="sm:col-span-5 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold tabular-nums"
                      />
                      <select
                        aria-label={`Payment account for bill ${bill.id}`}
                        value={draft.method}
                        onChange={(e) =>
                          setBillPayState((prev) => ({
                            ...prev,
                            [bill.id]: { ...draft, method: e.target.value },
                          }))
                        }
                        className="sm:col-span-3 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                      >
                        <option value="Bank">Bank</option>
                        <option value="Cash">Cash</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          const amount = Number(draft.amount) || 0;
                          if (amount <= 0 || amount > bill.balanceDue) {
                            showToast('Enter a valid payment up to the balance due', 'error');
                            return;
                          }
                          onPaySupplierBill(bill.id, amount, draft.method);
                        }}
                        className="sm:col-span-4 py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1"
                      >
                        <Building2 className="w-3.5 h-3.5" /> Pay Supplier
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ADD / EDIT PRODUCT MODAL (Admin only) */}
      {productModal && isAdmin && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={productModal.mode === 'add' ? 'Add product' : 'Edit product'}
        >
          <form onSubmit={submitProduct} className="bg-white w-full max-w-sm rounded-3xl p-5 shadow-2xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {productModal.mode === 'add' ? 'Add New Product' : 'Edit Product'}
              </h3>
              <button
                type="button"
                aria-label="Close product modal"
                onClick={() => setProductModal(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-semibold text-slate-600">SKU</label>
                <input
                  type="text"
                  required
                  value={productForm.sku}
                  onChange={(e) => setProductForm({ ...productForm, sku: e.target.value })}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600">Category</label>
                <select
                  value={productForm.category}
                  onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  {PRODUCT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-600">Product Name</label>
              <input
                type="text"
                required
                placeholder="e.g. 65W GaN Fast Charger"
                value={productForm.name}
                onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-semibold text-slate-600">Cost Price (LKR)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={productForm.cost}
                  onChange={(e) => setProductForm({ ...productForm, cost: e.target.value })}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600">Selling Price (LKR)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={productForm.price}
                  onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-semibold text-slate-600">Stock Qty</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={productForm.stock}
                  onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600">Min Alert Qty</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={productForm.minStock}
                  onChange={(e) => setProductForm({ ...productForm, minStock: e.target.value })}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold tabular-nums"
                />
              </div>
            </div>

            <p className="text-[11px] text-slate-500">
              Any stock valuation change automatically posts a balanced adjustment to Inventory (1200) and Owner&apos;s Equity (3000).
            </p>

            <button type="submit" className="w-full py-2.5 bg-teal-700 hover:bg-teal-800 text-white rounded-2xl text-xs font-bold">
              {productModal.mode === 'add' ? 'Save Product' : 'Update Product'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
