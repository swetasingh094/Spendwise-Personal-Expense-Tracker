import { useMemo } from 'react';
import {
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  Category,
  DatePreset,
  Transaction,
  TransactionFilters,
} from '../types/finance';
import {
  exportTransactionsCSV,
  formatDisplayDate,
  formatINR,
  getMonthDateBounds,
  getMonthKey,
  getTodayISO,
  shiftMonthKey,
} from '../utils/formatters';

interface TransactionsViewProps {
  transactions: Transaction[];
  categories: Category[];
  filters: TransactionFilters;
  onChangeFilters: (next: TransactionFilters) => void;
  onAddTransaction: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (tx: Transaction) => void;
  compact?: boolean;
  onViewAll?: () => void;
}

const DATE_PRESETS: { value: DatePreset; label: string }[] = [
  { value: 'all', label: 'All Time' },
  { value: 'this-month', label: 'This Month' },
  { value: 'last-month', label: 'Last Month' },
  { value: 'last-90-days', label: 'Last 90 Days' },
  { value: 'custom', label: 'Custom Dates' },
];

export function TransactionsView({
  transactions,
  categories,
  filters,
  onChangeFilters,
  onAddTransaction,
  onEditTransaction,
  onDeleteTransaction,
  compact = false,
  onViewAll,
}: TransactionsViewProps) {
  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const resolvedBounds = useMemo(() => {
    const currentMonth = getMonthKey(new Date());
    if (filters.datePreset === 'this-month') {
      return getMonthDateBounds(currentMonth);
    }
    if (filters.datePreset === 'last-month') {
      return getMonthDateBounds(shiftMonthKey(currentMonth, -1));
    }
    if (filters.datePreset === 'last-90-days') {
      const end = getTodayISO();
      const dt = new Date();
      dt.setDate(dt.getDate() - 90);
      const start = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(
        2,
        '0'
      )}-${String(dt.getDate()).padStart(2, '0')}`;
      return { start, end };
    }
    if (filters.datePreset === 'custom') {
      return { start: filters.startDate, end: filters.endDate };
    }
    return { start: '', end: '' };
  }, [filters.datePreset, filters.startDate, filters.endDate]);

  const filteredTransactions = useMemo(() => {
    const q = filters.search.trim().toLowerCase();

    const matched = transactions.filter((tx) => {
      if (filters.type !== 'all' && tx.type !== filters.type) return false;
      if (
        filters.categoryId !== 'all' &&
        tx.categoryId !== filters.categoryId
      ) {
        return false;
      }
      if (resolvedBounds.start && tx.date < resolvedBounds.start) return false;
      if (resolvedBounds.end && tx.date > resolvedBounds.end) return false;

      if (q) {
        const catName =
          categoryMap.get(tx.categoryId)?.name.toLowerCase() ?? '';
        const haystack = `${tx.title} ${catName} ${tx.paymentMethod} ${
          tx.notes ?? ''
        }`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return matched.sort((a, b) => {
      if (filters.sortBy === 'date-desc') {
        return b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);
      }
      if (filters.sortBy === 'date-asc') {
        return a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt);
      }
      if (filters.sortBy === 'amount-desc') {
        return b.amount - a.amount;
      }
      return a.amount - b.amount;
    });
  }, [transactions, filters, resolvedBounds, categoryMap]);

  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;
    filteredTransactions.forEach((tx) => {
      if (tx.type === 'income') income += tx.amount;
      else expense += tx.amount;
    });
    return { income, expense, net: income - expense };
  }, [filteredTransactions]);

  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.type !== 'all' ||
    filters.categoryId !== 'all' ||
    filters.datePreset !== 'all';

  const resetFilters = () => {
    onChangeFilters({
      search: '',
      type: 'all',
      categoryId: 'all',
      datePreset: 'all',
      startDate: '',
      endDate: '',
      sortBy: 'date-desc',
    });
  };

  const displayedRows = compact
    ? filteredTransactions.slice(0, 8)
    : filteredTransactions;

  const availableCategories = useMemo(() => {
    if (filters.type === 'all') return categories;
    return categories.filter((c) => c.type === filters.type);
  }, [categories, filters.type]);

  return (
    <section className="bg-white rounded-xl border border-slate-200/90 overflow-hidden">
      {/* Header & Controls */}
      <div className="p-5 border-b border-slate-100 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">
              {compact ? 'Recent Transactions' : 'Transaction History'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
              {filteredTransactions.length}{' '}
              {filteredTransactions.length === 1 ? 'record' : 'records'}
              {' · '}
              Income {formatINR(summary.income)}
              {' · '}
              Expenses {formatINR(summary.expense)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {compact && onViewAll && (
              <button
                type="button"
                onClick={onViewAll}
                className="px-3 py-1.5 text-xs font-medium text-[#6D28D9] hover:bg-[#F5F3FF] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                View All History
              </button>
            )}
            {!compact && filteredTransactions.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  exportTransactionsCSV(filteredTransactions, categories)
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export CSV</span>
              </button>
            )}
            <button
              type="button"
              onClick={onAddTransaction}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#6D28D9] rounded-lg hover:bg-[#5B21B6] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Transaction</span>
            </button>
          </div>
        </div>

        {/* Search & Filter Controls */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Search Input */}
          <div className="md:col-span-4 relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) =>
                onChangeFilters({ ...filters, search: e.target.value })
              }
              placeholder="Search title, category, method, notes..."
              aria-label="Search transactions"
              className="w-full rounded-lg border border-slate-200 pl-9 pr-8 py-2 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#7C3AED] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/20"
            />
            {filters.search && (
              <button
                type="button"
                onClick={() => onChangeFilters({ ...filters, search: '' })}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Type Filter Segmented Control */}
          <div className="md:col-span-3 flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['all', 'income', 'expense'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() =>
                  onChangeFilters({
                    ...filters,
                    type: t,
                    categoryId: 'all',
                  })
                }
                className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  filters.type === t
                    ? 'bg-white text-[#0F1B3D] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                {t === 'all' ? 'All' : t === 'income' ? 'Income' : 'Expenses'}
              </button>
            ))}
          </div>

          {/* Category Dropdown */}
          <div className="md:col-span-3">
            <select
              aria-label="Filter by category"
              value={filters.categoryId}
              onChange={(e) =>
                onChangeFilters({ ...filters, categoryId: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#0F172A] bg-white focus:border-[#7C3AED] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/20"
            >
              <option value="all">All Categories</option>
              {availableCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Sort Order */}
          <div className="md:col-span-2">
            <select
              aria-label="Sort transactions"
              value={filters.sortBy}
              onChange={(e) =>
                onChangeFilters({
                  ...filters,
                  sortBy: e.target.value as TransactionFilters['sortBy'],
                })
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#0F172A] bg-white focus:border-[#7C3AED] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/20"
            >
              <option value="date-desc">Newest</option>
              <option value="date-asc">Oldest</option>
              <option value="amount-desc">Highest ₹</option>
              <option value="amount-asc">Lowest ₹</option>
            </select>
          </div>
        </div>

        {/* Date Filter Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {DATE_PRESETS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                onClick={() =>
                  onChangeFilters({ ...filters, datePreset: preset.value })
                }
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  filters.datePreset === preset.value
                    ? 'bg-white text-[#6D28D9] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium text-[#6D28D9] hover:text-[#5B21B6] whitespace-nowrap"
            >
              Reset all filters
            </button>
          )}
        </div>

        {/* Custom Start/End Date Inputs */}
        {filters.datePreset === 'custom' && (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <div className="flex items-center gap-2">
              <label
                htmlFor="filter-start-date"
                className="text-xs font-medium text-slate-600"
              >
                From
              </label>
              <input
                id="filter-start-date"
                type="date"
                value={filters.startDate}
                onChange={(e) =>
                  onChangeFilters({ ...filters, startDate: e.target.value })
                }
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-[#0F172A] focus:border-[#7C3AED] focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <label
                htmlFor="filter-end-date"
                className="text-xs font-medium text-slate-600"
              >
                To
              </label>
              <input
                id="filter-end-date"
                type="date"
                value={filters.endDate}
                onChange={(e) =>
                  onChangeFilters({ ...filters, endDate: e.target.value })
                }
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-[#0F172A] focus:border-[#7C3AED] focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* Table / Empty State */}
      {displayedRows.length === 0 ? (
        <div className="px-6 py-14 text-center">
          <p className="text-sm font-semibold text-[#0F172A]">
            {transactions.length === 0
              ? 'No transactions recorded yet'
              : 'No matching transactions found'}
          </p>
          <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
            {transactions.length === 0
              ? 'Start logging your income and expenses in Indian Rupees to track your balance, budgets, and spending charts.'
              : 'Try clearing your search query or adjusting the date range and category filters.'}
          </p>
          <div className="mt-4">
            {transactions.length === 0 ? (
              <button
                type="button"
                onClick={onAddTransaction}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#6D28D9] rounded-lg hover:bg-[#5B21B6] transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Log First Transaction</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 text-xs font-medium text-[#6D28D9] bg-[#F5F3FF] rounded-lg hover:bg-[#EDE9FE] transition-colors"
              >
                Clear All Filters
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 pl-5 pr-3">Transaction</th>
                <th className="py-3 px-3 hidden sm:table-cell">Category</th>
                <th className="py-3 px-3 hidden md:table-cell">Date</th>
                <th className="py-3 px-3 hidden lg:table-cell">Method</th>
                <th className="py-3 px-3 text-right">Amount</th>
                <th className="py-3 pl-3 pr-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {displayedRows.map((tx) => {
                const cat = categoryMap.get(tx.categoryId);
                const isIncome = tx.type === 'income';
                return (
                  <tr
                    key={tx.id}
                    className="hover:bg-[#F5F3FF]/40 transition-colors"
                  >
                    <td className="py-3 pl-5 pr-3">
                      <p className="font-medium text-[#0F172A] leading-snug">
                        {tx.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 sm:hidden">
                        {cat?.name ?? 'Uncategorized'} ·{' '}
                        {formatDisplayDate(tx.date)} · {tx.paymentMethod}
                      </p>
                      {tx.notes && (
                        <p className="mt-0.5 text-xs text-slate-400 truncate max-w-xs hidden sm:block">
                          {tx.notes}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 hidden sm:table-cell whitespace-nowrap">
                      {cat?.name ?? 'Uncategorized'}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-500 tabular-nums hidden md:table-cell whitespace-nowrap">
                      {formatDisplayDate(tx.date)}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-500 hidden lg:table-cell whitespace-nowrap">
                      {tx.paymentMethod}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-semibold tabular-nums whitespace-nowrap ${
                        isIncome ? 'text-emerald-700' : 'text-[#0F172A]'
                      }`}
                    >
                      {isIncome ? '+' : '-'}
                      {formatINR(tx.amount)}
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onEditTransaction(tx)}
                          aria-label={`Edit ${tx.title}`}
                          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#0F1B3D] transition-colors"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTransaction(tx)}
                          aria-label={`Delete ${tx.title}`}
                          className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
