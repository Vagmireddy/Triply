import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Check, ChevronLeft, ChevronRight, MapPin, Users,
  Sparkles, Wallet, ClipboardCheck, Plane, Train, Bus, Car, Globe, Plus,
} from 'lucide-react';
import { useAppDispatch } from '../../hooks/redux';
import { createTrip } from '../../store/slices/tripSlice';
import { destinationAPI } from '../../services/api';
import { Destination, TravelType, Accommodation, GlobalDestinationCandidate } from '../../types';
import PageHeader from '../../components/common/PageHeader';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';
import { useCurrency } from '../../hooks/useCurrency';
import { CURRENCIES, cn, formatCurrency } from '../../utils';

const STEPS = [
  { id: 1, title: 'Basic Details', icon: MapPin },
  { id: 2, title: 'Travellers', icon: Users },
  { id: 3, title: 'Preferences', icon: Sparkles },
  { id: 4, title: 'Budget', icon: Wallet },
  { id: 5, title: 'Review & Create', icon: ClipboardCheck },
];

const TRAVEL_TYPES: { value: TravelType; label: string; desc: string }[] = [
  { value: 'SOLO', label: 'Solo', desc: 'Independent discovery' },
  { value: 'COUPLE', label: 'Couple', desc: 'Getaway for two' },
  { value: 'FAMILY', label: 'Family', desc: 'Kid-friendly pacing' },
  { value: 'FRIENDS', label: 'Friends', desc: 'Shared adventures' },
  { value: 'GROUP', label: 'Group', desc: 'Organised group tour' },
];

const TRAVEL_STYLES = ['Adventure', 'Relaxation', 'Culture', 'Food', 'Luxury', 'Budget', 'Nature'];
const TRANSPORT_MODES = [
  { label: 'Flight', icon: Plane },
  { label: 'Train', icon: Train },
  { label: 'Bus', icon: Bus },
  { label: 'Car', icon: Car },
  { label: 'Other', icon: MapPin },
];

export default function PlanTripPage() {
  const [searchParams] = useSearchParams();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { currency: preferredCurrency, convert, format } = useCurrency();

  const [step, setStep] = useState(1);
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [destQuery, setDestQuery] = useState('');
  const [globalCandidates, setGlobalCandidates] = useState<GlobalDestinationCandidate[]>([]);
  const [searchingGlobal, setSearchingGlobal] = useState(false);
  const [importingId, setImportingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '',
    destinationId: searchParams.get('destination') || '',
    startLocation: '',
    startDate: '',
    endDate: '',
    adults: 2,
    children: 0,
    travelType: 'COUPLE' as TravelType,
    travelStyle: ['Culture', 'Food'] as string[],
    transportation: ['Flight'] as string[],
    accommodation: 'MID_RANGE' as Accommodation,
    totalBudget: Math.round(convert(1500, 'USD', preferredCurrency)),
    currency: preferredCurrency || 'USD',
  });

  useEffect(() => {
    setForm(prev => {
      if (prev.currency === preferredCurrency) return prev;
      return {
        ...prev,
        totalBudget: Math.round(convert(prev.totalBudget, prev.currency, preferredCurrency)),
        currency: preferredCurrency,
      };
    });
  }, [preferredCurrency, convert]);

  useEffect(() => {
    destinationAPI
      .getAll({ limit: 50 })
      .then(res => setDestinations(res.data.data || []))
      .catch(() => {});
  }, []);

  const handleGlobalSearch = async () => {
    if (destQuery.trim().length < 2) return;
    setSearchingGlobal(true);
    try {
      const res = await destinationAPI.searchGlobal(destQuery.trim());
      setGlobalCandidates(res.data.data?.global || []);
    } catch {
      setGlobalCandidates([]);
    } finally {
      setSearchingGlobal(false);
    }
  };

  const handleImportGlobal = async (candidate: GlobalDestinationCandidate) => {
    setImportingId(candidate.externalId);
    try {
      const res = await destinationAPI.resolve(candidate as unknown as Record<string, unknown>);
      const created = res.data.data as Destination;
      if (created?.id) {
        setDestinations(prev => (prev.some(d => d.id === created.id) ? prev : [created, ...prev]));
        setForm(prev => ({ ...prev, destinationId: created.id }));
        setGlobalCandidates([]);
      }
    } finally {
      setImportingId(null);
    }
  };

  const selectedDestination = destinations.find(d => d.id === form.destinationId);

  const toggleArrayField = (field: 'travelStyle' | 'transportation', val: string) => {
    setForm(prev => {
      const exists = prev[field].includes(val);
      return {
        ...prev,
        [field]: exists ? prev[field].filter(v => v !== val) : [...prev[field], val],
      };
    });
  };

  const canProceed = () => {
    if (step === 1) {
      return (
        form.name.trim().length >= 2 &&
        form.destinationId &&
        form.startLocation.trim().length >= 2 &&
        form.startDate &&
        form.endDate &&
        new Date(form.endDate) >= new Date(form.startDate)
      );
    }
    if (step === 4) return form.totalBudget > 0;
    return true;
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);
    const payload = {
      name: form.name.trim(),
      destinationId: form.destinationId,
      startLocation: form.startLocation.trim(),
      startDate: form.startDate,
      endDate: form.endDate,
      travellerCount: form.adults + form.children,
      travelType: form.travelType,
      travelStyle: form.travelStyle,
      transportation: form.transportation,
      accommodation: form.accommodation,
      totalBudget: Number(form.totalBudget),
      currency: form.currency,
    };
    const result = await dispatch(createTrip(payload));
    setSubmitting(false);
    if (createTrip.fulfilled.match(result)) {
      navigate(`/trips/${result.payload.id}/itinerary`);
    } else {
      setError((result.payload as string) || 'Failed to create trip. Please verify your inputs.');
    }
  };

  const filteredDestinations = destinations.filter(d =>
    `${d.name} ${d.country}`.toLowerCase().includes(destQuery.toLowerCase())
  );

  return (
    <div className="page-container py-10 max-w-4xl">
      <PageHeader
        title="Plan a New Trip"
        subtitle="Answer a few quick questions and TRIPLY will generate your itinerary workspace."
        breadcrumbs={[{ label: 'My Trips', to: '/my-trips' }, { label: 'Plan a Trip' }]}
      />

      {/* Stepper */}
      <div className="card p-4 mb-8">
        <div className="flex items-center justify-between overflow-x-auto gap-2">
          {STEPS.map((s, idx) => {
            const active = s.id === step;
            const done = s.id < step;
            return (
              <div key={s.id} className="flex items-center gap-2 flex-1 min-w-fit">
                <button
                  type="button"
                  onClick={() => s.id < step && setStep(s.id)}
                  className={cn(
                    'flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-body font-semibold transition-all',
                    active && 'bg-blue-primary text-white shadow-sm',
                    done && 'bg-emerald-50 text-emerald-700',
                    !active && !done && 'text-text-secondary'
                  )}
                >
                  <span className="w-5 h-5 rounded-full flex items-center justify-center bg-black/10 text-[11px]">
                    {done ? <Check className="w-3 h-3" /> : s.id}
                  </span>
                  <span className="hidden sm:inline">{s.title}</span>
                </button>
                {idx < STEPS.length - 1 && <div className="hidden md:block flex-1 h-px bg-gray-200" />}
              </div>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-600 font-body">
          {error}
        </div>
      )}

      <div className="card p-6 sm:p-8">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              className="space-y-6"
            >
              <h2 className="font-heading font-bold text-xl text-navy">Step 1: Basic Details</h2>
              <Input
                label="Trip Name"
                required
                placeholder="e.g., Summer in Santorini"
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
              />

              <div>
                <label className="label">Destination *</label>
                <div className="flex gap-2 mb-3">
                  <div className="flex-1">
                    <Input
                      placeholder="Search any city or country worldwide (e.g. Hyderabad, New York, Paris)..."
                      value={destQuery}
                      onChange={e => setDestQuery(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleGlobalSearch();
                        }
                      }}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    loading={searchingGlobal}
                    onClick={handleGlobalSearch}
                    leftIcon={<Globe className="w-4 h-4" />}
                    className="whitespace-nowrap"
                  >
                    Search World
                  </Button>
                </div>

                {globalCandidates.length > 0 && (
                  <div className="mb-3 p-3 rounded-xl bg-blue-50/70 border border-blue-200/80 space-y-2">
                    <p className="text-[11px] font-semibold text-blue-primary uppercase tracking-wider flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5" /> Worldwide Matches — click to select &amp; load attractions
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {globalCandidates.map(cand => (
                        <button
                          key={cand.externalId}
                          type="button"
                          disabled={importingId === cand.externalId}
                          onClick={() => handleImportGlobal(cand)}
                          className="p-2 rounded-xl bg-white border border-blue-200 hover:border-blue-primary text-left transition-all flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img src={cand.imageUrl} alt={cand.name} className="w-10 h-10 rounded-lg object-cover flex-shrink-0" />
                            <div className="min-w-0">
                              <p className="font-heading font-semibold text-xs text-navy truncate">{cand.name}</p>
                              <p className="text-[11px] text-text-secondary truncate">{cand.country}</p>
                            </div>
                          </div>
                          <span className="text-[11px] font-semibold text-blue-primary flex items-center gap-0.5 flex-shrink-0">
                            {importingId === cand.externalId ? 'Adding...' : <><Plus className="w-3 h-3" /> Select</>}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-56 overflow-y-auto p-1">
                  {filteredDestinations.map(d => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setForm({ ...form, destinationId: d.id })}
                      className={cn(
                        'p-2 rounded-xl border text-left transition-all flex items-center gap-2.5',
                        form.destinationId === d.id
                          ? 'border-blue-primary bg-sky/40 ring-2 ring-blue-primary/20'
                          : 'border-gray-200 hover:border-blue-primary/40'
                      )}
                    >
                      <img src={d.imageUrl} alt={d.name} className="w-10 h-10 rounded-lg object-cover flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="font-heading font-semibold text-xs text-navy truncate">{d.name}</p>
                        <p className="text-[11px] text-text-secondary truncate">{d.country}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <Input
                label="Starting Location"
                required
                placeholder="e.g., New York, London, Mumbai"
                value={form.startLocation}
                onChange={e => setForm({ ...form, startLocation: e.target.value })}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Departure Date"
                  type="date"
                  required
                  value={form.startDate}
                  onChange={e => setForm({ ...form, startDate: e.target.value })}
                />
                <Input
                  label="Return Date"
                  type="date"
                  required
                  min={form.startDate}
                  value={form.endDate}
                  onChange={e => setForm({ ...form, endDate: e.target.value })}
                />
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              className="space-y-6"
            >
              <h2 className="font-heading font-bold text-xl text-navy">Step 2: Travellers</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Adults"
                  type="number"
                  min={1}
                  max={20}
                  value={form.adults}
                  onChange={e => setForm({ ...form, adults: Math.max(1, Number(e.target.value)) })}
                />
                <Input
                  label="Children"
                  type="number"
                  min={0}
                  max={15}
                  value={form.children}
                  onChange={e => setForm({ ...form, children: Math.max(0, Number(e.target.value)) })}
                />
              </div>

              <div>
                <label className="label">Travel Type</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {TRAVEL_TYPES.map(t => (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => setForm({ ...form, travelType: t.value })}
                      className={cn(
                        'p-4 rounded-xl border text-left transition-all',
                        form.travelType === t.value
                          ? 'border-blue-primary bg-sky/40 ring-2 ring-blue-primary/20'
                          : 'border-gray-200 hover:border-blue-primary/40'
                      )}
                    >
                      <p className="font-heading font-bold text-sm text-navy">{t.label}</p>
                      <p className="text-xs text-text-secondary mt-0.5">{t.desc}</p>
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              className="space-y-6"
            >
              <h2 className="font-heading font-bold text-xl text-navy">Step 3: Travel Preferences</h2>
              <div>
                <label className="label">Travel Styles</label>
                <div className="flex flex-wrap gap-2">
                  {TRAVEL_STYLES.map(style => {
                    const active = form.travelStyle.includes(style);
                    return (
                      <button
                        key={style}
                        type="button"
                        onClick={() => toggleArrayField('travelStyle', style)}
                        className={cn(
                          'px-4 py-2 rounded-full text-xs font-semibold border transition-all',
                          active
                            ? 'bg-blue-primary text-white border-blue-primary'
                            : 'bg-white text-text-secondary border-gray-200 hover:border-blue-primary'
                        )}
                      >
                        {style}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="label">Transportation</label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {TRANSPORT_MODES.map(mode => {
                    const active = form.transportation.includes(mode.label);
                    return (
                      <button
                        key={mode.label}
                        type="button"
                        onClick={() => toggleArrayField('transportation', mode.label)}
                        className={cn(
                          'p-3 rounded-xl border flex flex-col items-center gap-1.5 text-xs font-semibold transition-all',
                          active
                            ? 'border-blue-primary bg-sky/40 text-navy'
                            : 'border-gray-200 text-text-secondary hover:border-blue-primary/40'
                        )}
                      >
                        <mode.icon className="w-4 h-4 text-blue-primary" />
                        {mode.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="label">Accommodation Tier</label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { value: 'BUDGET', label: 'Budget' },
                    { value: 'MID_RANGE', label: 'Mid-Range' },
                    { value: 'LUXURY', label: 'Luxury' },
                  ].map(acc => (
                    <button
                      key={acc.value}
                      type="button"
                      onClick={() => setForm({ ...form, accommodation: acc.value as Accommodation })}
                      className={cn(
                        'p-3.5 rounded-xl border font-heading font-semibold text-sm transition-all',
                        form.accommodation === acc.value
                          ? 'border-blue-primary bg-sky/40 text-navy'
                          : 'border-gray-200 text-text-secondary hover:border-blue-primary/40'
                      )}
                    >
                      {acc.label}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {step === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              className="space-y-6"
            >
              <h2 className="font-heading font-bold text-xl text-navy">Step 4: Trip Budget</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Total Trip Budget"
                  type="number"
                  min={50}
                  required
                  value={form.totalBudget}
                  onChange={e => setForm({ ...form, totalBudget: Number(e.target.value) })}
                />
                <Select
                  label="Currency"
                  value={form.currency}
                  onChange={currency => setForm({ ...form, currency })}
                  options={CURRENCIES.map(c => ({ value: c.code, label: `${c.code} (${c.symbol}) – ${c.name}` }))}
                />
              </div>
              {selectedDestination && (
                <div className="p-4 rounded-xl bg-sky/40 border border-blue-100 text-sm font-body text-navy">
                  Suggested daily budget for <strong>{selectedDestination.name}</strong> is around{' '}
                  <strong>{format(selectedDestination.estimatedDailyBudget, 'USD', form.currency)}/day</strong> per traveller.
                </div>
              )}
            </motion.div>
          )}

          {step === 5 && (
            <motion.div
              key="step5"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              className="space-y-6"
            >
              <h2 className="font-heading font-bold text-xl text-navy">Step 5: Review &amp; Create</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-offwhite p-5 rounded-2xl border border-gray-100 text-sm font-body">
                <div>
                  <span className="text-xs text-text-secondary block">Trip Name</span>
                  <span className="font-semibold text-navy">{form.name}</span>
                </div>
                <div>
                  <span className="text-xs text-text-secondary block">Destination</span>
                  <span className="font-semibold text-navy">
                    {selectedDestination ? `${selectedDestination.name}, ${selectedDestination.country}` : form.destinationId}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-text-secondary block">Dates</span>
                  <span className="font-semibold text-navy">{form.startDate} → {form.endDate}</span>
                </div>
                <div>
                  <span className="text-xs text-text-secondary block">Travellers</span>
                  <span className="font-semibold text-navy">
                    {form.adults + form.children} ({form.travelType})
                  </span>
                </div>
                <div>
                  <span className="text-xs text-text-secondary block">Preferences</span>
                  <span className="font-semibold text-navy">
                    {form.travelStyle.join(', ') || 'General'} • {form.accommodation.replace('_', ' ')}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-text-secondary block">Total Budget</span>
                  <span className="font-semibold text-blue-primary">
                    {formatCurrency(form.totalBudget, form.currency)}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {STEPS.slice(0, 4).map(s => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setStep(s.id)}
                    className="text-xs font-semibold text-blue-primary hover:underline"
                  >
                    Edit {s.title}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Footer Controls */}
        <div className="flex items-center justify-between pt-8 mt-8 border-t border-gray-100">
          <Button
            variant="ghost"
            disabled={step === 1}
            onClick={() => setStep(s => s - 1)}
            leftIcon={<ChevronLeft className="w-4 h-4" />}
          >
            Previous
          </Button>
          {step < 5 ? (
            <Button
              disabled={!canProceed()}
              onClick={() => setStep(s => s + 1)}
              rightIcon={<ChevronRight className="w-4 h-4" />}
            >
              Continue
            </Button>
          ) : (
            <Button loading={submitting} onClick={handleSubmit}>
              Create My Trip
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
