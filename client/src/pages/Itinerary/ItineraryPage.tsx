import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Reorder } from 'motion/react';
import {
  Plus, Calendar, ArrowLeft, MapPin, Navigation,
  Edit2, Check, Wallet, Sparkles, Star, Clock, Wand2, ExternalLink, Search, CheckCircle2,
} from 'lucide-react';
import { tripAPI, itineraryAPI, destinationAPI } from '../../services/api';
import { Trip, ItineraryDay, ItineraryActivity, RecommendedPlace } from '../../types';
import ActivityCard from '../../components/cards/ActivityCard';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import PlaceDetailModal from '../../components/common/PlaceDetailModal';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import { useCurrency } from '../../hooks/useCurrency';
import { cn, formatDate } from '../../utils';

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function ItineraryPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { convert, format } = useCurrency();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [days, setDays] = useState<ItineraryDay[]>([]);
  const [selectedDayId, setSelectedDayId] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const [editingTitle, setEditingTitle] = useState(false);
  const [dayTitleDraft, setDayTitleDraft] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<ItineraryActivity | null>(null);
  const [saving, setSaving] = useState(false);
  const [recommendations, setRecommendations] = useState<RecommendedPlace[]>([]);
  const [recsLoading, setRecsLoading] = useState(false);
  const [addingRecId, setAddingRecId] = useState<string | null>(null);
  const [autoPlanning, setAutoPlanning] = useState(false);
  const [recFilter, setRecFilter] = useState<'ALL' | 'attraction' | 'dining' | 'experience'>('ALL');
  const [recSearch, setRecSearch] = useState('');
  const [activePlace, setActivePlace] = useState<RecommendedPlace | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [actForm, setActForm] = useState({
    title: '',
    activityType: 'ACTIVITY',
    startTime: '09:00',
    endTime: '11:00',
    estimatedCost: 0,
    description: '',
    notes: '',
    attractionId: '',
  });

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [tripRes, itinRes] = await Promise.all([
        tripAPI.getById(id),
        tripAPI.getItinerary(id),
      ]);
      const tripData = tripRes.data.data as Trip;
      const daysData = itinRes.data.data as ItineraryDay[];
      setTrip(tripData);
      setDays(daysData);
      if (daysData.length > 0 && !selectedDayId) {
        setSelectedDayId(daysData[0].id);
        setDayTitleDraft(daysData[0].title);
      }
      if (tripData?.destinationId) {
        setRecsLoading(true);
        destinationAPI
          .getRecommendations(tripData.destinationId)
          .then(r => setRecommendations(r.data.data || []))
          .catch(() => setRecommendations([]))
          .finally(() => setRecsLoading(false));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const currentDay = days.find(d => d.id === selectedDayId) || days[0];

  useEffect(() => {
    if (currentDay) setDayTitleDraft(currentDay.title);
  }, [currentDay?.id]);

  const openAddModal = () => {
    setEditingActivity(null);
    setActForm({
      title: '',
      activityType: 'ACTIVITY',
      startTime: '09:00',
      endTime: '11:00',
      estimatedCost: 0,
      description: '',
      notes: '',
      attractionId: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (act: ItineraryActivity) => {
    setEditingActivity(act);
    setActForm({
      title: act.title,
      activityType: act.activityType || 'ACTIVITY',
      startTime: act.startTime || '09:00',
      endTime: act.endTime || '11:00',
      estimatedCost: act.estimatedCost || 0,
      description: act.description || '',
      notes: act.notes || '',
      attractionId: act.attractionId || '',
    });
    setModalOpen(true);
  };

  const handleSaveActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentDay) return;
    setSaving(true);
    try {
      const payload = {
        ...actForm,
        estimatedCost: Number(actForm.estimatedCost) || 0,
        attractionId: actForm.attractionId || undefined,
      };
      if (editingActivity) {
        await itineraryAPI.updateActivity(editingActivity.id, payload);
      } else {
        await itineraryAPI.addActivity(currentDay.id, {
          ...payload,
          orderIndex: currentDay.activities.length,
        });
      }
      setModalOpen(false);
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteActivity = async (activityId: string) => {
    await itineraryAPI.deleteActivity(activityId);
    await loadData();
  };

  const persistOrder = async (newActivities: ItineraryActivity[]) => {
    if (!currentDay) return;
    setDays(prev =>
      prev.map(d => (d.id === currentDay.id ? { ...d, activities: newActivities } : d))
    );
    await itineraryAPI.reorderActivities(
      newActivities.map((a, idx) => ({ id: a.id, orderIndex: idx }))
    );
  };

  const moveActivity = async (index: number, dir: -1 | 1) => {
    if (!currentDay) return;
    const list = [...currentDay.activities];
    const target = index + dir;
    if (target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    await persistOrder(list);
  };

  const saveDayTitle = async () => {
    if (!currentDay || !dayTitleDraft.trim()) {
      setEditingTitle(false);
      return;
    }
    await itineraryAPI.updateDay(currentDay.id, { title: dayTitleDraft.trim() });
    setDays(prev =>
      prev.map(d => (d.id === currentDay.id ? { ...d, title: dayTitleDraft.trim() } : d))
    );
    setEditingTitle(false);
  };

  const handleAddDay = async () => {
    if (!id) return;
    const res = await tripAPI.addDay(id);
    const created = res.data.data as ItineraryDay;
    setDays(prev => [...prev, created]);
    setSelectedDayId(created.id);
  };

  const TIME_SLOTS = [
    { start: '09:00', end: '11:00' },
    { start: '11:30', end: '13:30' },
    { start: '14:30', end: '16:30' },
    { start: '17:00', end: '19:00' },
    { start: '19:30', end: '21:00' },
  ];

  const handleAddRecommendedPlace = async (rec: RecommendedPlace) => {
    if (!currentDay || !trip) return;
    setAddingRecId(rec.id);
    try {
      const slot = TIME_SLOTS[dayActivities.length % TIME_SLOTS.length];
      await itineraryAPI.addActivity(currentDay.id, {
        title: rec.name,
        description: rec.description,
        activityType: rec.category === 'Food & Culture' ? 'FOOD' : 'ATTRACTION',
        startTime: slot.start,
        endTime: slot.end,
        estimatedCost: Math.round(convert(rec.estimatedCost, 'USD', trip.currency)),
        attractionId: rec.source === 'db' ? rec.id : undefined,
        notes: `${rec.category} • Recommended (${rec.duration})`,
        orderIndex: dayActivities.length,
      });
      await loadData();
    } finally {
      setAddingRecId(null);
    }
  };

  const handleAutoPlanDay = async () => {
    if (!currentDay || !trip || recommendations.length === 0) return;
    setAutoPlanning(true);
    try {
      const existingTitles = new Set(
        days.flatMap(d => d.activities.map(a => a.title.toLowerCase()))
      );
      const candidates = recommendations
        .filter(r => !existingTitles.has(r.name.toLowerCase()))
        .slice(0, 3);
      const picks = candidates.length > 0 ? candidates : recommendations.slice(0, 3);

      let idx = dayActivities.length;
      for (const rec of picks) {
        const slot = TIME_SLOTS[idx % TIME_SLOTS.length];
        await itineraryAPI.addActivity(currentDay.id, {
          title: rec.name,
          description: rec.description,
          activityType: rec.category === 'Food & Culture' ? 'FOOD' : 'ATTRACTION',
          startTime: slot.start,
          endTime: slot.end,
          estimatedCost: Math.round(convert(rec.estimatedCost, 'USD', trip.currency)),
          attractionId: rec.source === 'db' ? rec.id : undefined,
          notes: `Auto-planned • ${rec.category} (${rec.duration})`,
          orderIndex: idx,
        });
        idx++;
      }
      await loadData();
    } finally {
      setAutoPlanning(false);
    }
  };

  const handleAutoPlanAllDays = async () => {
    if (!trip || days.length === 0 || recommendations.length === 0) return;
    setAutoPlanning(true);
    try {
      const usedTitles = new Set(
        days.flatMap(d => d.activities.map(a => a.title.toLowerCase()))
      );
      const pool = recommendations.filter(r => !usedTitles.has(r.name.toLowerCase()));
      let cursor = 0;

      for (const day of days) {
        // Fill empty or light days up to 3 stops per day
        const needed = Math.max(0, 3 - day.activities.length);
        for (let i = 0; i < needed && cursor < pool.length; i++) {
          const rec = pool[cursor++];
          const slot = TIME_SLOTS[(day.activities.length + i) % TIME_SLOTS.length];
          await itineraryAPI.addActivity(day.id, {
            title: rec.name,
            description: rec.description,
            activityType: rec.category === 'Food & Culture' ? 'FOOD' : 'ATTRACTION',
            startTime: slot.start,
            endTime: slot.end,
            estimatedCost: Math.round(convert(rec.estimatedCost, 'USD', trip.currency)),
            attractionId: rec.source === 'db' ? rec.id : undefined,
            notes: `Auto-planned • ${rec.category} (${rec.duration})`,
            orderIndex: day.activities.length + i,
          });
        }
      }
      await loadData();
    } finally {
      setAutoPlanning(false);
    }
  };

  const handleConfirmItinerary = async () => {
    if (!trip) return;
    setConfirming(true);
    try {
      if (editingTitle && currentDay && dayTitleDraft.trim()) {
        await saveDayTitle();
      }
      if (trip.status === 'DRAFT') {
        await tripAPI.update(trip.id, { status: 'UPCOMING' });
        setTrip(prev => (prev ? { ...prev, status: 'UPCOMING' } : prev));
      }
      setConfirmModalOpen(true);
    } finally {
      setConfirming(false);
    }
  };

  if (loading || !trip) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  const dayActivities = currentDay?.activities || [];
  const dayTotalCost = dayActivities.reduce((sum, a) => sum + (a.estimatedCost || 0), 0);

  // Estimate route distance across attractions that have coordinates
  const geoPoints = dayActivities
    .filter(a => a.attraction)
    .map(a => ({ lat: a.attraction!.latitude, lon: a.attraction!.longitude }));
  let routeKm = 0;
  for (let i = 1; i < geoPoints.length; i++) {
    routeKm += haversineKm(
      geoPoints[i - 1].lat,
      geoPoints[i - 1].lon,
      geoPoints[i].lat,
      geoPoints[i].lon
    );
  }

  const mapsKey = import.meta.env.VITE_GOOGLE_MAPS_KEY;
  const hasMapsKey = mapsKey && mapsKey !== 'your-google-maps-key';

  return (
    <div className="page-container py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <Link
            to={`/trips/${trip.id}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-primary hover:underline mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to {trip.name}
          </Link>
          <h1 className="font-heading font-bold text-2xl sm:text-3xl text-navy">
            {trip.name} — Itinerary Builder
          </h1>
          <p className="text-xs font-body text-text-secondary mt-1 flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-blue-primary" />
            {formatDate(trip.startDate)} – {formatDate(trip.endDate)} • {trip.destination?.name}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {recommendations.length > 0 && (
            <>
              <Button
                variant="secondary"
                loading={autoPlanning}
                onClick={handleAutoPlanDay}
                leftIcon={<Wand2 className="w-4 h-4 text-blue-primary" />}
              >
                Auto-Plan Day {currentDay?.dayNumber}
              </Button>
              {days.length > 1 && (
                <Button
                  variant="secondary"
                  loading={autoPlanning}
                  onClick={handleAutoPlanAllDays}
                  leftIcon={<Sparkles className="w-4 h-4 text-accent" />}
                >
                  Auto-Plan All {days.length} Days
                </Button>
              )}
            </>
          )}
          <Button onClick={openAddModal} variant="secondary" leftIcon={<Plus className="w-4 h-4" />}>
            Add Activity
          </Button>
          <Button
            onClick={handleConfirmItinerary}
            loading={confirming}
            leftIcon={<CheckCircle2 className="w-4 h-4" />}
            className="bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            Confirm Itinerary
          </Button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Day Selector + Day Schedule */}
        <div className="lg:col-span-7 space-y-6">
          {/* Day Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            {days.map(day => (
              <button
                key={day.id}
                type="button"
                onClick={() => setSelectedDayId(day.id)}
                className={cn(
                  'px-4 py-2.5 rounded-xl text-left flex-shrink-0 border transition-all',
                  currentDay?.id === day.id
                    ? 'bg-navy text-white border-navy shadow-sm'
                    : 'bg-white text-text-secondary border-gray-200 hover:border-blue-primary/50'
                )}
              >
                <span className="text-[10px] uppercase tracking-wider opacity-75 block">
                  Day {String(day.dayNumber).padStart(2, '0')}
                </span>
                <span className="font-heading font-semibold text-xs">
                  {formatDate(day.date, 'MMM dd')}
                </span>
              </button>
            ))}
            <button
              type="button"
              onClick={handleAddDay}
              className="px-3.5 py-3 rounded-xl border border-dashed border-gray-300 text-xs font-semibold text-text-secondary hover:border-blue-primary hover:text-blue-primary flex items-center gap-1 flex-shrink-0"
            >
              <Plus className="w-3.5 h-3.5" /> Add Day
            </button>
          </div>

          {/* Active Day Panel */}
          {currentDay && (
            <div className="card p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-gray-100">
                {editingTitle ? (
                  <div className="flex items-center gap-2 flex-1">
                    <input
                      autoFocus
                      value={dayTitleDraft}
                      onChange={e => setDayTitleDraft(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && saveDayTitle()}
                      className="input-field py-1.5 text-sm"
                    />
                    <button
                      type="button"
                      onClick={saveDayTitle}
                      className="p-2 rounded-lg bg-blue-primary text-white"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <h2 className="font-heading font-bold text-lg text-navy">
                      DAY {String(currentDay.dayNumber).padStart(2, '0')} – {currentDay.title}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setEditingTitle(true)}
                      className="p-1.5 rounded-lg text-text-secondary hover:bg-gray-100"
                      title="Edit day title"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
                <span className="text-xs font-semibold text-blue-primary bg-blue-50 px-3 py-1 rounded-full">
                  {dayActivities.length} {dayActivities.length === 1 ? 'item' : 'items'}
                </span>
              </div>

              {dayActivities.length === 0 ? (
                <EmptyState
                  icon={<Sparkles className="w-7 h-7" />}
                  title="No activities planned for this day"
                  description="Add sightseeing spots, restaurants, or hotel check-ins to structure your day."
                  actionLabel="Add First Activity"
                  onAction={openAddModal}
                />
              ) : (
                <Reorder.Group
                  axis="y"
                  values={dayActivities}
                  onReorder={persistOrder}
                  className="space-y-3"
                >
                  {dayActivities.map((act, idx) => (
                    <Reorder.Item key={act.id} value={act}>
                      <ActivityCard
                        activity={act}
                        currency={trip.currency}
                        onEdit={openEditModal}
                        onDelete={handleDeleteActivity}
                        onMoveUp={() => moveActivity(idx, -1)}
                        onMoveDown={() => moveActivity(idx, 1)}
                        isFirst={idx === 0}
                        isLast={idx === dayActivities.length - 1}
                      />
                    </Reorder.Item>
                  ))}
                </Reorder.Group>
              )}

              {/* Day Footer Stats */}
              <div className="pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-4 text-xs font-body text-text-secondary">
                <span className="flex items-center gap-1.5">
                  <Wallet className="w-4 h-4 text-accent" />
                  Estimated day cost:{' '}
                  <strong className="text-navy">{format(dayTotalCost, trip.currency)}</strong>
                </span>
                <span className="flex items-center gap-1.5">
                  <Navigation className="w-4 h-4 text-blue-primary" />
                  Estimated route distance:{' '}
                  <strong className="text-navy">{routeKm > 0 ? `${routeKm.toFixed(1)} km` : 'Local'}</strong>
                </span>
              </div>
            </div>
          )}

          {/* Bottom Confirm & Finalize Card */}
          <div className="card p-5 bg-gradient-to-r from-navy to-[#1e3a6e] text-white border-none flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-heading font-bold text-base flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                Finished planning your {days.length}-day itinerary?
              </h3>
              <p className="text-xs text-white/75 mt-1">
                {days.reduce((s, d) => s + d.activities.length, 0)} activities planned across {days.length} days • Total est.{' '}
                {format(
                  days.reduce((s, d) => s + d.activities.reduce((aSum, a) => aSum + (a.estimatedCost || 0), 0), 0),
                  trip.currency
                )}
              </p>
            </div>
            <Button
              onClick={handleConfirmItinerary}
              loading={confirming}
              leftIcon={<CheckCircle2 className="w-4 h-4" />}
              className="bg-emerald-500 hover:bg-emerald-600 text-white whitespace-nowrap shadow-lg"
            >
              Confirm &amp; Save Trip
            </Button>
          </div>
        </div>

        {/* Right: Interactive Map & Attraction Quick-Add */}
        <div className="lg:col-span-5 space-y-6">
          <div className="card overflow-hidden sticky top-24">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-blue-primary" />
                <h3 className="font-heading font-bold text-sm text-navy">
                  {trip.destination?.name} Route Map
                </h3>
              </div>
              <span className="text-xs text-text-secondary">
                {dayActivities.length} stops
              </span>
            </div>

            {trip.destination && (
              hasMapsKey ? (
                <iframe
                  title="Itinerary map"
                  className="w-full h-72 border-0"
                  src={`https://www.google.com/maps/embed/v1/place?key=${mapsKey}&q=${trip.destination.latitude},${trip.destination.longitude}`}
                />
              ) : (
                <iframe
                  title="Itinerary map"
                  className="w-full h-72 border-0"
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${trip.destination.longitude - 0.14},${trip.destination.latitude - 0.09},${trip.destination.longitude + 0.14},${trip.destination.latitude + 0.09}&layer=mapnik&marker=${trip.destination.latitude},${trip.destination.longitude}`}
                />
              )
            )}

            <div className="p-4 border-t border-gray-100 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-heading font-semibold text-xs uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-accent" />
                  Recommended in {trip.destination?.name}
                </h4>
                <span className="text-[11px] font-semibold text-blue-primary">
                  {recommendations.length} places
                </span>
              </div>

              {recommendations.length > 0 && (
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={recSearch}
                      onChange={e => setRecSearch(e.target.value)}
                      placeholder="Filter places, food, parks..."
                      className="input-field pl-8 py-1.5 text-xs"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {[
                      { id: 'ALL' as const, label: 'All' },
                      { id: 'attraction' as const, label: 'Attractions' },
                      { id: 'dining' as const, label: 'Dining' },
                      { id: 'experience' as const, label: 'Parks & Markets' },
                    ].map(tab => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setRecFilter(tab.id)}
                        className={cn(
                          'px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap transition-all',
                          recFilter === tab.id
                            ? 'bg-navy text-white'
                            : 'bg-offwhite text-text-secondary hover:bg-gray-200/70'
                        )}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {recsLoading ? (
                <div className="py-8 flex justify-center">
                  <Spinner size="sm" />
                </div>
              ) : recommendations.length === 0 ? (
                <p className="text-xs text-text-secondary py-4 text-center">
                  No recommendations found for this location yet. Use &ldquo;Add Activity&rdquo; to add custom spots.
                </p>
              ) : (
                <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                  {recommendations
                    .filter(r => (recFilter === 'ALL' ? true : r.section === recFilter))
                    .filter(r =>
                      `${r.name} ${r.category} ${r.description}`
                        .toLowerCase()
                        .includes(recSearch.toLowerCase())
                    )
                    .map(rec => {
                      const alreadyInDay = dayActivities.some(
                        a => a.title.toLowerCase() === rec.name.toLowerCase()
                      );
                      const alreadyInTrip = days.some(d =>
                        d.activities.some(a => a.title.toLowerCase() === rec.name.toLowerCase())
                      );
                      return (
                        <div
                          key={rec.id}
                          onClick={() => setActivePlace(rec)}
                          className="group flex gap-3 p-2.5 rounded-xl bg-offwhite hover:bg-sky/35 border border-transparent hover:border-blue-primary/20 transition-all cursor-pointer"
                        >
                          <img
                            src={rec.photoUrl}
                            alt={rec.name}
                            onError={e => {
                              (e.currentTarget as HTMLImageElement).src =
                                'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=400&q=80';
                            }}
                            className="w-20 h-20 rounded-xl object-cover flex-shrink-0 bg-gray-200"
                          />
                          <div className="flex-1 min-w-0 flex flex-col justify-between">
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <p className="font-heading font-bold text-xs text-navy line-clamp-1 group-hover:text-blue-primary transition-colors">
                                  {rec.name}
                                </p>
                                <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-amber-600 flex-shrink-0">
                                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                  {rec.rating}
                                  {rec.ratingCount ? (
                                    <span className="text-[10px] text-text-secondary font-normal">
                                      ({rec.ratingCount > 999 ? `${(rec.ratingCount / 1000).toFixed(1)}k` : rec.ratingCount})
                                    </span>
                                  ) : null}
                                </span>
                              </div>
                              <p className="text-[11px] text-text-secondary line-clamp-2 mt-0.5">
                                {rec.description}
                              </p>
                            </div>

                            <div className="flex items-center justify-between gap-2 mt-2">
                              <div className="text-[10px] font-medium text-text-secondary flex items-center gap-2 truncate">
                                <span className="px-2 py-0.5 rounded-full bg-white text-navy font-semibold">
                                  {rec.category}
                                </span>
                                <a
                                  href={
                                    rec.googleReviewsUri ||
                                    rec.googleMapsUri ||
                                    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${rec.name}, ${trip.destination?.name || ''}`)}`
                                  }
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={e => e.stopPropagation()}
                                  className="inline-flex items-center gap-0.5 text-blue-primary hover:underline font-semibold"
                                >
                                  Reviews <ExternalLink className="w-2.5 h-2.5" />
                                </a>
                              </div>

                              <button
                                type="button"
                                disabled={addingRecId === rec.id || alreadyInDay}
                                onClick={e => {
                                  e.stopPropagation();
                                  handleAddRecommendedPlace(rec);
                                }}
                                className={cn(
                                  'px-2.5 py-1 rounded-full text-[11px] font-semibold flex-shrink-0 transition-all',
                                  alreadyInDay
                                    ? 'bg-emerald-100 text-emerald-700 cursor-default'
                                    : alreadyInTrip
                                      ? 'bg-white border border-gray-200 text-text-secondary hover:border-blue-primary hover:text-blue-primary'
                                      : 'bg-blue-primary text-white hover:bg-blue-600 shadow-sm'
                                )}
                              >
                                {addingRecId === rec.id
                                  ? 'Adding...'
                                  : alreadyInDay
                                    ? '✓ Added'
                                    : `+ Day ${currentDay?.dayNumber}`}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Add / Edit Activity Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingActivity ? 'Edit Activity' : 'Add Activity'}
        size="md"
      >
        <form onSubmit={handleSaveActivity} className="space-y-4">
          <Input
            label="Activity Title"
            required
            placeholder="e.g., Visit Charminar"
            value={actForm.title}
            onChange={e => setActForm({ ...actForm, title: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Category"
              value={actForm.activityType}
              onChange={val => setActForm({ ...actForm, activityType: val })}
              options={[
                { value: 'ATTRACTION', label: 'Attraction' },
                { value: 'FOOD', label: 'Food & Dining' },
                { value: 'ACCOMMODATION', label: 'Accommodation' },
                { value: 'SHOPPING', label: 'Shopping' },
                { value: 'ACTIVITY', label: 'General Activity' },
              ]}
            />
            <Input
              label={`Estimated Cost (${trip.currency})`}
              type="number"
              min={0}
              value={actForm.estimatedCost}
              onChange={e => setActForm({ ...actForm, estimatedCost: Number(e.target.value) })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Start Time"
              type="time"
              value={actForm.startTime}
              onChange={e => setActForm({ ...actForm, startTime: e.target.value })}
            />
            <Input
              label="End Time"
              type="time"
              value={actForm.endTime}
              onChange={e => setActForm({ ...actForm, endTime: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea
              rows={2}
              value={actForm.description}
              onChange={e => setActForm({ ...actForm, description: e.target.value })}
              className="input-field resize-none"
              placeholder="What to expect..."
            />
          </div>
          <Input
            label="Personal Notes"
            placeholder="Ticket booking ref, dress code..."
            value={actForm.notes}
            onChange={e => setActForm({ ...actForm, notes: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>
              {editingActivity ? 'Save Changes' : 'Add to Day'}
            </Button>
          </div>
        </form>
      </Modal>

      <PlaceDetailModal
        place={activePlace}
        destinationName={trip.destination?.name}
        currency={trip.currency}
        onClose={() => setActivePlace(null)}
        onAddToDay={handleAddRecommendedPlace}
        alreadyAdded={
          !!activePlace &&
          dayActivities.some(a => a.title.toLowerCase() === activePlace.name.toLowerCase())
        }
        dayNumber={currentDay?.dayNumber}
      />

      {/* Confirm & Save Summary Modal */}
      <Modal
        isOpen={confirmModalOpen}
        onClose={() => setConfirmModalOpen(false)}
        title="Itinerary Confirmed & Saved!"
        size="md"
      >
        <div className="space-y-5 text-center py-2">
          <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div>
            <h3 className="font-heading font-bold text-lg text-navy">{trip.name}</h3>
            <p className="text-xs font-body text-text-secondary mt-1">
              Your itinerary for {trip.destination?.name} is saved and ready for your journey.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 p-4 rounded-2xl bg-offwhite text-center">
            <div>
              <p className="text-[11px] text-text-secondary">Days</p>
              <p className="font-heading font-bold text-base text-navy">{days.length}</p>
            </div>
            <div>
              <p className="text-[11px] text-text-secondary">Stops Planned</p>
              <p className="font-heading font-bold text-base text-navy">
                {days.reduce((s, d) => s + d.activities.length, 0)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-text-secondary">Est. Cost</p>
              <p className="font-heading font-bold text-base text-blue-primary">
                {format(
                  days.reduce((s, d) => s + d.activities.reduce((aSum, a) => aSum + (a.estimatedCost || 0), 0), 0),
                  trip.currency
                )}
              </p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row justify-center gap-2.5 pt-2">
            <Button variant="secondary" onClick={() => setConfirmModalOpen(false)}>
              Keep Editing
            </Button>
            <Button onClick={() => navigate(`/trips/${trip.id}`)}>
              View Trip Overview →
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
