import {
  Category,
  MonthlyBudgetConfig,
  SavingsGoal,
  Transaction,
} from '../types/finance';
import { getMonthKey, shiftMonthKey } from '../utils/formatters';

export const DEFAULT_CATEGORIES: Category[] = [
  // Income Categories
  { id: 'cat-inc-salary', name: 'Salary', type: 'income', color: '#0F1B3D' },
  { id: 'cat-inc-freelance', name: 'Freelance', type: 'income', color: '#7C3AED' },
  { id: 'cat-inc-dividends', name: 'Investments & Dividends', type: 'income', color: '#0284C7' },
  { id: 'cat-inc-bonus', name: 'Bonus & Reimbursements', type: 'income', color: '#059669' },
  { id: 'cat-inc-other', name: 'Other Income', type: 'income', color: '#475569' },

  // Expense Categories
  { id: 'cat-exp-housing', name: 'Rent & Housing', type: 'expense', color: '#0F1B3D' },
  { id: 'cat-exp-groceries', name: 'Groceries', type: 'expense', color: '#7C3AED' },
  { id: 'cat-exp-dining', name: 'Dining & Delivery', type: 'expense', color: '#9333EA' },
  { id: 'cat-exp-transport', name: 'Commute & Fuel', type: 'expense', color: '#2563EB' },
  { id: 'cat-exp-utilities', name: 'Bills & Utilities', type: 'expense', color: '#0D9488' },
  { id: 'cat-exp-shopping', name: 'Shopping & Lifestyle', type: 'expense', color: '#DB2777' },
  { id: 'cat-exp-health', name: 'Health & Medical', type: 'expense', color: '#DC2626' },
  { id: 'cat-exp-entertainment', name: 'Entertainment & Subscriptions', type: 'expense', color: '#D97706' },
];

function makeDate(monthOffset: number, day: number): string {
  const now = new Date();
  const targetMonth = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
  const maxDay = new Date(
    targetMonth.getFullYear(),
    targetMonth.getMonth() + 1,
    0
  ).getDate();
  const clampedDay = Math.min(day, maxDay);
  // Ensure current month dates don't overshoot today awkwardly
  const safeDay =
    monthOffset === 0 ? Math.min(clampedDay, Math.max(1, now.getDate())) : clampedDay;
  const y = targetMonth.getFullYear();
  const m = String(targetMonth.getMonth() + 1).padStart(2, '0');
  const d = String(safeDay).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createSeedTransactions(): Transaction[] {
  const created = new Date().toISOString();
  return [
    // Current month
    {
      id: 'tx-101',
      title: 'Monthly Tech Salary',
      amount: 98000,
      type: 'income',
      categoryId: 'cat-inc-salary',
      date: makeDate(0, 1),
      paymentMethod: 'Bank Transfer',
      notes: 'Primary monthly salary credit',
      createdAt: created,
    },
    {
      id: 'tx-102',
      title: 'Apartment Rent — Indiranagar',
      amount: 24500,
      type: 'expense',
      categoryId: 'cat-exp-housing',
      date: makeDate(0, 3),
      paymentMethod: 'UPI',
      notes: 'Includes society maintenance',
      createdAt: created,
    },
    {
      id: 'tx-103',
      title: 'BigBasket Weekly Groceries',
      amount: 4680,
      type: 'expense',
      categoryId: 'cat-exp-groceries',
      date: makeDate(0, 5),
      paymentMethod: 'UPI',
      notes: 'Fruits, staples, dairy & coffee',
      createdAt: created,
    },
    {
      id: 'tx-104',
      title: 'BESCOM Electricity & ACT Fiber',
      amount: 2890,
      type: 'expense',
      categoryId: 'cat-exp-utilities',
      date: makeDate(0, 6),
      paymentMethod: 'Debit Card',
      notes: 'Monthly power & gigabit broadband',
      createdAt: created,
    },
    {
      id: 'tx-105',
      title: 'UI Design Retainer Milestone',
      amount: 22500,
      type: 'income',
      categoryId: 'cat-inc-freelance',
      date: makeDate(0, 7),
      paymentMethod: 'Bank Transfer',
      notes: 'Dashboard sprint phase 2',
      createdAt: created,
    },
    {
      id: 'tx-106',
      title: 'Metro Card & Petrol Refill',
      amount: 3150,
      type: 'expense',
      categoryId: 'cat-exp-transport',
      date: makeDate(0, 8),
      paymentMethod: 'Credit Card',
      notes: 'Namma Metro top-up + fuel',
      createdAt: created,
    },
    {
      id: 'tx-107',
      title: 'Dinner at Third Wave & Swiggy',
      amount: 2420,
      type: 'expense',
      categoryId: 'cat-exp-dining',
      date: makeDate(0, 9),
      paymentMethod: 'UPI',
      notes: 'Weekend dinner and coffee',
      createdAt: created,
    },
    {
      id: 'tx-108',
      title: 'Apollo Pharmacy & Dental Check',
      amount: 1950,
      type: 'expense',
      categoryId: 'cat-exp-health',
      date: makeDate(0, 10),
      paymentMethod: 'Debit Card',
      createdAt: created,
    },
    {
      id: 'tx-109',
      title: 'Streaming & Cloud Subscriptions',
      amount: 1349,
      type: 'expense',
      categoryId: 'cat-exp-entertainment',
      date: makeDate(0, 11),
      paymentMethod: 'Credit Card',
      notes: 'Spotify, YouTube, iCloud',
      createdAt: created,
    },
    {
      id: 'tx-110',
      title: 'Blinkit Fresh Produce & Pantry',
      amount: 1840,
      type: 'expense',
      categoryId: 'cat-exp-groceries',
      date: makeDate(0, 12),
      paymentMethod: 'UPI',
      createdAt: created,
    },

    // Last month (-1)
    {
      id: 'tx-201',
      title: 'Monthly Tech Salary',
      amount: 98000,
      type: 'income',
      categoryId: 'cat-inc-salary',
      date: makeDate(-1, 1),
      paymentMethod: 'Bank Transfer',
      createdAt: created,
    },
    {
      id: 'tx-202',
      title: 'Quarterly Mutual Fund Dividend',
      amount: 6400,
      type: 'income',
      categoryId: 'cat-inc-dividends',
      date: makeDate(-1, 14),
      paymentMethod: 'Bank Transfer',
      createdAt: created,
    },
    {
      id: 'tx-203',
      title: 'Apartment Rent — Indiranagar',
      amount: 24500,
      type: 'expense',
      categoryId: 'cat-exp-housing',
      date: makeDate(-1, 3),
      paymentMethod: 'UPI',
      createdAt: created,
    },
    {
      id: 'tx-204',
      title: 'Monthly Groceries & Organic Store',
      amount: 7250,
      type: 'expense',
      categoryId: 'cat-exp-groceries',
      date: makeDate(-1, 9),
      paymentMethod: 'UPI',
      createdAt: created,
    },
    {
      id: 'tx-205',
      title: 'Myntra Winter Apparel',
      amount: 5890,
      type: 'expense',
      categoryId: 'cat-exp-shopping',
      date: makeDate(-1, 16),
      paymentMethod: 'Credit Card',
      createdAt: created,
    },
    {
      id: 'tx-206',
      title: 'Electricity, Gas & Mobile Postpaid',
      amount: 3420,
      type: 'expense',
      categoryId: 'cat-exp-utilities',
      date: makeDate(-1, 18),
      paymentMethod: 'UPI',
      createdAt: created,
    },
    {
      id: 'tx-207',
      title: 'Zomato & Team Lunch',
      amount: 4180,
      type: 'expense',
      categoryId: 'cat-exp-dining',
      date: makeDate(-1, 22),
      paymentMethod: 'Credit Card',
      createdAt: created,
    },
    {
      id: 'tx-208',
      title: 'Uber & Highway Fastag',
      amount: 2940,
      type: 'expense',
      categoryId: 'cat-exp-transport',
      date: makeDate(-1, 25),
      paymentMethod: 'UPI',
      createdAt: created,
    },

    // Two months ago (-2)
    {
      id: 'tx-301',
      title: 'Monthly Tech Salary',
      amount: 95000,
      type: 'income',
      categoryId: 'cat-inc-salary',
      date: makeDate(-2, 1),
      paymentMethod: 'Bank Transfer',
      createdAt: created,
    },
    {
      id: 'tx-302',
      title: 'Performance Spot Bonus',
      amount: 15000,
      type: 'income',
      categoryId: 'cat-inc-bonus',
      date: makeDate(-2, 15),
      paymentMethod: 'Bank Transfer',
      createdAt: created,
    },
    {
      id: 'tx-303',
      title: 'Apartment Rent — Indiranagar',
      amount: 24500,
      type: 'expense',
      categoryId: 'cat-exp-housing',
      date: makeDate(-2, 3),
      paymentMethod: 'UPI',
      createdAt: created,
    },
    {
      id: 'tx-304',
      title: 'Diwali Gifts & Home Decor',
      amount: 8400,
      type: 'expense',
      categoryId: 'cat-exp-shopping',
      date: makeDate(-2, 12),
      paymentMethod: 'Credit Card',
      createdAt: created,
    },
    {
      id: 'tx-305',
      title: 'Groceries & Provisions',
      amount: 6100,
      type: 'expense',
      categoryId: 'cat-exp-groceries',
      date: makeDate(-2, 19),
      paymentMethod: 'UPI',
      createdAt: created,
    },
    {
      id: 'tx-306',
      title: 'Weekend Cab & Fuel',
      amount: 3300,
      type: 'expense',
      categoryId: 'cat-exp-transport',
      date: makeDate(-2, 24),
      paymentMethod: 'UPI',
      createdAt: created,
    },

    // Three months ago (-3)
    {
      id: 'tx-401',
      title: 'Monthly Tech Salary',
      amount: 95000,
      type: 'income',
      categoryId: 'cat-inc-salary',
      date: makeDate(-3, 1),
      paymentMethod: 'Bank Transfer',
      createdAt: created,
    },
    {
      id: 'tx-402',
      title: 'Apartment Rent — Indiranagar',
      amount: 24500,
      type: 'expense',
      categoryId: 'cat-exp-housing',
      date: makeDate(-3, 3),
      paymentMethod: 'UPI',
      createdAt: created,
    },
    {
      id: 'tx-403',
      title: 'Groceries & Dining Out',
      amount: 9800,
      type: 'expense',
      categoryId: 'cat-exp-groceries',
      date: makeDate(-3, 14),
      paymentMethod: 'UPI',
      createdAt: created,
    },
    {
      id: 'tx-404',
      title: 'Annual Health Insurance Copay',
      amount: 6500,
      type: 'expense',
      categoryId: 'cat-exp-health',
      date: makeDate(-3, 21),
      paymentMethod: 'Debit Card',
      createdAt: created,
    },
  ];
}

export function createSeedBudgets(): MonthlyBudgetConfig[] {
  const currentMonth = getMonthKey(new Date());
  const prevMonth = shiftMonthKey(currentMonth, -1);

  return [
    {
      monthKey: currentMonth,
      overallLimit: 55000,
      categoryLimits: [
        { categoryId: 'cat-exp-housing', limit: 25000 },
        { categoryId: 'cat-exp-groceries', limit: 8000 },
        { categoryId: 'cat-exp-dining', limit: 4500 },
        { categoryId: 'cat-exp-transport', limit: 4000 },
        { categoryId: 'cat-exp-utilities', limit: 3500 },
        { categoryId: 'cat-exp-shopping', limit: 5000 },
        { categoryId: 'cat-exp-health', limit: 3000 },
        { categoryId: 'cat-exp-entertainment', limit: 2000 },
      ],
    },
    {
      monthKey: prevMonth,
      overallLimit: 55000,
      categoryLimits: [
        { categoryId: 'cat-exp-housing', limit: 25000 },
        { categoryId: 'cat-exp-groceries', limit: 7500 },
        { categoryId: 'cat-exp-dining', limit: 4000 },
        { categoryId: 'cat-exp-shopping', limit: 5000 },
      ],
    },
  ];
}

export function createSeedSavingsGoals(): SavingsGoal[] {
  const now = new Date();
  const nextYear = now.getFullYear() + 1;
  const created = now.toISOString();

  return [
    {
      id: 'goal-emergency',
      name: 'Emergency Reserve (6 Months)',
      targetAmount: 300000,
      currentAmount: 185000,
      targetDate: `${nextYear}-06-30`,
      note: 'Liquid high-yield sweep account',
      createdAt: created,
    },
    {
      id: 'goal-ladakh',
      name: 'Himachal & Spiti Road Trip',
      targetAmount: 65000,
      currentAmount: 42500,
      targetDate: `${nextYear}-05-15`,
      note: 'Flights, bike rental & stays',
      createdAt: created,
    },
    {
      id: 'goal-laptop',
      name: 'Workstation Upgrade',
      targetAmount: 145000,
      currentAmount: 78000,
      targetDate: `${nextYear}-09-01`,
      note: 'MacBook Pro + 4K monitor',
      createdAt: created,
    },
  ];
}
