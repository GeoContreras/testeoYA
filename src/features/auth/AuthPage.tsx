import React from 'react';
import {ArrowLeft} from 'lucide-react';
import {useApp} from '../../context/AppContext';
import {BrandLogo} from '../../components/ui/BrandLogo';
import {GoogleSignInButton} from '../../components/ui/GoogleSignInButton';
import {LandingHeader} from '../landing/LandingHeader';
import {OnboardingForm} from './OnboardingForm';

export const AuthPage: React.FC = () => {
  const {authStatus, navigate, signInWithGoogle, authLoading, authError, tr} = useApp();
  const isOnboarding = authStatus === 'needs_onboarding';

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <LandingHeader />

      <main className="flex-1 w-full max-w-xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-6">
        <header className="space-y-2.5">
          {!isOnboarding && (
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {tr('Volver al inicio', 'Back to home')}
            </button>
          )}
          <div className="flex items-center gap-3 pt-1">
            <BrandLogo size="lg" showWordmark={false} />
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              {isOnboarding
                ? tr('Completa tu perfil en TesteoYA', 'Complete your TesteoYA profile')
                : tr('Acceder con Google', 'Sign in with Google')}
            </h1>
          </div>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            {isOnboarding
              ? tr(
                  'Elige tu @handle único y diseña tu avatar para activar tu cuenta.',
                  'Pick your unique @handle and customize your avatar to activate your account.'
                )
              : tr(
                  'Usa tu cuenta de Google para entrar o crear tu perfil automáticamente sin contraseñas adicionales.',
                  'Use your Google account to sign in or create your profile automatically with no extra passwords.'
                )}
          </p>
        </header>

        <div className="bento-surface rounded-2xl p-6 sm:p-7">
          {isOnboarding ? (
            <OnboardingForm />
          ) : (
            <div className="space-y-4">
              <GoogleSignInButton
                loading={authLoading}
                onClick={() => void signInWithGoogle()}
                label={tr('Continuar con Google', 'Continue with Google')}
                className="w-full"
              />
              {authError && (
                <p className="text-xs text-[var(--status-danger)] leading-relaxed">{authError}</p>
              )}
              <div className="pt-4 border-t border-[var(--border-hairline)] flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span>{tr('¿Prefieres mirar primero?', 'Prefer to look around first?')}</span>
                <button
                  type="button"
                  onClick={() => navigate('/explore')}
                  className="font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                >
                  {tr('Ver vista previa →', 'View preview →')}
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
