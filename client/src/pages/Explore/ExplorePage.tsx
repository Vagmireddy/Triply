import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { Search, SlidersHorizontal, Compass, Sparkles, TrendingUp, MapPin, Globe, Plus } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { useCurrency } from '../../hooks/useCurrency';
import { fetchDestinations } from '../../store/slices/destinationSlice';
import { savedPlaceAPI, destinationAPI } from '../../services/api';
import { GlobalDestinationCandidate } from '../../types';
import DestinationCard from '../../components/cards/DestinationCard';
import EmptyState from '../../components/common/EmptyState';
import Spinner from '../../components/common/Spinner';
import { DESTINATION_CATEGORIES, cn } from '../../utils';

export default function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const { items: destinations, total, loading } = useAppSelector(state => state.destinations);
  const { isAuthenticated } = useAppSelector(state => state.auth);
  const { format } = useCurrency();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [maxBudget, setMaxBudget] = useState(searchParams.get('maxBudget') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'name');
  const [savedIds, setSavedIds] = useState<Record<string, string>>({});
  const [globalResults, setGlobalResults] = useState<GlobalDestinationCandidate[]>([]);
  const [globalLoading, setGlobalLoading] = useState(false);
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  useEffect(() => {
    const params: Record<string, string | number> = { limit: 50, sort };
    const q = searchParams.get('q');
    if (category && category !== 'All') params.category = category;
    if (q) params.q = q;
    if (maxBudget) params.maxBudget = maxBudget;
    dispatch(fetchDestinations(params));

    if (q && q.trim().length >= 2) {
      setGlobalLoading(true);
      destinationAPI
        .searchGlobal(q.trim())
        .then(res => setGlobalResults(res.data.data?.global || []))
        .catch(() => setGlobalResults([]))
        .finally(() => setGlobalLoading(false));
    } else {
      setGlobalResults([]);
    }
  }, [dispatch, category, maxBudget, sort, searchParams]);

  const handleResolveGlobal = async (candidate: GlobalDestinationCandidate) => {
    setResolvingId(candidate.externalId);
    try {
      const res = await destinationAPI.resolve(candidate as unknown as Record<string, unknown>);
      const created = res.data.data;
      if (created?.id) {
        navigate(`/destination/${created.id}`);
      }
    } finally {
      setResolvingId(null);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) return;
    savedPlaceAPI
      .getAll()
      .then(res => {
        const map: Record<string, string> = {};
        for (const item of res.data.data || []) {
          if (item.destinationId) map[item.destinationId] = item.id;
        }
        setSavedIds(map);
      })
      .catch(() => {});
  }, [isAuthenticated]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams(searchParams);
    if (query.trim()) next.set('q', query.trim());
    else next.delete('q');
    setSearchParams(next);
  };

  const handleSave = async (_e: React.MouseEvent, destinationId: string) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    const existingSavedId = savedIds[destinationId];
    if (existingSavedId) {
      await savedPlaceAPI.remove(existingSavedId);
      setSavedIds(prev => {
        const copy = { ...prev };
        delete copy[destinationId];
        return copy;
      });
    } else {
      const res = await savedPlaceAPI.save({ destinationId });
      setSavedIds(prev => ({ ...prev, [destinationId]: res.data.data.id }));
    }
  };

  const featured = destinations.slice(0, 3);

  return (
    <div className="min-h-screen bg-offwhite pb-20">
      {/* Top Hero Search */}
      <section className="bg-navy text-white py-14 sm:py-18">
        <div className="page-container">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="max-w-3xl"
            >
              <p className="text-xs font-body font-semibold tracking-[0.2em] uppercase text-accent mb-2">
                EXPLORE THE WORLD
              </p>
              <h1 className="font-heading font-extrabold text-3xl sm:text-5xl mb-3">
                Discover your next destination
              </h1>
              <p className="font-body text-white/75 text-sm sm:text-base">
                Search by city, country, region, or attraction — and filter by travel style and daily budget.
              </p>
            </motion.div>
            <button
              type="button"
              onClick={() => navigate('/explore-world')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-blue-primary hover:bg-blue-600 text-white text-xs font-semibold shadow-lg transition-all self-start md:self-end flex-shrink-0"
            >
              <Globe className="w-4 h-4" /> Launch 3D Globe
            </button>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="bg-white rounded-2xl p-2 shadow-xl flex flex-col md:flex-row items-stretch md:items-center gap-2 text-text-primary"
          >
            <div className="flex items-center gap-3 flex-1 px-4 py-2">
              <Search className="w-5 h-5 text-blue-primary flex-shrink-0" />
              <input
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search Santorini, Japan, Charminar, Alps..."
                className="w-full text-sm font-body bg-transparent focus:outline-none placeholder:text-gray-400"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 px-2">
              <div className="flex items-center gap-2 bg-offwhite px-3 py-2 rounded-xl border border-gray-100">
                <SlidersHorizontal className="w-4 h-4 text-text-secondary" />
                <select
                  value={maxBudget}
                  onChange={e => setMaxBudget(e.target.value)}
                  aria-label="Daily budget range"
                  className="text-xs font-body bg-transparent text-navy focus:outline-none cursor-pointer"
                >
                  <option value="">Any daily budget</option>
                  <option value="80">Under {format(80, 'USD')}/day</option>
                  <option value="150">Under {format(150, 'USD')}/day</option>
                  <option value="250">Under {format(250, 'USD')}/day</option>
                </select>
              </div>

              <select
                value={sort}
                onChange={e => setSort(e.target.value)}
                aria-label="Sort destinations"
                className="bg-offwhite px-3 py-2 rounded-xl border border-gray-100 text-xs font-body text-navy focus:outline-none cursor-pointer"
              >
                <option value="name">Sort: A–Z</option>
                <option value="popular">Most Popular</option>
                <option value="budget_asc">Budget: Low to High</option>
                <option value="budget_desc">Budget: High to Low</option>
              </select>

              <button type="submit" className="btn-primary py-2.5 px-6 text-sm">
                Search
              </button>
            </div>
          </form>

          {/* Category Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pt-6 pb-1">
            {DESTINATION_CATEGORIES.map(cat => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={cn(
                  'px-4 py-2 rounded-full text-xs font-body font-semibold whitespace-nowrap transition-all',
                  category === cat
                    ? 'bg-blue-primary text-white shadow-md'
                    : 'bg-white/10 text-white/80 hover:bg-white/20'
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="page-container pt-10 space-y-12">
        {/* Highlight Row when unfiltered */}
        {!searchParams.get('q') && category === 'All' && featured.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-5">
              <TrendingUp className="w-5 h-5 text-accent" />
              <h2 className="font-heading font-bold text-xl text-navy">Trending &amp; Recommended</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featured.map(dest => (
                <div
                  key={dest.id}
                  onClick={() => navigate(`/destination/${dest.id}`)}
                  className="relative h-56 rounded-2xl overflow-hidden cursor-pointer group shadow-card"
                >
                  <img
                    src={dest.imageUrl}
                    alt={dest.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy/85 via-navy/25 to-transparent" />
                  <div className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-accent text-white text-[11px] font-semibold">
                    <Sparkles className="w-3 h-3" /> Featured
                  </div>
                  <div className="absolute bottom-4 left-4 right-4 text-white">
                    <h3 className="font-heading font-bold text-xl">{dest.name}</h3>
                    <p className="text-xs text-white/80 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3" /> {dest.country} • {format(dest.estimatedDailyBudget, 'USD')}/day
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Main Grid */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-heading font-bold text-2xl text-navy">
                {category === 'All' ? 'All Destinations' : `${category} Destinations`}
              </h2>
              <p className="text-xs font-body text-text-secondary mt-0.5">
                Showing {destinations.length} of {total} destinations
              </p>
            </div>
            {(searchParams.get('q') || category !== 'All' || maxBudget) && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategory('All');
                  setMaxBudget('');
                  setSearchParams({});
                }}
                className="text-xs font-semibold text-blue-primary hover:underline"
              >
                Reset filters
              </button>
            )}
          </div>

          {loading ? (
            <div className="flex justify-center py-20">
              <Spinner size="lg" />
            </div>
          ) : destinations.length === 0 && globalResults.length === 0 && !globalLoading ? (
            <EmptyState
              icon={<Compass className="w-8 h-8" />}
              title="No destinations matched your filters"
              description="Try searching any city or country worldwide, clearing your daily budget cap, or browsing all categories."
              actionLabel="Clear Filters"
              onAction={() => {
                setQuery('');
                setCategory('All');
                setMaxBudget('');
                setSearchParams({});
              }}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {destinations.map(dest => (
                <DestinationCard
                  key={dest.id}
                  destination={dest}
                  isSaved={!!savedIds[dest.id]}
                  onSave={handleSave}
                  onClick={id => navigate(`/destination/${id}`)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Worldwide Live Search Results */}
        {searchParams.get('q') && (globalLoading || globalResults.length > 0) && (
          <section className="pt-4 border-t border-gray-200/80">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-primary flex items-center justify-center">
                  <Globe className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-heading font-bold text-xl text-navy">
                    More Worldwide Matches for “{searchParams.get('q')}”
                  </h2>
                  <p className="text-xs font-body text-text-secondary">
                    Live global discovery — click any place to view top attractions &amp; plan a trip
                  </p>
                </div>
              </div>
              {globalLoading && <Spinner size="sm" />}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {globalResults.map(place => (
                <motion.div
                  key={place.externalId}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="card overflow-hidden flex flex-col group"
                >
                  <div className="relative h-48 overflow-hidden">
                    <img
                      src={place.imageUrl}
                      alt={place.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-navy/80 via-transparent to-transparent" />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/90 text-navy text-[11px] font-semibold">
                      {place.category}
                    </span>
                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-blue-primary text-white text-[11px] font-semibold">
                      Global Live
                    </span>
                    <div className="absolute bottom-3 left-4 right-4 text-white">
                      <h3 className="font-heading font-bold text-lg truncate">{place.name}</h3>
                      <p className="text-xs text-white/80 flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {place.country} • ~{format(place.estimatedDailyBudget, 'USD')}/day
                      </p>
                    </div>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                    <p className="text-xs font-body text-text-secondary line-clamp-2">
                      {place.description}
                    </p>
                    <button
                      type="button"
                      disabled={resolvingId === place.externalId}
                      onClick={() => handleResolveGlobal(place)}
                      className="btn-primary w-full py-2 text-xs flex items-center justify-center gap-1.5"
                    >
                      {resolvingId === place.externalId ? (
                        <>Loading attractions...</>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" /> Explore &amp; View Recommendations
                        </>
                      )}
                    </button>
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
