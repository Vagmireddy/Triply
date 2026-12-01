import { motion } from 'motion/react';
import { cn } from '../../utils';
import { GLOBE_CATEGORIES, GlobeCategory } from './GlobeMarker';

interface GlobeFiltersProps {
  activeCategory: GlobeCategory;
  onChange: (category: GlobeCategory) => void;
  matchCount: number;
  totalCount: number;
}

export default function GlobeFilters({
  activeCategory,
  onChange,
  matchCount,
  totalCount,
}: GlobeFiltersProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {GLOBE_CATEGORIES.map(cat => {
          const active = activeCategory === cat;
          return (
            <motion.button
              key={cat}
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => onChange(cat)}
              className={cn(
                'px-3.5 py-1.5 rounded-full text-xs font-body font-semibold whitespace-nowrap transition-all border',
                active
                  ? 'bg-blue-primary text-white border-blue-primary shadow-lg shadow-blue-primary/30'
                  : 'bg-[#0B172E]/75 backdrop-blur-md text-white/75 border-white/15 hover:text-white hover:border-white/30'
              )}
            >
              {cat}
            </motion.button>
          );
        })}
      </div>
      <p className="text-[11px] font-body text-white/55">
        {activeCategory === 'All'
          ? `Showing all ${totalCount} destinations with coordinates`
          : `Highlighting ${matchCount} of ${totalCount} destinations matching “${activeCategory}”`}
      </p>
    </div>
  );
}
