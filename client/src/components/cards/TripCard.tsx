import { motion } from 'motion/react';
import { Calendar, Users, Wallet, Trash2, Copy, ArrowRight, MapPin } from 'lucide-react';
import { Trip } from '../../types';
import { useCurrency } from '../../hooks/useCurrency';
import { cn, formatDate, getDaysCount, statusColors } from '../../utils';

interface TripCardProps {
  trip: Trip;
  onView: (id: string) => void;
  onDelete: (id: string) => void;
  onDuplicate?: (id: string) => void;
}

export default function TripCard({ trip, onView, onDelete, onDuplicate }: TripCardProps) {
  const daysCount = getDaysCount(trip.startDate, trip.endDate);
  const { format } = useCurrency();

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className="card-hover flex flex-col h-full group"
    >
      <div
        onClick={() => onView(trip.id)}
        className="relative aspect-[16/10] overflow-hidden bg-gray-100 cursor-pointer"
      >
        <img
          src={trip.destination?.imageUrl || 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=800'}
          alt={trip.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-navy/65 via-navy/10 to-transparent" />
        <div className="absolute top-3 left-3">
          <span className={cn('badge font-semibold', statusColors[trip.status] || statusColors.DRAFT)}>
            {trip.status}
          </span>
        </div>
        <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-sm text-xs font-semibold text-navy">
          {daysCount} {daysCount === 1 ? 'Day' : 'Days'}
        </div>
        <div className="absolute bottom-3 left-4 right-4 text-white">
          <h3 className="font-heading font-bold text-lg leading-tight truncate">{trip.name}</h3>
          <p className="text-xs text-white/85 flex items-center gap-1 mt-0.5">
            <MapPin className="w-3 h-3" />
            {trip.destination?.name}, {trip.destination?.country}
          </p>
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
        <div className="grid grid-cols-2 gap-3 text-xs font-body text-text-secondary">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-blue-primary flex-shrink-0" />
            <span className="truncate">{formatDate(trip.startDate, 'MMM dd')} – {formatDate(trip.endDate, 'MMM dd')}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-blue-primary flex-shrink-0" />
            <span>{trip.travellerCount} {trip.travellerCount === 1 ? 'Traveller' : 'Travellers'}</span>
          </div>
          <div className="flex items-center gap-1.5 col-span-2">
            <Wallet className="w-3.5 h-3.5 text-accent flex-shrink-0" />
            <span className="font-semibold text-navy">{format(trip.totalBudget, trip.currency)}</span>
            <span>budget</span>
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-gray-100">
          <div className="flex items-center gap-1">
            {onDuplicate && (
              <button
                type="button"
                onClick={() => onDuplicate(trip.id)}
                title="Duplicate trip"
                className="p-2 rounded-lg text-text-secondary hover:bg-sky hover:text-navy transition-colors"
              >
                <Copy className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onDelete(trip.id)}
              title="Delete trip"
              className="p-2 rounded-lg text-text-secondary hover:bg-red-50 hover:text-red-500 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => onView(trip.id)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-primary hover:gap-2.5 transition-all"
          >
            Continue planning
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
