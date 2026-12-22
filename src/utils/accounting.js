import { ACCOUNT_MAP, CHART_OF_ACCOUNTS, getTodayISO } from '../data/initialData.js';

export const round2 = (n) => Math.round(((Number(n) || 0) + Number.EPSILON) * 100) / 100;

export const getLineTotals = (lines = []) => {
  let debit = 0;
  let credit = 0;
  for (const line of lines) {
    debit += Number(line.debit) || 0;
    credit += Number(line.credit) || 0;
  }
  return {
    debit: round2(debit),
    credit: round2(credit),
    diff: round2(debit - credit),
    isBalanced: round2(debit) > 0 && Math.abs(round2(debit - credit)) < 0.01,
  };
};

export const createJournalEntry = ({ ref, date, description, module = 'General', lines = [] }) => {
  const cleanedLines = lines
    .map((line) => ({
      code: String(line.code),
      name: line.name || ACCOUNT_MAP[String(line.code)]?.name || String(line.code),
      debit: round2(Math.max(0, Number(line.debit) || 0)),
      credit: round2(Math.max(0, Number(line.credit) || 0)),
    }))
    .filter((line) => line.debit > 0 || line.credit > 0);

  if (cleanedLines.length < 2) {
    throw new Error('A journal entry requires at least two non-zero debit/credit lines.');
  }

  for (const line of cleanedLines) {
    if (!ACCOUNT_MAP[line.code]) {
      throw new Error(`Unknown account code: ${line.code}`);
    }
    if (line.debit > 0 && line.credit > 0) {
      throw new Error(`Account ${line.code} cannot have both debit and credit on the same line.`);
    }
  }

  const { debit, credit, isBalanced } = getLineTotals(cleanedLines);
  if (!isBalanced) {
    throw new Error(`Journal entry is unbalanced (Debits: ${debit.toFixed(2)}, Credits: ${credit.toFixed(2)}).`);
  }

  return {
    id: `j-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    date: date || getTodayISO(),
    ref: ref || 'JE',
    module,
    description: description?.trim() || 'Manual Journal Entry',
    lines: cleanedLines,
  };
};

const buildBookEntries = (sortedJournal, targetCode) => {
  let runningBalance = 0;
  const rows = [];
  for (const entry of sortedJournal) {
    for (const line of entry.lines || []) {
      if (String(line.code) !== targetCode) continue;
      const debit = round2(line.debit);
      const credit = round2(line.credit);
      runningBalance = round2(runningBalance + debit - credit);
      rows.push({
        id: `${entry.id}-${targetCode}-${rows.length}`,
        date: entry.date,
        ref: entry.ref,
        module: entry.module || 'General',
        description: entry.description,
        debit,
        credit,
        runningBalance,
      });
    }
  }
  return rows;
};

export const computeLedgerSummary = (journal = []) => {
  const balances = {};
  for (const acc of CHART_OF_ACCOUNTS) {
    balances[acc.code] = 0;
  }

  const sortedJournal = [...journal].sort((a, b) => {
    const dateCompare = String(a.date || '').localeCompare(String(b.date || ''));
    if (dateCompare !== 0) return dateCompare;
    return 0;
  });

  let totalJournalDebits = 0;
  let totalJournalCredits = 0;

  for (const entry of sortedJournal) {
    for (const line of entry.lines || []) {
      const code = String(line.code);
      const meta = ACCOUNT_MAP[code];
      const debit = Number(line.debit) || 0;
      const credit = Number(line.credit) || 0;
      totalJournalDebits += debit;
      totalJournalCredits += credit;
      if (!meta) continue;
      if (meta.normalBalance === 'Debit') {
        balances[code] = round2((balances[code] || 0) + debit - credit);
      } else {
        balances[code] = round2((balances[code] || 0) + credit - debit);
      }
    }
  }

  const accounts = CHART_OF_ACCOUNTS.map((acc) => ({
    ...acc,
    balance: round2(balances[acc.code] || 0),
  }));

  const cashBook = buildBookEntries(sortedJournal, '1000');
  const bankBook = buildBookEntries(sortedJournal, '1010');

  const salesRevenue = round2(balances['4000'] || 0);
  const cogs = round2(balances['5000'] || 0);
  const grossProfit = round2(salesRevenue - cogs);
  const grossMarginPct = salesRevenue > 0 ? round2((grossProfit / salesRevenue) * 100) : 0;
  const operatingExpenses = round2(balances['5100'] || 0);
  const netProfit = round2(grossProfit - operatingExpenses);

  const assetAccounts = accounts.filter((a) => a.type === 'Asset');
  const liabilityAccounts = accounts.filter((a) => a.type === 'Liability');
  const totalAssets = round2(assetAccounts.reduce((sum, a) => sum + a.balance, 0));
  const totalLiabilities = round2(liabilityAccounts.reduce((sum, a) => sum + a.balance, 0));
  const ownerEquity = round2(balances['3000'] || 0);
  const totalEquity = round2(ownerEquity + netProfit);
  const totalLiabilitiesAndEquity = round2(totalLiabilities + totalEquity);
  const difference = round2(totalAssets - totalLiabilitiesAndEquity);
  const isBalanced =
    Math.abs(difference) < 0.01 && Math.abs(round2(totalJournalDebits - totalJournalCredits)) < 0.01;

  return {
    balances,
    accounts,
    sortedJournal,
    cashBook,
    bankBook,
    totals: {
      debits: round2(totalJournalDebits),
      credits: round2(totalJournalCredits),
    },
    profitAndLoss: {
      salesRevenue,
      cogs,
      grossProfit,
      grossMarginPct,
      operatingExpenses,
      netProfit,
    },
    balanceSheet: {
      assets: assetAccounts,
      totalAssets,
      liabilities: liabilityAccounts,
      totalLiabilities,
      ownerEquity,
      netProfit,
      totalEquity,
      totalLiabilitiesAndEquity,
      difference,
      isBalanced,
    },
  };
};
