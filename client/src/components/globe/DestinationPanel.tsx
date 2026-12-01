import { motion, AnimatePresence } from 'motion/react';
import { X, MapPin, Heart, ArrowRight, Route, Check, Calendar, Wallet } from 'lucide-react';
import { Destination } from '../../types';
import { useCurrency } from '../../hooks/useCurrency';
import { cn } from '../../utils';

interface DestinationPanelProps {
  destination: Destination | null;
  isSaved: boolean;
  isInRoute: boolean;
  saving?: boolean;
  onClose: () => void;
  onSave: (destinationId: string) => void;
  onToggleRoute: (destination: Destination) => void;
  onExplore: (destinationId: string) => void;
}

const FALLBACK_DEST_IMG = 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=900&q=80';

export default function DestinationPanel({
  destination,
  isSaved,
  isInRoute,
  saving = false,
  onClose,
  onSave,
  onToggleRoute,
  onExplore,
}: DestinationPanelProps) {
  const { format } = useCurrency();
  return (
    <AnimatePresence>
      {destination && (
        <motion.aside
          key={destination.id}
          initial={{ opacity: 0, x: 28, scale: 0.97 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: 28, scale: 0.97 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="w-full sm:w-96 rounded-3xl overflow-hidden bg-[#0B172E]/90 backdrop-blur-2xl border border-white/15 shadow-2xl text-white"
        >
          {/* Image Banner */}
          <div className="relative h-48 overflow-hidden bg-navy-800">
            <img
              src={destination.imageUrl || FALLBACK_DEST_IMG}
              alt={destination.name}
              onError={e => {
                (e.currentTarget as HTMLImageElement).src = FALLBACK_DEST_IMG;
              }}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B172E] via-[#0B172E]/25 to-transparent" />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close destination panel"
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/45 hover:bg-black/70 backdrop-blur-md flex items-center justify-center text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-[11px] font-semibold text-white">
              {destination.category}
            </span>
            <div className="absolute bottom-3 left-5 right-5">
              <h3 className="font-heading font-extrabold text-2xl leading-tight">
                {destination.name}
              </h3>
              <p className="text-xs text-sky/90 flex items-center gap-1 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-accent" />
                {destination.country}
                {destination.region && destination.region !== destination.country
                  ? ` • ${destination.region}`
                  : ''}
              </p>
            </div>
          </div>

          {/* Content */}
          <div className="p-5 space-y-4">
            <p className="text-xs sm:text-sm font-body text-white/75 leading-relaxed line-clamp-3">
              {destination.description}
            </p>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[10px] uppercase tracking-wider text-white/50 flex items-center gap-1">
                  <Wallet className="w-3 h-3 text-accent" /> Daily Estimate
                </span>
                <p className="font-heading font-bold text-sm text-white mt-0.5">
                  {format(destination.estimatedDailyBudget, 'USD')}/day
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[10px] uppercase tracking-wider text-white/50 flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-sky" /> Best Season
                </span>
                <p className="font-heading font-bold text-xs text-white mt-1 truncate">
                  {destination.bestTimeToVisit || 'Year-round'}
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                disabled={saving}
                onClick={() => onSave(destination.id)}
                className={cn(
                  'flex-1 py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border transition-all',
                  isSaved
                    ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                    : 'bg-white/10 border-white/15 text-white hover:bg-white/20'
                )}
              >
                <Heart className={cn('w-3.5 h-3.5', isSaved && 'fill-rose-400 text-rose-400')} />
                {isSaved ? 'Saved' : 'Save Destination'}
              </button>

              <button
                type="button"
                onClick={() => onToggleRoute(destination)}
                className={cn(
                  'flex-1 py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border transition-all',
                  isInRoute
                    ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                    : 'bg-white/10 border-white/15 text-white hover:bg-white/20'
                )}
              >
                {isInRoute ? <Check className="w-3.5 h-3.5" /> : <Route className="w-3.5 h-3.5 text-sky" />}
                {isInRoute ? 'In Route' : 'Add to Route'}
              </button>
            </div>

            <button
              type="button"
              onClick={() => onExplore(destination.id)}
              className="w-full py-3 px-4 rounded-xl bg-blue-primary hover:bg-blue-600 text-white font-body font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-blue-primary/30 transition-all"
            >
              Explore Destination
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
