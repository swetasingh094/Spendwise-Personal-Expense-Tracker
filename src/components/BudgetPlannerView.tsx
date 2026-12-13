import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  Category,
  MonthlyBudgetConfig,
  Transaction,
} from '../types/finance';
import {
  formatINR,
  getMonthKey,
  getMonthLabel,
  shiftMonthKey,
} from '../utils/formatters';

interface BudgetPlannerViewProps {
  selectedMonth: string;
  onSelectMonth: (monthKey: string) => void;
  budgets: MonthlyBudgetConfig[];
  categories: Category[];
  transactions: Transaction[];
  onSaveOverallLimit: (monthKey: string, limit: number) => void;
  onSetCategoryLimit: (
    monthKey: string,
    categoryId: string,
    limit: number
  ) => void;
  onRemoveCategoryLimit: (monthKey: string, categoryId: string) => void;
  onCopyPreviousMonthBudget: (targetMonthKey: string) => boolean;
  compact?: boolean;
  onOpenFull?: () => void;
}

export function BudgetPlannerView({
  selectedMonth,
  onSelectMonth,
  budgets,
  categories,
  transactions,
  onSaveOverallLimit,
  onSetCategoryLimit,
  onRemoveCategoryLimit,
  onCopyPreviousMonthBudget,
  compact = false,
  onOpenFull,
}: BudgetPlannerViewProps) {
  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === 'expense'),
    [categories]
  );
  const categoryMap = useMemo(
    () => new Map(expenseCategories.map((c) => [c.id, c])),
    [expenseCategories]
  );

  const monthConfig = useMemo(
    () => budgets.find((b) => b.monthKey === selectedMonth),
    [budgets, selectedMonth]
  );

  const prevMonthKey = shiftMonthKey(selectedMonth, -1);
  const hasPrevMonthBudget = useMemo(
    () => budgets.some((b) => b.monthKey === prevMonthKey),
    [budgets, prevMonthKey]
  );

  const spentByCategory = useMemo(() => {
    const map = new Map<string, number>();
    transactions.forEach((tx) => {
      if (tx.type === 'expense' && getMonthKey(tx.date) === selectedMonth) {
        map.set(tx.categoryId, (map.get(tx.categoryId) ?? 0) + tx.amount);
      }
    });
    return map;
  }, [transactions, selectedMonth]);

  const totalSpent = useMemo(() => {
    let sum = 0;
    spentByCategory.forEach((v) => {
      sum += v;
    });
    return sum;
  }, [spentByCategory]);

  const overallLimit = monthConfig?.overallLimit ?? 0;
  const categoryLimits = monthConfig?.categoryLimits ?? [];

  // Overall limit editing state
  const [editingOverall, setEditingOverall] = useState(false);
  const [overallInput, setOverallInput] = useState('');
  const [overallError, setOverallError] = useState('');

  // Add/Edit category budget state
  const [addingCat, setAddingCat] = useState(false);
  const [selectedCatId, setSelectedCatId] = useState('');
  const [catLimitInput, setCatLimitInput] = useState('');
  const [catError, setCatError] = useState('');

  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editCatLimitInput, setEditCatLimitInput] = useState('');
  const [editCatError, setEditCatError] = useState('');

  const unbudgetedCategories = useMemo(() => {
    const budgetedIds = new Set(categoryLimits.map((cl) => cl.categoryId));
    return expenseCategories.filter((c) => !budgetedIds.has(c.id));
  }, [expenseCategories, categoryLimits]);

  const startEditOverall = () => {
    setOverallInput(overallLimit > 0 ? String(overallLimit) : '');
    setOverallError('');
    setEditingOverall(true);
  };

  const handleSaveOverall = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(overallInput);
    if (!overallInput.trim() || !Number.isFinite(num) || num <= 0) {
      setOverallError('Enter a valid monthly budget above ₹0.');
      return;
    }
    onSaveOverallLimit(selectedMonth, Math.round(num * 100) / 100);
    setEditingOverall(false);
    setOverallError('');
  };

  const startAddCategoryBudget = () => {
    setSelectedCatId(unbudgetedCategories[0]?.id ?? '');
    setCatLimitInput('');
    setCatError('');
    setAddingCat(true);
  };

  const handleAddCategoryBudget = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCatId) {
      setCatError('Please select a category.');
      return;
    }
    const num = Number(catLimitInput);
    if (!catLimitInput.trim() || !Number.isFinite(num) || num <= 0) {
      setCatError('Limit must be greater than ₹0.');
      return;
    }
    onSetCategoryLimit(selectedMonth, selectedCatId, Math.round(num * 100) / 100);
    setAddingCat(false);
    setCatLimitInput('');
    setCatError('');
  };

  const startEditCategoryBudget = (categoryId: string, currentLimit: number) => {
    setEditingCatId(categoryId);
    setEditCatLimitInput(String(currentLimit));
    setEditCatError('');
  };

  const handleSaveCategoryEdit = (e: React.FormEvent, categoryId: string) => {
    e.preventDefault();
    const num = Number(editCatLimitInput);
    if (!editCatLimitInput.trim() || !Number.isFinite(num) || num <= 0) {
      setEditCatError('Enter a valid amount > ₹0.');
      return;
    }
    onSetCategoryLimit(selectedMonth, categoryId, Math.round(num * 100) / 100);
    setEditingCatId(null);
    setEditCatError('');
  };

  const overallPercent =
    overallLimit > 0 ? Math.min(100, (totalSpent / overallLimit) * 100) : 0;
  const overallRemaining = overallLimit - totalSpent;
  const overallStatus =
    overallLimit <= 0
      ? 'Not Set'
      : totalSpent > overallLimit
      ? 'Over Budget'
      : totalSpent >= overallLimit * 0.8
      ? 'Near Limit'
      : 'On Track';

  const daysMetrics = useMemo(() => {
    const now = new Date();
    const currentKey = getMonthKey(now);
    const [y, m] = selectedMonth.split('-').map(Number);
    const totalDays = new Date(y, m, 0).getDate();
    if (selectedMonth === currentKey) {
      const remainingDays = Math.max(1, totalDays - now.getDate() + 1);
      return {
        remainingDays,
        dailyAllowance:
          overallRemaining > 0 ? overallRemaining / remainingDays : 0,
        isCurrentMonth: true,
      };
    }
    return {
      remainingDays: totalDays,
      dailyAllowance: 0,
      isCurrentMonth: false,
    };
  }, [selectedMonth, overallRemaining]);

  const rowsToShow = compact ? categoryLimits.slice(0, 4) : categoryLimits;

  return (
    <section className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-5">
      {/* Header & Month Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#0F172A]">
            Monthly Budget Planner
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Track overall spending cap and per-category monthly limits
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center border border-slate-200 rounded-lg bg-slate-50/70">
            <button
              type="button"
              onClick={() => onSelectMonth(shiftMonthKey(selectedMonth, -1))}
              aria-label="Previous month"
              className="p-2 text-slate-600 hover:text-[#0F1B3D] transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2.5 text-xs font-semibold text-[#0F1B3D] whitespace-nowrap">
              {getMonthLabel(selectedMonth)}
            </span>
            <button
              type="button"
              onClick={() => onSelectMonth(shiftMonthKey(selectedMonth, 1))}
              aria-label="Next month"
              className="p-2 text-slate-600 hover:text-[#0F1B3D] transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {compact && onOpenFull && (
            <button
              type="button"
              onClick={onOpenFull}
              className="px-3 py-1.5 text-xs font-medium text-[#6D28D9] hover:bg-[#F5F3FF] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Manage Budgets
            </button>
          )}
        </div>
      </div>

      {/* Overall Monthly Cap Summary */}
      <div className="border border-slate-200/90 rounded-xl p-4 bg-[#F8FAFC]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Overall Monthly Cap · {getMonthLabel(selectedMonth)}
            </p>
            {overallLimit > 0 ? (
              <div className="mt-1 flex flex-wrap items-baseline gap-2 tabular-nums">
                <span className="text-xl font-bold text-[#0F172A]">
                  {formatINR(totalSpent)}
                </span>
                <span className="text-xs text-slate-500">
                  spent of {formatINR(overallLimit)}
                </span>
              </div>
            ) : (
              <p className="mt-1 text-sm font-medium text-slate-700">
                No overall budget limit set for {getMonthLabel(selectedMonth)}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            {overallLimit > 0 && (
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                  overallStatus === 'Over Budget'
                    ? 'text-rose-700'
                    : overallStatus === 'Near Limit'
                    ? 'text-amber-700'
                    : 'text-emerald-700'
                }`}
              >
                {overallStatus === 'On Track' ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <AlertCircle className="h-3.5 w-3.5" />
                )}
                <span>{overallStatus}</span>
              </span>
            )}
            {!editingOverall && (
              <button
                type="button"
                onClick={startEditOverall}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0F1B3D] bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Pencil className="h-3 w-3" />
                <span>{overallLimit > 0 ? 'Edit Cap' : 'Set Cap'}</span>
              </button>
            )}
          </div>
        </div>

        {editingOverall && (
          <form
            onSubmit={handleSaveOverall}
            noValidate
            className="mt-3 pt-3 border-t border-slate-200 flex flex-wrap items-start gap-2"
          >
            <div className="flex-1 min-w-[180px]">
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">
                  ₹
                </span>
                <input
                  type="number"
                  min="1"
                  step="100"
                  value={overallInput}
                  onChange={(e) => {
                    setOverallInput(e.target.value);
                    if (overallError) setOverallError('');
                  }}
                  placeholder="Monthly spending cap (e.g., 55000)"
                  aria-label="Overall monthly budget limit"
                  className="w-full rounded-lg border border-slate-200 bg-white pl-7 pr-3 py-1.5 text-sm tabular-nums focus:border-[#7C3AED] focus:outline-none"
                />
              </div>
              {overallError && (
                <p className="mt-1 text-xs text-red-600">{overallError}</p>
              )}
            </div>
            <button
              type="submit"
              className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#6D28D9] rounded-lg hover:bg-[#5B21B6] whitespace-nowrap"
            >
              Save Cap
            </button>
            <button
              type="button"
              onClick={() => setEditingOverall(false)}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              Cancel
            </button>
          </form>
        )}

        {overallLimit > 0 && (
          <div className="mt-3">
            <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  overallStatus === 'Over Budget'
                    ? 'bg-rose-600'
                    : overallStatus === 'Near Limit'
                    ? 'bg-amber-500'
                    : 'bg-[#7C3AED]'
                }`}
                style={{ width: `${overallPercent}%` }}
              />
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 tabular-nums">
              <span>
                {overallRemaining >= 0
                  ? `${formatINR(overallRemaining)} remaining`
                  : `${formatINR(Math.abs(overallRemaining))} over budget`}
              </span>
              {daysMetrics.isCurrentMonth && overallRemaining > 0 && (
                <span>
                  Safe daily pace: {formatINR(daysMetrics.dailyAllowance)} / day (
                  {daysMetrics.remainingDays} days left)
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Category Budgets Section */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#0F172A]">
            Category Limits ({categoryLimits.length})
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            {!compact && categoryLimits.length === 0 && hasPrevMonthBudget && (
              <button
                type="button"
                onClick={() => onCopyPreviousMonthBudget(selectedMonth)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F1B3D] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy {getMonthLabel(prevMonthKey, true)} Budgets</span>
              </button>
            )}
            {!compact && unbudgetedCategories.length > 0 && !addingCat && (
              <button
                type="button"
                onClick={startAddCategoryBudget}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#6D28D9] rounded-lg hover:bg-[#5B21B6] transition-colors whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Category Budget</span>
              </button>
            )}
          </div>
        </div>

        {/* Add Category Budget Form */}
        {addingCat && (
          <form
            onSubmit={handleAddCategoryBudget}
            noValidate
            className="border border-[#DDD6FE] bg-[#F5F3FF]/60 rounded-xl p-4 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="budget-cat-select"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Expense Category
                </label>
                <select
                  id="budget-cat-select"
                  value={selectedCatId}
                  onChange={(e) => setSelectedCatId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#7C3AED] focus:outline-none"
                >
                  {unbudgetedCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="budget-cat-limit"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Monthly Limit (₹)
                </label>
                <input
                  id="budget-cat-limit"
                  type="number"
                  min="1"
                  step="100"
                  value={catLimitInput}
                  onChange={(e) => {
                    setCatLimitInput(e.target.value);
                    if (catError) setCatError('');
                  }}
                  placeholder="e.g., 6000"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm tabular-nums text-[#0F172A] focus:border-[#7C3AED] focus:outline-none"
                />
              </div>
            </div>
            {catError && <p className="text-xs text-red-600">{catError}</p>}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddingCat(false)}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#6D28D9] rounded-lg hover:bg-[#5B21B6]"
              >
                Save Budget
              </button>
            </div>
          </form>
        )}

        {/* Budget Items List */}
        {rowsToShow.length === 0 ? (
          <div className="border border-dashed border-slate-200 rounded-xl p-6 text-center">
            <p className="text-sm font-medium text-slate-700">
              No category budgets configured for {getMonthLabel(selectedMonth)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Set limits per spending category to catch overruns early.
            </p>
            {!compact && unbudgetedCategories.length > 0 && (
              <button
                type="button"
                onClick={startAddCategoryBudget}
                className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#6D28D9] rounded-lg hover:bg-[#5B21B6]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Create First Category Budget</span>
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-200/90 rounded-xl">
            {rowsToShow.map((cl) => {
              const cat = categoryMap.get(cl.categoryId);
              const spent = spentByCategory.get(cl.categoryId) ?? 0;
              const pct = cl.limit > 0 ? Math.min(100, (spent / cl.limit) * 100) : 0;
              const diff = cl.limit - spent;
              const status =
                spent > cl.limit
                  ? 'Over Budget'
                  : spent >= cl.limit * 0.8
                  ? 'Near Limit'
                  : 'On Track';
              const isEditing = editingCatId === cl.categoryId;

              return (
                <div key={cl.categoryId} className="p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: cat?.color ?? '#64748B' }}
                      />
                      <span className="text-sm font-medium text-[#0F172A] truncate">
                        {cat?.name ?? 'Category'}
                      </span>
                      <span
                        className={`text-xs font-medium ${
                          status === 'Over Budget'
                            ? 'text-rose-700'
                            : status === 'Near Limit'
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                        }`}
                      >
                        · {status}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs text-slate-600 tabular-nums">
                        <strong className="text-[#0F172A]">
                          {formatINR(spent)}
                        </strong>{' '}
                        / {formatINR(cl.limit)}
                      </span>
                      {!compact && !isEditing && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              startEditCategoryBudget(cl.categoryId, cl.limit)
                            }
                            aria-label={`Edit ${cat?.name ?? 'category'} budget`}
                            className="p-1 rounded text-slate-400 hover:bg-slate-100 hover:text-[#0F1B3D]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onRemoveCategoryLimit(selectedMonth, cl.categoryId)
                            }
                            aria-label={`Remove ${cat?.name ?? 'category'} budget`}
                            className="p-1 rounded text-slate-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {isEditing ? (
                    <form
                      onSubmit={(e) => handleSaveCategoryEdit(e, cl.categoryId)}
                      noValidate
                      className="flex flex-wrap items-start gap-2 pt-1"
                    >
                      <div className="flex-1 min-w-[160px]">
                        <input
                          type="number"
                          min="1"
                          step="100"
                          value={editCatLimitInput}
                          onChange={(e) => {
                            setEditCatLimitInput(e.target.value);
                            if (editCatError) setEditCatError('');
                          }}
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs tabular-nums focus:border-[#7C3AED] focus:outline-none"
                        />
                        {editCatError && (
                          <p className="mt-1 text-xs text-red-600">
                            {editCatError}
                          </p>
                        )}
                      </div>
                      <button
                        type="submit"
                        className="px-3 py-1.5 text-xs font-medium text-white bg-[#6D28D9] rounded-lg hover:bg-[#5B21B6]"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingCatId(null)}
                        className="px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                    </form>
                  ) : (
                    <>
                      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            status === 'Over Budget'
                              ? 'bg-rose-600'
                              : status === 'Near Limit'
                              ? 'bg-amber-500'
                              : 'bg-[#0F1B3D]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                        <span>{((spent / cl.limit) * 100).toFixed(0)}% used</span>
                        <span>
                          {diff >= 0
                            ? `${formatINR(diff)} left`
                            : `${formatINR(Math.abs(diff))} over`}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
