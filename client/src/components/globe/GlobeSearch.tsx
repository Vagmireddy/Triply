import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, MapPin, X, Globe, Plus } from 'lucide-react';
import { Destination, GlobalDestinationCandidate } from '../../types';
import { destinationAPI } from '../../services/api';
import Spinner from '../common/Spinner';

interface GlobeSearchProps {
  destinations: Destination[];
  onSelectDestination: (dest: Destination) => void;
  onImportGlobal?: (created: Destination) => void;
}

export default function GlobeSearch({
  destinations,
  onSelectDestination,
  onImportGlobal,
}: GlobeSearchProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [globalHits, setGlobalHits] = useState<GlobalDestinationCandidate[]>([]);
  const [searchingGlobal, setSearchingGlobal] = useState(false);
  const [importingId, setImportingId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const clean = query.trim().toLowerCase();
  const matches = clean
    ? destinations
        .filter(d =>
          `${d.name} ${d.country} ${d.region || ''} ${d.category}`
            .toLowerCase()
            .includes(clean)
        )
        .slice(0, 7)
    : destinations.slice(0, 6);

  const handleGlobalLookup = async () => {
    if (query.trim().length < 2) return;
    setSearchingGlobal(true);
    try {
      const res = await destinationAPI.searchGlobal(query.trim());
      setGlobalHits(res.data.data?.global || []);
    } catch {
      setGlobalHits([]);
    } finally {
      setSearchingGlobal(false);
    }
  };

  const handlePickGlobal = async (cand: GlobalDestinationCandidate) => {
    setImportingId(cand.externalId);
    try {
      const res = await destinationAPI.resolve(cand as unknown as Record<string, unknown>);
      const created = res.data.data as Destination;
      if (created?.id) {
        onImportGlobal?.(created);
        onSelectDestination(created);
        setGlobalHits([]);
        setQuery(created.name);
        setOpen(false);
      }
    } finally {
      setImportingId(null);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full max-w-md z-30">
      <div className="relative flex items-center bg-[#0B172E]/85 backdrop-blur-xl border border-white/15 rounded-2xl shadow-2xl focus-within:border-blue-primary/70 transition-colors">
        <Search className="w-4 h-4 text-sky/80 ml-4 flex-shrink-0" />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={e => {
            setQuery(e.target.value);
            setGlobalHits([]);
            setOpen(true);
          }}
          onKeyDown={e => {
            if (e.key === 'Enter' && matches.length > 0) {
              e.preventDefault();
              onSelectDestination(matches[0]);
              setOpen(false);
            } else if (e.key === 'Enter' && matches.length === 0) {
              e.preventDefault();
              handleGlobalLookup();
            }
          }}
          placeholder="Search city, country, or destination..."
          aria-label="Search destinations on globe"
          className="w-full bg-transparent px-3 py-3 text-sm font-body text-white placeholder:text-white/45 focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setGlobalHits([]);
            }}
            aria-label="Clear search"
            className="p-2 mr-1.5 text-white/50 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="absolute left-0 right-0 mt-2 rounded-2xl bg-[#0B172E]/95 backdrop-blur-xl border border-white/15 shadow-2xl overflow-hidden max-h-80 overflow-y-auto"
          >
            {matches.length > 0 && (
              <div className="p-1.5">
                <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/45">
                  {clean ? 'Matching Destinations' : 'Suggested Destinations'}
                </p>
                {matches.map(dest => (
                  <button
                    key={dest.id}
                    type="button"
                    onClick={() => {
                      onSelectDestination(dest);
                      setQuery(dest.name);
                      setOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-white/10 transition-colors text-left"
                  >
                    <img
                      src={dest.imageUrl}
                      alt={dest.name}
                      className="w-9 h-9 rounded-lg object-cover flex-shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-heading font-semibold text-xs text-white truncate">{dest.name}</p>
                      <p className="text-[11px] text-white/60 flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-accent" /> {dest.country} • {dest.category}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {clean.length >= 2 && (
              <div className="border-t border-white/10 p-2">
                {globalHits.length === 0 ? (
                  <button
                    type="button"
                    onClick={handleGlobalLookup}
                    disabled={searchingGlobal}
                    className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-blue-primary/20 hover:bg-blue-primary/35 text-xs font-semibold text-sky transition-colors"
                  >
                    {searchingGlobal ? (
                      <Spinner size="sm" />
                    ) : (
                      <>
                        <Globe className="w-3.5 h-3.5" />
                        Search &ldquo;{query.trim()}&rdquo; anywhere on Earth
                      </>
                    )}
                  </button>
                ) : (
                  <div className="space-y-1">
                    <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-sky">
                      Worldwide Places — click to fly to location
                    </p>
                    {globalHits.map(cand => (
                      <button
                        key={cand.externalId}
                        type="button"
                        disabled={importingId === cand.externalId}
                        onClick={() => handlePickGlobal(cand)}
                        className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-white/10 text-left transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={cand.imageUrl}
                            alt={cand.name}
                            className="w-8 h-8 rounded-lg object-cover flex-shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-heading font-semibold text-xs text-white truncate">
                              {cand.name}
                            </p>
                            <p className="text-[11px] text-white/60 truncate">{cand.country}</p>
                          </div>
                        </div>
                        <span className="text-[11px] font-semibold text-accent flex items-center gap-0.5 flex-shrink-0">
                          {importingId === cand.externalId ? 'Loading...' : <><Plus className="w-3 h-3" /> Fly here</>}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
