import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import {
  ArrowRight, Compass, Calendar, Users, Search, MapPin,
  Wallet, Map, Sparkles, ShieldCheck, Layers, ChevronLeft, ChevronRight,
  Plane, Mountain, Palmtree, Landmark, Sun, Globe, ChevronDown,
} from 'lucide-react';
import ScrollReveal from '../../components/animations/ScrollReveal';

gsap.registerPlugin(ScrollTrigger);

const POPULAR_DESTINATIONS = [
  {
    id: 'santorini',
    name: 'Santorini',
    country: 'Greece',
    category: 'Beaches',
    description: 'White-washed cliffside villages, blue-domed churches, and dramatic Aegean sunsets.',
    imageUrl: 'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?w=900',
  },
  {
    id: 'banff',
    name: 'Banff',
    country: 'Canada',
    category: 'Mountains',
    description: 'Turquoise glacial lakes, towering Rocky Mountain peaks, and alpine trails.',
    imageUrl: 'https://images.unsplash.com/photo-1501854140801-50d01698950b?w=900',
  },
  {
    id: 'kyoto',
    name: 'Kyoto',
    country: 'Japan',
    category: 'Cultural',
    description: 'Timeless shrines, bamboo groves, cherry blossoms, and serene tea houses.',
    imageUrl: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=900',
  },
  {
    id: 'bali',
    name: 'Bali',
    country: 'Indonesia',
    category: 'Beaches',
    description: 'Lush emerald rice terraces, ancient coastal temples, and tropical surf.',
    imageUrl: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=900',
  },
  {
    id: 'hyderabad',
    name: 'Hyderabad',
    country: 'India',
    category: 'Cultural',
    description: 'Mughal heritage, historic forts, vibrant bazaars, and legendary culinary traditions.',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/71/Charminar_Hyderabad_1.jpg/960px-Charminar_Hyderabad_1.jpg',
  },
];

const EXPERIENCES = [
  {
    title: 'Adventure Trips',
    subtitle: 'Alpine treks, desert safaris & expeditions',
    image: 'https://images.unsplash.com/photo-1507699622108-4be3abd695ad?w=1000',
    icon: Compass,
    category: 'Adventure',
    featured: true,
  },
  {
    title: 'Beach Holidays',
    subtitle: 'Sunlit lagoons & coastal retreats',
    image: 'https://images.unsplash.com/photo-1573843981267-be1999ff37cd?w=900',
    icon: Palmtree,
    category: 'Beaches',
  },
  {
    title: 'Cultural Experiences',
    subtitle: 'Historic capitals, museums & gastronomy',
    image: 'https://images.unsplash.com/photo-1541849546-216549ae216d?w=900',
    icon: Landmark,
    category: 'Cultural',
  },
  {
    title: 'Mountain Escapes',
    subtitle: 'Highland cabins & panoramic ridges',
    image: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=900',
    icon: Mountain,
    category: 'Mountains',
  },
  {
    title: 'Weekend Getaways',
    subtitle: 'Effortless 48-hour city & nature breaks',
    image: 'https://images.unsplash.com/photo-1612698093158-e07ac200d44e?w=900',
    icon: Sun,
    category: 'City Breaks',
  },
];

export default function LandingPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [dates, setDates] = useState('');
  const [travellers, setTravellers] = useState('2');

  useGSAP(
    () => {
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReducedMotion) return;

      // 1. Hero Stagger Entrance & Parallax Scrub
      gsap.from('.hero-stagger', {
        y: 32,
        opacity: 0,
        duration: 0.85,
        stagger: 0.12,
        ease: 'power3.out',
      });

      gsap.to('.hero-bg-image', {
        scale: 1.14,
        y: 48,
        ease: 'none',
        scrollTrigger: {
          trigger: '.hero-section',
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });

      gsap.to('.orbital-ring', {
        rotation: 360,
        duration: 60,
        repeat: -1,
        ease: 'none',
      });

      gsap.to('.scroll-cue', {
        y: 8,
        repeat: -1,
        yoyo: true,
        duration: 1.2,
        ease: 'power1.inOut',
      });

      // 2. Popular Destinations Carousel Scroll Reveal
      gsap.from('.popular-header', {
        y: 30,
        opacity: 0,
        duration: 0.75,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.popular-section',
          start: 'top 82%',
          once: true,
        },
      });

      gsap.from('.popular-card', {
        y: 40,
        opacity: 0,
        scale: 0.96,
        duration: 0.7,
        stagger: 0.1,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.popular-carousel',
          start: 'top 85%',
          once: true,
        },
      });

      // 3. How TRIPLY Works — Step Cards + Connecting Progress Line
      gsap.from('.how-connector', {
        scaleX: 0,
        transformOrigin: 'left center',
        ease: 'none',
        scrollTrigger: {
          trigger: '.how-grid',
          start: 'top 80%',
          end: 'bottom 65%',
          scrub: 0.8,
        },
      });

      gsap.from('.how-step-card', {
        y: 44,
        opacity: 0,
        duration: 0.75,
        stagger: 0.16,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.how-grid',
          start: 'top 82%',
          once: true,
        },
      });

      // 4. Featured Experiences Stagger & Subtle Image Parallax
      gsap.from('.exp-card', {
        y: 42,
        opacity: 0,
        scale: 0.97,
        duration: 0.75,
        stagger: 0.1,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.exp-grid',
          start: 'top 82%',
          once: true,
        },
      });

      gsap.utils.toArray<HTMLElement>('.exp-bg-img').forEach(img => {
        gsap.fromTo(
          img,
          { scale: 1.12, y: -14 },
          {
            scale: 1,
            y: 14,
            ease: 'none',
            scrollTrigger: {
              trigger: img.parentElement,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      });

      // 5. Why TRIPLY Feature Grid
      gsap.from('.why-card', {
        y: 36,
        opacity: 0,
        duration: 0.65,
        stagger: { amount: 0.45, from: 'start' },
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.why-grid',
          start: 'top 82%',
          once: true,
        },
      });

      // 6. Final CTA Parallax & Scale Reveal
      gsap.fromTo(
        '.cta-bg-layer',
        { scale: 1.16 },
        {
          scale: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: '.final-cta-section',
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        }
      );

      gsap.from('.cta-content', {
        y: 32,
        opacity: 0,
        duration: 0.85,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.final-cta-section',
          start: 'top 78%',
          once: true,
        },
      });
    },
    { scope: containerRef }
  );

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/explore?q=${encodeURIComponent(query.trim())}`);
    } else {
      navigate('/explore');
    }
  };

  const scrollCarousel = (dir: 'left' | 'right') => {
    if (!carouselRef.current) return;
    carouselRef.current.scrollBy({
      left: dir === 'left' ? -360 : 360,
      behavior: 'smooth',
    });
  };

  return (
    <div ref={containerRef} className="overflow-x-hidden">
      {/* HERO SECTION */}
      <section className="hero-section relative min-h-screen flex flex-col justify-between pt-24 pb-12 bg-navy text-white overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=1800"
            alt="Traveller overlooking sunlit mountain peaks"
            className="hero-bg-image w-full h-full object-cover scale-100"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-navy/90 via-navy/65 to-navy/35" />
          <div className="absolute inset-0 bg-gradient-to-t from-navy via-transparent to-navy/40" />
        </div>

        {/* Hero Main Content */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full pt-8 lg:pt-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <p className="hero-stagger text-xs font-body font-semibold tracking-[0.22em] uppercase text-accent">
                YOUR JOURNEY, THOUGHTFULLY PLANNED.
              </p>
              <h1 className="hero-stagger font-heading font-extrabold text-4xl sm:text-5xl lg:text-6xl leading-[1.08] tracking-tight">
                Every journey starts with a{' '}
                <span className="text-accent italic font-bold">plan.</span>
              </h1>
              <p className="hero-stagger font-body text-base sm:text-lg text-white/80 max-w-xl leading-relaxed">
                Discover breathtaking destinations, create personalised day-wise itineraries, manage your travel budget and explore the world — all in one place.
              </p>

              <div className="hero-stagger flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to="/plan-trip"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-white text-navy font-body font-semibold text-sm shadow-lg hover:bg-sky transition-all hover:-translate-y-0.5"
                >
                  Start Planning
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/explore-world"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full border border-white/35 bg-white/10 backdrop-blur-md text-white font-body font-semibold text-sm hover:bg-white/20 transition-all"
                >
                  <Globe className="w-4 h-4 text-sky" />
                  Explore 3D Globe
                </Link>
              </div>

              <div className="hero-stagger flex items-center gap-3 pt-2">
                <div className="flex -space-x-2">
                  {[
                    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100',
                    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100',
                    'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100',
                  ].map((avatar, i) => (
                    <img
                      key={i}
                      src={avatar}
                      alt="Traveller"
                      className="w-8 h-8 rounded-full object-cover border-2 border-navy"
                    />
                  ))}
                </div>
                <p className="text-xs sm:text-sm font-body text-white/75">
                  <span className="text-white font-semibold">12K+ travellers</span> are planning their next trip on Triply.
                </p>
              </div>
            </div>

            {/* Subtle Orbital Journey Visual */}
            <div className="hidden lg:flex lg:col-span-5 justify-center items-center relative">
              <motion.div
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.8, delay: 0.25 }}
                className="relative w-80 h-80 rounded-full border border-white/20 flex items-center justify-center"
              >
                <div className="orbital-ring w-60 h-60 rounded-full border border-dashed border-white/25 flex items-center justify-center">
                  <div className="text-center px-6">
                    <Compass className="w-10 h-10 text-accent mx-auto mb-2" />
                    <p className="font-heading font-bold text-lg">All-in-One Workspace</p>
                    <p className="text-xs text-white/70 mt-1">Routes, schedules, budgets & saved spots</p>
                  </div>
                </div>
                <div className="absolute -top-4 bg-white text-navy px-3.5 py-1.5 rounded-full shadow-lg flex items-center gap-2 text-xs font-semibold">
                  <Plane className="w-3.5 h-3.5 text-blue-primary" /> Plan
                </div>
                <div className="absolute -left-6 bg-white/95 text-navy px-3.5 py-1.5 rounded-full shadow-lg flex items-center gap-2 text-xs font-semibold">
                  <MapPin className="w-3.5 h-3.5 text-accent" /> Discover
                </div>
                <div className="absolute -right-6 bg-white/95 text-navy px-3.5 py-1.5 rounded-full shadow-lg flex items-center gap-2 text-xs font-semibold">
                  <Mountain className="w-3.5 h-3.5 text-emerald-600" /> Explore
                </div>
              </motion.div>
            </div>
          </div>
        </div>

        {/* Search Bar + Core Pillars */}
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 w-full mt-12 space-y-8">
          <form
            onSubmit={handleHeroSearch}
            className="hero-stagger bg-white rounded-2xl sm:rounded-full p-2 sm:p-2.5 shadow-2xl flex flex-col sm:flex-row items-stretch sm:items-center gap-2 text-text-primary"
          >
            <div className="flex items-center gap-3 flex-1 px-4 py-2 border-b sm:border-b-0 sm:border-r border-gray-100">
              <MapPin className="w-4 h-4 text-blue-primary flex-shrink-0" />
              <input
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Where do you want to go?"
                className="w-full text-sm font-body bg-transparent focus:outline-none placeholder:text-gray-400"
              />
            </div>
            <div className="flex items-center gap-3 px-4 py-2 border-b sm:border-b-0 sm:border-r border-gray-100 sm:w-48">
              <Calendar className="w-4 h-4 text-blue-primary flex-shrink-0" />
              <input
                type="date"
                value={dates}
                onChange={e => setDates(e.target.value)}
                aria-label="Travel date"
                className="w-full text-sm font-body bg-transparent text-text-secondary focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-3 px-4 py-2 sm:w-40">
              <Users className="w-4 h-4 text-blue-primary flex-shrink-0" />
              <select
                value={travellers}
                onChange={e => setTravellers(e.target.value)}
                aria-label="Number of travellers"
                className="w-full text-sm font-body bg-transparent text-text-secondary focus:outline-none cursor-pointer"
              >
                <option value="1">1 Traveller</option>
                <option value="2">2 Travellers</option>
                <option value="4">4 Travellers</option>
                <option value="6">6+ Group</option>
              </select>
            </div>
            <button
              type="submit"
              className="px-6 py-3.5 rounded-xl sm:rounded-full bg-accent hover:bg-amber-600 text-white font-body font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-md"
            >
              <Search className="w-4 h-4" />
              <span className="sm:hidden">Search</span>
            </button>
          </form>

          {/* 4 Pillar Bar */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
            {[
              { icon: Search, title: 'Discover', desc: 'Find the perfect destination' },
              { icon: Calendar, title: 'Plan', desc: 'Build your ideal itinerary' },
              { icon: Wallet, title: 'Budget', desc: 'Track and manage expenses' },
              { icon: Map, title: 'Explore', desc: 'Navigate with interactive maps' },
            ].map(item => (
              <div key={item.title} className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
                <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center flex-shrink-0">
                  <item.icon className="w-4 h-4 text-sky" />
                </div>
                <div>
                  <h3 className="font-heading font-semibold text-sm text-white">{item.title}</h3>
                  <p className="text-xs text-white/65 font-body">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Scroll indicator */}
          <div className="flex justify-center pt-2">
            <a
              href="#popular-destinations"
              className="scroll-cue inline-flex flex-col items-center gap-1 text-white/60 hover:text-white transition-colors"
              aria-label="Scroll to explore"
            >
              <span className="text-[10px] uppercase tracking-[0.25em] font-body">Scroll</span>
              <ChevronDown className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>

      {/* SECTION 3: POPULAR DESTINATIONS CAROUSEL */}
      <section id="popular-destinations" className="popular-section py-20 bg-navy text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="popular-header flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-body font-semibold tracking-[0.2em] uppercase text-accent mb-2">
                DISCOVER THE WORLD
              </p>
              <h2 className="font-heading font-bold text-3xl sm:text-4xl">Popular Destinations</h2>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => scrollCarousel('left')}
                aria-label="Previous destinations"
                className="w-10 h-10 rounded-full border border-white/20 flex items-center justify-center hover:bg-white/10 transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => scrollCarousel('right')}
                aria-label="Next destinations"
                className="w-10 h-10 rounded-full border border-white/20 flex items-center justify-center hover:bg-white/10 transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <Link
                to="/explore"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky hover:text-white ml-2 transition-colors"
              >
                View All Destinations <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div
            ref={carouselRef}
            className="popular-carousel flex gap-6 overflow-x-auto pb-4 snap-x snap-mandatory scrollbar-none"
          >
            {POPULAR_DESTINATIONS.map(dest => (
              <motion.div
                key={dest.id}
                whileHover={{ y: -6 }}
                onClick={() => navigate(`/explore?q=${encodeURIComponent(dest.name)}`)}
                className="popular-card min-w-[270px] sm:min-w-[300px] snap-start rounded-2xl overflow-hidden relative aspect-[4/3] cursor-pointer group flex-shrink-0 shadow-xl"
              >
                <img
                  src={dest.imageUrl}
                  alt={dest.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute top-3 left-3">
                  <span className="px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-md text-xs font-medium text-white border border-white/20">
                    {dest.category}
                  </span>
                </div>
                <div className="absolute bottom-4 left-4 right-4">
                  <h3 className="font-heading font-bold text-xl text-white">{dest.name}</h3>
                  <p className="text-xs text-white/75 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3 text-accent" /> {dest.country}
                  </p>
                  <p className="text-xs text-white/70 mt-2 line-clamp-2">{dest.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4: HOW TRIPLY WORKS */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="text-center max-w-2xl mx-auto mb-16">
            <p className="text-xs font-body font-semibold tracking-[0.2em] uppercase text-blue-primary mb-2">
              SIMPLE WORKFLOW
            </p>
            <h2 className="font-heading font-bold text-3xl sm:text-4xl text-navy mb-4">
              How TRIPLY Works
            </h2>
            <p className="font-body text-text-secondary">
              Go from early inspiration to an actionable day-by-day schedule in minutes.
            </p>
          </ScrollReveal>

          <div className="how-grid grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            <div className="how-connector hidden md:block absolute top-14 left-[18%] right-[18%] h-0.5 bg-gradient-to-r from-blue-primary/30 via-blue-primary to-accent/50 pointer-events-none" />
            {[
              {
                step: '01',
                title: 'Discover',
                desc: 'Explore curated destinations, check seasonal weather, compare daily costs and save your favourite attractions.',
                icon: Compass,
              },
              {
                step: '02',
                title: 'Plan',
                desc: 'Create multi-day trips, reorder activities effortlessly, allocate budgets and keep all travel notes together.',
                icon: Calendar,
              },
              {
                step: '03',
                title: 'Explore',
                desc: 'Follow interactive routes, track real-time expenses against your budget and enjoy every moment of your trip.',
                icon: Map,
              },
            ].map(item => (
              <div key={item.step} className="how-step-card relative z-10">
                <div className="card p-8 h-full relative border border-gray-100 hover:border-blue-primary/30 transition-all">
                  <div className="flex items-center justify-between mb-6">
                    <div className="w-12 h-12 rounded-2xl bg-sky flex items-center justify-center text-blue-primary">
                      <item.icon className="w-6 h-6" />
                    </div>
                    <span className="font-heading font-extrabold text-3xl text-gray-200">{item.step}</span>
                  </div>
                  <h3 className="font-heading font-bold text-xl text-navy mb-3">{item.title}</h3>
                  <p className="font-body text-sm text-text-secondary leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 5: FEATURED EXPERIENCES */}
      <section className="py-24 bg-offwhite">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-xs font-body font-semibold tracking-[0.2em] uppercase text-blue-primary mb-2">
                CURATED COLLECTIONS
              </p>
              <h2 className="font-heading font-bold text-3xl sm:text-4xl text-navy">
                Featured Experiences
              </h2>
            </div>
            <Link to="/explore" className="btn-secondary">
              Browse all categories
            </Link>
          </ScrollReveal>

          <div className="exp-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {EXPERIENCES.map(exp => (
              <div
                key={exp.title}
                className={exp.featured ? 'exp-card md:col-span-2 lg:col-span-2' : 'exp-card'}
              >
                <div
                  onClick={() => navigate(`/explore?category=${encodeURIComponent(exp.category)}`)}
                  className="relative rounded-2xl overflow-hidden h-72 cursor-pointer group shadow-card"
                >
                  <img
                    src={exp.image}
                    alt={exp.title}
                    className="exp-bg-img w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy/85 via-navy/25 to-transparent" />
                  <div className="absolute bottom-6 left-6 right-6 text-white flex items-end justify-between">
                    <div>
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-xs font-medium mb-2">
                        <exp.icon className="w-3.5 h-3.5 text-accent" />
                        {exp.category}
                      </div>
                      <h3 className="font-heading font-bold text-2xl">{exp.title}</h3>
                      <p className="text-sm text-white/80 font-body mt-1">{exp.subtitle}</p>
                    </div>
                    <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center group-hover:bg-blue-primary transition-colors">
                      <ArrowRight className="w-4 h-4" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 6: WHY TRIPLY */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="text-center max-w-2xl mx-auto mb-16">
            <p className="text-xs font-body font-semibold tracking-[0.2em] uppercase text-blue-primary mb-2">
              BUILT FOR MODERN TRAVELLERS
            </p>
            <h2 className="font-heading font-bold text-3xl sm:text-4xl text-navy mb-4">
              Why TRIPLY?
            </h2>
            <p className="font-body text-text-secondary">
              Everything you need to design memorable journeys without juggling spreadsheets, notes, and bookmarks.
            </p>
          </ScrollReveal>

          <div className="why-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: Sparkles, title: 'Easy Trip Planning', desc: 'A guided 5-step trip builder sets up your itinerary days automatically.' },
              { icon: Layers, title: 'Organised Itineraries', desc: 'Reorder activities, track timings, and keep every restaurant or landmark in place.' },
              { icon: Wallet, title: 'Budget Management', desc: 'Visualise spending by category with charts and stay ahead of your budget.' },
              { icon: Map, title: 'Interactive Maps', desc: 'Inspect destinations, attractions, and routes across a unified map view.' },
              { icon: ShieldCheck, title: 'Personalised Workspace', desc: 'Customise travel styles, preferred currency, and saved destination wishlists.' },
              { icon: Compass, title: 'All-in-One Dashboard', desc: 'Manage upcoming, ongoing, completed, and draft trips from one central hub.' },
            ].map(feature => (
              <div key={feature.title} className="why-card">
                <div className="p-7 rounded-2xl bg-offwhite border border-gray-100 hover:bg-white hover:shadow-card transition-all h-full">
                  <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-primary flex items-center justify-center mb-4">
                    <feature.icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-heading font-bold text-lg text-navy mb-2">{feature.title}</h3>
                  <p className="font-body text-sm text-text-secondary leading-relaxed">{feature.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 7: FINAL CTA */}
      <section className="final-cta-section py-24 bg-navy text-white relative overflow-hidden">
        <div
          className="cta-bg-layer absolute inset-0 opacity-15"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=1600')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        <div className="cta-content relative z-10 max-w-4xl mx-auto px-4 text-center">
          <div>
            <p className="text-xs font-body font-semibold tracking-[0.2em] uppercase text-accent mb-3">
              READY FOR TAKEOFF
            </p>
            <h2 className="font-heading font-extrabold text-3xl sm:text-5xl mb-6">
              Your next adventure is waiting.
            </h2>
            <p className="font-body text-white/75 text-base sm:text-lg max-w-xl mx-auto mb-10">
              Create your free TRIPLY account and turn your travel ideas into a thoughtfully organised itinerary.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link to="/plan-trip" className="btn-primary text-base px-8 py-4">
                Start Planning
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/explore-world"
                className="px-8 py-4 rounded-full border border-white/25 text-white font-body font-semibold text-base hover:bg-white/10 transition-colors"
              >
                Explore 3D Globe
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
