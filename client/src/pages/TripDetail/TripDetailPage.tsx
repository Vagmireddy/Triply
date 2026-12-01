import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Calendar, Users, Wallet, MapPin, Edit3, Share2,
  ListChecks, ArrowLeft, Check, StickyNote,
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { fetchTrip } from '../../store/slices/tripSlice';
import { tripAPI } from '../../services/api';
import Spinner from '../../components/common/Spinner';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import { useCurrency } from '../../hooks/useCurrency';
import {
  formatDate, getDaysRemaining, expenseColors, cn, statusColors,
} from '../../utils';

export default function TripDetailPage() {
  const { id } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { selected: trip } = useAppSelector(state => state.trips);
  const { format } = useCurrency();

  const [notes, setNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [copied, setCopied] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editBudget, setEditBudget] = useState(0);

  useEffect(() => {
    if (id) dispatch(fetchTrip(id));
  }, [id, dispatch]);

  useEffect(() => {
    if (trip) {
      setNotes(trip.notes || '');
      setEditName(trip.name);
      setEditBudget(trip.totalBudget);
    }
  }, [trip]);

  if (!trip || trip.id !== id) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  const daysRemaining = getDaysRemaining(trip.startDate);
  const totalSpent = (trip.expenses || []).reduce((sum, e) => sum + e.amount, 0);
  const byCategory = (trip.expenses || []).reduce((acc: Record<string, number>, e) => {
    acc[e.category] = (acc[e.category] || 0) + e.amount;
    return acc;
  }, {});
  const chartData = Object.entries(byCategory).map(([name, value]) => ({ name, value }));

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    try {
      await tripAPI.update(trip.id, { notes });
      dispatch(fetchTrip(trip.id));
    } finally {
      setSavingNotes(false);
    }
  };

  const handleUpdateTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    await tripAPI.update(trip.id, { name: editName, totalBudget: Number(editBudget) });
    dispatch(fetchTrip(trip.id));
    setEditOpen(false);
  };

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const mapsKey = import.meta.env.VITE_GOOGLE_MAPS_KEY;
  const hasMapsKey = mapsKey && mapsKey !== 'your-google-maps-key';

  return (
    <div className="min-h-screen bg-offwhite pb-20">
      {/* Cover Hero */}
      <div className="relative h-72 sm:h-80 bg-navy overflow-hidden">
        <img
          src={trip.destination?.imageUrl}
          alt={trip.name}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/45 to-transparent" />
        <div className="absolute top-6 left-4 sm:left-8">
          <Link
            to="/my-trips"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/15 backdrop-blur-md text-white text-xs font-semibold hover:bg-white/25"
          >
            <ArrowLeft className="w-4 h-4" /> My Trips
          </Link>
        </div>

        <div className="absolute bottom-6 left-0 right-0">
          <div className="page-container flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="text-white">
              <div className="flex items-center gap-2 mb-2">
                <span className={cn('badge font-semibold', statusColors[trip.status])}>{trip.status}</span>
                <span className="text-xs bg-white/15 px-3 py-0.5 rounded-full">
                  {daysRemaining > 0
                    ? `${daysRemaining} days remaining`
                    : daysRemaining === 0
                      ? 'Starts today!'
                      : `Started ${Math.abs(daysRemaining)} days ago`}
                </span>
              </div>
              <h1 className="font-heading font-extrabold text-3xl sm:text-4xl">{trip.name}</h1>
              <p className="text-sm text-white/85 flex items-center gap-2 mt-1">
                <MapPin className="w-4 h-4 text-accent" />
                {trip.destination?.name}, {trip.destination?.country}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)} leftIcon={<Edit3 className="w-3.5 h-3.5" />}>
                Edit Trip
              </Button>
              <Button variant="secondary" size="sm" onClick={handleShare} leftIcon={copied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}>
                {copied ? 'Link Copied' : 'Share'}
              </Button>
              <Button size="sm" onClick={() => navigate(`/trips/${trip.id}/itinerary`)} leftIcon={<ListChecks className="w-3.5 h-3.5" />}>
                Open Itinerary
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="page-container pt-8 space-y-8">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="card p-5 flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-sky/60 text-blue-primary flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-text-secondary">Travel Dates</p>
              <p className="font-heading font-bold text-sm text-navy">
                {formatDate(trip.startDate, 'MMM dd')} – {formatDate(trip.endDate, 'MMM dd, yyyy')}
              </p>
            </div>
          </div>
          <div className="card p-5 flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-text-secondary">Travellers</p>
              <p className="font-heading font-bold text-sm text-navy">
                {trip.travellerCount} ({trip.travelType})
              </p>
            </div>
          </div>
          <div className="card p-5 flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-text-secondary">Budget</p>
              <p className="font-heading font-bold text-sm text-navy">
                {format(totalSpent, trip.currency)} / {format(trip.totalBudget, trip.currency)}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left: Itinerary overview + Notes */}
          <div className="lg:col-span-2 space-y-6">
            <div className="card p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-heading font-bold text-xl text-navy">Itinerary Overview</h2>
                <Link
                  to={`/trips/${trip.id}/itinerary`}
                  className="text-xs font-semibold text-blue-primary hover:underline"
                >
                  Open Builder →
                </Link>
              </div>
              <div className="space-y-3">
                {(trip.itineraryDays || []).map(day => (
                  <div
                    key={day.id}
                    onClick={() => navigate(`/trips/${trip.id}/itinerary`)}
                    className="p-4 rounded-xl bg-offwhite hover:bg-sky/30 border border-gray-100 cursor-pointer transition-colors flex items-center justify-between"
                  >
                    <div>
                      <p className="text-xs font-semibold text-blue-primary">
                        DAY {String(day.dayNumber).padStart(2, '0')} • {formatDate(day.date, 'EEE, MMM dd')}
                      </p>
                      <h3 className="font-heading font-bold text-sm text-navy mt-0.5">{day.title}</h3>
                    </div>
                    <span className="text-xs font-body text-text-secondary bg-white px-3 py-1 rounded-full border border-gray-100">
                      {day.activities?.length || 0} activities
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Travel Notes */}
            <div className="card p-6">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-heading font-bold text-lg text-navy flex items-center gap-2">
                  <StickyNote className="w-5 h-5 text-accent" /> Travel Notes
                </h2>
                <Button size="sm" variant="secondary" loading={savingNotes} onClick={handleSaveNotes}>
                  Save Notes
                </Button>
              </div>
              <textarea
                rows={4}
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Flight numbers, hotel confirmation codes, packing reminders..."
                className="input-field resize-none"
              />
            </div>
          </div>

          {/* Right: Expense Chart + Map */}
          <div className="space-y-6">
            <div className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-heading font-bold text-lg text-navy">Expense Summary</h3>
                <Link to="/budget" className="text-xs font-semibold text-blue-primary hover:underline">
                  Manage Budget →
                </Link>
              </div>
              {chartData.length > 0 ? (
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={chartData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={75} paddingAngle={3}>
                        {chartData.map(entry => (
                          <Cell key={entry.name} fill={expenseColors[entry.name] || '#356AE6'} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val: number) => format(val, trip.currency)} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-sm font-body text-text-secondary py-8 text-center">
                  No expenses logged yet.
                </p>
              )}
              <Button
                variant="secondary"
                fullWidth
                className="mt-4"
                onClick={() => navigate('/budget')}
              >
                Open Budget Planner
              </Button>
            </div>

            <div className="card overflow-hidden">
              <div className="p-4 border-b border-gray-100">
                <h3 className="font-heading font-bold text-base text-navy">Destination Map</h3>
              </div>
              {trip.destination && (
                hasMapsKey ? (
                  <iframe
                    title={`${trip.destination.name} map`}
                    className="w-full h-52 border-0"
                    src={`https://www.google.com/maps/embed/v1/place?key=${mapsKey}&q=${trip.destination.latitude},${trip.destination.longitude}`}
                  />
                ) : (
                  <iframe
                    title={`${trip.destination.name} map`}
                    className="w-full h-52 border-0"
                    src={`https://www.openstreetmap.org/export/embed.html?bbox=${trip.destination.longitude - 0.12},${trip.destination.latitude - 0.08},${trip.destination.longitude + 0.12},${trip.destination.latitude + 0.08}&layer=mapnik&marker=${trip.destination.latitude},${trip.destination.longitude}`}
                  />
                )
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      <Modal isOpen={editOpen} onClose={() => setEditOpen(false)} title="Edit Trip Details" size="sm">
        <form onSubmit={handleUpdateTrip} className="space-y-4">
          <Input label="Trip Name" value={editName} onChange={e => setEditName(e.target.value)} required />
          <Input
            label={`Total Budget (${trip.currency})`}
            type="number"
            value={editBudget}
            onChange={e => setEditBudget(Number(e.target.value))}
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button type="submit">Save Changes</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
