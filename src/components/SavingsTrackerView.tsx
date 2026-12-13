import React, { useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  CheckCircle2,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { SavingsGoal } from '../types/finance';
import {
  formatDisplayDate,
  formatINR,
  getTodayISO,
} from '../utils/formatters';

interface SavingsTrackerViewProps {
  goals: SavingsGoal[];
  onSaveGoal: (
    data: Omit<SavingsGoal, 'id' | 'createdAt'>,
    editingId?: string
  ) => void;
  onAdjustGoalFunds: (
    goalId: string,
    delta: number
  ) => void;
  onDeleteGoal: (goal: SavingsGoal) => void;
  compact?: boolean;
  onOpenFull?: () => void;
}

interface GoalFormErrors {
  name?: string;
  targetAmount?: string;
  currentAmount?: string;
  targetDate?: string;
}

export function SavingsTrackerView({
  goals,
  onSaveGoal,
  onAdjustGoalFunds,
  onDeleteGoal,
  compact = false,
  onOpenFull,
}: SavingsTrackerViewProps) {
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);

  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [note, setNote] = useState('');
  const [formErrors, setFormErrors] = useState<GoalFormErrors>({});

  // Quick deposit / withdraw inline state
  const [fundAction, setFundAction] = useState<{
    goalId: string;
    mode: 'deposit' | 'withdraw';
  } | null>(null);
  const [fundAmount, setFundAmount] = useState('');
  const [fundError, setFundError] = useState('');

  const totals = useMemo(() => {
    const totalSaved = goals.reduce((s, g) => s + g.currentAmount, 0);
    const totalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);
    const completedCount = goals.filter(
      (g) => g.currentAmount >= g.targetAmount
    ).length;
    const pct = totalTarget > 0 ? Math.min(100, (totalSaved / totalTarget) * 100) : 0;
    return { totalSaved, totalTarget, completedCount, pct };
  }, [goals]);

  const openCreateModal = () => {
    setEditingGoal(null);
    setName('');
    setTargetAmount('');
    setCurrentAmount('0');
    const nextYear = new Date();
    nextYear.setMonth(nextYear.getMonth() + 6);
    setTargetDate(nextYear.toISOString().slice(0, 10));
    setNote('');
    setFormErrors({});
    setGoalModalOpen(true);
  };

  const openEditModal = (goal: SavingsGoal) => {
    setEditingGoal(goal);
    setName(goal.name);
    setTargetAmount(String(goal.targetAmount));
    setCurrentAmount(String(goal.currentAmount));
    setTargetDate(goal.targetDate);
    setNote(goal.note ?? '');
    setFormErrors({});
    setGoalModalOpen(true);
  };

  const handleGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: GoalFormErrors = {};
    if (name.trim().length < 2) {
      errs.name = 'Goal name must be at least 2 characters.';
    }
    const targetNum = Number(targetAmount);
    if (!targetAmount.trim() || !Number.isFinite(targetNum) || targetNum <= 0) {
      errs.targetAmount = 'Target amount must be greater than ₹0.';
    }
    const currNum = Number(currentAmount || 0);
    if (!Number.isFinite(currNum) || currNum < 0) {
      errs.currentAmount = 'Saved amount cannot be negative.';
    }
    if (!targetDate) {
      errs.targetDate = 'Select a target date.';
    }

    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    onSaveGoal(
      {
        name: name.trim(),
        targetAmount: Math.round(targetNum * 100) / 100,
        currentAmount: Math.round(currNum * 100) / 100,
        targetDate,
        note: note.trim() || undefined,
      },
      editingGoal?.id
    );
    setGoalModalOpen(false);
  };

  const handleFundSubmit = (e: React.FormEvent, goal: SavingsGoal) => {
    e.preventDefault();
    const num = Number(fundAmount);
    if (!fundAmount.trim() || !Number.isFinite(num) || num <= 0) {
      setFundError('Enter an amount greater than ₹0.');
      return;
    }
    if (fundAction?.mode === 'withdraw' && num > goal.currentAmount) {
      setFundError(
        `Cannot withdraw more than saved (${formatINR(goal.currentAmount)}).`
      );
      return;
    }
    const delta = fundAction?.mode === 'deposit' ? num : -num;
    onAdjustGoalFunds(goal.id, Math.round(delta * 100) / 100);
    setFundAction(null);
    setFundAmount('');
    setFundError('');
  };

  const displayedGoals = compact ? goals.slice(0, 3) : goals;

  return (
    <section className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#0F172A]">
            Savings Tracker
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
            {formatINR(totals.totalSaved)} saved across {goals.length}{' '}
            {goals.length === 1 ? 'goal' : 'goals'}
            {totals.totalTarget > 0
              ? ` · ${totals.pct.toFixed(0)}% of ${formatINR(totals.totalTarget)}`
              : ''}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {compact && onOpenFull && (
            <button
              type="button"
              onClick={onOpenFull}
              className="px-3 py-1.5 text-xs font-medium text-[#6D28D9] hover:bg-[#F5F3FF] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              View All Goals
            </button>
          )}
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#6D28D9] rounded-lg hover:bg-[#5B21B6] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Goal</span>
          </button>
        </div>
      </div>

      {/* Goals Grid / Empty State */}
      {displayedGoals.length === 0 ? (
        <div className="border border-dashed border-slate-200 rounded-xl p-8 text-center">
          <p className="text-sm font-medium text-slate-700">
            No savings goals created yet
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Create targets for an emergency fund, travel, or big purchases and
            track deposits in ₹.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#6D28D9] rounded-lg hover:bg-[#5B21B6]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create First Savings Goal</span>
          </button>
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 ${
            compact ? 'gap-3' : 'md:grid-cols-2 xl:grid-cols-3 gap-4'
          }`}
        >
          {displayedGoals.map((goal) => {
            const pct =
              goal.targetAmount > 0
                ? Math.min(100, (goal.currentAmount / goal.targetAmount) * 100)
                : 0;
            const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
            const isComplete = goal.currentAmount >= goal.targetAmount;
            const isAdjusting = fundAction?.goalId === goal.id;

            return (
              <div
                key={goal.id}
                className="border border-slate-200/90 rounded-xl p-4 flex flex-col justify-between space-y-3 bg-[#FCFCFE]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[#0F172A] truncate">
                        {goal.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Target {formatDisplayDate(goal.targetDate)}
                        {goal.note ? ` · ${goal.note}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(goal)}
                        aria-label={`Edit ${goal.name}`}
                        className="p-1 rounded text-slate-400 hover:bg-slate-100 hover:text-[#0F1B3D]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteGoal(goal)}
                        aria-label={`Delete ${goal.name}`}
                        className="p-1 rounded text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 flex items-baseline justify-between gap-2 tabular-nums">
                    <span className="text-lg font-bold text-[#0F1B3D]">
                      {formatINR(goal.currentAmount)}
                    </span>
                    <span className="text-xs text-slate-500">
                      of {formatINR(goal.targetAmount)}
                    </span>
                  </div>

                  <div className="mt-2 h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isComplete ? 'bg-emerald-600' : 'bg-[#7C3AED]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="mt-1.5 flex items-center justify-between text-xs tabular-nums">
                    <span
                      className={`inline-flex items-center gap-1 font-medium ${
                        isComplete ? 'text-emerald-700' : 'text-[#6D28D9]'
                      }`}
                    >
                      {isComplete && <CheckCircle2 className="h-3.5 w-3.5" />}
                      <span>
                        {isComplete ? 'Goal Completed' : `${pct.toFixed(0)}% funded`}
                      </span>
                    </span>
                    <span className="text-slate-500">
                      {isComplete
                        ? 'Target reached'
                        : `${formatINR(remaining)} to go`}
                    </span>
                  </div>
                </div>

                {/* Deposit / Withdraw Inline Form or Buttons */}
                {isAdjusting ? (
                  <form
                    onSubmit={(e) => handleFundSubmit(e, goal)}
                    noValidate
                    className="pt-2 border-t border-slate-200 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs font-medium text-[#0F172A]">
                      <span>
                        {fundAction.mode === 'deposit'
                          ? 'Add to Savings'
                          : 'Withdraw from Savings'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setFundAction(null);
                          setFundError('');
                        }}
                        className="text-slate-400 hover:text-slate-700"
                      >
                        Cancel
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min="1"
                        step="100"
                        value={fundAmount}
                        onChange={(e) => {
                          setFundAmount(e.target.value);
                          if (fundError) setFundError('');
                        }}
                        placeholder="Amount in ₹"
                        aria-label="Adjustment amount"
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs tabular-nums focus:border-[#7C3AED] focus:outline-none"
                      />
                      <button
                        type="submit"
                        className={`px-3 py-1.5 text-xs font-medium text-white rounded-lg whitespace-nowrap shrink-0 ${
                          fundAction.mode === 'deposit'
                            ? 'bg-[#6D28D9] hover:bg-[#5B21B6]'
                            : 'bg-[#0F1B3D] hover:bg-[#172755]'
                        }`}
                      >
                        {fundAction.mode === 'deposit' ? 'Add' : 'Withdraw'}
                      </button>
                    </div>
                    {fundError && (
                      <p className="text-xs text-red-600">{fundError}</p>
                    )}
                  </form>
                ) : (
                  <div className="pt-2 border-t border-slate-200/80 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setFundAction({ goalId: goal.id, mode: 'deposit' });
                        setFundAmount('');
                        setFundError('');
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 text-xs font-medium text-[#6D28D9] bg-[#F5F3FF] hover:bg-[#EDE9FE] rounded-lg transition-colors whitespace-nowrap"
                    >
                      <ArrowDownToLine className="h-3.5 w-3.5" />
                      <span>Deposit</span>
                    </button>
                    <button
                      type="button"
                      disabled={goal.currentAmount <= 0}
                      onClick={() => {
                        setFundAction({ goalId: goal.id, mode: 'withdraw' });
                        setFundAmount('');
                        setFundError('');
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap"
                    >
                      <ArrowUpFromLine className="h-3.5 w-3.5" />
                      <span>Withdraw</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Savings Goal Modal */}
      {goalModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#091128]/55 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="goal-modal-title"
          onClick={() => setGoalModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 bg-[#0F1B3D] text-white">
              <h3 id="goal-modal-title" className="text-base font-semibold">
                {editingGoal ? 'Edit Savings Goal' : 'New Savings Goal'}
              </h3>
              <button
                type="button"
                onClick={() => setGoalModalOpen(false)}
                aria-label="Close savings goal modal"
                className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleGoalSubmit}
              noValidate
              className="p-6 space-y-4"
            >
              <div>
                <label
                  htmlFor="goal-name"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Goal Name *
                </label>
                <input
                  id="goal-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (formErrors.name)
                      setFormErrors((p) => ({ ...p, name: undefined }));
                  }}
                  placeholder="e.g., Emergency Reserve, Japan Trip"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#7C3AED] focus:outline-none"
                />
                {formErrors.name && (
                  <p className="mt-1 text-xs text-red-600">{formErrors.name}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="goal-target"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Target Amount (₹) *
                  </label>
                  <input
                    id="goal-target"
                    type="number"
                    min="1"
                    step="100"
                    value={targetAmount}
                    onChange={(e) => {
                      setTargetAmount(e.target.value);
                      if (formErrors.targetAmount)
                        setFormErrors((p) => ({ ...p, targetAmount: undefined }));
                    }}
                    placeholder="100000"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums focus:border-[#7C3AED] focus:outline-none"
                  />
                  {formErrors.targetAmount && (
                    <p className="mt-1 text-xs text-red-600">
                      {formErrors.targetAmount}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="goal-current"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Already Saved (₹)
                  </label>
                  <input
                    id="goal-current"
                    type="number"
                    min="0"
                    step="100"
                    value={currentAmount}
                    onChange={(e) => {
                      setCurrentAmount(e.target.value);
                      if (formErrors.currentAmount)
                        setFormErrors((p) => ({ ...p, currentAmount: undefined }));
                    }}
                    placeholder="0"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums focus:border-[#7C3AED] focus:outline-none"
                  />
                  {formErrors.currentAmount && (
                    <p className="mt-1 text-xs text-red-600">
                      {formErrors.currentAmount}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="goal-date"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Target Date *
                </label>
                <input
                  id="goal-date"
                  type="date"
                  min={editingGoal ? undefined : getTodayISO()}
                  value={targetDate}
                  onChange={(e) => {
                    setTargetDate(e.target.value);
                    if (formErrors.targetDate)
                      setFormErrors((p) => ({ ...p, targetDate: undefined }));
                  }}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#7C3AED] focus:outline-none"
                />
                {formErrors.targetDate && (
                  <p className="mt-1 text-xs text-red-600">
                    {formErrors.targetDate}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="goal-note"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Note (Optional)
                </label>
                <input
                  id="goal-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g., Liquid fund SIP"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#7C3AED] focus:outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setGoalModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-[#6D28D9] rounded-lg hover:bg-[#5B21B6]"
                >
                  {editingGoal ? 'Save Goal' : 'Create Goal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
