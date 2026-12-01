import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  MapPin, Calendar, CloudSun, Wallet, Heart, Plus,
  Utensils, Compass, Landmark, ArrowLeft, Wind, Droplets, Star, Clock, ExternalLink,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { useCurrency } from '../../hooks/useCurrency';
import { fetchDestination } from '../../store/slices/destinationSlice';
import { savedPlaceAPI, destinationAPI } from '../../services/api';
import { RecommendedPlace } from '../../types';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import DestinationCard from '../../components/cards/DestinationCard';
import PlaceDetailModal from '../../components/common/PlaceDetailModal';

export default function DestinationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { selected: dest, loading } = useAppSelector(state => state.destinations);
  const { isAuthenticated } = useAppSelector(state => state.auth);
  const { format } = useCurrency();
  const [savedId, setSavedId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [recommendations, setRecommendations] = useState<RecommendedPlace[]>([]);
  const [recsLoading, setRecsLoading] = useState(false);
  const [activePlace, setActivePlace] = useState<RecommendedPlace | null>(null);
  const [showAllPlaces, setShowAllPlaces] = useState(false);

  useEffect(() => {
    if (id) {
      dispatch(fetchDestination(id));
      setRecsLoading(true);
      destinationAPI
        .getRecommendations(id)
        .then(res => setRecommendations(res.data.data || []))
        .catch(() => setRecommendations([]))
        .finally(() => setRecsLoading(false));
    }
  }, [id, dispatch]);

  useEffect(() => {
    if (!isAuthenticated || !id) return;
    savedPlaceAPI
      .getAll()
      .then(res => {
        const match = (res.data.data || []).find((s: { destinationId?: string }) => s.destinationId === id);
        setSavedId(match ? match.id : null);
      })
      .catch(() => {});
  }, [isAuthenticated, id]);

  const toggleSave = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (!id) return;
    setSaving(true);
    try {
      if (savedId) {
        await savedPlaceAPI.remove(savedId);
        setSavedId(null);
      } else {
        const res = await savedPlaceAPI.save({ destinationId: id });
        setSavedId(res.data.data.id);
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading || !dest) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  const mapsKey = import.meta.env.VITE_GOOGLE_MAPS_KEY;
  const hasMapsKey = mapsKey && mapsKey !== 'your-google-maps-key';

  return (
    <div className="min-h-screen bg-offwhite pb-20">
      {/* Cover Hero */}
      <div className="relative h-[48vh] min-h-[360px] bg-navy overflow-hidden">
        <img
          src={dest.imageUrl}
          alt={dest.name}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/40 to-transparent" />
        <div className="absolute top-6 left-4 sm:left-8">
          <Link
            to="/explore"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/15 backdrop-blur-md text-white text-xs font-semibold hover:bg-white/25 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Explore
          </Link>
        </div>

        <div className="absolute bottom-8 left-0 right-0">
          <div className="page-container flex flex-col md:flex-row md:items-end justify-between gap-6">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-white"
            >
              <span className="inline-block px-3 py-1 rounded-full bg-blue-primary text-xs font-semibold mb-3">
                {dest.category}
              </span>
              <h1 className="font-heading font-extrabold text-4xl sm:text-5xl">{dest.name}</h1>
              <p className="text-white/85 flex items-center gap-1.5 mt-2 font-body">
                <MapPin className="w-4 h-4 text-accent" />
                {dest.country} {dest.region ? `• ${dest.region}` : ''}
              </p>
            </motion.div>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="secondary"
                loading={saving}
                onClick={toggleSave}
                leftIcon={<Heart className={`w-4 h-4 ${savedId ? 'fill-red-500 text-red-500' : ''}`} />}
              >
                {savedId ? 'Saved' : 'Save Destination'}
              </Button>
              <Button
                onClick={() => navigate(`/plan-trip?destination=${dest.id}`)}
                leftIcon={<Plus className="w-4 h-4" />}
              >
                Add to Trip
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Body Content */}
      <div className="page-container pt-10 space-y-10">
        {/* Overview & Quick Info */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <div className="card p-6 sm:p-8">
              <h2 className="font-heading font-bold text-2xl text-navy mb-3">About {dest.name}</h2>
              <p className="font-body text-text-secondary leading-relaxed">{dest.description}</p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-6 border-t border-gray-100">
                <div className="p-4 rounded-xl bg-offwhite">
                  <Calendar className="w-5 h-5 text-blue-primary mb-2" />
                  <p className="text-xs text-text-secondary font-body">Best Time to Visit</p>
                  <p className="font-heading font-bold text-sm text-navy mt-0.5">
                    {dest.bestTimeToVisit || 'Spring & Autumn'}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-offwhite">
                  <Wallet className="w-5 h-5 text-accent mb-2" />
                  <p className="text-xs text-text-secondary font-body">Est. Daily Budget</p>
                  <p className="font-heading font-bold text-sm text-navy mt-0.5">
                    {format(dest.estimatedDailyBudget, 'USD')} / day
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-offwhite">
                  <Compass className="w-5 h-5 text-emerald-600 mb-2" />
                  <p className="text-xs text-text-secondary font-body">Top Attractions</p>
                  <p className="font-heading font-bold text-sm text-navy mt-0.5">
                    {dest.attractions?.length || 0} Curated Spots
                  </p>
                </div>
              </div>
            </div>

            {/* Popular Attractions & Live Recommendations */}
            <div className="card p-6 sm:p-8">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="font-heading font-bold text-xl text-navy flex items-center gap-2">
                    <Landmark className="w-5 h-5 text-blue-primary" /> Top Recommended Places
                  </h2>
                  <p className="text-xs font-body text-text-secondary mt-0.5">
                    {recommendations.length > 0
                      ? `${recommendations.length} curated & live Google Places in ${dest.name} — click any place for photos & reviews`
                      : `Popular landmarks & attractions in ${dest.name}`}
                  </p>
                </div>
                <Link to="/map" className="text-xs font-semibold text-blue-primary hover:underline">
                  Open in Map →
                </Link>
              </div>
              {recsLoading ? (
                <div className="py-10 flex justify-center">
                  <Spinner size="md" />
                </div>
              ) : recommendations.length > 0 ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {(showAllPlaces
                      ? recommendations.filter(r => r.section !== 'dining')
                      : recommendations.filter(r => r.section !== 'dining').slice(0, 10)
                    ).map(rec => (
                      <div
                        key={rec.id}
                        onClick={() => setActivePlace(rec)}
                        className="group rounded-xl border border-gray-100 overflow-hidden bg-offwhite hover:border-blue-primary/40 hover:shadow-md transition-all cursor-pointer"
                      >
                        <div className="relative h-40 overflow-hidden bg-gray-200">
                          <img
                            src={rec.photoUrl}
                            alt={rec.name}
                            onError={e => {
                              (e.currentTarget as HTMLImageElement).src =
                                'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=800&q=80';
                            }}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-white/90 text-navy text-[10px] font-semibold">
                            {rec.category}
                          </span>
                          <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-navy/85 text-white text-[10px] font-semibold">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> {rec.rating}
                            {rec.ratingCount ? ` (${rec.ratingCount > 999 ? `${(rec.ratingCount / 1000).toFixed(1)}k` : rec.ratingCount})` : ''}
                          </span>
                        </div>
                        <div className="p-4">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-heading font-bold text-sm text-navy truncate">{rec.name}</h3>
                            <span className="text-xs font-semibold text-accent flex-shrink-0">
                              {rec.estimatedCost > 0 ? format(rec.estimatedCost, 'USD') : 'Free'}
                            </span>
                          </div>
                          <p className="text-xs text-text-secondary font-body mt-1.5 line-clamp-2">
                            {rec.description}
                          </p>
                          <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-gray-200/70">
                            <span className="text-[11px] text-text-secondary flex items-center gap-1">
                              <Clock className="w-3 h-3" /> {rec.duration}
                            </span>
                            <a
                              href={
                                rec.googleReviewsUri ||
                                rec.googleMapsUri ||
                                `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${rec.name}, ${dest.name}`)}`
                              }
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={e => e.stopPropagation()}
                              className="text-[11px] font-semibold text-blue-primary hover:underline inline-flex items-center gap-1"
                            >
                              Google Reviews <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  {recommendations.filter(r => r.section !== 'dining').length > 10 && (
                    <div className="mt-5 text-center">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setShowAllPlaces(prev => !prev)}
                      >
                        {showAllPlaces
                          ? 'Show Fewer Places'
                          : `Show All ${recommendations.filter(r => r.section !== 'dining').length} Places in ${dest.name}`}
                      </Button>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-sm font-body text-text-secondary">
                  Explore iconic landmarks, scenic viewpoints, and local cultural hubs across {dest.name}.
                </p>
              )}
            </div>

            {/* Live City-Specific Dining & Local Experiences */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="card p-6">
                <h3 className="font-heading font-bold text-lg text-navy flex items-center gap-2 mb-4">
                  <Utensils className="w-5 h-5 text-accent" /> Recommended Dining in {dest.name}
                </h3>
                <ul className="space-y-3 text-sm font-body text-text-secondary">
                  {(recommendations.filter(r => r.section === 'dining' || r.category === 'Food & Culture').slice(0, 4)).length > 0 ? (
                    recommendations
                      .filter(r => r.section === 'dining' || r.category === 'Food & Culture')
                      .slice(0, 4)
                      .map(food => (
                        <li
                          key={food.id}
                          onClick={() => setActivePlace(food)}
                          className="p-3 rounded-xl bg-offwhite hover:bg-sky/40 transition-colors cursor-pointer flex items-center gap-3"
                        >
                          <img
                            src={food.photoUrl}
                            alt={food.name}
                            onError={e => {
                              (e.currentTarget as HTMLImageElement).src =
                                'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=400&q=80';
                            }}
                            className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-navy truncate">{food.name}</span>
                              <span className="text-xs font-semibold text-amber-600 flex items-center gap-0.5 flex-shrink-0">
                                <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> {food.rating}
                              </span>
                            </div>
                            <p className="text-xs text-text-secondary truncate">{food.description}</p>
                          </div>
                        </li>
                      ))
                  ) : (
                    <li className="p-3 rounded-xl bg-offwhite">
                      <span className="font-semibold text-navy block">Local Culinary Highlights</span>
                      Explore top-rated regional dining spots across {dest.name}
                    </li>
                  )}
                </ul>
              </div>
              <div className="card p-6">
                <h3 className="font-heading font-bold text-lg text-navy flex items-center gap-2 mb-4">
                  <Compass className="w-5 h-5 text-blue-primary" /> Local Experiences in {dest.name}
                </h3>
                <ul className="space-y-3 text-sm font-body text-text-secondary">
                  {(recommendations.filter(r => r.section === 'experience' || r.category === 'Park' || r.category === 'Shopping').slice(0, 4)).length > 0 ? (
                    recommendations
                      .filter(r => r.section === 'experience' || r.category === 'Park' || r.category === 'Shopping')
                      .slice(0, 4)
                      .map(exp => (
                        <li
                          key={exp.id}
                          onClick={() => setActivePlace(exp)}
                          className="p-3 rounded-xl bg-offwhite hover:bg-sky/40 transition-colors cursor-pointer flex items-center gap-3"
                        >
                          <img
                            src={exp.photoUrl}
                            alt={exp.name}
                            onError={e => {
                              (e.currentTarget as HTMLImageElement).src =
                                'https://images.unsplash.com/photo-1519331379826-f10be5486c6f?w=400&q=80';
                            }}
                            className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-navy truncate">{exp.name}</span>
                              <span className="text-xs font-semibold text-amber-600 flex items-center gap-0.5 flex-shrink-0">
                                <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> {exp.rating}
                              </span>
                            </div>
                            <p className="text-xs text-text-secondary truncate">{exp.description}</p>
                          </div>
                        </li>
                      ))
                  ) : (
                    <li className="p-3 rounded-xl bg-offwhite">
                      <span className="font-semibold text-navy block">Parks, Markets &amp; Walks</span>
                      Discover iconic neighbourhoods and local markets in {dest.name}
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </div>

          {/* Right Sidebar: Weather + Daily Cost + Map */}
          <div className="space-y-6">
            {/* Weather Widget */}
            <div className="card p-6 bg-gradient-to-br from-navy to-navy-700 text-white border-none">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-heading font-bold text-base flex items-center gap-2">
                  <CloudSun className="w-5 h-5 text-accent" /> Local Weather
                </h3>
                <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/15">
                  {dest.weather?.source === 'openweather' ? 'Live' : 'Demo'}
                </span>
              </div>
              <div className="flex items-end justify-between mb-4">
                <div>
                  <p className="font-heading font-extrabold text-4xl">
                    {dest.weather?.tempC ?? 22}°C
                  </p>
                  <p className="text-sm text-white/80">{dest.weather?.condition || 'Clear'}</p>
                </div>
                <div className="text-right text-xs text-white/75 space-y-1">
                  <p className="flex items-center justify-end gap-1">
                    <Droplets className="w-3.5 h-3.5" /> {dest.weather?.humidity ?? 60}% humidity
                  </p>
                  <p className="flex items-center justify-end gap-1">
                    <Wind className="w-3.5 h-3.5" /> {dest.weather?.windKmh ?? 12} km/h
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-4 border-t border-white/15 text-center">
                {(dest.weather?.forecast || []).map(f => (
                  <div key={f.day} className="p-2 rounded-xl bg-white/10">
                    <p className="text-[11px] text-white/70">{f.day}</p>
                    <p className="font-heading font-bold text-sm mt-0.5">{f.tempC}°C</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Daily Expense Estimate */}
            <div className="card p-6">
              <h3 className="font-heading font-bold text-lg text-navy mb-4">Estimated Daily Expenses</h3>
              <div className="space-y-3 text-sm font-body">
                {[
                  { label: 'Accommodation', pct: 0.45 },
                  { label: 'Food & Dining', pct: 0.25 },
                  { label: 'Local Transport', pct: 0.15 },
                  { label: 'Attractions', pct: 0.15 },
                ].map(item => (
                  <div key={item.label} className="flex items-center justify-between">
                    <span className="text-text-secondary">{item.label}</span>
                    <span className="font-semibold text-navy">
                      {format(Math.round(dest.estimatedDailyBudget * item.pct), 'USD')}
                    </span>
                  </div>
                ))}
                <div className="pt-3 border-t border-gray-100 flex items-center justify-between font-heading font-bold text-navy">
                  <span>Estimated Total / Day</span>
                  <span className="text-blue-primary">{format(dest.estimatedDailyBudget, 'USD')}</span>
                </div>
              </div>
            </div>

            {/* Interactive Destination Map */}
            <div className="card overflow-hidden">
              <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                <h3 className="font-heading font-bold text-base text-navy">Destination Map</h3>
                <span className="text-xs text-text-secondary font-body">
                  {dest.latitude.toFixed(2)}, {dest.longitude.toFixed(2)}
                </span>
              </div>
              {hasMapsKey ? (
                <iframe
                  title={`${dest.name} map`}
                  className="w-full h-56 border-0"
                  loading="lazy"
                  src={`https://www.google.com/maps/embed/v1/place?key=${mapsKey}&q=${dest.latitude},${dest.longitude}`}
                />
              ) : (
                <iframe
                  title={`${dest.name} OpenStreetMap`}
                  className="w-full h-56 border-0"
                  loading="lazy"
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${dest.longitude - 0.15},${dest.latitude - 0.1},${dest.longitude + 0.15},${dest.latitude + 0.1}&layer=mapnik&marker=${dest.latitude},${dest.longitude}`}
                />
              )}
            </div>
          </div>
        </div>

        {/* Similar Destinations */}
        {dest.similarDestinations && dest.similarDestinations.length > 0 && (
          <section>
            <h2 className="font-heading font-bold text-2xl text-navy mb-6">Similar Destinations</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {dest.similarDestinations.map(sim => (
                <DestinationCard
                  key={sim.id}
                  destination={sim}
                  onClick={simId => navigate(`/destination/${simId}`)}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      <PlaceDetailModal
        place={activePlace}
        destinationName={dest.name}
        onClose={() => setActivePlace(null)}
      />
    </div>
  );
}
