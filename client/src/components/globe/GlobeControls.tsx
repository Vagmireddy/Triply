import {
  ZoomIn, ZoomOut, RotateCcw, Play, Pause, Route,
  Globe, Map, Trash2, ExternalLink, X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Destination } from '../../types';
import { cn } from '../../utils';

interface GlobeControlsProps {
  autoRotate: boolean;
  onToggleAutoRotate: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
  use2DFallback: boolean;
  onToggle2D: () => void;
  routeMode: boolean;
  onToggleRouteMode: () => void;
  routeDestinations: Destination[];
  onRemoveRouteStop: (id: string) => void;
  onClearRoute: () => void;
  onSelectRouteStop: (dest: Destination) => void;
}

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

export default function GlobeControls({
  autoRotate,
  onToggleAutoRotate,
  onZoomIn,
  onZoomOut,
  onReset,
  use2DFallback,
  onToggle2D,
  routeMode,
  onToggleRouteMode,
  routeDestinations,
  onRemoveRouteStop,
  onClearRoute,
  onSelectRouteStop,
}: GlobeControlsProps) {
  let totalKm = 0;
  for (let i = 1; i < routeDestinations.length; i++) {
    totalKm += haversineKm(
      routeDestinations[i - 1].latitude,
      routeDestinations[i - 1].longitude,
      routeDestinations[i].latitude,
      routeDestinations[i].longitude
    );
  }

  const googleMapsMultiUrl =
    routeDestinations.length >= 2
      ? `https://www.google.com/maps/dir/${routeDestinations
          .map(d => `${d.latitude},${d.longitude}`)
          .join('/')}`
      : null;

  return (
    <div className="flex flex-col gap-3 items-start">
      {/* Control Buttons Pill */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-[#0B172E]/85 backdrop-blur-xl border border-white/15 shadow-2xl">
        <button
          type="button"
          onClick={onZoomIn}
          title="Zoom in"
          aria-label="Zoom in"
          className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onZoomOut}
          title="Zoom out"
          aria-label="Zoom out"
          className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <div className="w-px h-5 bg-white/15" />
        <button
          type="button"
          onClick={onToggleAutoRotate}
          title={autoRotate ? 'Pause rotation' : 'Resume rotation'}
          aria-label={autoRotate ? 'Pause rotation' : 'Resume rotation'}
          className={cn(
            'px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors',
            autoRotate
              ? 'bg-white/15 text-sky'
              : 'text-white/70 hover:text-white hover:bg-white/10'
          )}
        >
          {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">{autoRotate ? 'Auto-Spin' : 'Paused'}</span>
        </button>
        <button
          type="button"
          onClick={onReset}
          title="Reset globe position"
          aria-label="Reset globe position"
          className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-white/80 hover:text-white hover:bg-white/10 flex items-center gap-1.5 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Reset</span>
        </button>
        <div className="w-px h-5 bg-white/15" />
        <button
          type="button"
          onClick={onToggleRouteMode}
          className={cn(
            'px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all',
            routeMode || routeDestinations.length > 0
              ? 'bg-accent text-navy shadow-md'
              : 'text-white/80 hover:text-white hover:bg-white/10'
          )}
        >
          <Route className="w-3.5 h-3.5" />
          <span>Travel Routes</span>
          {routeDestinations.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-navy text-white text-[10px] font-bold">
              {routeDestinations.length}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={onToggle2D}
          title={use2DFallback ? 'Switch to 3D Globe' : 'Switch to 2D Map Fallback'}
          className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-white/70 hover:text-white hover:bg-white/10 flex items-center gap-1 transition-colors"
        >
          {use2DFallback ? <Globe className="w-3.5 h-3.5 text-sky" /> : <Map className="w-3.5 h-3.5" />}
          <span>{use2DFallback ? '3D' : '2D'}</span>
        </button>
      </div>

      {/* Multi-Destination Route Drawer */}
      <AnimatePresence>
        {(routeMode || routeDestinations.length > 0) && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="w-full max-w-md rounded-2xl bg-[#0B172E]/90 backdrop-blur-xl border border-white/15 p-3.5 text-white shadow-2xl space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-heading font-bold flex items-center gap-1.5">
                <Route className="w-3.5 h-3.5 text-accent" />
                Visual Route Builder ({routeDestinations.length} stops)
              </span>
              {routeDestinations.length > 0 && (
                <button
                  type="button"
                  onClick={onClearRoute}
                  className="text-[11px] text-rose-300 hover:text-rose-200 flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" /> Clear
                </button>
              )}
            </div>

            {routeDestinations.length === 0 ? (
              <p className="text-[11px] text-white/65 leading-relaxed">
                Click any marker on the globe to add destinations and visualise curved global flight paths.
              </p>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-1.5">
                  {routeDestinations.map((stop, idx) => (
                    <div
                      key={stop.id}
                      className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full bg-white/10 border border-white/15 text-[11px]"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectRouteStop(stop)}
                        className="font-semibold hover:text-sky transition-colors"
                      >
                        {idx + 1}. {stop.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveRouteStop(stop.id)}
                        aria-label={`Remove ${stop.name}`}
                        className="p-0.5 rounded-full hover:bg-white/20 text-white/70 hover:text-white"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-1.5 border-t border-white/10 text-[11px] text-white/70">
                  <span>
                    {routeDestinations.length >= 2
                      ? `Curved discovery distance: ${Math.round(totalKm).toLocaleString()} km`
                      : 'Select 1 more stop to draw a curved route arc'}
                  </span>
                  {googleMapsMultiUrl && (
                    <a
                      href={googleMapsMultiUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sky hover:underline font-semibold inline-flex items-center gap-1"
                    >
                      Google Maps <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
