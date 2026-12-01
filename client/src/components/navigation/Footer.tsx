import { Link } from 'react-router-dom';
import { Compass, Twitter, Instagram, Facebook, Youtube, Mail } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-navy text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Brand */}
          <div className="lg:col-span-2">
            <Link to="/" className="flex items-center gap-2 mb-4">
              <Compass className="w-8 h-8 text-blue-primary" />
              <span className="font-heading font-bold text-2xl">TRIPLY</span>
            </Link>
            <p className="text-white/60 font-body text-sm leading-relaxed mb-6 max-w-xs">
              Your journey, thoughtfully planned. Discover destinations, build itineraries and manage travel budgets — all in one place.
            </p>
            <div className="flex items-center gap-3">
              {[Twitter, Instagram, Facebook, Youtube].map((Icon, i) => (
                <a
                  key={i}
                  href="#"
                  className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center hover:bg-blue-primary transition-colors"
                >
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Explore */}
          <div>
            <h4 className="font-heading font-semibold text-sm mb-4 text-white/90">Explore</h4>
            <ul className="space-y-3">
              {['Destinations', 'Beaches', 'Mountains', 'Adventure', 'Cultural Trips', 'City Breaks'].map(item => (
                <li key={item}>
                  <Link
                    to="/explore"
                    className="text-white/55 hover:text-white text-sm font-body transition-colors"
                  >
                    {item}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Features */}
          <div>
            <h4 className="font-heading font-semibold text-sm mb-4 text-white/90">Features</h4>
            <ul className="space-y-3">
              {[
                { label: 'Plan a Trip', to: '/plan-trip' },
                { label: 'Itinerary Builder', to: '/my-trips' },
                { label: 'Budget Planner', to: '/budget' },
                { label: 'Interactive Map', to: '/map' },
                { label: 'Saved Places', to: '/saved-places' },
              ].map(item => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="text-white/55 hover:text-white text-sm font-body transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="font-heading font-semibold text-sm mb-4 text-white/90">Company</h4>
            <ul className="space-y-3">
              {[
                { label: 'About TRIPLY', to: '/support' },
                { label: 'Support', to: '/support' },
                { label: 'Privacy Policy', to: '/support' },
                { label: 'Terms of Service', to: '/support' },
                { label: 'Contact', to: '/support' },
              ].map(item => (
                <li key={item.label}>
                  <Link
                    to={item.to}
                    className="text-white/55 hover:text-white text-sm font-body transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-6">
              <a
                href="mailto:hello@triply.app"
                className="flex items-center gap-2 text-white/55 hover:text-white text-sm font-body transition-colors"
              >
                <Mail className="w-4 h-4" />
                hello@triply.app
              </a>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 mt-12 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-white/40 text-sm font-body">
            © 2024 TRIPLY. All rights reserved. Your journey, thoughtfully planned.
          </p>
          <p className="text-white/40 text-sm font-body">
            Built with ❤️ for travellers everywhere.
          </p>
        </div>
      </div>
    </footer>
  );
}
