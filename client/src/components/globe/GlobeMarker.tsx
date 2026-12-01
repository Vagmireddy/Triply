import { Destination } from '../../types';

export type GlobeCategory =
  | 'All'
  | 'Adventure'
  | 'Beaches'
  | 'Mountains'
  | 'Culture'
  | 'Historical Places'
  | 'Nature'
  | 'City Breaks'
  | 'Food and Experiences';

export const GLOBE_CATEGORIES: GlobeCategory[] = [
  'All',
  'Adventure',
  'Beaches',
  'Mountains',
  'Culture',
  'Historical Places',
  'Nature',
  'City Breaks',
  'Food and Experiences',
];

const CATEGORY_MAP: Record<GlobeCategory, string[]> = {
  All: [],
  Adventure: ['adventure'],
  Beaches: ['beach', 'beaches', 'island', 'coast'],
  Mountains: ['mountain', 'mountains', 'alps', 'alpine'],
  Culture: ['cultural', 'culture'],
  'Historical Places': ['historical', 'historical places', 'heritage'],
  Nature: ['nature', 'wildlife', 'national park'],
  'City Breaks': ['city', 'city breaks', 'urban'],
  'Food and Experiences': ['food', 'cultural', 'city breaks', 'experience'],
};

export function matchesGlobeCategory(destCategory: string, activeFilter: GlobeCategory): boolean {
  if (activeFilter === 'All') return true;
  const normalized = (destCategory || '').trim().toLowerCase();
  const targets = CATEGORY_MAP[activeFilter] || [];
  return targets.some(t => normalized === t || normalized.includes(t));
}

export function getMarkerColor(category: string, isSelected: boolean, isInRoute: boolean): string {
  if (isSelected) return '#F59E0B';
  if (isInRoute) return '#38BDF8';
  const lower = (category || '').toLowerCase();
  if (lower.includes('beach')) return '#38BDF8';
  if (lower.includes('mountain')) return '#34D399';
  if (lower.includes('adventure')) return '#FB923C';
  if (lower.includes('cultur') || lower.includes('histor')) return '#FBBF24';
  if (lower.includes('nature')) return '#2DD4BF';
  return '#60A5FA';
}

interface MarkerElementOptions {
  destination: Destination;
  isSelected: boolean;
  isHighlighted: boolean;
  isInRoute: boolean;
  routeIndex: number;
  showLabel: boolean;
  onSelect: (dest: Destination) => void;
  onHover?: (dest: Destination | null) => void;
}

/**
 * Builds a lightweight, glowing HTML marker element for react-globe.gl's htmlElementsData layer.
 */
export function createGlobeMarkerElement({
  destination,
  isSelected,
  isHighlighted,
  isInRoute,
  routeIndex,
  showLabel,
  onSelect,
  onHover,
}: MarkerElementOptions): HTMLElement {
  const wrapper = document.createElement('div');
  wrapper.style.position = 'relative';
  wrapper.style.display = 'flex';
  wrapper.style.alignItems = 'center';
  wrapper.style.gap = '6px';
  wrapper.style.cursor = 'pointer';
  wrapper.style.pointerEvents = 'auto';
  wrapper.style.transform = isSelected ? 'translate(-50%, -50%) scale(1.15)' : 'translate(-50%, -50%)';
  wrapper.style.opacity = isHighlighted || isSelected || isInRoute ? '1' : '0.26';
  wrapper.style.transition = 'opacity 250ms ease, transform 250ms ease';
  wrapper.setAttribute('role', 'button');
  wrapper.setAttribute('tabindex', '0');
  wrapper.setAttribute('aria-label', `${destination.name}, ${destination.country}`);

  const color = getMarkerColor(destination.category, isSelected, isInRoute);

  // Outer glow ring
  const pinWrap = document.createElement('span');
  pinWrap.style.position = 'relative';
  pinWrap.style.width = isSelected || isInRoute ? '14px' : '10px';
  pinWrap.style.height = isSelected || isInRoute ? '14px' : '10px';
  pinWrap.style.display = 'inline-flex';
  pinWrap.style.alignItems = 'center';
  pinWrap.style.justifyContent = 'center';

  if (isSelected || isInRoute) {
    const halo = document.createElement('span');
    halo.style.position = 'absolute';
    halo.style.inset = '-5px';
    halo.style.borderRadius = '9999px';
    halo.style.background = color;
    halo.style.opacity = '0.35';
    halo.style.boxShadow = `0 0 14px ${color}`;
    pinWrap.appendChild(halo);
  }

  const dot = document.createElement('span');
  dot.style.width = '100%';
  dot.style.height = '100%';
  dot.style.borderRadius = '9999px';
  dot.style.backgroundColor = color;
  dot.style.border = '2px solid #FFFFFF';
  dot.style.boxShadow = `0 0 10px ${color}`;
  pinWrap.appendChild(dot);

  wrapper.appendChild(pinWrap);

  if (showLabel || isSelected || isInRoute) {
    const label = document.createElement('span');
    label.style.padding = '3px 8px';
    label.style.borderRadius = '9999px';
    label.style.fontSize = '11px';
    label.style.fontWeight = '600';
    label.style.fontFamily = 'Inter, sans-serif';
    label.style.whiteSpace = 'nowrap';
    label.style.letterSpacing = '0.01em';
    label.style.backdropFilter = 'blur(8px)';
    label.style.color = isSelected ? '#0F172A' : '#F8FAFC';
    label.style.background = isSelected
      ? 'rgba(245, 158, 11, 0.95)'
      : isInRoute
        ? 'rgba(53, 106, 230, 0.92)'
        : 'rgba(15, 29, 56, 0.78)';
    label.style.border = isSelected
      ? '1px solid rgba(255,255,255,0.7)'
      : '1px solid rgba(255,255,255,0.2)';
    label.style.boxShadow = '0 4px 12px rgba(0,0,0,0.35)';
    label.textContent =
      isInRoute && routeIndex >= 0
        ? `${routeIndex + 1}. ${destination.name}`
        : destination.name;
    wrapper.appendChild(label);
  }

  wrapper.addEventListener('click', e => {
    e.stopPropagation();
    onSelect(destination);
  });

  wrapper.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect(destination);
    }
  });

  wrapper.addEventListener('mouseenter', () => {
    wrapper.style.transform = 'translate(-50%, -50%) scale(1.18)';
    onHover?.(destination);
  });

  wrapper.addEventListener('mouseleave', () => {
    wrapper.style.transform = isSelected ? 'translate(-50%, -50%) scale(1.15)' : 'translate(-50%, -50%)';
    onHover?.(null);
  });

  return wrapper;
}
