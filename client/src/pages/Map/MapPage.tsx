import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, MapPin, Navigation, Clock, Plus, Info } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { fetchDestinations } from '../../store/slices/destinationSlice';
import { Destination } from '../../types';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import { useCurrency } from '../../hooks/useCurrency';
import { cn } from '../../utils';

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

export default function MapPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { items: destinations, loading } = useAppSelector(state => state.destinations);
  const { format } = useCurrency();

  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Destination | null>(null);
  const [routeTarget, setRouteTarget] = useState<Destination | null>(null);

  useEffect(() => {
    dispatch(fetchDestinations({ limit: 30 }));
  }, [dispatch]);

  useEffect(() => {
    if (destinations.length > 0 && !selected) {
      setSelected(destinations[0]);
    }
  }, [destinations, selected]);

  const filtered = destinations.filter(d =>
    `${d.name} ${d.country} ${d.category}`.toLowerCase().includes(query.toLowerCase())
  );

  const mapsKey = import.meta.env.VITE_GOOGLE_MAPS_KEY;
  const hasMapsKey = mapsKey && mapsKey !== 'your-google-maps-key';

  const distanceKm =
    selected && routeTarget
      ? haversineKm(selected.latitude, selected.longitude, routeTarget.latitude, routeTarget.longitude)
      : 0;
  const estimatedFlightHours = distanceKm > 0 ? Math.max(1, Math.round(distanceKm / 750)) : 0;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-offwhite flex flex-col lg:flex-row">
      {/* Left Sidebar */}
      <aside className="w-full lg:w-[400px] bg-white border-r border-gray-100 flex flex-col h-auto lg:h-[calc(100vh-4rem)]">
        <div className="p-5 border-b border-gray-100 space-y-3">
          <h1 className="font-heading font-bold text-xl text-navy">Interactive Travel Map</h1>
          {!hasMapsKey && (
            <div className="p-3 rounded-xl bg-sky/40 border border-blue-100 text-xs text-navy flex items-start gap-2">
              <Info className="w-4 h-4 text-blue-primary flex-shrink-0 mt-0.5" />
              <span>
                Using OpenStreetMap preview. Add <code className="font-mono">VITE_GOOGLE_MAPS_KEY</code> for Google Maps routing.
              </span>
            </div>
          )}
          <div className="relative">
            <Search className="w-4 h-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search destinations..."
              className="input-field pl-9 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {loading ? (
            <div className="flex justify-center py-10">
              <Spinner />
            </div>
          ) : (
            filtered.map(dest => (
              <div
                key={dest.id}
                onClick={() => setSelected(dest)}
                className={cn(
                  'p-3 rounded-xl border cursor-pointer transition-all flex items-center gap-3',
                  selected?.id === dest.id
                    ? 'border-blue-primary bg-sky/30 shadow-sm'
                    : 'border-gray-100 hover:border-blue-primary/40 bg-white'
                )}
              >
                <img
                  src={dest.imageUrl}
                  alt={dest.name}
                  className="w-14 h-14 rounded-lg object-cover flex-shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="font-heading font-bold text-sm text-navy truncate">{dest.name}</h3>
                  <p className="text-xs text-text-secondary flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-blue-primary" /> {dest.country}
                  </p>
                  <p className="text-[11px] text-text-secondary mt-0.5">
                    {dest.latitude.toFixed(2)}°, {dest.longitude.toFixed(2)}°
                  </p>
                </div>
                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    setRouteTarget(dest);
                  }}
                  title="Compare route distance"
                  className={cn(
                    'px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors',
                    routeTarget?.id === dest.id
                      ? 'bg-accent text-white border-accent'
                      : 'border-gray-200 text-text-secondary hover:border-blue-primary hover:text-blue-primary'
                  )}
                >
                  Route To
                </button>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Right Map + Selected Location Overlay */}
      <div className="flex-1 relative min-h-[420px] lg:h-[calc(100vh-4rem)] bg-navy-900">
        {selected ? (
          hasMapsKey ? (
            <iframe
              title={`${selected.name} map`}
              className="w-full h-full border-0"
              src={`https://www.google.com/maps/embed/v1/place?key=${mapsKey}&q=${selected.latitude},${selected.longitude}`}
            />
          ) : (
            <iframe
              title={`${selected.name} OpenStreetMap`}
              className="w-full h-full border-0"
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${selected.longitude - 0.3},${selected.latitude - 0.2},${selected.longitude + 0.3},${selected.latitude + 0.2}&layer=mapnik&marker=${selected.latitude},${selected.longitude}`}
            />
          )
        ) : null}

        {/* Selected Location Card Overlay */}
        {selected && (
          <div className="absolute bottom-5 left-5 right-5 sm:right-auto sm:w-96 bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-gray-100 p-4">
            <div className="flex items-start gap-3">
              <img
                src={selected.imageUrl}
                alt={selected.name}
                className="w-20 h-20 rounded-xl object-cover flex-shrink-0"
              />
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-blue-primary">
                  {selected.category}
                </span>
                <h2 className="font-heading font-bold text-lg text-navy leading-tight">
                  {selected.name}, {selected.country}
                </h2>
                <p className="text-xs text-text-secondary mt-1">
                  Est. {format(selected.estimatedDailyBudget, 'USD')}/day
                </p>
              </div>
            </div>

            {routeTarget && routeTarget.id !== selected.id && (
              <div className="mt-3 p-3 rounded-xl bg-sky/40 flex items-center justify-between text-xs font-body text-navy">
                <span className="flex items-center gap-1.5 font-semibold">
                  <Navigation className="w-3.5 h-3.5 text-blue-primary" />
                  To {routeTarget.name}: {Math.round(distanceKm).toLocaleString()} km
                </span>
                <span className="flex items-center gap-1 text-text-secondary">
                  <Clock className="w-3.5 h-3.5" /> ~{estimatedFlightHours}h flight
                </span>
              </div>
            )}

            <div className="flex items-center gap-2 mt-4">
              <Button
                size="sm"
                fullWidth
                variant="secondary"
                onClick={() => navigate(`/destination/${selected.id}`)}
              >
                View Details
              </Button>
              <Button
                size="sm"
                fullWidth
                onClick={() => navigate(`/plan-trip?destination=${selected.id}`)}
                leftIcon={<Plus className="w-3.5 h-3.5" />}
              >
                Add to Trip
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
