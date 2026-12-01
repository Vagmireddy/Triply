import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Compass, Plus, Search, Globe, MapPin, Calendar, Wallet,
  Heart, ArrowRight, Sparkles, Clock, Plane, TrendingUp,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { useCurrency } from '../../hooks/useCurrency';
import { fetchTrips } from '../../store/slices/tripSlice';
import { fetchDestinations } from '../../store/slices/destinationSlice';
import { destinationAPI, savedPlaceAPI } from '../../services/api';
import { GlobalDestinationCandidate, SavedPlace } from '../../types';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import { cn, formatCurrency, formatDate, getDaysRemaining } from '../../utils';

const REGION_TABS = [
  { id: 'ALL', label: 'All World' },
  { id: 'India', label: 'India' },
  { id: 'United States', label: 'USA & Americas' },
  { id: 'Europe', label: 'Europe' },
  { id: 'Asia', label: 'Asia & Middle East' },
];

export default function DashboardPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { user } = useAppSelector(state => state.auth);
  const { items: trips, loading: tripsLoading } = useAppSelector(state => state.trips);
  const { items: destinations, loading: destsLoading } = useAppSelector(state => state.destinations);
  const { currency, convert, format } = useCurrency();

  const [regionTab, setRegionTab] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [globalHits, setGlobalHits] = useState<GlobalDestinationCandidate[]>([]);
  const [searchingGlobal, setSearchingGlobal] = useState(false);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [savedPlaces, setSavedPlaces] = useState<SavedPlace[]>([]);

  useEffect(() => {
    dispatch(fetchTrips());
    dispatch(fetchDestinations({ limit: 50, sort: 'name' }));
    savedPlaceAPI
      .getAll()
      .then(res => setSavedPlaces(res.data.data || []))
      .catch(() => {});
  }, [dispatch]);

  const handleGlobalSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim().length < 2) return;
    setSearchingGlobal(true);
    try {
      const res = await destinationAPI.searchGlobal(searchQuery.trim());
      const local = res.data.data?.local || [];
      const global = res.data.data?.global || [];
      if (local.length > 0 && global.length === 0) {
        navigate(`/explore?q=${encodeURIComponent(searchQuery.trim())}`);
        return;
      }
      setGlobalHits(global);
    } finally {
      setSearchingGlobal(false);
    }
  };

  const handleOpenGlobal = async (cand: GlobalDestinationCandidate) => {
    setResolvingId(cand.externalId);
    try {
      const res = await destinationAPI.resolve(cand as unknown as Record<string, unknown>);
      const created = res.data.data;
      if (created?.id) navigate(`/destination/${created.id}`);
    } finally {
      setResolvingId(null);
    }
  };

  const nextTrip =
    trips.find(t => t.status === 'ONGOING') ||
    trips.find(t => t.status === 'UPCOMING') ||
    trips[0];

  const totalBudget = trips.reduce((s, t) => s + convert(t.totalBudget, t.currency), 0);

  const filteredDestinations = destinations.filter(d => {
    if (regionTab === 'ALL') return true;
    if (regionTab === 'India') return d.country.toLowerCase() === 'india';
    if (regionTab === 'United States') {
      return ['united states', 'canada', 'peru'].includes(d.country.toLowerCase());
    }
    if (regionTab === 'Europe') {
      return ['france', 'italy', 'united kingdom', 'greece', 'czech republic', 'iceland'].includes(
        d.country.toLowerCase()
      );
    }
    return ['japan', 'indonesia', 'maldives', 'united arab emirates', 'singapore'].includes(
      d.country.toLowerCase()
    );
  });

  const firstName = user?.name?.split(' ')[0] || 'Traveller';

  return (
    <div className="min-h-screen bg-offwhite pb-20">
      {/* Interactive Hero Command Center */}
      <section className="bg-gradient-to-br from-navy via-navy to-[#1e3a6e] text-white py-10 sm:py-14">
        <div className="page-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="lg:col-span-7 space-y-5"
            >
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold text-accent">
                <Sparkles className="w-3.5 h-3.5" /> Your Personal Travel Hub
              </div>
              <h1 className="font-heading font-extrabold text-3xl sm:text-4xl lg:text-5xl leading-tight">
                Where to next, {firstName}?
              </h1>
              <p className="text-sm sm:text-base text-white/75 font-body max-w-xl">
                Search any city across the globe, browse recommended landmarks with photos, and build your day-by-day itinerary in seconds.
              </p>

              {/* Worldwide Instant Search */}
              <form
                onSubmit={handleGlobalSearch}
                className="bg-white rounded-2xl p-2 shadow-xl flex flex-col sm:flex-row items-stretch sm:items-center gap-2 text-text-primary max-w-2xl"
              >
                <div className="flex items-center gap-3 flex-1 px-3 py-2">
                  <Globe className="w-5 h-5 text-blue-primary flex-shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Search any city worldwide (Hyderabad, New York, Paris, Goa...)"
                    className="w-full text-sm font-body bg-transparent focus:outline-none placeholder:text-gray-400"
                  />
                </div>
                <Button type="submit" loading={searchingGlobal} leftIcon={<Search className="w-4 h-4" />}>
                  Discover
                </Button>
              </form>

              {/* Live Global Search Results Inline */}
              {globalHits.length > 0 && (
                <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/15 space-y-3 max-w-2xl">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white/90 flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-accent" /> Worldwide Matches
                    </span>
                    <button
                      type="button"
                      onClick={() => setGlobalHits([])}
                      className="text-xs text-white/60 hover:text-white"
                    >
                      Close
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {globalHits.slice(0, 4).map(hit => (
                      <button
                        key={hit.externalId}
                        type="button"
                        disabled={resolvingId === hit.externalId}
                        onClick={() => handleOpenGlobal(hit)}
                        className="flex items-center gap-3 p-2 rounded-xl bg-white text-left hover:bg-sky/40 transition-all"
                      >
                        <img
                          src={hit.imageUrl}
                          alt={hit.name}
                          className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-heading font-bold text-xs text-navy truncate">{hit.name}</p>
                          <p className="text-[11px] text-text-secondary truncate">{hit.country}</p>
                          <span className="text-[10px] font-semibold text-blue-primary">
                            {resolvingId === hit.externalId ? 'Loading places...' : 'View recommendations →'}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quick Action Pills */}
              <div className="flex flex-wrap gap-2.5 pt-1">
                <Button
                  size="sm"
                  onClick={() => navigate('/plan-trip')}
                  leftIcon={<Plus className="w-4 h-4" />}
                >
                  Plan a New Trip
                </Button>
                <Link
                  to="/explore-world"
                  className="px-4 py-2 rounded-xl bg-blue-primary/30 border border-blue-primary/50 hover:bg-blue-primary/50 text-xs font-semibold text-white transition-colors inline-flex items-center gap-1.5"
                >
                  <Globe className="w-3.5 h-3.5 text-sky" /> 3D World Globe
                </Link>
                <Link
                  to="/explore"
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors inline-flex items-center gap-1.5"
                >
                  <Compass className="w-3.5 h-3.5" /> Explore Catalog
                </Link>
                <Link
                  to="/map"
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors inline-flex items-center gap-1.5"
                >
                  <MapPin className="w-3.5 h-3.5" /> Interactive Map
                </Link>
              </div>
            </motion.div>

            {/* Right: Next Trip Spotlight Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
              className="lg:col-span-5"
            >
              {nextTrip ? (
                <div className="rounded-2xl overflow-hidden bg-white text-text-primary shadow-2xl">
                  <div className="relative h-44">
                    <img
                      src={nextTrip.destination?.imageUrl}
                      alt={nextTrip.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-navy/85 via-navy/25 to-transparent" />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-accent text-white text-[11px] font-semibold">
                      {getDaysRemaining(nextTrip.startDate)}
                    </span>
                    <div className="absolute bottom-3 left-4 right-4 text-white">
                      <p className="text-[11px] uppercase tracking-wider text-white/75">Next Adventure</p>
                      <h3 className="font-heading font-bold text-xl truncate">{nextTrip.name}</h3>
                    </div>
                  </div>
                  <div className="p-5 space-y-4">
                    <div className="flex items-center justify-between text-xs text-text-secondary">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-blue-primary" />
                        {formatDate(nextTrip.startDate)} – {formatDate(nextTrip.endDate)}
                      </span>
                      <span className="font-semibold text-navy">
                        {format(nextTrip.totalBudget, nextTrip.currency)}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <Button
                        size="sm"
                        onClick={() => navigate(`/trips/${nextTrip.id}/itinerary`)}
                        className="w-full"
                      >
                        Open Itinerary
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => navigate(`/trips/${nextTrip.id}`)}
                        className="w-full"
                      >
                        Trip Overview
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-6 text-center space-y-3">
                  <Plane className="w-10 h-10 text-accent mx-auto" />
                  <h3 className="font-heading font-bold text-lg">Ready for your first trip?</h3>
                  <p className="text-xs text-white/75">
                    Pick any destination in the world and let TRIPLY suggest top attractions with photos.
                  </p>
                  <Button size="sm" onClick={() => navigate('/plan-trip')}>
                    Start Planning Now
                  </Button>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </section>

      <div className="page-container pt-8 space-y-10">
        {/* Interactive Quick Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Active & Planned Trips', value: trips.length, icon: Plane, to: '/my-trips', color: 'text-blue-primary bg-sky/60' },
            { label: 'Saved Places', value: savedPlaces.length, icon: Heart, to: '/saved-places', color: 'text-rose-500 bg-rose-50' },
            { label: 'World Destinations', value: `${destinations.length}+`, icon: Globe, to: '/explore', color: 'text-emerald-600 bg-emerald-50' },
            { label: 'Total Planned Budget', value: formatCurrency(totalBudget, currency), icon: Wallet, to: '/budget', color: 'text-amber-600 bg-amber-50' },
          ].map(stat => (
            <motion.button
              key={stat.label}
              whileHover={{ y: -3 }}
              type="button"
              onClick={() => navigate(stat.to)}
              className="card p-4 flex items-center gap-4 text-left hover:border-blue-primary/30 transition-all"
            >
              <div className={cn('w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0', stat.color)}>
                <stat.icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-body text-text-secondary truncate">{stat.label}</p>
                <p className="font-heading font-bold text-xl text-navy">{stat.value}</p>
              </div>
            </motion.button>
          ))}
        </div>

        {/* Interactive World Destinations Explorer by Region */}
        <section>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-heading font-bold text-2xl text-navy flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-primary" /> Explore Around the World
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Switch regions to discover places across India, USA, Europe, Asia &amp; beyond
              </p>
            </div>
            <Link to="/explore" className="text-xs font-semibold text-blue-primary hover:underline flex items-center gap-1">
              View All Destinations <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-4">
            {REGION_TABS.map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRegionTab(tab.id)}
                className={cn(
                  'px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all',
                  regionTab === tab.id
                    ? 'bg-navy text-white shadow-sm'
                    : 'bg-white text-text-secondary border border-gray-200 hover:border-navy/30'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {destsLoading ? (
            <div className="py-12 flex justify-center">
              <Spinner size="md" />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {filteredDestinations.slice(0, 8).map((dest, idx) => (
                <motion.div
                  key={dest.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.03 }}
                  whileHover={{ y: -4 }}
                  className="card overflow-hidden group cursor-pointer flex flex-col"
                  onClick={() => navigate(`/destination/${dest.id}`)}
                >
                  <div className="relative h-40 overflow-hidden">
                    <img
                      src={dest.imageUrl}
                      alt={dest.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-navy/80 via-transparent to-transparent" />
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-white/90 text-navy text-[10px] font-semibold">
                      {dest.category}
                    </span>
                    <div className="absolute bottom-2.5 left-3 right-3 text-white">
                      <h3 className="font-heading font-bold text-base truncate">{dest.name}</h3>
                      <p className="text-[11px] text-white/80 flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {dest.country}
                      </p>
                    </div>
                  </div>
                  <div className="p-3.5 flex items-center justify-between text-xs">
                    <span className="text-text-secondary">
                      ~<strong className="text-navy">{format(dest.estimatedDailyBudget, 'USD')}</strong>/day
                    </span>
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        navigate(`/plan-trip?destination=${dest.id}`);
                      }}
                      className="font-semibold text-blue-primary hover:underline"
                    >
                      Plan Trip →
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </section>

        {/* Your Trips Quick Row */}
        {!tripsLoading && trips.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-heading font-bold text-2xl text-navy">Your Recent Trips</h2>
              <Link to="/my-trips" className="text-xs font-semibold text-blue-primary hover:underline flex items-center gap-1">
                Manage All Trips <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {trips.slice(0, 3).map(trip => (
                <motion.div
                  key={trip.id}
                  whileHover={{ y: -3 }}
                  onClick={() => navigate(`/trips/${trip.id}/itinerary`)}
                  className="card p-4 flex items-center gap-4 cursor-pointer hover:border-blue-primary/30 transition-all"
                >
                  <img
                    src={trip.destination?.imageUrl}
                    alt={trip.name}
                    className="w-16 h-16 rounded-xl object-cover flex-shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-heading font-bold text-sm text-navy truncate">{trip.name}</h3>
                    <p className="text-xs text-text-secondary truncate">
                      {trip.destination?.name}, {trip.destination?.country}
                    </p>
                    <p className="text-[11px] text-blue-primary font-semibold mt-1 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {formatDate(trip.startDate, 'MMM dd')} • Open Itinerary
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
