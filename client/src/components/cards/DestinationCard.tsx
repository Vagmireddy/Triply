import React from 'react';
import { motion } from 'motion/react';
import { Heart, MapPin, ArrowRight } from 'lucide-react';
import { Destination } from '../../types';
import { useCurrency } from '../../hooks/useCurrency';
import { categoryColors, cn } from '../../utils';

interface DestinationCardProps {
  destination: Destination;
  onSave?: (e: React.MouseEvent, id: string) => void;
  isSaved?: boolean;
  onClick?: (id: string) => void;
}

export default function DestinationCard({ destination, onSave, isSaved = false, onClick }: DestinationCardProps) {
  const { format } = useCurrency();
  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      onClick={() => onClick?.(destination.id)}
      className="card-hover cursor-pointer group flex flex-col h-full"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
        <img
          src={destination.imageUrl}
          alt={`${destination.name}, ${destination.country}`}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-navy/50 via-transparent to-transparent" />

        <div className="absolute top-3 left-3">
          <span className={cn('badge backdrop-blur-sm bg-white/90', categoryColors[destination.category] || 'bg-sky text-navy')}>
            {destination.category}
          </span>
        </div>

        {onSave && (
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              onSave(e, destination.id);
            }}
            aria-label={isSaved ? 'Remove from saved' : 'Save destination'}
            className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-sm hover:scale-110 transition-transform"
          >
            <Heart
              className={cn('w-4 h-4 transition-colors', isSaved ? 'fill-red-500 text-red-500' : 'text-navy')}
            />
          </button>
        )}

        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between text-white">
          <div>
            <h3 className="font-heading font-bold text-lg leading-tight">{destination.name}</h3>
            <p className="text-xs text-white/85 flex items-center gap-1 mt-0.5">
              <MapPin className="w-3 h-3" />
              {destination.country}
            </p>
          </div>
          <div className="text-right">
            <span className="text-[10px] uppercase tracking-wider text-white/80 block">From</span>
            <span className="font-heading font-bold text-sm text-amber-300">
              {format(destination.estimatedDailyBudget, 'USD')}/day
            </span>
          </div>
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between">
        <p className="font-body text-sm text-text-secondary line-clamp-2 mb-4">
          {destination.description}
        </p>
        <div className="flex items-center justify-between pt-3 border-t border-gray-100">
          <span className="text-xs font-body text-text-secondary">
            {destination._count?.attractions ? `${destination._count.attractions} attractions` : 'Explore guide'}
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-primary group-hover:gap-2 transition-all">
            View details
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>
    </motion.div>
  );
}
