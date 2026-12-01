import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  User as UserIcon, Compass, CheckCircle2, Heart, Globe,
  Edit3, Save, ArrowRight,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { fetchMe } from '../../store/slices/authSlice';
import { fetchTrips } from '../../store/slices/tripSlice';
import { userAPI } from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';
import { CURRENCIES, cn, formatDate, getInitials } from '../../utils';

const STYLES = ['Adventure', 'Relaxation', 'Culture', 'Food', 'Luxury', 'Budget', 'Nature'];

export default function ProfilePage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { user } = useAppSelector(state => state.auth);
  const { items: trips } = useAppSelector(state => state.trips);

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [profileImage, setProfileImage] = useState('');
  const [preferredCurrency, setPreferredCurrency] = useState('USD');
  const [preferredStyles, setPreferredStyles] = useState<string[]>([]);

  useEffect(() => {
    dispatch(fetchMe());
    dispatch(fetchTrips());
  }, [dispatch]);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setProfileImage(user.profileImage || '');
      setPreferredCurrency(user.preferredCurrency || 'USD');
      setPreferredStyles(user.preferences?.preferredTravelStyle || []);
    }
  }, [user]);

  const toggleStyle = (style: string) => {
    setPreferredStyles(prev =>
      prev.includes(style) ? prev.filter(s => s !== style) : [...prev, style]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await userAPI.updateMe({
        name,
        profileImage: profileImage || undefined,
        preferredCurrency,
        preferences: {
          preferredTravelStyle: preferredStyles,
          preferredCurrency,
        },
      });
      await dispatch(fetchMe());
      setEditing(false);
      setMessage('Profile updated successfully!');
    } finally {
      setSaving(false);
    }
  };

  const completedTrips = trips.filter(t => t.status === 'COMPLETED').length;
  const countries = new Set(trips.map(t => t.destination?.country).filter(Boolean)).size;

  return (
    <div className="page-container py-10 max-w-5xl space-y-8">
      <PageHeader
        title="My Profile"
        subtitle="Manage your personal traveller identity and preferences."
        action={
          <Button
            variant="secondary"
            onClick={() => setEditing(e => !e)}
            leftIcon={<Edit3 className="w-4 h-4" />}
          >
            {editing ? 'Cancel Edit' : 'Edit Profile'}
          </Button>
        }
      />

      {message && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-700 font-body">
          {message}
        </div>
      )}

      {/* Profile Header Card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="card p-6 sm:p-8 flex flex-col sm:flex-row items-center sm:items-start gap-6"
      >
        {user?.profileImage ? (
          <img
            src={user.profileImage}
            alt={user.name}
            className="w-24 h-24 rounded-2xl object-cover shadow-md flex-shrink-0"
          />
        ) : (
          <div className="w-24 h-24 rounded-2xl bg-navy text-white flex items-center justify-center font-heading font-bold text-3xl flex-shrink-0">
            {getInitials(user?.name || 'TR')}
          </div>
        )}
        <div className="flex-1 text-center sm:text-left">
          <h2 className="font-heading font-bold text-2xl text-navy">{user?.name}</h2>
          <p className="font-body text-sm text-text-secondary">{user?.email}</p>
          <p className="text-xs font-body text-text-secondary mt-1">
            Member since {user?.createdAt ? formatDate(user.createdAt, 'MMMM yyyy') : '2024'} • Preferred currency:{' '}
            <strong className="text-navy">{user?.preferredCurrency || 'USD'}</strong>
          </p>
          <div className="flex flex-wrap justify-center sm:justify-start gap-2 mt-4">
            {(user?.preferences?.preferredTravelStyle || ['Culture', 'Adventure']).map(style => (
              <span key={style} className="badge bg-sky text-blue-primary">
                {style}
              </span>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Planned Trips', value: user?._count?.trips ?? trips.length, icon: Compass },
          { label: 'Completed Trips', value: completedTrips, icon: CheckCircle2 },
          { label: 'Saved Places', value: user?._count?.savedPlaces ?? 0, icon: Heart },
          { label: 'Countries', value: countries, icon: Globe },
        ].map(stat => (
          <div key={stat.label} className="card p-5 text-center">
            <stat.icon className="w-5 h-5 text-blue-primary mx-auto mb-2" />
            <p className="font-heading font-extrabold text-2xl text-navy">{stat.value}</p>
            <p className="text-xs font-body text-text-secondary mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Edit Form */}
      {editing && (
        <form onSubmit={handleSave} className="card p-6 sm:p-8 space-y-6">
          <h3 className="font-heading font-bold text-lg text-navy flex items-center gap-2">
            <UserIcon className="w-5 h-5 text-blue-primary" /> Edit Profile &amp; Preferences
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Full Name" value={name} onChange={e => setName(e.target.value)} required />
            <Select
              label="Preferred Currency"
              value={preferredCurrency}
              onChange={setPreferredCurrency}
              options={CURRENCIES.map(c => ({ value: c.code, label: `${c.code} (${c.symbol}) – ${c.name}` }))}
            />
          </div>
          <Input
            label="Profile Image URL"
            placeholder="https://..."
            value={profileImage}
            onChange={e => setProfileImage(e.target.value)}
          />
          <div>
            <label className="label">Travel Preferences</label>
            <div className="flex flex-wrap gap-2">
              {STYLES.map(style => {
                const active = preferredStyles.includes(style);
                return (
                  <button
                    key={style}
                    type="button"
                    onClick={() => toggleStyle(style)}
                    className={cn(
                      'px-4 py-2 rounded-full text-xs font-semibold border transition-all',
                      active
                        ? 'bg-blue-primary text-white border-blue-primary'
                        : 'bg-white text-text-secondary border-gray-200'
                    )}
                  >
                    {style}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex justify-end">
            <Button type="submit" loading={saving} leftIcon={<Save className="w-4 h-4" />}>
              Save Changes
            </Button>
          </div>
        </form>
      )}

      {/* Recent Trips */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-heading font-bold text-lg text-navy">Recent Trips</h3>
          <button
            type="button"
            onClick={() => navigate('/my-trips')}
            className="text-xs font-semibold text-blue-primary hover:underline flex items-center gap-1"
          >
            View all <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        {trips.length === 0 ? (
          <p className="text-sm text-text-secondary font-body">You haven&apos;t planned any trips yet.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {trips.slice(0, 3).map(trip => (
              <div
                key={trip.id}
                onClick={() => navigate(`/trips/${trip.id}`)}
                className="py-3 flex items-center justify-between cursor-pointer hover:bg-offwhite px-2 rounded-xl transition-colors"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={trip.destination?.imageUrl}
                    alt={trip.name}
                    className="w-12 h-12 rounded-xl object-cover"
                  />
                  <div>
                    <p className="font-heading font-bold text-sm text-navy">{trip.name}</p>
                    <p className="text-xs text-text-secondary">
                      {trip.destination?.name} • {formatDate(trip.startDate)}
                    </p>
                  </div>
                </div>
                <span className="badge bg-sky text-blue-primary">{trip.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
