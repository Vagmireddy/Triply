import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Compass, Calendar, Wallet, CheckCircle2 } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { fetchTrips, deleteTrip } from '../../store/slices/tripSlice';
import { tripAPI } from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import TripCard from '../../components/cards/TripCard';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { useCurrency } from '../../hooks/useCurrency';
import { cn, formatCurrency } from '../../utils';

const TABS = ['ALL', 'UPCOMING', 'ONGOING', 'COMPLETED', 'DRAFT'] as const;

export default function MyTripsPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { items: trips, loading } = useAppSelector(state => state.trips);
  const { currency, convert } = useCurrency();

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'name' | 'budget'>('date');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    dispatch(fetchTrips());
  }, [dispatch]);

  const handleDuplicate = async (id: string) => {
    await tripAPI.duplicate(id);
    dispatch(fetchTrips());
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    await dispatch(deleteTrip(deleteId));
    setDeleteId(null);
  };

  const filtered = trips
    .filter(t => (statusFilter === 'ALL' ? true : t.status === statusFilter))
    .filter(t =>
      `${t.name} ${t.destination?.name || ''} ${t.destination?.country || ''}`
        .toLowerCase()
        .includes(search.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'budget') return b.totalBudget - a.totalBudget;
      return new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
    });

  const upcomingCount = trips.filter(t => t.status === 'UPCOMING').length;
  const completedCount = trips.filter(t => t.status === 'COMPLETED').length;
  const totalBudget = trips.reduce((sum, t) => sum + convert(t.totalBudget, t.currency), 0);

  return (
    <div className="page-container py-10">
      <PageHeader
        title="My Trips"
        subtitle="Manage your upcoming itineraries, ongoing adventures and draft plans."
        action={
          <Button onClick={() => navigate('/plan-trip')} leftIcon={<Plus className="w-4 h-4" />}>
            Plan a Trip
          </Button>
        }
      />

      {/* Stats Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Trips', value: trips.length, icon: Compass, color: 'text-blue-primary bg-sky/60' },
          { label: 'Upcoming', value: upcomingCount, icon: Calendar, color: 'text-amber-600 bg-amber-50' },
          { label: 'Completed', value: completedCount, icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50' },
          { label: 'Planned Budget', value: formatCurrency(totalBudget, currency), icon: Wallet, color: 'text-purple-600 bg-purple-50' },
        ].map(stat => (
          <div key={stat.label} className="card p-4 flex items-center gap-4">
            <div className={cn('w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0', stat.color)}>
              <stat.icon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-body text-text-secondary">{stat.label}</p>
              <p className="font-heading font-bold text-xl text-navy">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {TABS.map(tab => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={cn(
                'px-4 py-2 rounded-full text-xs font-body font-semibold transition-all',
                statusFilter === tab
                  ? 'bg-navy text-white'
                  : 'bg-white text-text-secondary border border-gray-200 hover:border-navy/30'
              )}
            >
              {tab === 'ALL' ? 'All Trips' : tab.charAt(0) + tab.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search trips..."
              className="input-field pl-9 py-2 text-xs"
            />
          </div>
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value as 'date' | 'name' | 'budget')}
            aria-label="Sort trips"
            className="input-field py-2 text-xs w-auto bg-white"
          >
            <option value="date">Sort: Date</option>
            <option value="name">Sort: Name</option>
            <option value="budget">Sort: Budget</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner size="lg" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Compass className="w-8 h-8" />}
          title="No trips yet. Start planning!"
          description="Create your first personalised itinerary with dates, budget tracking and interactive maps."
          actionLabel="Create My First Trip"
          onAction={() => navigate('/plan-trip')}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map(trip => (
            <TripCard
              key={trip.id}
              trip={trip}
              onView={id => navigate(`/trips/${id}`)}
              onDelete={id => setDeleteId(id)}
              onDuplicate={handleDuplicate}
            />
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)} title="Delete Trip" size="sm">
        <p className="font-body text-sm text-text-secondary mb-6">
          Are you sure you want to delete this trip? All itinerary days and expenses linked to it will be removed.
        </p>
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setDeleteId(null)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={confirmDelete}>
            Delete Trip
          </Button>
        </div>
      </Modal>
    </div>
  );
}
