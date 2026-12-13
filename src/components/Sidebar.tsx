import {
  LayoutDashboard,
  ArrowLeftRight,
  Target,
  PiggyBank,
  BarChart3,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { NavSection } from '../types/finance';
import { formatINR } from '../utils/formatters';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  totalBalance: number;
  savingsRate: number;
  onResetSampleData: () => void;
  onClearAllData: () => void;
}

const NAV_ITEMS: {
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
  { id: 'budgets', label: 'Monthly Budget', icon: Target },
  { id: 'savings', label: 'Savings Tracker', icon: PiggyBank },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  mobileOpen,
  onCloseMobile,
  totalBalance,
  savingsRate,
  onResetSampleData,
  onClearAllData,
}: SidebarProps) {
  const handleSelect = (id: NavSection) => {
    onSelectSection(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-[#0F1B3D] text-white px-4 py-6">
      <div>
        {/* Brand Wordmark */}
        <div className="flex items-center justify-between px-2 pb-6 border-b border-white/10">
          <button
            type="button"
            onClick={() => handleSelect('overview')}
            className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA] rounded-md"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#7C3AED] text-white font-display font-bold text-sm tracking-tight">
              SW
            </span>
            <span className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
              SpendWise
            </span>
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Primary navigation" className="mt-6 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#7C3AED] text-white'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Net Snapshot */}
        <div className="mt-8 border-t border-white/10 pt-5 px-2">
          <p className="text-xs text-slate-400">Net Position</p>
          <p className="mt-1 text-lg font-semibold text-white tabular-nums">
            {formatINR(totalBalance)}
          </p>
          <p className="mt-1 text-xs text-[#C4B5FD] tabular-nums">
            {savingsRate >= 0
              ? `${savingsRate.toFixed(1)}% net savings rate`
              : `${Math.abs(savingsRate).toFixed(1)}% net deficit`}
          </p>
        </div>
      </div>

      {/* Data Utilities */}
      <div className="border-t border-white/10 pt-4 space-y-1">
        <button
          type="button"
          onClick={onResetSampleData}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5 shrink-0" />
          <span>Restore Sample Data</span>
        </button>
        <button
          type="button"
          onClick={onClearAllData}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-red-500/20 hover:text-red-200 transition-colors whitespace-nowrap shrink-0"
        >
          <Trash2 className="h-3.5 w-3.5 shrink-0" />
          <span>Clear All Records</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#091128]/60 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
