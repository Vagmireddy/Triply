import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, differenceInDays, isPast, isFuture, isToday } from 'date-fns';

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

export const formatDate = (date: string | Date, fmt = 'MMM dd, yyyy') =>
  format(new Date(date), fmt);

export const DEFAULT_FX_RATES: Record<string, number> = {
  USD: 1,
  INR: 85.0,
  EUR: 0.92,
  GBP: 0.79,
  JPY: 152.0,
  AUD: 1.54,
  CAD: 1.4,
  SGD: 1.34,
};

export const convertCurrencyAmount = (
  amount: number,
  fromCurrency = 'USD',
  toCurrency = 'USD',
  rates: Record<string, number> = DEFAULT_FX_RATES
): number => {
  if (!Number.isFinite(amount)) return 0;
  if (fromCurrency === toCurrency) return amount;
  const fromRate = rates[fromCurrency] || DEFAULT_FX_RATES[fromCurrency] || 1;
  const toRate = rates[toCurrency] || DEFAULT_FX_RATES[toCurrency] || 1;
  return (amount / fromRate) * toRate;
};

export const formatCurrency = (amount: number, currency = 'USD') => {
  const safeCurrency = currency || 'USD';
  const locale = safeCurrency === 'INR' ? 'en-IN' : safeCurrency === 'JPY' ? 'ja-JP' : 'en-US';
  const isWholeOrLarge = safeCurrency === 'JPY' || safeCurrency === 'INR' || Number.isInteger(amount) || Math.abs(amount) >= 100;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: safeCurrency,
    minimumFractionDigits: isWholeOrLarge ? 0 : 2,
    maximumFractionDigits: isWholeOrLarge ? 0 : 2,
  }).format(amount);
};

export const getDaysCount = (start: string, end: string) =>
  differenceInDays(new Date(end), new Date(start)) + 1;

export const getDaysRemaining = (startDate: string) =>
  differenceInDays(new Date(startDate), new Date());

export const getTripStatus = (startDate: string, endDate: string) => {
  const now = new Date();
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (isPast(end)) return 'COMPLETED';
  if (isFuture(start)) return 'UPCOMING';
  if (isToday(start) || (!isFuture(start) && !isPast(end))) return 'ONGOING';
  return 'DRAFT';
};

export const truncate = (text: string, max = 120) =>
  text.length > max ? text.slice(0, max) + '...' : text;

export const getInitials = (name: string) =>
  name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

export const categoryColors: Record<string, string> = {
  Beaches: 'bg-blue-100 text-blue-700',
  Mountains: 'bg-green-100 text-green-700',
  Adventure: 'bg-orange-100 text-orange-700',
  Cultural: 'bg-purple-100 text-purple-700',
  'City Breaks': 'bg-pink-100 text-pink-700',
  Nature: 'bg-teal-100 text-teal-700',
  Historical: 'bg-amber-100 text-amber-700',
};

export const statusColors: Record<string, string> = {
  DRAFT: 'bg-gray-100 text-gray-600',
  UPCOMING: 'bg-blue-100 text-blue-700',
  ONGOING: 'bg-green-100 text-green-700',
  COMPLETED: 'bg-purple-100 text-purple-700',
};

export const expenseColors: Record<string, string> = {
  Transportation: '#356AE6',
  Accommodation: '#8B5CF6',
  Food: '#F59E0B',
  Activities: '#10B981',
  Shopping: '#EC4899',
  Miscellaneous: '#64748B',
};

export const DESTINATION_CATEGORIES = [
  'All', 'Beaches', 'Mountains', 'Adventure', 'Cultural', 'City Breaks', 'Nature', 'Historical',
];

export const CURRENCIES = [
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen' },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar' },
];
