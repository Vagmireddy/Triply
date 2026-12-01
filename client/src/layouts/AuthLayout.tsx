import { Outlet, Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export default function AuthLayout() {
  return (
    <div className="min-h-screen bg-offwhite flex">
      {/* Left – branding panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-navy relative overflow-hidden flex-col justify-between p-12">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=1200')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        <div className="relative z-10">
          <Link to="/" className="flex items-center gap-2">
            <Compass className="w-8 h-8 text-blue-primary" />
            <span className="font-heading font-bold text-2xl text-white">TRIPLY</span>
          </Link>
        </div>
        <div className="relative z-10">
          <blockquote className="text-white">
            <p className="font-heading text-3xl font-bold leading-tight mb-4">
              "Every journey starts with a plan."
            </p>
            <p className="text-white/70 font-body text-sm">
              Join thousands of travellers who plan smarter with TRIPLY.
            </p>
          </blockquote>
        </div>
        <div className="relative z-10 flex items-center gap-4">
          <div className="flex -space-x-2">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="w-8 h-8 rounded-full bg-white/20 border-2 border-white/40 flex items-center justify-center text-white text-xs font-bold">
                {String.fromCharCode(64 + i)}
              </div>
            ))}
          </div>
          <p className="text-white/80 text-sm font-body">12K+ travellers trust TRIPLY</p>
        </div>
      </div>

      {/* Right – form panel */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8 flex items-center gap-2">
            <Compass className="w-7 h-7 text-blue-primary" />
            <span className="font-heading font-bold text-xl text-navy">TRIPLY</span>
          </div>
          <Outlet />
        </div>
      </div>
    </div>
  );
}
