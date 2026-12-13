export type TransactionType = 'income' | 'expense';

export type NavSection =
  | 'overview'
  | 'transactions'
  | 'budgets'
  | 'savings'
  | 'analytics';

export type PaymentMethod =
  | 'UPI'
  | 'Debit Card'
  | 'Credit Card'
  | 'Bank Transfer'
  | 'Cash';

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  color: string;
}

export interface Transaction {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  categoryId: string;
  date: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  notes?: string;
  createdAt: string;
}

export interface CategoryBudget {
  categoryId: string;
  limit: number;
}

export interface MonthlyBudgetConfig {
  monthKey: string; // YYYY-MM
  overallLimit: number;
  categoryLimits: CategoryBudget[];
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string; // YYYY-MM-DD
  note?: string;
  createdAt: string;
}

export type DatePreset =
  | 'all'
  | 'this-month'
  | 'last-month'
  | 'last-90-days'
  | 'custom';

export interface TransactionFilters {
  search: string;
  type: 'all' | TransactionType;
  categoryId: string;
  datePreset: DatePreset;
  startDate: string;
  endDate: string;
  sortBy: 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';
}
