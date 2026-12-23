import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, Save, KeyRound } from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { EXPERIENCE_LEVELS } from '../utils/constants';
import { ConfirmDialog } from '../components/Modal';
import { useToast } from '../context/ToastContext';

export default function SettingsPage() {
  const { user, setUser, clearSession } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [profile, setProfile] = useState({
    name: user?.name || '',
    email: user?.email || '',
    avatarUrl: user?.avatarUrl || '',
    experienceLevel: user?.experienceLevel || 'student',
    preferredRoles: (user?.preferences?.preferredRoles || []).join(', '),
    preferredLocations: (user?.preferences?.preferredLocations || []).join(', '),
    timezone: user?.preferences?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
    notifications: {
      inAppReminders: user?.preferences?.notifications?.inAppReminders ?? true,
      browserNotifications: user?.preferences?.notifications?.browserNotifications ?? false,
      deadlineReminders: user?.preferences?.notifications?.deadlineReminders ?? true,
      followUpReminders: user?.preferences?.notifications?.followUpReminders ?? true,
    },
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!user) return;
    setProfile({
      name: user.name || '',
      email: user.email || '',
      avatarUrl: user.avatarUrl || '',
      experienceLevel: user.experienceLevel || 'student',
      preferredRoles: (user.preferences?.preferredRoles || []).join(', '),
      preferredLocations: (user.preferences?.preferredLocations || []).join(', '),
      timezone: user.preferences?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
      notifications: {
        inAppReminders: user.preferences?.notifications?.inAppReminders ?? true,
        browserNotifications: user.preferences?.notifications?.browserNotifications ?? false,
        deadlineReminders: user.preferences?.notifications?.deadlineReminders ?? true,
        followUpReminders: user.preferences?.notifications?.followUpReminders ?? true,
      },
    });
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const payload = {
        name: profile.name.trim(),
        email: profile.email.trim(),
        avatarUrl: profile.avatarUrl.trim(),
        experienceLevel: profile.experienceLevel,
        preferences: {
          preferredRoles: profile.preferredRoles
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          preferredLocations: profile.preferredLocations
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          timezone: profile.timezone.trim() || 'Asia/Kolkata',
          notifications: profile.notifications,
        },
      };
      const res = await api.patch('/auth/me', payload);
      setUser(res.data.data.user);
      toast.success('Profile and preferences saved');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update profile'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmNewPassword) {
      toast.error('New passwords do not match');
      return;
    }
    setSavingPassword(true);
    try {
      await api.patch('/auth/password', passwords);
      toast.success('Password changed. Please sign in again.');
      clearSession();
      navigate('/login');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not change password'));
    } finally {
      setSavingPassword(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await api.delete('/auth/me');
      toast.success('Your account has been deleted');
      clearSession();
      navigate('/');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete account'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Settings</h1>
        <p className="mt-0.5 text-sm text-ink-secondary">
          Manage your profile, job search preferences, and notification controls.
        </p>
      </div>

      {/* Profile & Preferences */}
      <form onSubmit={handleSaveProfile} className="card space-y-5 p-6">
        <h2 className="text-base font-semibold text-ink">Profile &amp; Preferences</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Full Name</label>
            <input
              required
              className="input"
              value={profile.name}
              onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">Email Address</label>
            <input
              required
              type="email"
              className="input"
              value={profile.email}
              onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Experience Level</label>
            <select
              className="input"
              value={profile.experienceLevel}
              onChange={(e) => setProfile((p) => ({ ...p, experienceLevel: e.target.value }))}
            >
              {EXPERIENCE_LEVELS.map((lvl) => (
                <option key={lvl.value} value={lvl.value}>
                  {lvl.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Timezone</label>
            <input
              className="input"
              value={profile.timezone}
              onChange={(e) => setProfile((p) => ({ ...p, timezone: e.target.value }))}
              placeholder="Asia/Kolkata"
            />
          </div>
        </div>

        <div>
          <label className="label">Profile Photo URL (optional)</label>
          <input
            type="url"
            className="input"
            placeholder="https://..."
            value={profile.avatarUrl}
            onChange={(e) => setProfile((p) => ({ ...p, avatarUrl: e.target.value }))}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Preferred Job Roles</label>
            <input
              className="input"
              placeholder="Frontend Intern, SDE-1, Full-stack"
              value={profile.preferredRoles}
              onChange={(e) => setProfile((p) => ({ ...p, preferredRoles: e.target.value }))}
            />
            <p className="mt-1 text-xs text-ink-secondary">Comma-separated list</p>
          </div>
          <div>
            <label className="label">Preferred Locations</label>
            <input
              className="input"
              placeholder="Bengaluru, Hyderabad, Remote"
              value={profile.preferredLocations}
              onChange={(e) => setProfile((p) => ({ ...p, preferredLocations: e.target.value }))}
            />
            <p className="mt-1 text-xs text-ink-secondary">Comma-separated list</p>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4">
          <h3 className="text-sm font-semibold text-ink">Notification Preferences</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {[
              { key: 'inAppReminders', label: 'In-app reminders' },
              { key: 'browserNotifications', label: 'Browser notifications' },
              { key: 'deadlineReminders', label: 'Deadline alerts' },
              { key: 'followUpReminders', label: 'Follow-up alerts' },
            ].map(({ key, label }) => (
              <label
                key={key}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm text-ink"
              >
                <input
                  type="checkbox"
                  checked={profile.notifications[key]}
                  onChange={(e) =>
                    setProfile((p) => ({
                      ...p,
                      notifications: { ...p.notifications, [key]: e.target.checked },
                    }))
                  }
                  className="rounded border-slate-300 text-primary focus:ring-primary"
                />
                {label}
              </label>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={savingProfile} className="btn-primary">
            <Save className="h-4 w-4" /> {savingProfile ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>

      {/* Security / Password */}
      <form onSubmit={handleChangePassword} className="card space-y-4 p-6">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-primary" />
          <h2 className="text-base font-semibold text-ink">Change Password</h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label">Current Password</label>
            <input
              required
              type="password"
              className="input"
              value={passwords.currentPassword}
              onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">New Password</label>
            <input
              required
              type="password"
              className="input"
              value={passwords.newPassword}
              onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">Confirm New</label>
            <input
              required
              type="password"
              className="input"
              value={passwords.confirmNewPassword}
              onChange={(e) => setPasswords((p) => ({ ...p, confirmNewPassword: e.target.value }))}
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={savingPassword} className="btn-secondary">
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>

      {/* Danger zone */}
      <section className="rounded-xl border border-red-200 bg-white p-6">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
          <div className="flex-1">
            <h2 className="text-base font-semibold text-ink">Delete Account</h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Permanently delete your ApplyTrack account and all saved applications, activity logs, and reminders.
            </p>
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="btn-danger mt-4"
            >
              Delete my account
            </button>
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteAccount}
        title="Permanently delete account?"
        description="This will remove your profile and every application, reminder, and history entry. This cannot be undone."
        confirmLabel="Yes, delete account"
        loading={deleting}
      />
    </div>
  );
}
