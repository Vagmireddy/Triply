import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus, Wallet, Trash2, TrendingUp, AlertTriangle, CheckCircle2,
} from 'lucide-react';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from 'recharts';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { fetchTrips } from '../../store/slices/tripSlice';
import { expenseAPI } from '../../services/api';
import { Expense } from '../../types';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import EmptyState from '../../components/common/EmptyState';
import Spinner from '../../components/common/Spinner';
import { useCurrency } from '../../hooks/useCurrency';
import { cn, expenseColors, formatDate } from '../../utils';

const CATEGORIES = [
  'Transportation',
  'Accommodation',
  'Food',
  'Activities',
  'Shopping',
  'Miscellaneous',
];

export default function BudgetPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { items: trips, loading: tripsLoading } = useAppSelector(state => state.trips);
  const { format, currency: displayCurrency } = useCurrency();

  const [selectedTripId, setSelectedTripId] = useState('');
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [summary, setSummary] = useState<{ total: number; byCategory: Record<string, number> }>({
    total: 0,
    byCategory: {},
  });
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [loadingExpenses, setLoadingExpenses] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [expForm, setExpForm] = useState({
    category: 'Food',
    description: '',
    amount: 0,
    expenseDate: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    dispatch(fetchTrips());
  }, [dispatch]);

  useEffect(() => {
    if (trips.length > 0 && !selectedTripId) {
      setSelectedTripId(trips[0].id);
    }
  }, [trips, selectedTripId]);

  const loadExpenses = async (tripId: string) => {
    if (!tripId) return;
    setLoadingExpenses(true);
    try {
      const res = await expenseAPI.getAll(tripId);
      setExpenses(res.data.data.expenses || []);
      setSummary(res.data.data.summary || { total: 0, byCategory: {} });
    } finally {
      setLoadingExpenses(false);
    }
  };

  useEffect(() => {
    if (selectedTripId) loadExpenses(selectedTripId);
  }, [selectedTripId]);

  const activeTrip = trips.find(t => t.id === selectedTripId);

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTripId) return;
    setSaving(true);
    try {
      await expenseAPI.add(selectedTripId, {
        ...expForm,
        amount: Number(expForm.amount),
        currency: activeTrip?.currency || 'USD',
      });
      setModalOpen(false);
      setExpForm({
        category: 'Food',
        description: '',
        amount: 0,
        expenseDate: new Date().toISOString().split('T')[0],
      });
      await loadExpenses(selectedTripId);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (expenseId: string) => {
    await expenseAPI.delete(expenseId);
    await loadExpenses(selectedTripId);
  };

  if (tripsLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (trips.length === 0) {
    return (
      <div className="page-container py-12">
        <PageHeader title="Travel Budget Planner" subtitle="Track expenses across all your trips." />
        <EmptyState
          icon={<Wallet className="w-8 h-8" />}
          title="Create a trip first to track expenses"
          description="Once you plan a trip, you can allocate a budget, log daily spending, and inspect visual breakdowns."
          actionLabel="Plan a Trip"
          onAction={() => navigate('/plan-trip')}
        />
      </div>
    );
  }

  const totalBudget = activeTrip?.totalBudget || 0;
  const currency = activeTrip?.currency || displayCurrency;
  const remaining = totalBudget - summary.total;
  const pctUsed = totalBudget > 0 ? Math.min(100, Math.round((summary.total / totalBudget) * 100)) : 0;

  const pieData = Object.entries(summary.byCategory).map(([name, value]) => ({ name, value }));

  const dailyGrouped = expenses.reduce((acc: Record<string, number>, exp) => {
    const day = formatDate(exp.expenseDate, 'MMM dd');
    acc[day] = (acc[day] || 0) + exp.amount;
    return acc;
  }, {});
  const barData = Object.entries(dailyGrouped).map(([date, amount]) => ({ date, amount }));

  const filteredExpenses =
    categoryFilter === 'ALL' ? expenses : expenses.filter(e => e.category === categoryFilter);

  return (
    <div className="page-container py-10 space-y-8">
      <PageHeader
        title="Travel Budget Planner"
        subtitle="Track actual spending against your planned trip budget."
        action={
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedTripId}
              onChange={e => setSelectedTripId(e.target.value)}
              aria-label="Select trip"
              className="input-field py-2.5 text-sm w-auto bg-white"
            >
              {trips.map(t => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <Button onClick={() => setModalOpen(true)} leftIcon={<Plus className="w-4 h-4" />}>
              Add Expense
            </Button>
          </div>
        }
      />

      {/* Budget KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card p-6">
          <p className="text-xs font-body text-text-secondary">Total Trip Budget</p>
          <p className="font-heading font-extrabold text-2xl text-navy mt-1">
            {format(totalBudget, currency)}
          </p>
          <p className="text-xs text-text-secondary mt-2">Allocated for {activeTrip?.name}</p>
        </div>
        <div className="card p-6">
          <p className="text-xs font-body text-text-secondary">Total Spent</p>
          <p className="font-heading font-extrabold text-2xl text-blue-primary mt-1">
            {format(summary.total, currency)}
          </p>
          <div className="w-full bg-gray-100 h-2 rounded-full mt-3 overflow-hidden">
            <div
              className={cn(
                'h-full rounded-full transition-all',
                pctUsed > 90 ? 'bg-red-500' : pctUsed > 70 ? 'bg-accent' : 'bg-blue-primary'
              )}
              style={{ width: `${pctUsed}%` }}
            />
          </div>
          <p className="text-xs text-text-secondary mt-1.5">{pctUsed}% of budget used</p>
        </div>
        <div className="card p-6">
          <p className="text-xs font-body text-text-secondary">Remaining Balance</p>
          <p
            className={cn(
              'font-heading font-extrabold text-2xl mt-1',
              remaining < 0 ? 'text-red-500' : 'text-emerald-600'
            )}
          >
            {format(remaining, currency)}
          </p>
          <p className="text-xs mt-2 flex items-center gap-1 text-text-secondary">
            {remaining < 0 ? (
              <>
                <AlertTriangle className="w-3.5 h-3.5 text-red-500" /> Over budget
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> On track
              </>
            )}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <h3 className="font-heading font-bold text-lg text-navy mb-4">Spending by Category</h3>
          {pieData.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={88}
                    paddingAngle={3}
                  >
                    {pieData.map(entry => (
                      <Cell key={entry.name} fill={expenseColors[entry.name] || '#356AE6'} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: number) => format(val, currency)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-text-secondary text-center py-20">Add expenses to view chart.</p>
          )}
        </div>

        <div className="card p-6">
          <h3 className="font-heading font-bold text-lg text-navy mb-4">Daily Spending Overview</h3>
          {barData.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(val: number) => format(val, currency)} />
                  <Bar dataKey="amount" fill="#356AE6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-text-secondary text-center py-20">No daily data available yet.</p>
          )}
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {CATEGORIES.map(cat => (
          <div key={cat} className="card p-4">
            <div className="flex items-center gap-2 mb-1">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: expenseColors[cat] }}
              />
              <span className="text-xs font-body text-text-secondary truncate">{cat}</span>
            </div>
            <p className="font-heading font-bold text-base text-navy">
              {format(summary.byCategory[cat] || 0, currency)}
            </p>
          </div>
        ))}
      </div>

      {/* Expense List */}
      <div className="card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <h3 className="font-heading font-bold text-lg text-navy flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-primary" /> Expenses Log
          </h3>
          <div className="flex items-center gap-2 overflow-x-auto">
            {['ALL', ...CATEGORIES].map(cat => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={cn(
                  'px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors',
                  categoryFilter === cat
                    ? 'bg-navy text-white'
                    : 'bg-offwhite text-text-secondary hover:text-navy'
                )}
              >
                {cat === 'ALL' ? 'All' : cat}
              </button>
            ))}
          </div>
        </div>

        {loadingExpenses ? (
          <div className="flex justify-center py-10">
            <Spinner />
          </div>
        ) : filteredExpenses.length === 0 ? (
          <p className="text-sm font-body text-text-secondary text-center py-10">
            No expenses recorded in this category.
          </p>
        ) : (
          <div className="divide-y divide-gray-100">
            {filteredExpenses.map(exp => (
              <div key={exp.id} className="py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: expenseColors[exp.category] || '#356AE6' }}
                  />
                  <div className="min-w-0">
                    <p className="font-heading font-semibold text-sm text-navy truncate">
                      {exp.description}
                    </p>
                    <p className="text-xs font-body text-text-secondary">
                      {exp.category} • {formatDate(exp.expenseDate)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <span className="font-heading font-bold text-sm text-navy">
                    {format(exp.amount, exp.currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(exp.id)}
                    aria-label="Delete expense"
                    className="p-1.5 rounded-lg text-text-secondary hover:bg-red-50 hover:text-red-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Expense Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Log New Expense" size="sm">
        <form onSubmit={handleAddExpense} className="space-y-4">
          <Select
            label="Category"
            value={expForm.category}
            onChange={category => setExpForm({ ...expForm, category })}
            options={CATEGORIES.map(c => ({ value: c, label: c }))}
          />
          <Input
            label="Description"
            required
            placeholder="e.g., Dinner at local bistro"
            value={expForm.description}
            onChange={e => setExpForm({ ...expForm, description: e.target.value })}
          />
          <Input
            label={`Amount (${currency})`}
            type="number"
            min={0.01}
            step="0.01"
            required
            value={expForm.amount || ''}
            onChange={e => setExpForm({ ...expForm, amount: Number(e.target.value) })}
          />
          <Input
            label="Date"
            type="date"
            required
            value={expForm.expenseDate}
            onChange={e => setExpForm({ ...expForm, expenseDate: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Add Expense</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
