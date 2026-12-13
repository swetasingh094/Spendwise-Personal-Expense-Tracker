import { ArrowDownLeft, ArrowUpRight, PiggyBank, Wallet } from 'lucide-react';
import { formatINR } from '../utils/formatters';

interface KpiSummaryProps {
  totalBalance: number;
  totalIncome: number;
  totalExpenses: number;
  totalSavings: number;
  monthIncome: number;
  monthExpenses: number;
  savingsTargetTotal: number;
  monthLabel: string;
}

export function KpiSummary({
  totalBalance,
  totalIncome,
  totalExpenses,
  totalSavings,
  monthIncome,
  monthExpenses,
  savingsTargetTotal,
  monthLabel,
}: KpiSummaryProps) {
  const savingsPercent =
    savingsTargetTotal > 0
      ? Math.min(100, (totalSavings / savingsTargetTotal) * 100)
      : 0;

  return (
    <section aria-label="Financial summary" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {/* 1. Total Balance */}
      <div className="bg-[#0F1B3D] text-white rounded-xl border border-[#1E2E5C] p-5 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-300">
            Total Balance
          </span>
          <Wallet className="h-4 w-4 text-[#C4B5FD] shrink-0" />
        </div>
        <div className="mt-3">
          <p className="text-2xl sm:text-[26px] font-bold tracking-tight tabular-nums text-white">
            {formatINR(totalBalance)}
          </p>
          <p className="mt-1.5 text-xs text-slate-300 tabular-nums">
            {totalBalance >= 0 ? 'Net surplus' : 'Net deficit'} · All-time ledger
          </p>
        </div>
      </div>

      {/* 2. Total Income */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-500">
            Total Income
          </span>
          <ArrowDownLeft className="h-4 w-4 text-emerald-600 shrink-0" />
        </div>
        <div className="mt-3">
          <p className="text-2xl sm:text-[26px] font-bold tracking-tight tabular-nums text-[#0F172A]">
            {formatINR(totalIncome)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            <span className="text-emerald-700 font-medium">
              +{formatINR(monthIncome)}
            </span>{' '}
            · {monthLabel}
          </p>
        </div>
      </div>

      {/* 3. Total Expenses */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-500">
            Total Expenses
          </span>
          <ArrowUpRight className="h-4 w-4 text-rose-600 shrink-0" />
        </div>
        <div className="mt-3">
          <p className="text-2xl sm:text-[26px] font-bold tracking-tight tabular-nums text-[#0F172A]">
            {formatINR(totalExpenses)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            <span className="text-rose-700 font-medium">
              -{formatINR(monthExpenses)}
            </span>{' '}
            · {monthLabel}
          </p>
        </div>
      </div>

      {/* 4. Total Savings */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-500">
            Total Savings
          </span>
          <PiggyBank className="h-4 w-4 text-[#7C3AED] shrink-0" />
        </div>
        <div className="mt-3">
          <p className="text-2xl sm:text-[26px] font-bold tracking-tight tabular-nums text-[#0F172A]">
            {formatINR(totalSavings)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {savingsTargetTotal > 0 ? (
              <>
                <span className="text-[#6D28D9] font-medium">
                  {savingsPercent.toFixed(0)}%
                </span>{' '}
                of {formatINR(savingsTargetTotal)} target
              </>
            ) : (
              'No active targets set'
            )}
          </p>
        </div>
      </div>
    </section>
  );
}
