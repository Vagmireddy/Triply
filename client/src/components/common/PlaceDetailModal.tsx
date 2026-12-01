import { ExternalLink, MapPin, Star, Clock, Wallet, Plus, Check, Camera, MessageSquareQuote } from 'lucide-react';
import Modal from './Modal';
import Button from './Button';
import { RecommendedPlace } from '../../types';
import { useCurrency } from '../../hooks/useCurrency';

interface PlaceDetailModalProps {
  place: RecommendedPlace | null;
  destinationName?: string;
  currency?: string;
  onClose: () => void;
  onAddToDay?: (place: RecommendedPlace) => void;
  alreadyAdded?: boolean;
  dayNumber?: number;
}

const FALLBACK_IMG = 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=900&q=80';

export default function PlaceDetailModal({
  place,
  destinationName,
  onClose,
  onAddToDay,
  alreadyAdded = false,
  dayNumber,
}: PlaceDetailModalProps) {
  const { format } = useCurrency();
  if (!place) return null;

  const googleMapsUrl =
    place.googleMapsUri ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${place.name}${destinationName ? `, ${destinationName}` : ''}`
    )}`;
  const reviewsUrl = place.googleReviewsUri || googleMapsUrl;
  const photosUrl = place.googlePhotosUri || googleMapsUrl;

  const mapsKey = import.meta.env.VITE_GOOGLE_MAPS_KEY;
  const hasMapsKey = mapsKey && mapsKey !== 'your-google-maps-key';

  return (
    <Modal isOpen={!!place} onClose={onClose} title={place.name} size="lg">
      <div className="space-y-5">
        {/* Photo Header */}
        <div className="relative h-60 sm:h-72 rounded-2xl overflow-hidden bg-gray-100">
          <img
            src={place.photoUrl || FALLBACK_IMG}
            alt={place.name}
            onError={e => {
              (e.currentTarget as HTMLImageElement).src = FALLBACK_IMG;
            }}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-navy/70 via-transparent to-transparent" />
          <div className="absolute top-3 left-3 flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-white/95 text-navy text-xs font-semibold shadow-sm">
              {place.category}
            </span>
            {place.source === 'google' && (
              <span className="px-2.5 py-1 rounded-full bg-blue-primary text-white text-[11px] font-semibold shadow-sm">
                Google Places
              </span>
            )}
          </div>
          <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-sm text-xs font-bold">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {place.rating}
                {place.ratingCount ? (
                  <span className="font-normal text-white/85 ml-1">
                    ({place.ratingCount.toLocaleString()} reviews)
                  </span>
                ) : null}
              </span>
            </div>
          </div>
        </div>

        {/* Description & Meta */}
        <div className="space-y-3">
          <p className="text-sm font-body text-text-secondary leading-relaxed">
            {place.description}
          </p>

          {place.reviewSummary && (
            <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/70 space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
                <MessageSquareQuote className="w-3.5 h-3.5" /> What Visitors Say (Google Reviews)
              </p>
              <p className="text-xs font-body text-navy/85 leading-relaxed">
                {place.reviewSummary}
              </p>
            </div>
          )}

          <div className="flex flex-wrap gap-3 text-xs font-body text-navy pt-1">
            {place.address && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-offwhite">
                <MapPin className="w-3.5 h-3.5 text-blue-primary" />
                {place.address}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-offwhite">
              <Clock className="w-3.5 h-3.5 text-blue-primary" />
              Suggested time: {place.duration}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-offwhite">
              <Wallet className="w-3.5 h-3.5 text-accent" />
              Est. cost: {place.estimatedCost > 0 ? format(place.estimatedCost, 'USD') : 'Free'}
            </span>
          </div>
        </div>

        {/* Mini Location Map */}
        <div className="rounded-xl overflow-hidden border border-gray-200 h-44">
          {hasMapsKey ? (
            <iframe
              title={place.name}
              className="w-full h-full border-0"
              src={`https://www.google.com/maps/embed/v1/place?key=${mapsKey}&q=${encodeURIComponent(
                `${place.name} ${destinationName || ''}`
              )}`}
            />
          ) : (
            <iframe
              title={place.name}
              className="w-full h-full border-0"
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${place.longitude - 0.025},${place.latitude - 0.015},${place.longitude + 0.025},${place.latitude + 0.015}&layer=mapnik&marker=${place.latitude},${place.longitude}`}
            />
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 border-t border-gray-100">
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={reviewsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 hover:border-blue-primary hover:bg-blue-50/50 text-xs font-semibold text-navy transition-all"
            >
              <ExternalLink className="w-3.5 h-3.5 text-blue-primary" />
              Google Reviews
            </a>
            <a
              href={photosUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 hover:border-blue-primary hover:bg-blue-50/50 text-xs font-semibold text-navy transition-all"
            >
              <Camera className="w-3.5 h-3.5 text-accent" />
              Google Photos
            </a>
          </div>

          {onAddToDay && (
            <Button
              disabled={alreadyAdded}
              onClick={() => {
                onAddToDay(place);
                onClose();
              }}
              leftIcon={alreadyAdded ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            >
              {alreadyAdded ? `Already in Day ${dayNumber}` : `Add to Day ${dayNumber}`}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
