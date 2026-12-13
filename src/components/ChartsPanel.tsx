import { useMemo, useState } from 'react';
import { Category, Transaction } from '../types/finance';
import {
  formatCompactINR,
  formatINR,
  getMonthKey,
  getMonthLabel,
  shiftMonthKey,
} from '../utils/formatters';

interface ChartsPanelProps {
  transactions: Transaction[];
  categories: Category[];
  selectedMonth: string;
  onSelectMonth: (monthKey: string) => void;
  onFilterByCategory?: (categoryId: string) => void;
  showTrendChart?: boolean;
}

export function ChartsPanel({
  transactions,
  categories,
  selectedMonth,
  onSelectMonth,
  onFilterByCategory,
  showTrendChart = false,
}: ChartsPanelProps) {
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);
  const [hoveredCategoryId, setHoveredCategoryId] = useState<string | null>(null);
  const [hoveredTrendIndex, setHoveredTrendIndex] = useState<number | null>(null);
  const [chartWindowMonths, setChartWindowMonths] = useState<6 | 12>(6);

  // 1. Monthly Income vs Expense Data
  const monthlySeries = useMemo(() => {
    const currentMonth = getMonthKey(new Date());
    const months: string[] = [];
    for (let i = chartWindowMonths - 1; i >= 0; i--) {
      months.push(shiftMonthKey(currentMonth, -i));
    }

    const map = new Map<string, { income: number; expense: number }>();
    months.forEach((m) => map.set(m, { income: 0, expense: 0 }));

    transactions.forEach((tx) => {
      const m = getMonthKey(tx.date);
      const entry = map.get(m);
      if (entry) {
        if (tx.type === 'income') entry.income += tx.amount;
        else entry.expense += tx.amount;
      }
    });

    return months.map((m) => {
      const val = map.get(m)!;
      return {
        monthKey: m,
        label: getMonthLabel(m, true),
        fullLabel: getMonthLabel(m, false),
        income: val.income,
        expense: val.expense,
        net: val.income - val.expense,
      };
    });
  }, [transactions, chartWindowMonths]);

  const maxBarValue = useMemo(() => {
    let max = 10000;
    monthlySeries.forEach((d) => {
      max = Math.max(max, d.income, d.expense);
    });
    return Math.ceil(max / 5000) * 5000;
  }, [monthlySeries]);

  const activeBarDatum = useMemo(() => {
    const key = hoveredMonth ?? selectedMonth;
    return monthlySeries.find((d) => d.monthKey === key) ?? monthlySeries[monthlySeries.length - 1];
  }, [hoveredMonth, selectedMonth, monthlySeries]);

  // 2. Expense Breakdown by Category for selectedMonth
  const categoryBreakdown = useMemo(() => {
    const catMap = new Map(categories.map((c) => [c.id, c]));
    const totals = new Map<string, number>();

    transactions.forEach((tx) => {
      if (tx.type === 'expense' && getMonthKey(tx.date) === selectedMonth) {
        totals.set(tx.categoryId, (totals.get(tx.categoryId) ?? 0) + tx.amount);
      }
    });

    const items = Array.from(totals.entries())
      .map(([categoryId, amount]) => {
        const cat = catMap.get(categoryId);
        return {
          categoryId,
          name: cat?.name ?? 'Uncategorized',
          color: cat?.color ?? '#64748B',
          amount,
        };
      })
      .sort((a, b) => b.amount - a.amount);

    const total = items.reduce((sum, item) => sum + item.amount, 0);
    return { items, total };
  }, [transactions, categories, selectedMonth]);

  const donutSegments = useMemo(() => {
    const { items, total } = categoryBreakdown;
    if (total === 0) return [];
    const radius = 64;
    const circumference = 2 * Math.PI * radius;
    let accumulated = 0;

    return items.map((item) => {
      const fraction = item.amount / total;
      const strokeLength = fraction * circumference;
      const offset = -accumulated * circumference;
      accumulated += fraction;
      return {
        ...item,
        fraction,
        percent: fraction * 100,
        strokeLength,
        offset,
        circumference,
      };
    });
  }, [categoryBreakdown]);

  const hoveredSlice = useMemo(
    () =>
      donutSegments.find((s) => s.categoryId === hoveredCategoryId) ?? null,
    [donutSegments, hoveredCategoryId]
  );

  // 3. Cumulative Net Cash Flow Line Chart (for Analytics or overview expansion)
  const cashFlowPoints = useMemo(() => {
    let running = 0;
    return monthlySeries.map((d) => {
      running += d.net;
      return {
        ...d,
        cumulativeNet: running,
      };
    });
  }, [monthlySeries]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Monthly Income vs Expenses Interactive Bar Chart */}
        <div className="xl:col-span-7 bg-white rounded-xl border border-slate-200/90 p-5 flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">
                Income vs. Expenses
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Click any month bar to inspect its category breakdown
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setChartWindowMonths(6)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  chartWindowMonths === 6
                    ? 'bg-white text-[#0F1B3D] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                6 Months
              </button>
              <button
                type="button"
                onClick={() => setChartWindowMonths(12)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  chartWindowMonths === 12
                    ? 'bg-white text-[#0F1B3D] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                12 Months
              </button>
            </div>
          </div>

          {/* Interactive Readout Strip */}
          {activeBarDatum && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-y border-slate-100 py-2.5 text-xs">
              <span className="font-semibold text-[#0F1B3D]">
                {activeBarDatum.fullLabel}
              </span>
              <div className="flex flex-wrap items-center gap-4 tabular-nums">
                <span className="text-slate-600">
                  Income:{' '}
                  <strong className="text-[#0F1B3D] font-semibold">
                    {formatINR(activeBarDatum.income)}
                  </strong>
                </span>
                <span className="text-slate-600">
                  Expenses:{' '}
                  <strong className="text-[#6D28D9] font-semibold">
                    {formatINR(activeBarDatum.expense)}
                  </strong>
                </span>
                <span className="text-slate-600">
                  Net:{' '}
                  <strong
                    className={`font-semibold ${
                      activeBarDatum.net >= 0
                        ? 'text-emerald-700'
                        : 'text-rose-700'
                    }`}
                  >
                    {activeBarDatum.net >= 0 ? '+' : ''}
                    {formatINR(activeBarDatum.net)}
                  </strong>
                </span>
              </div>
            </div>
          )}

          {/* SVG Bar Chart */}
          <div className="mt-4 w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartWindowMonths === 6 ? 580 : 760} 230`}
              className="w-full h-56 min-w-[420px]"
              role="img"
              aria-label="Monthly income and expenses bar chart"
            >
              {/* Grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                const y = 190 - ratio * 160;
                const val = maxBarValue * ratio;
                const svgWidth = chartWindowMonths === 6 ? 580 : 760;
                return (
                  <g key={ratio}>
                    <line
                      x1="54"
                      y1={y}
                      x2={svgWidth - 12}
                      y2={y}
                      stroke="#E2E8F0"
                      strokeDasharray={ratio === 0 ? undefined : '3 3'}
                    />
                    <text
                      x="46"
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-400 text-[10px] tabular-nums"
                    >
                      {formatCompactINR(val)}
                    </text>
                  </g>
                );
              })}

              {/* Bars */}
              {monthlySeries.map((d, idx) => {
                const svgWidth = chartWindowMonths === 6 ? 580 : 760;
                const plotWidth = svgWidth - 72;
                const groupWidth = plotWidth / monthlySeries.length;
                const groupX = 58 + idx * groupWidth;
                const barWidth = Math.min(20, groupWidth * 0.28);
                const gap = 4;

                const incHeight = (d.income / maxBarValue) * 160;
                const expHeight = (d.expense / maxBarValue) * 160;
                const incX = groupX + groupWidth / 2 - barWidth - gap / 2;
                const expX = groupX + groupWidth / 2 + gap / 2;
                const isSelected = d.monthKey === selectedMonth;
                const isHovered = d.monthKey === hoveredMonth;

                return (
                  <g
                    key={d.monthKey}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredMonth(d.monthKey)}
                    onMouseLeave={() => setHoveredMonth(null)}
                    onClick={() => onSelectMonth(d.monthKey)}
                  >
                    {/* Subtle hover/selection column backdrop */}
                    <rect
                      x={groupX + 2}
                      y={22}
                      width={groupWidth - 4}
                      height={172}
                      rx={6}
                      fill={
                        isSelected
                          ? '#F5F3FF'
                          : isHovered
                          ? '#F8FAFC'
                          : 'transparent'
                      }
                    />

                    {/* Income Bar (Navy Blue) */}
                    <rect
                      x={incX}
                      y={190 - incHeight}
                      width={barWidth}
                      height={Math.max(incHeight, d.income > 0 ? 3 : 0)}
                      rx={3}
                      fill={isSelected || isHovered ? '#0F1B3D' : '#1E3A8A'}
                      className="transition-all duration-150"
                    />

                    {/* Expense Bar (Soft Purple) */}
                    <rect
                      x={expX}
                      y={190 - expHeight}
                      width={barWidth}
                      height={Math.max(expHeight, d.expense > 0 ? 3 : 0)}
                      rx={3}
                      fill={isSelected || isHovered ? '#6D28D9' : '#8B5CF6'}
                      className="transition-all duration-150"
                    />

                    {/* X-axis Month Label */}
                    <text
                      x={groupX + groupWidth / 2}
                      y={212}
                      textAnchor="middle"
                      className={`text-[11px] ${
                        isSelected
                          ? 'fill-[#6D28D9] font-semibold'
                          : 'fill-slate-500'
                      }`}
                    >
                      {d.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="mt-2 flex items-center gap-5 text-xs text-slate-600">
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#0F1B3D]" />
              Income
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#7C3AED]" />
              Expenses
            </span>
          </div>
        </div>

        {/* Category Expense Breakdown Interactive Donut Chart */}
        <div className="xl:col-span-5 bg-white rounded-xl border border-slate-200/90 p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">
                Spending by Category
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {getMonthLabel(selectedMonth)} · Hover or click a slice to filter
              </p>
            </div>
          </div>

          {categoryBreakdown.total === 0 ? (
            <div className="my-auto py-12 text-center">
              <p className="text-sm font-medium text-slate-700">
                No expenses recorded for {getMonthLabel(selectedMonth)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Select another month in the bar chart or add a new expense.
              </p>
            </div>
          ) : (
            <div className="mt-4 flex flex-col sm:flex-row items-center gap-6 my-auto">
              {/* Donut SVG */}
              <div className="relative h-44 w-44 shrink-0 flex items-center justify-center">
                <svg
                  viewBox="0 0 160 160"
                  className="h-44 w-44 -rotate-90"
                  role="img"
                  aria-label="Expense breakdown donut chart"
                >
                  <circle
                    cx="80"
                    cy="80"
                    r="64"
                    fill="none"
                    stroke="#F1F5F9"
                    strokeWidth="20"
                  />
                  {donutSegments.map((seg) => {
                    const isHovered = hoveredCategoryId === seg.categoryId;
                    return (
                      <circle
                        key={seg.categoryId}
                        cx="80"
                        cy="80"
                        r="64"
                        fill="none"
                        stroke={seg.color}
                        strokeWidth={isHovered ? 24 : 20}
                        strokeDasharray={`${seg.strokeLength} ${seg.circumference}`}
                        strokeDashoffset={seg.offset}
                        className="cursor-pointer transition-all duration-150"
                        opacity={
                          hoveredCategoryId && !isHovered ? 0.45 : 1
                        }
                        onMouseEnter={() =>
                          setHoveredCategoryId(seg.categoryId)
                        }
                        onMouseLeave={() => setHoveredCategoryId(null)}
                        onClick={() => onFilterByCategory?.(seg.categoryId)}
                      />
                    );
                  })}
                </svg>

                {/* Center Readout */}
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
                  <span className="text-[11px] text-slate-500 truncate max-w-[100px]">
                    {hoveredSlice ? hoveredSlice.name : 'Total Spent'}
                  </span>
                  <span className="mt-0.5 text-sm font-bold text-[#0F172A] tabular-nums">
                    {formatCompactINR(
                      hoveredSlice ? hoveredSlice.amount : categoryBreakdown.total
                    )}
                  </span>
                  {hoveredSlice && (
                    <span className="text-[11px] font-medium text-[#6D28D9] tabular-nums">
                      {hoveredSlice.percent.toFixed(1)}%
                    </span>
                  )}
                </div>
              </div>

              {/* Clean Category Legend List */}
              <div className="w-full space-y-2 max-h-48 overflow-y-auto pr-1">
                {donutSegments.map((seg) => {
                  const isHovered = hoveredCategoryId === seg.categoryId;
                  return (
                    <button
                      key={seg.categoryId}
                      type="button"
                      onMouseEnter={() => setHoveredCategoryId(seg.categoryId)}
                      onMouseLeave={() => setHoveredCategoryId(null)}
                      onClick={() => onFilterByCategory?.(seg.categoryId)}
                      className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-left text-xs transition-colors ${
                        isHovered ? 'bg-[#F5F3FF]' : 'hover:bg-slate-50'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2.5 w-2.5 rounded-xs shrink-0"
                          style={{ backgroundColor: seg.color }}
                        />
                        <span className="truncate font-medium text-slate-700">
                          {seg.name}
                        </span>
                      </span>
                      <span className="shrink-0 tabular-nums text-slate-600">
                        {formatINR(seg.amount)}{' '}
                        <span className="text-slate-400">
                          · {seg.percent.toFixed(0)}%
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Optional Cumulative Cash Flow Area/Line Chart */}
      {showTrendChart && (
        <div className="bg-white rounded-xl border border-slate-200/90 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">
                Net Cash Flow Trajectory
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Cumulative monthly net savings over the past {chartWindowMonths} months
              </p>
            </div>
            {hoveredTrendIndex !== null && cashFlowPoints[hoveredTrendIndex] && (
              <div className="text-xs tabular-nums text-slate-700">
                <span className="font-medium text-[#0F1B3D]">
                  {cashFlowPoints[hoveredTrendIndex].fullLabel}
                </span>
                {' · '}
                Cumulative:{' '}
                <strong className="text-[#6D28D9]">
                  {formatINR(cashFlowPoints[hoveredTrendIndex].cumulativeNet)}
                </strong>
              </div>
            )}
          </div>

          <div className="mt-4 w-full overflow-x-auto">
            {(() => {
              const vals = cashFlowPoints.map((p) => p.cumulativeNet);
              const minVal = Math.min(0, ...vals);
              const maxVal = Math.max(10000, ...vals);
              const span = Math.max(1, maxVal - minVal);
              const width = 760;
              const height = 210;
              const padLeft = 64;
              const padRight = 24;
              const padTop = 20;
              const padBottom = 34;
              const plotW = width - padLeft - padRight;
              const plotH = height - padTop - padBottom;

              const coords = cashFlowPoints.map((pt, i) => {
                const x =
                  cashFlowPoints.length === 1
                    ? padLeft + plotW / 2
                    : padLeft + (i / (cashFlowPoints.length - 1)) * plotW;
                const y =
                  padTop + plotH - ((pt.cumulativeNet - minVal) / span) * plotH;
                return { x, y, pt };
              });

              const linePath = coords
                .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`)
                .join(' ');
              const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${
                padTop + plotH
              } L ${coords[0].x} ${padTop + plotH} Z`;

              return (
                <svg
                  viewBox={`0 0 ${width} ${height}`}
                  className="w-full h-52 min-w-[460px]"
                  role="img"
                  aria-label="Cumulative cash flow line chart"
                >
                  <defs>
                    <linearGradient
                      id="spendwiseTrendFill"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.22" />
                      <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.01" />
                    </linearGradient>
                  </defs>

                  {[0, 0.5, 1].map((r) => {
                    const y = padTop + plotH - r * plotH;
                    const v = minVal + r * span;
                    return (
                      <g key={r}>
                        <line
                          x1={padLeft}
                          y1={y}
                          x2={width - padRight}
                          y2={y}
                          stroke="#E2E8F0"
                          strokeDasharray={r === 0 ? undefined : '3 3'}
                        />
                        <text
                          x={padLeft - 8}
                          y={y + 4}
                          textAnchor="end"
                          className="fill-slate-400 text-[10px] tabular-nums"
                        >
                          {formatCompactINR(v)}
                        </text>
                      </g>
                    );
                  })}

                  <path d={areaPath} fill="url(#spendwiseTrendFill)" />
                  <path
                    d={linePath}
                    fill="none"
                    stroke="#6D28D9"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />

                  {coords.map((c, idx) => {
                    const active = hoveredTrendIndex === idx;
                    return (
                      <g
                        key={c.pt.monthKey}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredTrendIndex(idx)}
                        onMouseLeave={() => setHoveredTrendIndex(null)}
                      >
                        <circle
                          cx={c.x}
                          cy={c.y}
                          r={active ? 6 : 4}
                          fill={active ? '#0F1B3D' : '#7C3AED'}
                          stroke="#FFFFFF"
                          strokeWidth="2"
                        />
                        <text
                          x={c.x}
                          y={height - 10}
                          textAnchor="middle"
                          className={`text-[11px] ${
                            active
                              ? 'fill-[#0F1B3D] font-semibold'
                              : 'fill-slate-500'
                          }`}
                        >
                          {c.pt.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
