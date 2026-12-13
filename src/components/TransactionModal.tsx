import React, { useEffect, useMemo, useState } from 'react';
import { Plus, X } from 'lucide-react';
import {
  Category,
  PaymentMethod,
  Transaction,
  TransactionType,
} from '../types/finance';
import { getTodayISO } from '../utils/formatters';

interface TransactionModalProps {
  open: boolean;
  editingTransaction: Transaction | null;
  categories: Category[];
  onClose: () => void;
  onSave: (
    data: Omit<Transaction, 'id' | 'createdAt'>,
    editingId?: string
  ) => void;
  onAddCategory: (name: string, type: TransactionType) => Category;
}

const PAYMENT_METHODS: PaymentMethod[] = [
  'UPI',
  'Debit Card',
  'Credit Card',
  'Bank Transfer',
  'Cash',
];

interface FormErrors {
  title?: string;
  amount?: string;
  categoryId?: string;
  date?: string;
  newCategory?: string;
}

export function TransactionModal({
  open,
  editingTransaction,
  categories,
  onClose,
  onSave,
  onAddCategory,
}: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>('expense');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});

  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type]
  );

  useEffect(() => {
    if (!open) return;

    if (editingTransaction) {
      setType(editingTransaction.type);
      setTitle(editingTransaction.title);
      setAmount(String(editingTransaction.amount));
      setCategoryId(editingTransaction.categoryId);
      setDate(editingTransaction.date);
      setPaymentMethod(editingTransaction.paymentMethod);
      setNotes(editingTransaction.notes ?? '');
    } else {
      const defaultType: TransactionType = 'expense';
      const firstCat = categories.find((c) => c.type === defaultType);
      setType(defaultType);
      setTitle('');
      setAmount('');
      setCategoryId(firstCat?.id ?? '');
      setDate(getTodayISO());
      setPaymentMethod('UPI');
      setNotes('');
    }
    setErrors({});
    setAddingCategory(false);
    setNewCategoryName('');
  }, [open, editingTransaction, categories]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const matching = categories.filter((c) => c.type === nextType);
    if (!matching.some((c) => c.id === categoryId)) {
      setCategoryId(matching[0]?.id ?? '');
    }
    setErrors((prev) => ({ ...prev, categoryId: undefined }));
  };

  const handleCreateCategory = () => {
    const trimmed = newCategoryName.trim();
    if (trimmed.length < 2) {
      setErrors((prev) => ({
        ...prev,
        newCategory: 'Category name must be at least 2 characters.',
      }));
      return;
    }
    if (
      filteredCategories.some(
        (c) => c.name.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      setErrors((prev) => ({
        ...prev,
        newCategory: 'This category already exists.',
      }));
      return;
    }
    const created = onAddCategory(trimmed, type);
    setCategoryId(created.id);
    setNewCategoryName('');
    setAddingCategory(false);
    setErrors((prev) => ({
      ...prev,
      newCategory: undefined,
      categoryId: undefined,
    }));
  };

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      nextErrors.title = 'Please enter a transaction title.';
    } else if (trimmedTitle.length < 2) {
      nextErrors.title = 'Title must be at least 2 characters.';
    } else if (trimmedTitle.length > 80) {
      nextErrors.title = 'Title cannot exceed 80 characters.';
    }

    const parsedAmount = Number(amount);
    if (!amount.trim()) {
      nextErrors.amount = 'Please enter an amount in ₹.';
    } else if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      nextErrors.amount = 'Amount must be greater than ₹0.';
    } else if (parsedAmount > 100000000) {
      nextErrors.amount = 'Amount cannot exceed ₹10,00,00,000.';
    }

    if (!categoryId) {
      nextErrors.categoryId = 'Please select a category.';
    }

    if (!date) {
      nextErrors.date = 'Please select a valid date.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    onSave(
      {
        title: title.trim(),
        amount: Math.round(Number(amount) * 100) / 100,
        type,
        categoryId,
        date,
        paymentMethod,
        notes: notes.trim() || undefined,
      },
      editingTransaction?.id
    );
    onClose();
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#091128]/55 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-[#0F1B3D] text-white">
          <h2 id="tx-modal-title" className="text-base font-semibold">
            {editingTransaction ? 'Edit Transaction' : 'Add Transaction'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close transaction modal"
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4 overflow-y-auto">
          {/* Type Switcher */}
          <div>
            <span className="block text-xs font-medium text-slate-600 mb-1.5">
              Transaction Type
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => handleTypeChange('expense')}
                className={`py-2 text-sm font-medium rounded-md transition-colors ${
                  type === 'expense'
                    ? 'bg-white text-[#6D28D9] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                Expense
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('income')}
                className={`py-2 text-sm font-medium rounded-md transition-colors ${
                  type === 'income'
                    ? 'bg-white text-[#0F1B3D] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                Income
              </button>
            </div>
          </div>

          {/* Title */}
          <div>
            <label
              htmlFor="tx-title"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Title *
            </label>
            <input
              id="tx-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title) setErrors((p) => ({ ...p, title: undefined }));
              }}
              placeholder={
                type === 'income'
                  ? 'e.g., Monthly Salary, Freelance Invoice'
                  : 'e.g., BigBasket Groceries, House Rent'
              }
              className={`w-full rounded-lg border px-3 py-2 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/30 ${
                errors.title
                  ? 'border-red-500 focus:border-red-500'
                  : 'border-slate-200 focus:border-[#7C3AED]'
              }`}
            />
            {errors.title && (
              <p className="mt-1 text-xs text-red-600">{errors.title}</p>
            )}
          </div>

          {/* Amount & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="tx-amount"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Amount (₹) *
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-slate-500">
                  ₹
                </span>
                <input
                  id="tx-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    if (errors.amount)
                      setErrors((p) => ({ ...p, amount: undefined }));
                  }}
                  placeholder="0.00"
                  className={`w-full rounded-lg border pl-7 pr-3 py-2 text-sm tabular-nums text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/30 ${
                    errors.amount
                      ? 'border-red-500 focus:border-red-500'
                      : 'border-slate-200 focus:border-[#7C3AED]'
                  }`}
                />
              </div>
              {errors.amount && (
                <p className="mt-1 text-xs text-red-600">{errors.amount}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="tx-date"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Date *
              </label>
              <input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  if (errors.date)
                    setErrors((p) => ({ ...p, date: undefined }));
                }}
                className={`w-full rounded-lg border px-3 py-2 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/30 ${
                  errors.date
                    ? 'border-red-500 focus:border-red-500'
                    : 'border-slate-200 focus:border-[#7C3AED]'
                }`}
              />
              {errors.date && (
                <p className="mt-1 text-xs text-red-600">{errors.date}</p>
              )}
            </div>
          </div>

          {/* Category & Payment Method */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="tx-category"
                  className="text-xs font-medium text-slate-700"
                >
                  Category *
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setAddingCategory((v) => !v);
                    setErrors((p) => ({ ...p, newCategory: undefined }));
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#6D28D9] hover:text-[#5B21B6]"
                >
                  <Plus className="h-3 w-3" />
                  <span>{addingCategory ? 'Cancel' : 'New Category'}</span>
                </button>
              </div>

              {addingCategory ? (
                <div className="space-y-1.5">
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="Category name"
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm focus:border-[#7C3AED] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleCreateCategory}
                      className="px-3 py-2 text-xs font-medium bg-[#6D28D9] text-white rounded-lg hover:bg-[#5B21B6] whitespace-nowrap shrink-0"
                    >
                      Add
                    </button>
                  </div>
                  {errors.newCategory && (
                    <p className="text-xs text-red-600">{errors.newCategory}</p>
                  )}
                </div>
              ) : (
                <select
                  id="tx-category"
                  value={categoryId}
                  onChange={(e) => {
                    setCategoryId(e.target.value);
                    if (errors.categoryId)
                      setErrors((p) => ({ ...p, categoryId: undefined }));
                  }}
                  className={`w-full rounded-lg border px-3 py-2 text-sm text-[#0F172A] bg-white focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/30 ${
                    errors.categoryId
                      ? 'border-red-500 focus:border-red-500'
                      : 'border-slate-200 focus:border-[#7C3AED]'
                  }`}
                >
                  <option value="" disabled>
                    Select category
                  </option>
                  {filteredCategories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              )}
              {errors.categoryId && (
                <p className="mt-1 text-xs text-red-600">{errors.categoryId}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="tx-payment"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Payment Method
              </label>
              <select
                id="tx-payment"
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value as PaymentMethod)
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#0F172A] bg-white focus:border-[#7C3AED] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/30"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label
              htmlFor="tx-notes"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Notes (Optional)
            </label>
            <textarea
              id="tx-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add merchant details, invoice number, or context..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#7C3AED] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/30 resize-none"
            />
          </div>

          {/* Footer Buttons */}
          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-[#6D28D9] rounded-lg hover:bg-[#5B21B6] transition-colors whitespace-nowrap shrink-0"
            >
              {editingTransaction ? 'Save Changes' : 'Add Transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
