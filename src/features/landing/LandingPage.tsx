import React from 'react';
import {useApp} from '../../context/AppContext';
import {ToastBanner} from '../../components/ui/ToastBanner';
import {LandingHeader} from './LandingHeader';
import {LandingHero} from './LandingHero';
import {LandingSections} from './LandingSections';

export const LandingPage: React.FC = () => {
  const {toast} = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <LandingHeader />
      <main className="flex-1">
        <LandingHero />
        <LandingSections />
      </main>

      <ToastBanner toast={toast} position="bottom-center" />
    </div>
  );
};
