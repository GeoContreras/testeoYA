import React, {useState} from 'react';
import type {AvatarConfig, UserPrimaryRole} from '../../types';
import {useApp} from '../../context/AppContext';
import {generateRandomAvatarConfig} from '../avatar-builder/avatarCatalog';
import {AvatarBuilder} from '../avatar-builder/AvatarBuilder';

export const OnboardingForm: React.FC = () => {
  const {pendingGoogleUser, completeOnboarding, signOut, showToast, tr} = useApp();
  const [handle, setHandle] = useState('');
  const [primaryRole, setPrimaryRole] = useState<UserPrimaryRole>('both');
  const [bio, setBio] = useState('');
  const [socialUrl, setSocialUrl] = useState('');
  const [avatarConfig, setAvatarConfig] = useState<AvatarConfig>(() =>
    generateRandomAvatarConfig()
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await completeOnboarding({
        handle,
        primaryRole,
        bio,
        socialUrl,
        avatarConfig,
      });
    } catch (err) {
      const msg = (err as Error).message;
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {pendingGoogleUser && (
        <div className="px-3.5 py-2.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="block text-[11px] text-[var(--text-muted)]">
              {tr('Cuenta verificada con Google', 'Verified with Google')}
            </span>
            <span className="block text-xs font-mono text-[var(--text-primary)] truncate">
              {pendingGoogleUser.email}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void signOut()}
            className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] shrink-0 cursor-pointer"
          >
            {tr('Cambiar cuenta', 'Switch account')}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-[var(--text-primary)] mb-1.5">
            {tr('@handle único *', 'Unique @handle *')}
          </label>
          <input
            type="text"
            required
            minLength={3}
            maxLength={24}
            value={handle}
            onChange={(e) => setHandle(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
            placeholder={tr('mi_handle', 'my_handle')}
            className="w-full h-10 px-3 font-mono text-sm rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-brand)] transition-colors"
          />
        </div>

        <div>
          <span className="block text-xs font-medium text-[var(--text-primary)] mb-1.5">
            {tr('Rol principal', 'Primary role')}
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                {value: 'creator', label: tr('Creador', 'Creator')},
                {value: 'tester', label: 'Tester'},
                {value: 'both', label: tr('Ambos', 'Both')},
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setPrimaryRole(opt.value)}
                className={`h-10 text-xs rounded-lg border transition-all cursor-pointer ${
                  primaryRole === opt.value
                    ? 'border-[var(--accent-brand)] bg-[var(--bg-subtle)] text-[var(--text-primary)] font-medium'
                    : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <div className="flex justify-between text-xs mb-1.5">
            <label className="font-medium text-[var(--text-primary)]">
              {tr('Biografía corta (opcional)', 'Short bio (optional)')}
            </label>
            <span className="font-mono tabular-nums text-[var(--text-muted)]">
              {bio.length}/120
            </span>
          </div>
          <input
            type="text"
            maxLength={120}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder={tr('Qué construyes o pruebas', 'What you build or test')}
            className="w-full h-10 px-3 text-sm rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--text-primary)] mb-1.5">
            {tr('Portafolio / GitHub / X (opcional)', 'Portfolio / GitHub / X (optional)')}
          </label>
          <input
            type="url"
            value={socialUrl}
            onChange={(e) => setSocialUrl(e.target.value)}
            placeholder="https://github.com/..."
            className="w-full h-10 px-3 text-sm rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
          />
        </div>
      </div>

      <AvatarBuilder value={avatarConfig} onChange={setAvatarConfig} />

      {error && <p className="text-xs text-[var(--status-danger)]">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="h-10 px-5 text-xs font-medium rounded-lg bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] hover:opacity-90 active:scale-[0.98] disabled:opacity-50 transition-all cursor-pointer"
      >
        {submitting
          ? tr('Guardando perfil...', 'Saving profile...')
          : tr('Completar perfil y entrar', 'Complete profile & enter')}
      </button>
    </form>
  );
};
