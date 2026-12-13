import { useMemo, useState } from 'react';
import { Menu, Plus } from 'lucide-react';
import { BudgetPlannerView } from './components/BudgetPlannerView';
import { ChartsPanel } from './components/ChartsPanel';
import { ConfirmDialog } from './components/ConfirmDialog';
import { KpiSummary } from './components/KpiSummary';
import { SavingsTrackerView } from './components/SavingsTrackerView';
import { Sidebar } from './components/Sidebar';
import { TransactionModal } from './components/TransactionModal';
import { TransactionsView } from './components/TransactionsView';
import {
  DEFAULT_CATEGORIES,
  createSeedBudgets,
  createSeedSavingsGoals,
  createSeedTransactions,
} from './data/defaults';
import { useLocalStorage } from './hooks/useLocalStorage';
import {
  Category,
  MonthlyBudgetConfig,
  NavSection,
  SavingsGoal,
  Transaction,
  TransactionFilters,
  TransactionType,
} from './types/finance';
import { formatINR, getMonthKey, getMonthLabel, shiftMonthKey } from './utils/formatters';

const SECTION_TITLES: Record<NavSection, string> = {
  overview: 'Financial Overview',
  transactions: 'Transaction History',
  budgets: 'Monthly Budget Planner',
  savings: 'Savings Tracker',
  analytics: 'Spending Analytics',
};

const CUSTOM_CAT_COLORS = [
  '#7C3AED',
  '#0F1B3D',
  '#0D9488',
  '#2563EB',
  '#DB2777',
  '#D97706',
  '#4F46E5',
];

export default function App() {
  const [transactions, setTransactions] = useLocalStorage<Transaction[]>(
    'spendwise.transactions.v1',
    createSeedTransactions
  );
  const [categories, setCategories] = useLocalStorage<Category[]>(
    'spendwise.categories.v1',
    DEFAULT_CATEGORIES
  );
  const [budgets, setBudgets] = useLocalStorage<MonthlyBudgetConfig[]>(
    'spendwise.budgets.v1',
    createSeedBudgets
  );
  const [savingsGoals, setSavingsGoals] = useLocalStorage<SavingsGoal[]>(
    'spendwise.savingsGoals.v1',
    createSeedSavingsGoals
  );

  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    getMonthKey(new Date())
  );

  // Transaction modal state
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  // Filters state
  const [filters, setFilters] = useState<TransactionFilters>({
    search: '',
    type: 'all',
    categoryId: 'all',
    datePreset: 'all',
    startDate: '',
    endDate: '',
    sortBy: 'date-desc',
  });

  // Confirm dialog state
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    destructive: boolean;
    onConfirm: () => void;
  }>({
    open: false,
    title: '',
    description: '',
    confirmLabel: 'Confirm',
    destructive: true,
    onConfirm: () => {},
  });

  // Dynamic Dashboard Totals
  const totals = useMemo(() => {
    let totalIncome = 0;
    let totalExpenses = 0;
    let monthIncome = 0;
    let monthExpenses = 0;

    transactions.forEach((tx) => {
      const mKey = getMonthKey(tx.date);
      if (tx.type === 'income') {
        totalIncome += tx.amount;
        if (mKey === selectedMonth) monthIncome += tx.amount;
      } else {
        totalExpenses += tx.amount;
        if (mKey === selectedMonth) monthExpenses += tx.amount;
      }
    });

    const totalBalance = totalIncome - totalExpenses;
    const totalSavings = savingsGoals.reduce((sum, g) => sum + g.currentAmount, 0);
    const savingsTargetTotal = savingsGoals.reduce(
      (sum, g) => sum + g.targetAmount,
      0
    );
    const savingsRate =
      totalIncome > 0 ? ((totalIncome - totalExpenses) / totalIncome) * 100 : 0;

    return {
      totalIncome,
      totalExpenses,
      totalBalance,
      totalSavings,
      monthIncome,
      monthExpenses,
      savingsTargetTotal,
      savingsRate,
    };
  }, [transactions, savingsGoals, selectedMonth]);

  // Transaction Handlers
  const handleOpenAddTx = () => {
    setEditingTx(null);
    setTxModalOpen(true);
  };

  const handleOpenEditTx = (tx: Transaction) => {
    setEditingTx(tx);
    setTxModalOpen(true);
  };

  const handleSaveTransaction = (
    data: Omit<Transaction, 'id' | 'createdAt'>,
    editingId?: string
  ) => {
    if (editingId) {
      setTransactions((prev) =>
        prev.map((tx) => (tx.id === editingId ? { ...tx, ...data } : tx))
      );
    } else {
      const created: Transaction = {
        ...data,
        id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      setTransactions((prev) => [created, ...prev]);
    }
  };

  const handleRequestDeleteTx = (tx: Transaction) => {
    setConfirmState({
      open: true,
      title: 'Delete Transaction',
      description: `Remove "${tx.title}" (${formatINR(tx.amount)}) from your history? This will recalculate your dashboard totals immediately.`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: () => {
        setTransactions((prev) => prev.filter((item) => item.id !== tx.id));
        setConfirmState((prev) => ({ ...prev, open: false }));
      },
    });
  };

  const handleAddCategory = (name: string, type: TransactionType): Category => {
    const color =
      CUSTOM_CAT_COLORS[categories.length % CUSTOM_CAT_COLORS.length];
    const newCat: Category = {
      id: `cat-${type}-${Date.now()}`,
      name,
      type,
      color,
    };
    setCategories((prev) => [...prev, newCat]);
    return newCat;
  };

  // Budget Handlers
  const handleSaveOverallLimit = (monthKey: string, limit: number) => {
    setBudgets((prev) => {
      const existing = prev.find((b) => b.monthKey === monthKey);
      if (existing) {
        return prev.map((b) =>
          b.monthKey === monthKey ? { ...b, overallLimit: limit } : b
        );
      }
      return [...prev, { monthKey, overallLimit: limit, categoryLimits: [] }];
    });
  };

  const handleSetCategoryLimit = (
    monthKey: string,
    categoryId: string,
    limit: number
  ) => {
    setBudgets((prev) => {
      const existing = prev.find((b) => b.monthKey === monthKey);
      if (!existing) {
        return [
          ...prev,
          {
            monthKey,
            overallLimit: limit,
            categoryLimits: [{ categoryId, limit }],
          },
        ];
      }
      const hasCat = existing.categoryLimits.some(
        (cl) => cl.categoryId === categoryId
      );
      const nextLimits = hasCat
        ? existing.categoryLimits.map((cl) =>
            cl.categoryId === categoryId ? { ...cl, limit } : cl
          )
        : [...existing.categoryLimits, { categoryId, limit }];
      return prev.map((b) =>
        b.monthKey === monthKey ? { ...b, categoryLimits: nextLimits } : b
      );
    });
  };

  const handleRemoveCategoryLimit = (monthKey: string, categoryId: string) => {
    setBudgets((prev) =>
      prev.map((b) =>
        b.monthKey === monthKey
          ? {
              ...b,
              categoryLimits: b.categoryLimits.filter(
                (cl) => cl.categoryId !== categoryId
              ),
            }
          : b
      )
    );
  };

  const handleCopyPreviousMonthBudget = (targetMonthKey: string): boolean => {
    const prevKey = shiftMonthKey(targetMonthKey, -1);
    const prevConfig = budgets.find((b) => b.monthKey === prevKey);
    if (!prevConfig) return false;

    setBudgets((prev) => {
      const filtered = prev.filter((b) => b.monthKey !== targetMonthKey);
      return [
        ...filtered,
        {
          monthKey: targetMonthKey,
          overallLimit: prevConfig.overallLimit,
          categoryLimits: prevConfig.categoryLimits.map((cl) => ({ ...cl })),
        },
      ];
    });
    return true;
  };

  // Savings Handlers
  const handleSaveGoal = (
    data: Omit<SavingsGoal, 'id' | 'createdAt'>,
    editingId?: string
  ) => {
    if (editingId) {
      setSavingsGoals((prev) =>
        prev.map((g) => (g.id === editingId ? { ...g, ...data } : g))
      );
    } else {
      const newGoal: SavingsGoal = {
        ...data,
        id: `goal-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        createdAt: new Date().toISOString(),
      };
      setSavingsGoals((prev) => [newGoal, ...prev]);
    }
  };

  const handleAdjustGoalFunds = (goalId: string, delta: number) => {
    setSavingsGoals((prev) =>
      prev.map((g) =>
        g.id === goalId
          ? { ...g, currentAmount: Math.max(0, g.currentAmount + delta) }
          : g
      )
    );
  };

  const handleRequestDeleteGoal = (goal: SavingsGoal) => {
    setConfirmState({
      open: true,
      title: 'Delete Savings Goal',
      description: `Delete "${goal.name}" (${formatINR(goal.currentAmount)} saved)?`,
      confirmLabel: 'Delete Goal',
      destructive: true,
      onConfirm: () => {
        setSavingsGoals((prev) => prev.filter((g) => g.id !== goal.id));
        setConfirmState((prev) => ({ ...prev, open: false }));
      },
    });
  };

  // Data Management Handlers
  const handleResetSampleData = () => {
    setConfirmState({
      open: true,
      title: 'Restore Sample Data',
      description:
        'Replace your current local data with SpendWise sample Indian Rupee transactions, budgets, and savings goals?',
      confirmLabel: 'Restore Sample Data',
      destructive: false,
      onConfirm: () => {
        setTransactions(createSeedTransactions());
        setCategories(DEFAULT_CATEGORIES);
        setBudgets(createSeedBudgets());
        setSavingsGoals(createSeedSavingsGoals());
        setSelectedMonth(getMonthKey(new Date()));
        setConfirmState((prev) => ({ ...prev, open: false }));
      },
    });
  };

  const handleClearAllData = () => {
    setConfirmState({
      open: true,
      title: 'Clear All Local Records',
      description:
        'Remove all transactions, monthly budgets, and savings goals from this browser? You can restore sample data anytime.',
      confirmLabel: 'Clear Everything',
      destructive: true,
      onConfirm: () => {
        setTransactions([]);
        setBudgets([]);
        setSavingsGoals([]);
        setConfirmState((prev) => ({ ...prev, open: false }));
      },
    });
  };

  const handleFilterByCategoryFromChart = (categoryId: string) => {
    setFilters((prev) => ({
      ...prev,
      type: 'expense',
      categoryId,
      datePreset: 'all',
    }));
    setActiveSection('transactions');
  };

  // Analytics category breakdown table data
  const analyticsCategoryRows = useMemo(() => {
    const catMap = new Map(categories.map((c) => [c.id, c]));
    const counts = new Map<string, { total: number; count: number }>();

    transactions.forEach((tx) => {
      if (getMonthKey(tx.date) !== selectedMonth) return;
      const curr = counts.get(tx.categoryId) ?? { total: 0, count: 0 };
      curr.total += tx.amount;
      curr.count += 1;
      counts.set(tx.categoryId, curr);
    });

    return Array.from(counts.entries())
      .map(([catId, stats]) => {
        const cat = catMap.get(catId);
        return {
          catId,
          name: cat?.name ?? 'Uncategorized',
          type: cat?.type ?? 'expense',
          color: cat?.color ?? '#64748B',
          total: stats.total,
          count: stats.count,
        };
      })
      .sort((a, b) => b.total - a.total);
  }, [transactions, categories, selectedMonth]);

  return (
    <div className="min-h-screen flex bg-[#F6F7FB] text-[#0F172A]">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        totalBalance={totals.totalBalance}
        savingsRate={totals.savingsRate}
        onResetSampleData={handleResetSampleData}
        onClearAllData={handleClearAllData}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-xs border-b border-slate-200/90 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-lg p-2 -ml-2 text-slate-600 hover:bg-slate-100 hover:text-[#0F1B3D]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-[#0F1B3D] truncate">
                {SECTION_TITLES[activeSection]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden md:inline text-xs text-slate-500 whitespace-nowrap">
              {getMonthLabel(selectedMonth)}
            </span>
            <button
              type="button"
              onClick={handleOpenAddTx}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-[#6D28D9] rounded-lg hover:bg-[#5B21B6] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Add Transaction</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {/* KPI Summary always visible on Overview, Budgets, Savings, Analytics */}
          <KpiSummary
            totalBalance={totals.totalBalance}
            totalIncome={totals.totalIncome}
            totalExpenses={totals.totalExpenses}
            totalSavings={totals.totalSavings}
            monthIncome={totals.monthIncome}
            monthExpenses={totals.monthExpenses}
            savingsTargetTotal={totals.savingsTargetTotal}
            monthLabel={getMonthLabel(selectedMonth, true)}
          />

          {activeSection === 'overview' && (
            <>
              <ChartsPanel
                transactions={transactions}
                categories={categories}
                selectedMonth={selectedMonth}
                onSelectMonth={setSelectedMonth}
                onFilterByCategory={handleFilterByCategoryFromChart}
              />

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
                <div className="xl:col-span-6">
                  <BudgetPlannerView
                    selectedMonth={selectedMonth}
                    onSelectMonth={setSelectedMonth}
                    budgets={budgets}
                    categories={categories}
                    transactions={transactions}
                    onSaveOverallLimit={handleSaveOverallLimit}
                    onSetCategoryLimit={handleSetCategoryLimit}
                    onRemoveCategoryLimit={handleRemoveCategoryLimit}
                    onCopyPreviousMonthBudget={handleCopyPreviousMonthBudget}
                    compact
                    onOpenFull={() => setActiveSection('budgets')}
                  />
                </div>
                <div className="xl:col-span-6">
                  <SavingsTrackerView
                    goals={savingsGoals}
                    onSaveGoal={handleSaveGoal}
                    onAdjustGoalFunds={handleAdjustGoalFunds}
                    onDeleteGoal={handleRequestDeleteGoal}
                    compact
                    onOpenFull={() => setActiveSection('savings')}
                  />
                </div>
              </div>

              <TransactionsView
                transactions={transactions}
                categories={categories}
                filters={filters}
                onChangeFilters={setFilters}
                onAddTransaction={handleOpenAddTx}
                onEditTransaction={handleOpenEditTx}
                onDeleteTransaction={handleRequestDeleteTx}
                compact
                onViewAll={() => setActiveSection('transactions')}
              />
            </>
          )}

          {activeSection === 'transactions' && (
            <TransactionsView
              transactions={transactions}
              categories={categories}
              filters={filters}
              onChangeFilters={setFilters}
              onAddTransaction={handleOpenAddTx}
              onEditTransaction={handleOpenEditTx}
              onDeleteTransaction={handleRequestDeleteTx}
            />
          )}

          {activeSection === 'budgets' && (
            <BudgetPlannerView
              selectedMonth={selectedMonth}
              onSelectMonth={setSelectedMonth}
              budgets={budgets}
              categories={categories}
              transactions={transactions}
              onSaveOverallLimit={handleSaveOverallLimit}
              onSetCategoryLimit={handleSetCategoryLimit}
              onRemoveCategoryLimit={handleRemoveCategoryLimit}
              onCopyPreviousMonthBudget={handleCopyPreviousMonthBudget}
            />
          )}

          {activeSection === 'savings' && (
            <SavingsTrackerView
              goals={savingsGoals}
              onSaveGoal={handleSaveGoal}
              onAdjustGoalFunds={handleAdjustGoalFunds}
              onDeleteGoal={handleRequestDeleteGoal}
            />
          )}

          {activeSection === 'analytics' && (
            <div className="space-y-4">
              <ChartsPanel
                transactions={transactions}
                categories={categories}
                selectedMonth={selectedMonth}
                onSelectMonth={setSelectedMonth}
                onFilterByCategory={handleFilterByCategoryFromChart}
                showTrendChart
              />

              {/* Category Totals Table for Selected Month */}
              <section className="bg-white rounded-xl border border-slate-200/90 overflow-hidden">
                <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-[#0F172A]">
                      Category Breakdown · {getMonthLabel(selectedMonth)}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Aggregated income and expense activity by category
                    </p>
                  </div>
                </div>

                {analyticsCategoryRows.length === 0 ? (
                  <div className="p-10 text-center text-xs text-slate-500">
                    No activity recorded in {getMonthLabel(selectedMonth)}.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                          <th className="py-3 pl-5 pr-3">Category</th>
                          <th className="py-3 px-3">Type</th>
                          <th className="py-3 px-3 text-right">Entries</th>
                          <th className="py-3 pl-3 pr-5 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {analyticsCategoryRows.map((row) => (
                          <tr
                            key={row.catId}
                            className="hover:bg-[#F5F3FF]/40 transition-colors"
                          >
                            <td className="py-3 pl-5 pr-3 font-medium text-[#0F172A]">
                              <span className="inline-flex items-center gap-2">
                                <span
                                  className="h-2.5 w-2.5 rounded-xs shrink-0"
                                  style={{ backgroundColor: row.color }}
                                />
                                <span>{row.name}</span>
                              </span>
                            </td>
                            <td className="py-3 px-3 text-xs text-slate-600 capitalize">
                              {row.type}
                            </td>
                            <td className="py-3 px-3 text-right text-xs text-slate-500 tabular-nums">
                              {row.count}
                            </td>
                            <td
                              className={`py-3 pl-3 pr-5 text-right font-semibold tabular-nums ${
                                row.type === 'income'
                                  ? 'text-emerald-700'
                                  : 'text-[#0F172A]'
                              }`}
                            >
                              {row.type === 'income' ? '+' : '-'}
                              {formatINR(row.total)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}
        </main>
      </div>

      {/* Add / Edit Transaction Modal */}
      <TransactionModal
        open={txModalOpen}
        editingTransaction={editingTx}
        categories={categories}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
        }}
        onSave={handleSaveTransaction}
        onAddCategory={handleAddCategory}
      />

      {/* Confirmation Dialog */}
      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        description={confirmState.description}
        confirmLabel={confirmState.confirmLabel}
        destructive={confirmState.destructive}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
