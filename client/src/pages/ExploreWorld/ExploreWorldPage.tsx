import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Globe as GlobeIcon, Compass, MapPin, Sparkles, Clock, ArrowRight,
  Mountain, Palmtree, Landmark, Utensils, Building2, Trees,
} from 'lucide-react';
import { useAppSelector } from '../../hooks/redux';
import { destinationAPI, savedPlaceAPI } from '../../services/api';
import { Destination } from '../../types';
import type { InteractiveGlobeHandle } from '../../components/globe/InteractiveGlobe';
import { GlobeCategory, matchesGlobeCategory } from '../../components/globe/GlobeMarker';
import GlobeSearch from '../../components/globe/GlobeSearch';
import GlobeFilters from '../../components/globe/GlobeFilters';
import GlobeControls from '../../components/globe/GlobeControls';
import DestinationPanel from '../../components/globe/DestinationPanel';
import Spinner from '../../components/common/Spinner';
import { useCurrency } from '../../hooks/useCurrency';

const InteractiveGlobe = lazy(() => import('../../components/globe/InteractiveGlobe'));

const RECENT_STORAGE_KEY = 'triply_recent_globe_destinations';

const SUGGESTED_EXPERIENCES: {
  title: string;
  subtitle: string;
  category: GlobeCategory;
  icon: typeof Compass;
  gradient: string;
}[] = [
  {
    title: 'Coastal & Island Retreats',
    subtitle: 'Sunlit lagoons, cliffside villages & reefs',
    category: 'Beaches',
    icon: Palmtree,
    gradient: 'from-sky-500/20 to-blue-600/10',
  },
  {
    title: 'Alpine & Peak Expeditions',
    subtitle: 'Glacial valleys, high passes & panoramas',
    category: 'Mountains',
    icon: Mountain,
    gradient: 'from-emerald-500/20 to-teal-600/10',
  },
  {
    title: 'Ancient Heritage & Landmarks',
    subtitle: 'Forts, palaces, temples & UNESCO marvels',
    category: 'Historical Places',
    icon: Landmark,
    gradient: 'from-amber-500/20 to-orange-600/10',
  },
  {
    title: 'Iconic City Breaks',
    subtitle: 'Skylines, museums, transit & café culture',
    category: 'City Breaks',
    icon: Building2,
    gradient: 'from-indigo-500/20 to-blue-600/10',
  },
  {
    title: 'Culinary & Cultural Trails',
    subtitle: 'Street bazaars, tastings & artisan quarters',
    category: 'Food and Experiences',
    icon: Utensils,
    gradient: 'from-rose-500/20 to-amber-500/10',
  },
  {
    title: 'Wild Nature & Parks',
    subtitle: 'National parks, safaris & aurora skies',
    category: 'Nature',
    icon: Trees,
    gradient: 'from-teal-500/20 to-emerald-600/10',
  },
];

export default function ExploreWorldPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAppSelector(state => state.auth);
  const { format } = useCurrency();
  const globeHandleRef = useRef<InteractiveGlobeHandle | null>(null);
  const globeStageRef = useRef<HTMLDivElement>(null);

  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDest, setSelectedDest] = useState<Destination | null>(null);
  const [hoveredDest, setHoveredDest] = useState<Destination | null>(null);
  const [activeCategory, setActiveCategory] = useState<GlobeCategory>('All');
  const [autoRotate, setAutoRotate] = useState(true);
  const [use2DFallback, setUse2DFallback] = useState(false);

  const [routeMode, setRouteMode] = useState(false);
  const [routeDestinations, setRouteDestinations] = useState<Destination[]>([]);

  const [savedIds, setSavedIds] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [recentIds, setRecentIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  // Load real destinations from PostgreSQL API
  useEffect(() => {
    setLoading(true);
    destinationAPI
      .getAll({ limit: 50, sort: 'popular' })
      .then(res => {
        const rows = (res.data.data || []) as Destination[];
        setDestinations(rows);
      })
      .catch(() => setDestinations([]))
      .finally(() => setLoading(false));
  }, []);

  // Load user's saved destinations if authenticated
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

  const validDestinations = useMemo(
    () =>
      destinations.filter(
        d =>
          typeof d.latitude === 'number' &&
          typeof d.longitude === 'number' &&
          Number.isFinite(d.latitude) &&
          Number.isFinite(d.longitude)
      ),
    [destinations]
  );

  const matchingDestinations = useMemo(
    () => validDestinations.filter(d => matchesGlobeCategory(d.category, activeCategory)),
    [validDestinations, activeCategory]
  );

  const recentDestinations = useMemo(() => {
    const byId = new Map(destinations.map(d => [d.id, d]));
    return recentIds.map(id => byId.get(id)).filter((d): d is Destination => Boolean(d));
  }, [destinations, recentIds]);

  const recordRecent = (dest: Destination) => {
    setRecentIds(prev => {
      const next = [dest.id, ...prev.filter(id => id !== dest.id)].slice(0, 6);
      try {
        localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  const handleSelectDestination = (dest: Destination) => {
    setSelectedDest(dest);
    setAutoRotate(false);
    recordRecent(dest);
    globeHandleRef.current?.focusOn(dest.latitude, dest.longitude, 1.75);

    if (routeMode) {
      setRouteDestinations(prev =>
        prev.some(r => r.id === dest.id) ? prev : [...prev, dest]
      );
    }
  };

  const handleSaveDestination = async (destinationId: string) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setSavingId(destinationId);
    try {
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
    } finally {
      setSavingId(null);
    }
  };

  const handleToggleRoute = (dest: Destination) => {
    setRouteDestinations(prev =>
      prev.some(r => r.id === dest.id)
        ? prev.filter(r => r.id !== dest.id)
        : [...prev, dest]
    );
  };

  const handleImportGlobal = (created: Destination) => {
    setDestinations(prev => (prev.some(d => d.id === created.id) ? prev : [created, ...prev]));
  };

  const handleExperiencePick = (category: GlobeCategory) => {
    setActiveCategory(category);
    setSelectedDest(null);
    globeStageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-[#060E1F] text-white">
      {/* FULL-SCREEN INTERACTIVE 3D GLOBE STAGE */}
      <section
        ref={globeStageRef}
        className="relative w-full min-h-[calc(100vh-4rem)] lg:h-[calc(100vh-4rem)] overflow-hidden flex flex-col justify-between"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(53, 106, 230, 0.22) 0%, rgba(11, 23, 46, 0.92) 48%, #050B18 100%)',
        }}
      >
        {/* Subtle Static Starfield Backdrop */}
        <div
          className="absolute inset-0 pointer-events-none opacity-45"
          style={{
            backgroundImage:
              'radial-gradient(1px 1px at 18% 24%, #fff, transparent), radial-gradient(1px 1px at 72% 16%, #93c5fd, transparent), radial-gradient(1.5px 1.5px at 84% 64%, #fff, transparent), radial-gradient(1px 1px at 31% 78%, #bfdbfe, transparent), radial-gradient(1px 1px at 56% 12%, #fff, transparent), radial-gradient(1px 1px at 12% 58%, #93c5fd, transparent)',
            backgroundSize: '360px 360px',
          }}
        />

        {/* Interactive 3D Globe Canvas */}
        <div className="absolute inset-0 z-0">
          {loading ? (
            <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-white/75">
              <Spinner size="lg" />
              <p className="text-xs font-body tracking-wider uppercase">
                Loading global destinations...
              </p>
            </div>
          ) : (
            <Suspense
              fallback={
                <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-white/75">
                  <Spinner size="lg" />
                  <p className="text-xs font-body">Initialising 3D Earth...</p>
                </div>
              }
            >
              <InteractiveGlobe
                ref={globeHandleRef}
                destinations={validDestinations}
                selectedDestination={selectedDest}
                activeCategory={activeCategory}
                routeDestinations={routeDestinations}
                autoRotate={autoRotate}
                use2DFallback={use2DFallback}
                onSelectDestination={handleSelectDestination}
                onHoverDestination={setHoveredDest}
              />
            </Suspense>
          )}
        </div>

        {/* Top Overlay: Title + Search + Category Filters */}
        <div className="relative z-20 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-6 pointer-events-none">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
            <div className="space-y-3 pointer-events-auto max-w-2xl">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-primary/25 border border-blue-primary/40 text-[11px] font-semibold text-sky backdrop-blur-md">
                  <GlobeIcon className="w-3.5 h-3.5" /> Interactive 3D World
                </span>
                <span className="text-[11px] text-white/60 hidden sm:inline">
                  Drag to rotate • Scroll to zoom • Click any glowing marker
                </span>
              </div>

              <h1 className="font-heading font-extrabold text-2xl sm:text-4xl tracking-tight text-white drop-shadow">
                Explore the World in 3D
              </h1>

              <GlobeSearch
                destinations={validDestinations}
                onSelectDestination={handleSelectDestination}
                onImportGlobal={handleImportGlobal}
              />

              <GlobeFilters
                activeCategory={activeCategory}
                onChange={cat => setActiveCategory(cat)}
                matchCount={matchingDestinations.length}
                totalCount={validDestinations.length}
              />
            </div>

            {/* Right Floating Destination Panel (Desktop) */}
            <div className="pointer-events-auto hidden lg:block pt-2">
              <DestinationPanel
                destination={selectedDest}
                isSaved={!!(selectedDest && savedIds[selectedDest.id])}
                isInRoute={!!(selectedDest && routeDestinations.some(r => r.id === selectedDest.id))}
                saving={savingId === selectedDest?.id}
                onClose={() => setSelectedDest(null)}
                onSave={handleSaveDestination}
                onToggleRoute={handleToggleRoute}
                onExplore={id => navigate(`/destination/${id}`)}
              />
            </div>
          </div>
        </div>

        {/* Bottom Overlay: Controls, Route Drawer & Hover Pill */}
        <div className="relative z-20 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pb-6 pt-4 pointer-events-none">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="pointer-events-auto">
              <GlobeControls
                autoRotate={autoRotate}
                onToggleAutoRotate={() => setAutoRotate(r => !r)}
                onZoomIn={() => globeHandleRef.current?.zoomIn()}
                onZoomOut={() => globeHandleRef.current?.zoomOut()}
                onReset={() => {
                  setSelectedDest(null);
                  setAutoRotate(true);
                  globeHandleRef.current?.resetView();
                }}
                use2DFallback={use2DFallback}
                onToggle2D={() => setUse2DFallback(v => !v)}
                routeMode={routeMode}
                onToggleRouteMode={() => setRouteMode(r => !r)}
                routeDestinations={routeDestinations}
                onRemoveRouteStop={id =>
                  setRouteDestinations(prev => prev.filter(r => r.id !== id))
                }
                onClearRoute={() => setRouteDestinations([])}
                onSelectRouteStop={handleSelectDestination}
              />
            </div>

            {hoveredDest && hoveredDest.id !== selectedDest?.id && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="pointer-events-none hidden sm:flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-[#0B172E]/85 backdrop-blur-xl border border-white/15 shadow-xl"
              >
                <img
                  src={hoveredDest.imageUrl}
                  alt={hoveredDest.name}
                  className="w-8 h-8 rounded-lg object-cover"
                />
                <div>
                  <p className="font-heading font-bold text-xs text-white">{hoveredDest.name}</p>
                  <p className="text-[10px] text-white/65">
                    {hoveredDest.country} • {hoveredDest.category}
                  </p>
                </div>
              </motion.div>
            )}
          </div>

          {/* Mobile Destination Panel */}
          <div className="lg:hidden mt-4 pointer-events-auto">
            <DestinationPanel
              destination={selectedDest}
              isSaved={!!(selectedDest && savedIds[selectedDest.id])}
              isInRoute={!!(selectedDest && routeDestinations.some(r => r.id === selectedDest.id))}
              saving={savingId === selectedDest?.id}
              onClose={() => setSelectedDest(null)}
              onSave={handleSaveDestination}
              onToggleRoute={handleToggleRoute}
              onExplore={id => navigate(`/destination/${id}`)}
            />
          </div>
        </div>
      </section>

      {/* BOTTOM DISCOVERY SECTION */}
      <section className="bg-navy border-t border-white/10 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          {/* Popular Destinations */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent mb-1.5">
                  CURATED HIGHLIGHTS
                </p>
                <h2 className="font-heading font-bold text-2xl sm:text-3xl text-white">
                  Popular Destinations
                </h2>
              </div>
              <Link
                to="/explore"
                className="text-xs font-semibold text-sky hover:text-white inline-flex items-center gap-1 transition-colors"
              >
                Browse full catalog <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {validDestinations.slice(0, 8).map(dest => (
                <motion.div
                  key={dest.id}
                  whileHover={{ y: -4 }}
                  onClick={() => {
                    handleSelectDestination(dest);
                    globeStageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="rounded-2xl overflow-hidden bg-[#0B172E] border border-white/10 hover:border-blue-primary/50 transition-all cursor-pointer group flex flex-col"
                >
                  <div className="relative h-40 overflow-hidden">
                    <img
                      src={dest.imageUrl}
                      alt={dest.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B172E] via-transparent to-transparent" />
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-black/50 backdrop-blur-md text-[10px] font-semibold text-white border border-white/15">
                      {dest.category}
                    </span>
                    <div className="absolute bottom-2.5 left-3.5 right-3.5">
                      <h3 className="font-heading font-bold text-base text-white truncate">
                        {dest.name}
                      </h3>
                      <p className="text-[11px] text-white/75 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-accent" /> {dest.country}
                      </p>
                    </div>
                  </div>
                  <div className="p-3.5 flex items-center justify-between text-xs">
                    <span className="text-white/65">
                      From <strong className="text-white">{format(dest.estimatedDailyBudget, 'USD')}</strong>/day
                    </span>
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        navigate(`/destination/${dest.id}`);
                      }}
                      className="font-semibold text-sky hover:underline"
                    >
                      Details →
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Recently Explored Destinations */}
          {recentDestinations.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-5">
                <Clock className="w-4 h-4 text-sky" />
                <h2 className="font-heading font-bold text-xl text-white">
                  Recently Explored on Globe
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {recentDestinations.map(dest => (
                  <motion.div
                    key={dest.id}
                    whileHover={{ y: -2 }}
                    onClick={() => {
                      handleSelectDestination(dest);
                      globeStageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="flex items-center gap-3.5 p-3 rounded-2xl bg-[#0B172E] border border-white/10 hover:border-sky/40 cursor-pointer transition-all"
                  >
                    <img
                      src={dest.imageUrl}
                      alt={dest.name}
                      className="w-14 h-14 rounded-xl object-cover flex-shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-heading font-bold text-sm text-white truncate">{dest.name}</h3>
                      <p className="text-xs text-white/60 truncate">
                        {dest.country} • {dest.category}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-sky">Focus →</span>
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {/* Suggested Experiences */}
          <div>
            <div className="flex items-center gap-2 mb-6">
              <Sparkles className="w-5 h-5 text-accent" />
              <h2 className="font-heading font-bold text-2xl text-white">
                Suggested Experiences
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {SUGGESTED_EXPERIENCES.map(exp => (
                <motion.button
                  key={exp.title}
                  type="button"
                  whileHover={{ y: -3 }}
                  onClick={() => handleExperiencePick(exp.category)}
                  className={`text-left p-5 rounded-2xl bg-gradient-to-br ${exp.gradient} border border-white/10 hover:border-white/30 transition-all flex items-start gap-4`}
                >
                  <div className="w-11 h-11 rounded-xl bg-white/10 flex items-center justify-center flex-shrink-0 text-sky">
                    <exp.icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-base text-white">{exp.title}</h3>
                    <p className="text-xs text-white/70 mt-1">{exp.subtitle}</p>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent mt-2.5">
                      Highlight on Globe <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
