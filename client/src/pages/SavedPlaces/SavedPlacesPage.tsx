import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, MapPin, Trash2, Plus, ArrowRight } from 'lucide-react';
import { savedPlaceAPI } from '../../services/api';
import { SavedPlace } from '../../types';
import PageHeader from '../../components/common/PageHeader';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import { useCurrency } from '../../hooks/useCurrency';
import { cn } from '../../utils';

export default function SavedPlacesPage() {
  const navigate = useNavigate();
  const { format } = useCurrency();
  const [items, setItems] = useState<SavedPlace[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'DESTINATIONS' | 'ATTRACTIONS'>('ALL');

  const loadSaved = async () => {
    setLoading(true);
    try {
      const res = await savedPlaceAPI.getAll();
      setItems(res.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSaved();
  }, []);

  const handleRemove = async (id: string) => {
    await savedPlaceAPI.remove(id);
    setItems(prev => prev.filter(item => item.id !== id));
  };

  const filtered = items.filter(item => {
    if (filter === 'DESTINATIONS') return !!item.destination;
    if (filter === 'ATTRACTIONS') return !!item.attraction;
    return true;
  });

  return (
    <div className="page-container py-10">
      <PageHeader
        title="Saved Places"
        subtitle="Your personal wishlist of destinations, landmarks and experiences."
      />

      <div className="flex items-center gap-2 mb-8">
        {(['ALL', 'DESTINATIONS', 'ATTRACTIONS'] as const).map(tab => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={cn(
              'px-4 py-2 rounded-full text-xs font-body font-semibold transition-colors',
              filter === tab
                ? 'bg-navy text-white'
                : 'bg-white text-text-secondary border border-gray-200 hover:border-navy/30'
            )}
          >
            {tab === 'ALL' ? 'All Saved' : tab === 'DESTINATIONS' ? 'Destinations' : 'Attractions'}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner size="lg" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Heart className="w-8 h-8" />}
          title="No saved places yet"
          description="Tap the heart icon on any destination in Explore to save it to your travel wishlist."
          actionLabel="Explore Destinations"
          onAction={() => navigate('/explore')}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map(item => {
            const place = item.destination || item.attraction;
            if (!place) return null;
            const isDest = !!item.destination;
            return (
              <div key={item.id} className="card-hover flex flex-col">
                <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
                  <img
                    src={place.imageUrl}
                    alt={place.name}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-3 left-3 badge bg-white/90 text-navy">
                    {place.category}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemove(item.id)}
                    title="Remove from saved"
                    className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 flex items-center justify-center text-red-500 hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-heading font-bold text-lg text-navy">{place.name}</h3>
                    {item.destination && (
                      <p className="text-xs text-text-secondary flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-blue-primary" />
                        {item.destination.country} • {format(item.destination.estimatedDailyBudget, 'USD')}/day
                      </p>
                    )}
                    <p className="text-sm font-body text-text-secondary mt-3 line-clamp-2">
                      {place.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-4 mt-4 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() =>
                        navigate(isDest ? `/plan-trip?destination=${place.id}` : '/plan-trip')
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-primary hover:underline"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add to Trip
                    </button>
                    {isDest && (
                      <button
                        type="button"
                        onClick={() => navigate(`/destination/${place.id}`)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-navy hover:text-blue-primary"
                      >
                        View details <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
