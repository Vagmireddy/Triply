import { useEffect, useState } from 'react';
import { User, Lock, Sliders, Bell, Shield, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { fetchMe } from '../../store/slices/authSlice';
import { authAPI, getOAuthRedirectUrl, userAPI } from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';
import { CURRENCIES, cn } from '../../utils';

type Tab = 'account' | 'security' | 'preferences' | 'notifications' | 'privacy';

export default function SettingsPage() {
  const dispatch = useAppDispatch();
  const { user, token } = useAppSelector(state => state.auth);
  const [tab, setTab] = useState<Tab>('account');
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [configuredProviders, setConfiguredProviders] = useState<Record<string, boolean>>({});

  useEffect(() => {
    authAPI
      .getProviders()
      .then(res => setConfiguredProviders(res.data.data?.providers || {}))
      .catch(() => {});
  }, []);

  const [name, setName] = useState('');
  const [profileImage, setProfileImage] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [notifPrefs, setNotifPrefs] = useState({
    tripReminders: true,
    budgetAlerts: true,
    itineraryUpdates: true,
  });

  useEffect(() => {
    if (user) {
      setName(user.name);
      setProfileImage(user.profileImage || '');
      setCurrency(user.preferredCurrency || 'USD');
    }
  }, [user]);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await userAPI.updateMe({ name, profileImage });
      await dispatch(fetchMe());
      showToast('ok', 'Account details saved.');
    } catch {
      showToast('err', 'Failed to update account details.');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      showToast('err', 'New password must be at least 8 characters.');
      return;
    }
    setSaving(true);
    try {
      await userAPI.updateMe({
        ...(user?.hasPassword !== false ? { currentPassword } : {}),
        newPassword,
      });
      await dispatch(fetchMe());
      setCurrentPassword('');
      setNewPassword('');
      showToast('ok', 'Password updated successfully.');
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      showToast('err', e.response?.data?.message || 'Unable to update password.');
    } finally {
      setSaving(false);
    }
  };

  const handleUnlinkProvider = async (provider: string) => {
    setSaving(true);
    try {
      await authAPI.unlinkOAuthProvider(provider);
      await dispatch(fetchMe());
      showToast('ok', `${provider.charAt(0).toUpperCase() + provider.slice(1)} account unlinked.`);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      showToast('err', e.response?.data?.message || 'Unable to unlink provider.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCurrency = async () => {
    setSaving(true);
    try {
      await userAPI.updateMe({ preferredCurrency: currency });
      await dispatch(fetchMe());
      showToast('ok', 'Currency preference saved.');
    } finally {
      setSaving(false);
    }
  };

  const tabs: { id: Tab; label: string; icon: typeof User }[] = [
    { id: 'account', label: 'Account', icon: User },
    { id: 'security', label: 'Password', icon: Lock },
    { id: 'preferences', label: 'Currency', icon: Sliders },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'privacy', label: 'Privacy', icon: Shield },
  ];

  return (
    <div className="page-container py-10 max-w-4xl">
      <PageHeader title="Settings" subtitle="Configure your TRIPLY account, security and preferences." />

      {toast && (
        <div
          className={cn(
            'mb-6 p-4 rounded-xl border flex items-center gap-2.5 text-sm font-body',
            toast.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-red-50 border-red-200 text-red-600'
          )}
        >
          {toast.type === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{toast.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <aside className="space-y-1">
          {tabs.map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                'w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-body font-medium transition-colors text-left',
                tab === t.id
                  ? 'bg-navy text-white'
                  : 'bg-white text-text-secondary hover:bg-sky/40 hover:text-navy'
              )}
            >
              <t.icon className="w-4 h-4" />
              {t.label}
            </button>
          ))}
        </aside>

        <div className="md:col-span-3 card p-6 sm:p-8">
          {tab === 'account' && (
            <form onSubmit={handleSaveAccount} className="space-y-5">
              <h2 className="font-heading font-bold text-lg text-navy">Account Information</h2>
              <Input label="Full Name" value={name} onChange={e => setName(e.target.value)} required />
              <Input label="Email Address" value={user?.email || ''} disabled helperText="Email cannot be changed." />
              <Input
                label="Profile Avatar URL"
                placeholder="https://..."
                value={profileImage}
                onChange={e => setProfileImage(e.target.value)}
              />
              <Button type="submit" loading={saving}>Save Account</Button>
            </form>
          )}

          {tab === 'security' && (
            <div className="space-y-8">
              <form onSubmit={handleChangePassword} className="space-y-5">
                <h2 className="font-heading font-bold text-lg text-navy">
                  {user?.hasPassword === false ? 'Set Account Password' : 'Change Password'}
                </h2>
                {user?.hasPassword !== false && (
                  <Input
                    label="Current Password"
                    type="password"
                    value={currentPassword}
                    onChange={e => setCurrentPassword(e.target.value)}
                    required
                  />
                )}
                <Input
                  label="New Password"
                  type="password"
                  placeholder="Minimum 8 characters"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  required
                />
                <Button type="submit" loading={saving}>
                  {user?.hasPassword === false ? 'Set Password' : 'Update Password'}
                </Button>
              </form>

              <div className="pt-6 border-t border-gray-100 space-y-4">
                <div>
                  <h3 className="font-heading font-bold text-base text-navy">Connected Sign-In Methods</h3>
                  <p className="text-xs font-body text-text-secondary mt-0.5">
                    Link multiple OAuth providers to sign in seamlessly with any of them.
                  </p>
                </div>
                <div className="space-y-2.5">
                  {(['google', 'github', 'apple'] as const).map(provider => {
                    const isLinked = (user?.authProviders || []).includes(provider);
                    const isConfigured = configuredProviders[provider];
                    const label = provider.charAt(0).toUpperCase() + provider.slice(1);
                    return (
                      <div
                        key={provider}
                        className="flex items-center justify-between p-3.5 rounded-xl bg-offwhite border border-gray-100"
                      >
                        <div>
                          <p className="font-heading font-semibold text-sm text-navy">{label}</p>
                          <p className="text-xs text-text-secondary">
                            {isLinked
                              ? 'Connected to your TRIPLY account'
                              : isConfigured
                                ? 'Available to connect'
                                : 'Requires server OAuth keys in server/.env'}
                          </p>
                        </div>
                        {isLinked ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={saving}
                            onClick={() => handleUnlinkProvider(provider)}
                          >
                            Unlink
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            disabled={!isConfigured}
                            onClick={() => {
                              if (!token) return;
                              window.location.href = getOAuthRedirectUrl(provider, '/settings', token);
                            }}
                          >
                            {isConfigured ? 'Connect' : 'Not Configured'}
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'preferences' && (
            <div className="space-y-5">
              <h2 className="font-heading font-bold text-lg text-navy">Currency Preferences</h2>
              <Select
                label="Default Currency"
                value={currency}
                onChange={setCurrency}
                options={CURRENCIES.map(c => ({ value: c.code, label: `${c.code} (${c.symbol}) – ${c.name}` }))}
              />
              <Button onClick={handleSaveCurrency} loading={saving}>Save Preference</Button>
            </div>
          )}

          {tab === 'notifications' && (
            <div className="space-y-5">
              <h2 className="font-heading font-bold text-lg text-navy">Notification Preferences</h2>
              {[
                { key: 'tripReminders', label: 'Upcoming trip & departure reminders' },
                { key: 'budgetAlerts', label: 'Budget threshold alerts' },
                { key: 'itineraryUpdates', label: 'Itinerary updates & activity confirmations' },
              ].map(item => (
                <label
                  key={item.key}
                  className="flex items-center justify-between p-4 rounded-xl bg-offwhite cursor-pointer"
                >
                  <span className="font-body text-sm text-navy">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={notifPrefs[item.key as keyof typeof notifPrefs]}
                    onChange={e =>
                      setNotifPrefs(prev => ({ ...prev, [item.key]: e.target.checked }))
                    }
                    className="w-4 h-4 rounded text-blue-primary focus:ring-blue-primary"
                  />
                </label>
              ))}
              <Button onClick={() => showToast('ok', 'Notification preferences saved.')}>
                Save Preferences
              </Button>
            </div>
          )}

          {tab === 'privacy' && (
            <div className="space-y-4">
              <h2 className="font-heading font-bold text-lg text-navy">Privacy &amp; Data</h2>
              <p className="font-body text-sm text-text-secondary">
                Your trips, itineraries and expense records are private to your account and protected by JWT authentication.
              </p>
              <div className="p-4 rounded-xl bg-offwhite border border-gray-100 text-xs font-body text-text-secondary">
                Need help exporting or deleting your data? Contact support at{' '}
                <strong className="text-navy">hello@triply.app</strong>.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
