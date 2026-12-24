import React, {useState} from 'react';
import {AlertCircle} from 'lucide-react';
import type {AppCategory, AppPlatform, AppStage} from '../../types';
import {validateExternalHttpsUrl} from '../../utils/urlSafety';
import {getActiveAdapter} from '../../services';
import {useApp} from '../../context/AppContext';
import {WelcomeLockGate} from './WelcomeLockGate';
import {PublishLivePreview} from './PublishLivePreview';
import {PublishDetailsFields} from './PublishDetailsFields';
import {PublishBudgetFields} from './PublishBudgetFields';

export const PublishAppPage: React.FC = () => {
  const {currentUser, publishApp, navigate, showToast, tr} = useApp();

  const [targetUrl, setTargetUrl] = useState('');
  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [category, setCategory] = useState<AppCategory>('Productividad');
  const [platforms, setPlatforms] = useState<AppPlatform[]>(['Web/PWA']);
  const [stage, setStage] = useState<AppStage>('Beta');
  const [demoNotes, setDemoNotes] = useState('');
  const [baseReward, setBaseReward] = useState<5 | 8 | 10>(5);
  const [bonusReward, setBonusReward] = useState(0);
  const [slotsTotal, setSlotsTotal] = useState(3);
  const [detecting, setDetecting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!currentUser) {
    return (
      <section className="max-w-lg mx-auto py-12 text-center space-y-4">
        <h1 className="text-xl font-semibold text-[var(--text-primary)]">
          {tr('Inicia sesión para publicar tu app', 'Sign in to publish your app')}
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          {tr(
            'Crea tu cuenta en segundos, completa una prueba y abre tu primera campaña.',
            'Create your account in seconds, complete one test, and open your first campaign.'
          )}
        </p>
        <button
          type="button"
          onClick={() => navigate('/auth')}
          className="h-10 px-4 text-sm font-medium rounded-lg bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] active:scale-[0.98] transition-all cursor-pointer"
        >
          {tr('Entrar o registrarme', 'Sign in or sign up')}
        </button>
      </section>
    );
  }

  if (currentUser.approvedTestsCount < 1 && currentUser.systemRole !== 'admin') {
    return <WelcomeLockGate />;
  }

  const togglePlatform = (platform: AppPlatform) => {
    setPlatforms((prev) =>
      prev.includes(platform)
        ? prev.length > 1
          ? prev.filter((p) => p !== platform)
          : prev
        : [...prev, platform]
    );
  };

  const handleAutoDetect = async () => {
    const check = validateExternalHttpsUrl(targetUrl);
    if (!check.valid) {
      setError(check.error ?? tr('URL inválida.', 'Invalid URL.'));
      return;
    }
    setDetecting(true);
    setError(null);
    try {
      const meta = await getActiveAdapter().fetchAppMetadata(check.normalized);
      if (meta.logoUrl && !logoUrl) setLogoUrl(meta.logoUrl);
      if (meta.title && !name) setName(meta.title.slice(0, 40));
      if (meta.description && !tagline) setTagline(meta.description.slice(0, 100));
      showToast(tr('Metadatos detectados desde la URL.', 'Metadata detected from URL.'), 'success');
    } catch {
      showToast(
        tr(
          'No se pudo leer la URL automáticamente. Puedes completar los campos manualmente.',
          'Could not auto-read the URL. You can fill in the fields manually.'
        )
      );
    } finally {
      setDetecting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    const check = validateExternalHttpsUrl(targetUrl);
    if (!check.valid) {
      setError(check.error ?? tr('URL inválida.', 'Invalid URL.'));
      return;
    }
    let normalizedLogoUrl: string | null = null;
    if (logoUrl.trim()) {
      const logoCheck = validateExternalHttpsUrl(logoUrl);
      if (!logoCheck.valid) {
        setError(
          logoCheck.error ??
            tr('URL de logo inválida. Usa un enlace https:// público.', 'Invalid logo URL. Use a public https:// link.')
        );
        return;
      }
      normalizedLogoUrl = logoCheck.normalized;
    }
    setSubmitting(true);
    try {
      const slug = await publishApp({
        name,
        tagline,
        targetUrl: check.normalized,
        logoUrl: normalizedLogoUrl,
        category,
        platforms,
        stage,
        baseReward,
        bonusReward,
        slotsTotal,
        demoNotes,
      });
      navigate(`/app/${slug}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const rewardPerTest = baseReward + bonusReward;
  const totalEscrow = rewardPerTest * slotsTotal;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
          {tr('Publicar campaña de prueba', 'Publish testing campaign')}
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
          {tr('Solo enlaces seguros ', 'Secure ')}
          <span className="font-mono text-xs">https://</span>{' '}
          {tr(
            '(web, TestFlight, Play Beta o repositorio). No se alojan ejecutables.',
            'links only (web, TestFlight, Play Beta, or repo). No executables hosted.'
          )}
        </p>
      </div>

      <PublishLivePreview
        name={name}
        tagline={tagline}
        targetUrl={targetUrl}
        logoUrl={logoUrl}
        category={category}
        platforms={platforms}
        stage={stage}
        rewardPerTest={rewardPerTest}
        slotsTotal={slotsTotal}
      />

      <form
        onSubmit={handleSubmit}
        className="bento-surface rounded-2xl p-5 sm:p-7 space-y-6"
      >
        <PublishDetailsFields
          targetUrl={targetUrl}
          name={name}
          tagline={tagline}
          logoUrl={logoUrl}
          category={category}
          platforms={platforms}
          stage={stage}
          demoNotes={demoNotes}
          detecting={detecting}
          onChangeTargetUrl={setTargetUrl}
          onAutoDetect={handleAutoDetect}
          onChangeName={setName}
          onChangeLogoUrl={setLogoUrl}
          onChangeTagline={setTagline}
          onChangeCategory={setCategory}
          onChangeStage={setStage}
          onTogglePlatform={togglePlatform}
          onChangeDemoNotes={setDemoNotes}
        />

        <PublishBudgetFields
          baseReward={baseReward}
          bonusReward={bonusReward}
          slotsTotal={slotsTotal}
          creditsBalance={currentUser.creditsBalance}
          unlimitedCredits={currentUser.systemRole === 'admin'}
          onChangeBase={setBaseReward}
          onChangeBonus={setBonusReward}
          onChangeSlots={setSlotsTotal}
        />

        {error && (
          <div className="flex items-start gap-2 text-xs text-[var(--status-danger)] bg-[var(--bg-canvas)] border border-[var(--status-danger)]/35 rounded-xl p-3 animate-dropdown-enter">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="h-10 px-4 text-sm font-medium rounded-xl bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] active:scale-[0.98] transition-all cursor-pointer"
          >
            {tr('Cancelar', 'Cancel')}
          </button>
          <button
            type="submit"
            disabled={
              submitting ||
              (currentUser.systemRole !== 'admin' && totalEscrow > currentUser.creditsBalance)
            }
            className="h-10 px-5 text-sm font-semibold rounded-xl btn-primary disabled:opacity-40 cursor-pointer"
          >
            {submitting
              ? tr('Publicando...', 'Publishing...')
              : currentUser.systemRole === 'admin'
                ? tr('Publicar campaña (∞ cr)', 'Publish campaign (∞ cr)')
                : tr(
                    `Retener ${totalEscrow} cr y publicar`,
                    `Escrow ${totalEscrow} cr & publish`
                  )}
          </button>
        </div>
      </form>
    </div>
  );
};
