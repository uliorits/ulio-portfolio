'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';

const INITIAL_FORM = {
  currentPassword: '',
  newPassword: '',
  confirmNewPassword: ''
};

export default function AdminSecuritySettings({ sessionEmail = '' }) {
  const router = useRouter();
  const [form, setForm] = useState(INITIAL_FORM);
  const [showPasswords, setShowPasswords] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const clientValidation = useMemo(() => {
    if (!form.newPassword && !form.confirmNewPassword) {
      return '';
    }

    if (form.newPassword.length < 12) {
      return 'New password must be at least 12 characters.';
    }

    if (form.newPassword !== form.confirmNewPassword) {
      return 'New password and confirmation must match.';
    }

    return '';
  }, [form.confirmNewPassword, form.newPassword]);

  const updateField = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value
    }));
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (clientValidation) {
      setError(clientValidation);
      return;
    }

    setIsSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(form)
      });

      const payload = await response.json();

      if (!response.ok || !payload.ok) {
        setError(payload.error || 'Could not update password.');
        return;
      }

      setSuccess('Password updated. Logging you out...');
      setForm(INITIAL_FORM);

      await fetch('/api/admin/logout', {
        method: 'POST'
      });

      window.setTimeout(() => {
        router.push('/ulio/dev');
      }, 900);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <section className="panel flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-pine/75">Settings</p>
          <h1 className="text-2xl font-semibold text-ink">Security</h1>
          <p className="text-sm text-pine/70">Signed in as {sessionEmail || 'admin'}.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/admin" className="btn-secondary">
            Back to Dashboard
          </Link>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setShowPasswords((prev) => !prev)}
          >
            {showPasswords ? 'Hide Passwords' : 'Show Passwords'}
          </button>
        </div>
      </section>

      <section className="panel space-y-4">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold text-ink">Change Password</h2>
          <p className="text-sm leading-6 text-pine/75">
            Update your admin password. After a successful change, your current session is invalidated and you must log in again.
          </p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <label className="text-sm font-medium text-ink" htmlFor="currentPassword">
              Current Password
            </label>
            <input
              id="currentPassword"
              className="input"
              type={showPasswords ? 'text' : 'password'}
              autoComplete="current-password"
              value={form.currentPassword}
              onChange={(event) => updateField('currentPassword', event.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-ink" htmlFor="newPassword">
              New Password
            </label>
            <input
              id="newPassword"
              className="input"
              type={showPasswords ? 'text' : 'password'}
              autoComplete="new-password"
              value={form.newPassword}
              onChange={(event) => updateField('newPassword', event.target.value)}
              required
              minLength={12}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-ink" htmlFor="confirmNewPassword">
              Confirm New Password
            </label>
            <input
              id="confirmNewPassword"
              className="input"
              type={showPasswords ? 'text' : 'password'}
              autoComplete="new-password"
              value={form.confirmNewPassword}
              onChange={(event) => updateField('confirmNewPassword', event.target.value)}
              required
              minLength={12}
            />
          </div>

          {clientValidation && !error ? <p className="text-sm text-amber-600">{clientValidation}</p> : null}
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          {success ? <p className="text-sm text-moss">{success}</p> : null}

          <button
            type="submit"
            className="btn-primary"
            disabled={isSubmitting || Boolean(clientValidation)}
          >
            {isSubmitting ? 'Updating Password...' : 'Update Password'}
          </button>
        </form>
      </section>
    </main>
  );
}
