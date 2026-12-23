export const STORAGE_KEY = 'explora_tech_erp_v2';
export const LEGACY_STORAGE_KEY = 'explora_tech_erp_v1';

export const CHART_OF_ACCOUNTS = [
  { code: '1000', name: 'Cash', type: 'Asset', normalBalance: 'Debit', description: 'Cash drawer & petty cash on hand' },
  { code: '1010', name: 'Bank', type: 'Asset', normalBalance: 'Debit', description: 'Commercial bank & card settlements' },
  { code: '1100', name: 'Accounts Receivable', type: 'Asset', normalBalance: 'Debit', description: 'Unpaid customer credit invoices' },
  { code: '1200', name: 'Inventory', type: 'Asset', normalBalance: 'Debit', description: 'Merchandise stock valued at cost' },
  { code: '2000', name: 'Accounts Payable', type: 'Liability', normalBalance: 'Credit', description: 'Unpaid supplier purchase bills' },
  { code: '3000', name: "Owner's Equity", type: 'Equity', normalBalance: 'Credit', description: 'Owner capital & opening equity' },
  { code: '4000', name: 'Sales Revenue', type: 'Revenue', normalBalance: 'Credit', description: 'Net LKR retail sales (Non-VAT)' },
  { code: '5000', name: 'COGS', type: 'Expense', normalBalance: 'Debit', description: 'Cost of goods sold' },
  { code: '5100', name: 'Operating Expenses', type: 'Expense', normalBalance: 'Debit', description: 'Rent, utilities, salaries & shop ops' },
];

export const ACCOUNT_MAP = Object.fromEntries(CHART_OF_ACCOUNTS.map((a) => [a.code, a]));

export const EXPENSE_CATEGORIES = [
  'Rent',
  'Electricity & Water',
  'Internet & Telecom',
  'Salaries & Wages',
  'Courier & Delivery',
  'Packaging & Bags',
  'Shop Maintenance',
  'Marketing & Ads',
  'Other',
];

export const PRODUCT_CATEGORIES = [
  'Chargers',
  'Audio',
  'Cables',
  'Peripherals',
  'Power Banks',
  'Accessories',
];

export const formatLKR = (amount) => {
  const num = Number(amount) || 0;
  const rounded = Math.abs(num) < 0.005 ? 0 : num;
  const absFormatted = Math.abs(rounded).toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return rounded < 0 ? `-Rs. ${absFormatted}` : `Rs. ${absFormatted}`;
};

export const getTodayISO = () => new Date().toISOString().slice(0, 10);

export const getDaysAgoISO = (days) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
};

export const createInitialState = () => {
  const today = getTodayISO();
  const threeDaysAgo = getDaysAgoISO(3);
  const twoDaysAgo = getDaysAgoISO(2);
  const oneDayAgo = getDaysAgoISO(1);

  return {
    version: 2,
    business: {
      name: 'Explora Tech',
      tagline: 'Tech Accessories & Smart Retail',
      address: 'No. 42, Galle Road, Colombo 03, Sri Lanka',
      phone: '+94 77 450 8899',
      email: 'hello@exploratech.lk',
      currency: 'LKR',
      taxMode: 'Non-VAT Registered (All prices net LKR)',
      receiptFooter: 'Warranty claims require this invoice. Thank you for shopping with Explora Tech!',
    },
    products: [
      {
        id: 'p-gan65',
        sku: 'ET-GAN65',
        name: '65W GaN Fast Charger (3-Port)',
        category: 'Chargers',
        cost: 4200,
        price: 6500,
        stock: 20,
        minStock: 5,
      },
      {
        id: 'p-anc02',
        sku: 'ET-ANC02',
        name: 'ANC Wireless Earbuds Pro',
        category: 'Audio',
        cost: 5500,
        price: 8900,
        stock: 15,
        minStock: 5,
      },
      {
        id: 'p-cab100',
        sku: 'ET-CAB100',
        name: '100W Braided Type-C Cable (2m)',
        category: 'Cables',
        cost: 750,
        price: 1450,
        stock: 40,
        minStock: 10,
      },
      {
        id: 'p-mse04',
        sku: 'ET-MSE04',
        name: 'Silent Ergonomic Wireless Mouse',
        category: 'Peripherals',
        cost: 1950,
        price: 3200,
        stock: 18,
        minStock: 5,
      },
      {
        id: 'p-pb20k',
        sku: 'ET-PB20K',
        name: '20000mAh 22.5W PD Power Bank',
        category: 'Power Banks',
        cost: 6800,
        price: 10500,
        stock: 4,
        minStock: 6,
      },
      {
        id: 'p-std06',
        sku: 'ET-STD06',
        name: 'Foldable Aluminum Laptop Stand',
        category: 'Accessories',
        cost: 2900,
        price: 4800,
        stock: 10,
        minStock: 4,
      },
    ],
    customers: [
      { id: 'c-walkin', name: 'Walk-in Customer', phone: '', email: '' },
      { id: 'c-kasun', name: 'Kasun Perera', phone: '+94772345678', email: 'kasun.perera@gmail.com' },
      { id: 'c-nimali', name: 'Nimali Fernando', phone: '+94719876543', email: 'nimali.f@gmail.com' },
      { id: 'c-ruwan', name: 'Ruwan Silva', phone: '+94764451122', email: '' },
    ],
    suppliers: [
      { id: 's-lanka', name: 'Lanka Tech Distributors', phone: '+94112345678', contact: 'Roshan Jayawardena' },
      { id: 's-colombo', name: 'Colombo Smart Wholesale', phone: '+94775551234', contact: 'Dinesh Wijesinghe' },
    ],
    sales: [
      {
        id: 'INV-1002',
        date: today,
        customerId: 'c-nimali',
        customerName: 'Nimali Fernando',
        customerPhone: '+94719876543',
        customerEmail: 'nimali.f@gmail.com',
        items: [
          {
            productId: 'p-gan65',
            sku: 'ET-GAN65',
            name: '65W GaN Fast Charger (3-Port)',
            qty: 2,
            cost: 4200,
            price: 6500,
          },
        ],
        subtotal: 13000,
        discount: 0,
        total: 13000,
        totalCost: 8400,
        paymentMethod: 'Cash',
        amountPaid: 13000,
        balanceDue: 0,
        status: 'Paid',
        payments: [{ date: today, amount: 13000, method: 'Cash' }],
      },
      {
        id: 'INV-1001',
        date: twoDaysAgo,
        customerId: 'c-kasun',
        customerName: 'Kasun Perera',
        customerPhone: '+94772345678',
        customerEmail: 'kasun.perera@gmail.com',
        items: [
          {
            productId: 'p-anc02',
            sku: 'ET-ANC02',
            name: 'ANC Wireless Earbuds Pro',
            qty: 1,
            cost: 5500,
            price: 8900,
          },
          {
            productId: 'p-mse04',
            sku: 'ET-MSE04',
            name: 'Silent Ergonomic Wireless Mouse',
            qty: 1,
            cost: 1950,
            price: 3200,
          },
          {
            productId: 'p-cab100',
            sku: 'ET-CAB100',
            name: '100W Braided Type-C Cable (2m)',
            qty: 1,
            cost: 750,
            price: 1450,
          },
        ],
        subtotal: 13550,
        discount: 1050,
        total: 12500,
        totalCost: 8200,
        paymentMethod: 'Credit',
        amountPaid: 0,
        balanceDue: 12500,
        status: 'Unpaid',
        payments: [],
        note: 'Opening receivable invoice (7-day credit terms)',
      },
    ],
    quotations: [
      {
        id: 'QT-1001',
        date: today,
        validUntil: getDaysAgoISO(-7),
        customerId: 'c-ruwan',
        customerName: 'Ruwan Silva',
        customerPhone: '+94764451122',
        items: [
          {
            productId: 'p-std06',
            sku: 'ET-STD06',
            name: 'Foldable Aluminum Laptop Stand',
            qty: 1,
            cost: 2900,
            price: 4800,
          },
          {
            productId: 'p-mse04',
            sku: 'ET-MSE04',
            name: 'Silent Ergonomic Wireless Mouse',
            qty: 1,
            cost: 1950,
            price: 3200,
          },
        ],
        subtotal: 8000,
        discount: 500,
        total: 7500,
        status: 'Open',
      },
    ],
    purchases: [
      {
        id: 'BILL-1001',
        date: oneDayAgo,
        supplierId: 's-lanka',
        supplierName: 'Lanka Tech Distributors',
        productId: 'p-pb20k',
        productName: '20000mAh 22.5W PD Power Bank',
        qty: 4,
        unitCost: 6250,
        total: 25000,
        paymentMethod: 'Credit',
        amountPaid: 0,
        balanceDue: 25000,
        status: 'Unpaid',
        payments: [],
        note: 'Opening payable bill (Net 15)',
      },
    ],
    expenses: [
      {
        id: 'EXP-1001',
        date: today,
        category: 'Internet & Telecom',
        description: 'Fiber Broadband & Shop Wi-Fi',
        amount: 3500,
        method: 'Bank',
      },
    ],
    // Physical stock right now: 20*4200 + 15*5500 + 40*750 + 18*1950 + 4*6800 + 10*2900 = Rs. 287,800.00
    // Before today's sale INV-1002 (COGS Rs. 8,400.00), opening inventory was Rs. 296,200.00
    // Ending Assets: Cash 163,000 + Bank 346,500 + AR 12,500 + Inv 287,800 = 809,800.00
    // Ending Liab + Equity: AP 25,000 + Equity 783,700 + Net Profit 1,100 = 809,800.00
    journal: [
      {
        id: 'j-opening',
        date: threeDaysAgo,
        ref: 'OPENING',
        module: 'Opening',
        description: 'Opening Balances — Explora Tech Colombo',
        lines: [
          { code: '1000', name: 'Cash', debit: 150000, credit: 0 },
          { code: '1010', name: 'Bank', debit: 350000, credit: 0 },
          { code: '1100', name: 'Accounts Receivable', debit: 12500, credit: 0 },
          { code: '1200', name: 'Inventory', debit: 296200, credit: 0 },
          { code: '2000', name: 'Accounts Payable', debit: 0, credit: 25000 },
          { code: '3000', name: "Owner's Equity", debit: 0, credit: 783700 },
        ],
      },
      {
        id: 'j-inv-1002',
        date: today,
        ref: 'INV-1002',
        module: 'POS',
        description: 'POS Sale (Cash) — Nimali Fernando',
        lines: [
          { code: '1000', name: 'Cash', debit: 13000, credit: 0 },
          { code: '4000', name: 'Sales Revenue', debit: 0, credit: 13000 },
          { code: '5000', name: 'COGS', debit: 8400, credit: 0 },
          { code: '1200', name: 'Inventory', debit: 0, credit: 8400 },
        ],
      },
      {
        id: 'j-exp-1001',
        date: today,
        ref: 'EXP-1001',
        module: 'Expense',
        description: 'Operating Expense: Internet & Telecom — Fiber Broadband & Shop Wi-Fi',
        lines: [
          { code: '5100', name: 'Operating Expenses', debit: 3500, credit: 0 },
          { code: '1010', name: 'Bank', debit: 0, credit: 3500 },
        ],
      },
    ],
    counters: {
      invoice: 1003,
      quote: 1002,
      purchase: 1002,
      expense: 1002,
      manual: 1001,
    },
  };
};

export const INITIAL_STATE = createInitialState();

export const loadStoredState = () => {
  try {
    const rawV2 = localStorage.getItem(STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2);
      if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.journal)) {
        return normalizeState(parsed);
      }
    }
    const rawV1 = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (rawV1) {
      const parsedV1 = JSON.parse(rawV1);
      if (parsedV1 && Array.isArray(parsedV1.products) && Array.isArray(parsedV1.journal)) {
        return normalizeState(parsedV1);
      }
    }
  } catch (err) {
    console.warn('Could not load saved Explora Tech ERP state, using defaults.', err);
  }
  return createInitialState();
};

export const normalizeState = (candidate) => {
  const fallback = createInitialState();
  const defaultEmailMap = Object.fromEntries(fallback.customers.map((c) => [c.id, c.email || '']));
  const rawCustomers = Array.isArray(candidate.customers) ? candidate.customers : fallback.customers;
  const customers = rawCustomers.map((c) => ({
    ...c,
    phone: c.phone || '',
    email: c.email !== undefined && c.email !== null ? String(c.email) : defaultEmailMap[c.id] || '',
  }));

  return {
    ...fallback,
    ...candidate,
    version: 2,
    business: { ...fallback.business, ...(candidate.business || {}) },
    products: Array.isArray(candidate.products) ? candidate.products : fallback.products,
    customers,
    suppliers: Array.isArray(candidate.suppliers) ? candidate.suppliers : fallback.suppliers,
    sales: Array.isArray(candidate.sales) ? candidate.sales : [],
    quotations: Array.isArray(candidate.quotations) ? candidate.quotations : [],
    purchases: Array.isArray(candidate.purchases) ? candidate.purchases : [],
    expenses: Array.isArray(candidate.expenses) ? candidate.expenses : [],
    journal: Array.isArray(candidate.journal) ? candidate.journal : fallback.journal,
    counters: {
      invoice: candidate.counters?.invoice || fallback.counters.invoice,
      quote: candidate.counters?.quote || fallback.counters.quote,
      purchase: candidate.counters?.purchase || fallback.counters.purchase,
      expense: candidate.counters?.expense || fallback.counters.expense,
      manual: candidate.counters?.manual || fallback.counters.manual,
    },
  };
};
