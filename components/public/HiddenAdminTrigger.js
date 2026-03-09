'use client';

import { useMemo, useState } from 'react';

const EMPTY_FORM = {
  email: '',
  password: ''
};

export default function HiddenAdminTrigger() {
  const [tapCount, setTapCount] = useState(0);
  const [lastTap, setLastTap] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const helperText = useMemo(() => {
    if (!tapCount || isModalOpen) {
      return '';
    }

    return `${4 - tapCount} more tap${4 - tapCount === 1 ? '' : 's'}`;
  }, [tapCount, isModalOpen]);

  const handleLogoTap = () => {
    const now = Date.now();
    const withinWindow = now - lastTap < 1400;
    const nextCount = withinWindow ? tapCount + 1 : 1;

    setTapCount(nextCount);
    setLastTap(now);

    if (nextCount >= 4) {
      setTapCount(0);
      setError('');
      setIsModalOpen(true);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(form)
      });

      const payload = await response.json();

      if (!response.ok || !payload.ok) {
        setError(payload.error || 'Authentication failed');
        return;
      }

      window.location.href = '/admin';
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleLogoTap}
        className="text-left transition hover:opacity-90"
        aria-label="Ulio."
      >
        <span className="logo-word">
          Ulio<span className="logo-dot">.</span>
        </span>
      </button>
      {helperText ? <span className="ml-3 text-xs text-[#5f5650]">{helperText}</span> : null}

      {isModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4 backdrop-blur-sm">
          <div className="editorial-frame w-full max-w-sm p-6">
            <div className="mb-4">
              <h2 className="text-lg font-semibold text-[#111111]">Admin Login</h2>
              <p className="text-sm text-[#5f5650]">Authorized access only.</p>
            </div>

            <form className="space-y-3" onSubmit={handleSubmit}>
              <input
                className="input"
                type="email"
                autoComplete="email"
                placeholder="admin@domain.com"
                value={form.email}
                onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
                required
              />
              <input
                className="input"
                type="password"
                autoComplete="current-password"
                placeholder="Password"
                value={form.password}
                onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
                required
              />

              {error ? <p className="text-sm text-red-600">{error}</p> : null}

              <div className="flex gap-2">
                <button className="btn-primary flex-1" type="submit" disabled={isLoading}>
                  {isLoading ? 'Signing in...' : 'Sign in'}
                </button>
                <button
                  className="btn-secondary"
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setForm(EMPTY_FORM);
                    setError('');
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
