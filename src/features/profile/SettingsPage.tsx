import React, {useState} from 'react';
import type {AvatarConfig, UserPrimaryRole} from '../../types';
import {useApp} from '../../context/AppContext';
import {AvatarBuilder} from '../avatar-builder/AvatarBuilder';
import {generateRandomAvatarConfig} from '../avatar-builder/avatarCatalog';

export const SettingsPage: React.FC = () => {
  const {currentUser, updateProfile, navigate, showToast, tr} = useApp();

  const [primaryRole, setPrimaryRole] = useState<UserPrimaryRole>(
    currentUser?.primaryRole ?? 'both'
  );
  const [bio, setBio] = useState(currentUser?.bio ?? '');
  const [socialUrl, setSocialUrl] = useState(currentUser?.socialUrl ?? '');
  const [avatarConfig, setAvatarConfig] = useState<AvatarConfig>(
    () => currentUser?.avatarConfig ?? generateRandomAvatarConfig()
  );

  if (!currentUser) {
    return (
      <div className="py-16 text-center">
        <p className="text-sm text-[var(--text-secondary)]">
          {tr('Inicia sesión para editar tu perfil.', 'Sign in to edit your profile.')}
        </p>
        <button
          type="button"
          onClick={() => navigate('/auth')}
          className="mt-4 px-4 py-2 text-xs font-medium rounded-md bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
        >
          {tr('Iniciar sesión', 'Sign in')}
        </button>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateProfile({primaryRole, bio, socialUrl, avatarConfig});
      navigate(`/@${currentUser.handle}`);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <section className="max-w-2xl">
      <div className="pb-5 border-b border-[var(--border-hairline)]">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
          {tr('Ajustes de perfil', 'Profile settings')}
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          {tr(
            'Personaliza tu biografía, enlace de portafolio y avatar.',
            'Customize your bio, portfolio link, and avatar.'
          )}
        </p>
      </div>

      <form onSubmit={handleSave} className="mt-6 space-y-6">
        <div>
          <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            {tr('Handle único', 'Unique handle')}
          </label>
          <div className="h-10 px-3.5 rounded-xl bg-[var(--bg-subtle)] flex items-center font-mono text-sm text-[var(--text-muted)]">
            @{currentUser.handle}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--text-primary)] mb-1.5">
            {tr('Rol principal', 'Primary role')}
          </label>
          <div className="grid grid-cols-3 gap-2">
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
                className={`h-10 text-xs rounded-xl transition-all active:scale-[0.98] cursor-pointer ${
                  primaryRole === opt.value
                    ? 'bg-[var(--accent-tint)] text-[var(--accent-primary)] font-semibold'
                    : 'bg-[var(--bg-subtle)]/70 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1.5">
            <label className="font-medium text-[var(--text-primary)]">
              {tr('Biografía corta (opcional)', 'Short bio (optional)')}
            </label>
            <span className="font-mono text-[var(--text-muted)]">{bio.length}/120</span>
          </div>
          <input
            type="text"
            maxLength={120}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder={tr(
              'Qué construyes o qué tipo de productos disfrutas probar',
              'What you build or what kind of products you enjoy testing'
            )}
            className="w-full h-10 px-3.5 text-sm rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--text-primary)] mb-1.5">
            {tr(
              'Enlace social o portafolio (GitHub, X, web — opcional)',
              'Social or portfolio link (GitHub, X, website — optional)'
            )}
          </label>
          <input
            type="url"
            value={socialUrl}
            onChange={(e) => setSocialUrl(e.target.value)}
            placeholder={tr('https://github.com/tu-usuario', 'https://github.com/your-username')}
            className="w-full h-10 px-3.5 text-sm rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
          />
        </div>

        <AvatarBuilder
          value={avatarConfig}
          onChange={setAvatarConfig}
          unlockedItems={currentUser.unlockedAvatarItems}
        />

        <div className="flex items-center gap-3 pt-1">
          <button
            type="submit"
            className="h-10 px-5 text-xs font-semibold rounded-xl btn-primary cursor-pointer"
          >
            {tr('Guardar cambios', 'Save changes')}
          </button>
          <button
            type="button"
            onClick={() => navigate(`/@${currentUser.handle}`)}
            className="h-10 px-4 text-xs font-medium rounded-xl bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            {tr('Cancelar', 'Cancel')}
          </button>
        </div>
      </form>
    </section>
  );
};
