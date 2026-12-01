import { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Compass, Bell, User, Menu, X, LogOut, Settings,
  Map, Wallet, Heart, ChevronDown, Search,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { useCurrency } from '../../hooks/useCurrency';
import { logout } from '../../store/slices/authSlice';
import { fetchNotifications } from '../../store/slices/notificationSlice';
import { CURRENCIES, cn } from '../../utils';

interface NavbarProps {
  transparent?: boolean;
}

const NAV_LINKS = [
  { label: 'Home', to: '/', publicOnly: true },
  { label: 'Home', to: '/dashboard', auth: true },
  { label: 'Explore', to: '/explore' },
  { label: '3D World', to: '/explore-world' },
  { label: 'Plan a Trip', to: '/plan-trip', auth: true },
  { label: 'My Trips', to: '/my-trips', auth: true },
  { label: 'Saved Places', to: '/saved-places', auth: true },
  { label: 'Travel Budget', to: '/budget', auth: true },
];

export default function Navbar({ transparent = false }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const userMenuRef = useRef<HTMLDivElement>(null);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAppSelector(state => state.auth);
  const { unreadCount } = useAppSelector(state => state.notifications);
  const { currency, changeCurrency } = useCurrency();

  useEffect(() => {
    if (isAuthenticated) dispatch(fetchNotifications());
  }, [isAuthenticated, dispatch]);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    dispatch(logout());
    setUserMenuOpen(false);
    navigate('/');
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/explore?q=${encodeURIComponent(searchQuery)}`);
      setSearchOpen(false);
      setSearchQuery('');
    }
  };

  const navBg = transparent && !scrolled
    ? 'bg-transparent'
    : 'bg-white/95 backdrop-blur-md shadow-nav border-b border-gray-100';

  const logoColor = transparent && !scrolled ? 'text-white' : 'text-navy';
  const linkColor = transparent && !scrolled ? 'text-white/90 hover:text-white' : 'text-text-secondary hover:text-navy';
  const iconColor = transparent && !scrolled ? 'text-white/80 hover:text-white' : 'text-text-secondary hover:text-navy';

  const visibleLinks = NAV_LINKS.filter(l => {
    if (l.publicOnly && isAuthenticated) return false;
    if (l.auth && !isAuthenticated) return false;
    return true;
  });

  return (
    <>
      <motion.nav
        className={cn('fixed top-0 left-0 right-0 z-50 transition-all duration-300', navBg)}
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2 flex-shrink-0">
              <Compass className="w-7 h-7 text-blue-primary" />
              <span className={cn('font-heading font-bold text-xl transition-colors', logoColor)}>
                TRIPLY
              </span>
            </Link>

            {/* Desktop nav links */}
            <div className="hidden md:flex items-center gap-1">
              {visibleLinks.map(link => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/'}
                  className={({ isActive }) =>
                    cn('px-3 py-2 rounded-lg text-sm font-medium font-body transition-all duration-200',
                      isActive
                        ? 'text-blue-primary bg-blue-50'
                        : linkColor
                    )
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </div>

            {/* Right side */}
            <div className="flex items-center gap-2">
              {/* Global Currency Switcher */}
              <select
                value={currency}
                onChange={e => changeCurrency(e.target.value)}
                aria-label="Preferred display currency"
                className={cn(
                  'hidden sm:block text-xs font-semibold rounded-lg px-2 py-1.5 bg-transparent border transition-colors cursor-pointer focus:outline-none',
                  transparent && !scrolled
                    ? 'text-white border-white/25 [&>option]:text-navy'
                    : 'text-navy border-gray-200 hover:border-blue-primary/40'
                )}
              >
                {CURRENCIES.map(c => (
                  <option key={c.code} value={c.code}>
                    {c.symbol} {c.code}
                  </option>
                ))}
              </select>

              {/* Search */}
              <button
                onClick={() => setSearchOpen(true)}
                className={cn('p-2 rounded-lg transition-colors', iconColor)}
              >
                <Search className="w-5 h-5" />
              </button>

              {isAuthenticated ? (
                <>
                  {/* Notifications */}
                  <Link to="/notifications" className={cn('p-2 rounded-lg transition-colors relative', iconColor)}>
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[9px] rounded-full flex items-center justify-center font-bold">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </Link>

                  {/* User menu */}
                  <div className="relative" ref={userMenuRef}>
                    <button
                      onClick={() => setUserMenuOpen(!userMenuOpen)}
                      className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-gray-100 transition-colors"
                    >
                      {user?.profileImage ? (
                        <img src={user.profileImage} alt={user.name} className="w-7 h-7 rounded-full object-cover" />
                      ) : (
                        <div className="w-7 h-7 rounded-full bg-blue-primary flex items-center justify-center">
                          <span className="text-white text-xs font-bold">{user?.name?.[0] || 'U'}</span>
                        </div>
                      )}
                      <ChevronDown className={cn('w-4 h-4 transition-transform', iconColor, userMenuOpen && 'rotate-180')} />
                    </button>

                    <AnimatePresence>
                      {userMenuOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 8, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 8, scale: 0.95 }}
                          transition={{ duration: 0.15 }}
                          className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 overflow-hidden"
                        >
                          <div className="px-4 py-3 border-b border-gray-100">
                            <p className="font-heading font-semibold text-sm text-navy truncate">{user?.name}</p>
                            <p className="text-xs text-text-secondary truncate">{user?.email}</p>
                          </div>
                          {[
                            { icon: User, label: 'Profile', to: '/profile' },
                            { icon: Map, label: 'Interactive Map', to: '/map' },
                            { icon: Wallet, label: 'Budget Planner', to: '/budget' },
                            { icon: Heart, label: 'Saved Places', to: '/saved-places' },
                            { icon: Settings, label: 'Settings', to: '/settings' },
                          ].map(item => (
                            <Link
                              key={item.to}
                              to={item.to}
                              onClick={() => setUserMenuOpen(false)}
                              className="flex items-center gap-3 px-4 py-2.5 text-sm font-body text-text-secondary hover:bg-offwhite hover:text-navy transition-colors"
                            >
                              <item.icon className="w-4 h-4" />
                              {item.label}
                            </Link>
                          ))}
                          <div className="border-t border-gray-100 mt-1">
                            <button
                              onClick={handleLogout}
                              className="flex items-center gap-3 px-4 py-2.5 text-sm font-body text-red-500 hover:bg-red-50 w-full transition-colors"
                            >
                              <LogOut className="w-4 h-4" />
                              Log out
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </>
              ) : (
                <div className="hidden md:flex items-center gap-2">
                  <Link
                    to="/login"
                    className={cn('px-4 py-2 rounded-full text-sm font-semibold font-body transition-colors',
                      transparent && !scrolled ? 'text-white hover:text-white/80' : 'text-text-secondary hover:text-navy'
                    )}
                  >
                    Log In
                  </Link>
                  <Link to="/register" className="btn-primary text-sm py-2 px-5">
                    Sign Up
                  </Link>
                </div>
              )}

              {/* Mobile menu toggle */}
              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                className={cn('md:hidden p-2 rounded-lg transition-colors', iconColor)}
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden bg-white border-t border-gray-100 overflow-hidden"
            >
              <div className="px-4 py-4 space-y-1">
                {visibleLinks.map(link => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    end={link.to === '/'}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      cn('block px-4 py-3 rounded-xl text-sm font-medium font-body transition-colors',
                        isActive ? 'bg-sky text-navy font-semibold' : 'text-text-secondary hover:bg-offwhite hover:text-navy'
                      )
                    }
                  >
                    {link.label}
                  </NavLink>
                ))}
                {!isAuthenticated && (
                  <div className="flex flex-col gap-2 pt-3 border-t border-gray-100">
                    <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-secondary w-full justify-center">
                      Log In
                    </Link>
                    <Link to="/register" onClick={() => setMobileOpen(false)} className="btn-primary w-full justify-center">
                      Sign Up
                    </Link>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.nav>

      {/* Global search overlay */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-navy/50 backdrop-blur-sm flex items-start justify-center pt-24 px-4"
            onClick={() => setSearchOpen(false)}
          >
            <motion.form
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.2 }}
              onSubmit={handleSearch}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-2xl"
            >
              <div className="relative">
                <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-text-secondary" />
                <input
                  autoFocus
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search destinations, cities, countries..."
                  className="w-full pl-14 pr-6 py-5 rounded-2xl bg-white shadow-2xl text-lg font-body text-text-primary placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-primary"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <X className="w-5 h-5 text-text-secondary" />
                </button>
              </div>
              <p className="text-white/70 text-sm text-center mt-3 font-body">
                Press Enter to search or Escape to close
              </p>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
