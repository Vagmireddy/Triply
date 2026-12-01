import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import Globe, { GlobeMethods } from 'react-globe.gl';
import * as THREE from 'three';
import { MapPin } from 'lucide-react';
import { Destination } from '../../types';
import {
  GlobeCategory,
  createGlobeMarkerElement,
  getMarkerColor,
  matchesGlobeCategory,
} from './GlobeMarker';

export interface InteractiveGlobeHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  resetView: () => void;
  focusOn: (lat: number, lng: number, altitude?: number) => void;
}

interface InteractiveGlobeProps {
  destinations: Destination[];
  selectedDestination: Destination | null;
  activeCategory: GlobeCategory;
  routeDestinations: Destination[];
  autoRotate: boolean;
  use2DFallback?: boolean;
  onSelectDestination: (dest: Destination) => void;
  onHoverDestination?: (dest: Destination | null) => void;
}

interface RouteArc {
  id: string;
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
  label: string;
}

function detectWebGLSupport(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

const DEFAULT_POV = { lat: 20, lng: 18, altitude: 2.25 };

const EARTH_TEXTURE_URL = 'https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg';
const EARTH_BUMP_URL = 'https://unpkg.com/three-globe/example/img/earth-topology.png';
const EARTH_CLOUDS_URL = 'https://unpkg.com/three-globe/example/img/earth-clouds.png';

function GlobeFallback2D({
  destinations,
  selectedDestination,
  activeCategory,
  routeDestinations,
  onSelectDestination,
}: {
  destinations: Destination[];
  selectedDestination: Destination | null;
  activeCategory: GlobeCategory;
  routeDestinations: Destination[];
  onSelectDestination: (dest: Destination) => void;
}) {
  const project = (lat: number, lng: number) => ({
    x: ((lng + 180) / 360) * 100,
    y: ((90 - lat) / 180) * 100,
  });

  return (
    <div className="relative w-full h-full bg-[#071329] overflow-hidden rounded-3xl border border-white/10">
      {/* Subtle World Map Background SVG Grid */}
      <svg
        viewBox="0 0 100 50"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
      >
        {[10, 20, 30, 40].map(y => (
          <line key={`h-${y}`} x1="0" y1={y} x2="100" y2={y} stroke="#356AE6" strokeWidth="0.15" />
        ))}
        {[15, 30, 45, 60, 75, 90].map(x => (
          <line key={`v-${x}`} x1={x} y1="0" x2={x} y2="50" stroke="#356AE6" strokeWidth="0.15" />
        ))}
        {routeDestinations.slice(0, -1).map((stop, idx) => {
          const next = routeDestinations[idx + 1];
          const p1 = project(stop.latitude, stop.longitude);
          const p2 = project(next.latitude, next.longitude);
          const midX = (p1.x + p2.x) / 2;
          const midY = Math.min(p1.y, p2.y) / 2 - 4;
          return (
            <path
              key={`${stop.id}-${next.id}`}
              d={`M ${p1.x} ${p1.y / 2} Q ${midX} ${Math.max(2, midY)} ${p2.x} ${p2.y / 2}`}
              fill="none"
              stroke="#F59E0B"
              strokeWidth="0.45"
              strokeDasharray="1 0.6"
            />
          );
        })}
      </svg>

      {destinations.map(dest => {
        const { x, y } = project(dest.latitude, dest.longitude);
        const isSelected = selectedDestination?.id === dest.id;
        const isMatch = matchesGlobeCategory(dest.category, activeCategory);
        return (
          <button
            key={dest.id}
            type="button"
            onClick={() => onSelectDestination(dest)}
            style={{ left: `${x}%`, top: `${y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 group z-10"
          >
            <span
              className="flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-semibold transition-all shadow-lg"
              style={{
                opacity: isMatch || isSelected ? 1 : 0.25,
                background: isSelected ? '#F59E0B' : 'rgba(15, 29, 56, 0.88)',
                color: isSelected ? '#0F172A' : '#FFFFFF',
                border: '1px solid rgba(255,255,255,0.25)',
              }}
            >
              <MapPin className="w-2.5 h-2.5" />
              {dest.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}

const InteractiveGlobe = forwardRef<InteractiveGlobeHandle, InteractiveGlobeProps>(
  function InteractiveGlobe(
    {
      destinations,
      selectedDestination,
      activeCategory,
      routeDestinations,
      autoRotate,
      use2DFallback = false,
      onSelectDestination,
      onHoverDestination,
    },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement>(null);
    const globeRef = useRef<GlobeMethods | undefined>(undefined);
    const cloudMeshRef = useRef<THREE.Mesh | null>(null);
    const cloudTextureRef = useRef<THREE.Texture | null>(null);
    const cloudAnimIdRef = useRef<number | null>(null);

    const [size, setSize] = useState({ width: 960, height: 680 });
    const [globeReady, setGlobeReady] = useState(false);
    const [webglSupported] = useState(() => detectWebGLSupport());
    const [reducedMotion, setReducedMotion] = useState(false);
    const [hoveredId, setHoveredId] = useState<string | null>(null);

    useEffect(() => {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      setReducedMotion(mq.matches);
      const listener = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
      mq.addEventListener('change', listener);
      return () => mq.removeEventListener('change', listener);
    }, []);

    // Responsive container sizing
    useEffect(() => {
      const el = containerRef.current;
      if (!el) return;
      const update = () => {
        setSize({
          width: Math.max(320, el.clientWidth),
          height: Math.max(420, el.clientHeight),
        });
      };
      update();
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }, []);

    // Valid destinations with coordinates only
    const validDestinations = useMemo(
      () =>
        destinations.filter(
          d =>
            typeof d.latitude === 'number' &&
            typeof d.longitude === 'number' &&
            Number.isFinite(d.latitude) &&
            Number.isFinite(d.longitude)
        ),
      [destinations]
    );

    const routeIds = useMemo(() => new Set(routeDestinations.map(r => r.id)), [routeDestinations]);

    const arcsData: RouteArc[] = useMemo(() => {
      if (routeDestinations.length < 2) return [];
      const arcs: RouteArc[] = [];
      for (let i = 0; i < routeDestinations.length - 1; i++) {
        const a = routeDestinations[i];
        const b = routeDestinations[i + 1];
        arcs.push({
          id: `${a.id}-${b.id}`,
          startLat: a.latitude,
          startLng: a.longitude,
          endLat: b.latitude,
          endLng: b.longitude,
          label: `${a.name} → ${b.name}`,
        });
      }
      return arcs;
    }, [routeDestinations]);

    const ringsData = useMemo(() => {
      const items: Destination[] = [];
      if (selectedDestination) items.push(selectedDestination);
      for (const r of routeDestinations) {
        if (r.id !== selectedDestination?.id) items.push(r);
      }
      return items;
    }, [selectedDestination, routeDestinations]);

    // Sync OrbitControls autoRotate
    useEffect(() => {
      const globe = globeRef.current;
      if (!globe || !globeReady) return;
      const controls = globe.controls();
      if (!controls) return;
      controls.autoRotate = autoRotate && !reducedMotion && !selectedDestination;
      controls.autoRotateSpeed = 0.45;
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.minDistance = 140;
      controls.maxDistance = 480;
    }, [autoRotate, reducedMotion, selectedDestination, globeReady]);

    // Smooth camera focus when selectedDestination changes
    useEffect(() => {
      const globe = globeRef.current;
      if (!globe || !globeReady || !selectedDestination) return;
      globe.pointOfView(
        {
          lat: selectedDestination.latitude,
          lng: selectedDestination.longitude,
          altitude: 1.75,
        },
        reducedMotion ? 0 : 1050
      );
    }, [selectedDestination, globeReady, reducedMotion]);

    // Expose camera controls
    useImperativeHandle(
      ref,
      () => ({
        zoomIn: () => {
          const globe = globeRef.current;
          if (!globe) return;
          const pov = globe.pointOfView();
          globe.pointOfView(
            { ...pov, altitude: Math.max(0.65, pov.altitude * 0.72) },
            reducedMotion ? 0 : 450
          );
        },
        zoomOut: () => {
          const globe = globeRef.current;
          if (!globe) return;
          const pov = globe.pointOfView();
          globe.pointOfView(
            { ...pov, altitude: Math.min(3.5, pov.altitude * 1.32) },
            reducedMotion ? 0 : 450
          );
        },
        resetView: () => {
          globeRef.current?.pointOfView(DEFAULT_POV, reducedMotion ? 0 : 900);
        },
        focusOn: (lat: number, lng: number, altitude = 1.75) => {
          globeRef.current?.pointOfView({ lat, lng, altitude }, reducedMotion ? 0 : 1050);
        },
      }),
      [reducedMotion]
    );

    // Three.js cloud sphere & lighting setup + full resource disposal
    const handleGlobeReady = () => {
      const globe = globeRef.current;
      if (!globe) return;
      setGlobeReady(true);
      globe.pointOfView(DEFAULT_POV, 0);

      const scene = globe.scene();
      const radius = globe.getGlobeRadius() || 100;

      // Subtle cloud shell
      if (!cloudMeshRef.current) {
        const loader = new THREE.TextureLoader();
        loader.setCrossOrigin('anonymous');
        loader.load(
          EARTH_CLOUDS_URL,
          texture => {
            cloudTextureRef.current = texture;
            const cloudGeo = new THREE.SphereGeometry(radius * 1.012, 48, 48);
            const cloudMat = new THREE.MeshPhongMaterial({
              map: texture,
              transparent: true,
              opacity: 0.24,
              depthWrite: false,
            });
            const clouds = new THREE.Mesh(cloudGeo, cloudMat);
            clouds.name = 'triply-clouds';
            scene.add(clouds);
            cloudMeshRef.current = clouds;

            if (!reducedMotion) {
              const animateClouds = () => {
                if (cloudMeshRef.current) {
                  cloudMeshRef.current.rotation.y += 0.00035;
                }
                cloudAnimIdRef.current = requestAnimationFrame(animateClouds);
              };
              animateClouds();
            }
          },
          undefined,
          () => {
            // Gracefully ignore if cloud texture fails offline
          }
        );
      }

      // Warm ambient + directional rim light
      const ambient = scene.children.find(c => c.type === 'AmbientLight') as THREE.AmbientLight | undefined;
      if (ambient) ambient.intensity = 1.35;
    };

    // Dispose Three.js cloud mesh, textures, and WebGL renderer on unmount
    useEffect(() => {
      return () => {
        if (cloudAnimIdRef.current !== null) {
          cancelAnimationFrame(cloudAnimIdRef.current);
        }
        if (cloudMeshRef.current) {
          cloudMeshRef.current.geometry.dispose();
          if (Array.isArray(cloudMeshRef.current.material)) {
            cloudMeshRef.current.material.forEach(m => m.dispose());
          } else {
            cloudMeshRef.current.material.dispose();
          }
          cloudMeshRef.current = null;
        }
        if (cloudTextureRef.current) {
          cloudTextureRef.current.dispose();
          cloudTextureRef.current = null;
        }
        try {
          globeRef.current?.renderer()?.dispose();
        } catch {
          // Ignore disposal errors if context already lost
        }
      };
    }, []);

    if (!webglSupported || use2DFallback) {
      return (
        <div ref={containerRef} className="w-full h-full">
          <GlobeFallback2D
            destinations={validDestinations}
            selectedDestination={selectedDestination}
            activeCategory={activeCategory}
            routeDestinations={routeDestinations}
            onSelectDestination={onSelectDestination}
          />
        </div>
      );
    }

    return (
      <div
        ref={containerRef}
        className="w-full h-full relative flex items-center justify-center select-none"
      >
        <Globe
          ref={globeRef}
          width={size.width}
          height={size.height}
          backgroundColor="rgba(0,0,0,0)"
          globeImageUrl={EARTH_TEXTURE_URL}
          bumpImageUrl={EARTH_BUMP_URL}
          showAtmosphere={true}
          atmosphereColor="#356AE6"
          atmosphereAltitude={0.22}
          onGlobeReady={handleGlobeReady}
          // Glowing surface points
          pointsData={validDestinations}
          pointLat={d => (d as Destination).latitude}
          pointLng={d => (d as Destination).longitude}
          pointAltitude={d => {
            const dest = d as Destination;
            if (selectedDestination?.id === dest.id) return 0.065;
            if (routeIds.has(dest.id)) return 0.045;
            return matchesGlobeCategory(dest.category, activeCategory) ? 0.025 : 0.01;
          }}
          pointRadius={d => {
            const dest = d as Destination;
            if (selectedDestination?.id === dest.id) return 0.65;
            return matchesGlobeCategory(dest.category, activeCategory) ? 0.42 : 0.25;
          }}
          pointColor={d => {
            const dest = d as Destination;
            const match = matchesGlobeCategory(dest.category, activeCategory);
            if (!match && selectedDestination?.id !== dest.id && !routeIds.has(dest.id)) {
              return 'rgba(148, 163, 184, 0.28)';
            }
            return getMarkerColor(
              dest.category,
              selectedDestination?.id === dest.id,
              routeIds.has(dest.id)
            );
          }}
          onPointClick={d => onSelectDestination(d as Destination)}
          onPointHover={d => {
            const dest = (d as Destination) || null;
            setHoveredId(dest?.id || null);
            onHoverDestination?.(dest);
          }}
          // Interactive HTML Markers & Labels
          htmlElementsData={validDestinations}
          htmlLat={d => (d as Destination).latitude}
          htmlLng={d => (d as Destination).longitude}
          htmlAltitude={d => {
            const dest = d as Destination;
            return selectedDestination?.id === dest.id ? 0.075 : 0.032;
          }}
          htmlElement={d => {
            const dest = d as Destination;
            const isSelected = selectedDestination?.id === dest.id;
            const isInRoute = routeIds.has(dest.id);
            const routeIndex = routeDestinations.findIndex(r => r.id === dest.id);
            const isHighlighted = matchesGlobeCategory(dest.category, activeCategory);
            const showLabel =
              isSelected ||
              isInRoute ||
              hoveredId === dest.id ||
              (activeCategory !== 'All' && isHighlighted);

            return createGlobeMarkerElement({
              destination: dest,
              isSelected,
              isHighlighted,
              isInRoute,
              routeIndex,
              showLabel,
              onSelect: onSelectDestination,
              onHover: hovered => {
                setHoveredId(hovered?.id || null);
                onHoverDestination?.(hovered);
              },
            });
          }}
          // Pulsing selection & route rings
          ringsData={ringsData}
          ringLat={d => (d as Destination).latitude}
          ringLng={d => (d as Destination).longitude}
          ringAltitude={0.015}
          ringColor={(d: object) => {
            const dest = d as Destination;
            return selectedDestination?.id === dest.id
              ? (t: number) => `rgba(245, 158, 11, ${1 - t})`
              : (t: number) => `rgba(56, 189, 248, ${1 - t})`;
          }}
          ringMaxRadius={5}
          ringPropagationSpeed={reducedMotion ? 0 : 2.2}
          ringRepeatPeriod={1200}
          // Animated route arcs
          arcsData={arcsData}
          arcStartLat={a => (a as RouteArc).startLat}
          arcStartLng={a => (a as RouteArc).startLng}
          arcEndLat={a => (a as RouteArc).endLat}
          arcEndLng={a => (a as RouteArc).endLng}
          arcColor={() => ['#38BDF8', '#F59E0B']}
          arcStroke={0.65}
          arcAltitudeAutoScale={0.38}
          arcDashLength={0.45}
          arcDashGap={0.22}
          arcDashAnimateTime={reducedMotion ? 0 : 2200}
          arcLabel={a => (a as RouteArc).label}
        />
      </div>
    );
  }
);

export default InteractiveGlobe;
