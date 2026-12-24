import React, {useMemo} from 'react';
import {ExternalLink, Settings} from 'lucide-react';
import {translateRole} from '../../i18n';
import {computeProfileBadges, computeTesterStreak} from '../../utils/gamification';
import {useApp} from '../../context/AppContext';
import {PodiumMedal} from '../../components/ui/PodiumMedal';
import {ModularAvatar} from '../avatar-builder/ModularAvatar';
import {LevelProgressCard} from './LevelProgressCard';
import {ProfileBadgesCard} from './ProfileBadgesCard';
import {ActivityHeatmap90d} from './ActivityHeatmap90d';
import {ProfileActivityLists} from './ProfileActivityLists';

interface ProfilePageProps {
  handle: string;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({handle}) => {
  const {store, currentUser, navigate, requestExternalOpen, lang, tr} = useApp();

  const profile = useMemo(
    () => store.profiles.find((p) => p.handle.toLowerCase() === handle.toLowerCase()),
    [store.profiles, handle]
  );

  const publishedApps = useMemo(
    () =>
      profile
        ? store.apps
            .filter((a) => a.creatorId === profile.id && a.status !== 'removed')
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        : [],
    [store.apps, profile]
  );

  const approvedReviews = useMemo(
    () =>
      profile
        ? store.submissions
            .filter((s) => s.testerId === profile.id && s.status === 'approved')
            .sort(
              (a, b) =>
                new Date(b.resolvedAt ?? b.createdAt).getTime() -
                new Date(a.resolvedAt ?? a.createdAt).getTime()
            )
        : [],
    [store.submissions, profile]
  );

  const ledgerEntries = useMemo(
    () =>
      profile
        ? store.ledger
            .filter((l) => l.userId === profile.id)
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        : [],
    [store.ledger, profile]
  );

  const helpfulTotal = useMemo(
    () => approvedReviews.reduce((sum, r) => sum + r.helpfulVoterIds.length, 0),
    [approvedReviews]
  );

  const streak = useMemo(
    () => (profile ? computeTesterStreak(store.submissions, profile.id) : null),
    [store.submissions, profile]
  );

  const badges = useMemo(
    () =>
      profile && streak
        ? computeProfileBadges({
            profile,
            submissions: store.submissions,
            apps: store.apps,
            swapMatches: store.swapMatches,
            weeklyChestClaims: store.chestClaims,
            streak,
          })
        : [],
    [profile, streak, store.submissions, store.apps, store.swapMatches, store.chestClaims]
  );

  if (!profile) {
    return (
      <section className="max-w-lg mx-auto py-12 text-center space-y-4">
        <h1 className="text-xl font-semibold text-[var(--text-primary)]">
          {tr(`Perfil @${handle} no encontrado`, `Profile @${handle} not found`)}
        </h1>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="h-9 px-4 text-xs font-medium rounded-md border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          {tr('Volver al directorio', 'Back to directory')}
        </button>
      </section>
    );
  }

  const isOwnProfile = currentUser?.id === profile.id;

  return (
    <div className="max-w-4xl mx-auto space-y-5 sm:space-y-6">
      {/* Header Editorial */}
      <header className="bento-surface rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-4 min-w-0">
            <ModularAvatar config={profile.avatarConfig} size={64} />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-x-2">
                <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] inline-flex items-center gap-2">
                  <span>@{profile.handle}</span>
                  <PodiumMedal rank={profile.weeklyRankBadge} size={22} />
                </h1>
                {profile.systemRole === 'admin' && (
                  <>
                    <span className="text-xs text-[var(--text-muted)]">·</span>
                    <span className="text-xs font-mono font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                      Admin
                    </span>
                  </>
                )}
                <span className="text-xs text-[var(--text-muted)]">·</span>
                <span className="text-xs text-[var(--text-secondary)]">
                  {translateRole(profile.primaryRole, lang)}
                </span>
              </div>

              {profile.bio && (
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed max-w-xl">
                  {profile.bio}
                </p>
              )}

              {profile.socialUrl && (
                <button
                  type="button"
                  onClick={() => requestExternalOpen(profile.socialUrl, `@${profile.handle}`)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                >
                  <ExternalLink className="w-3 h-3" />
                  {profile.socialUrl.replace(/^https?:\/\//, '')}
                </button>
              )}
            </div>
          </div>

          {isOwnProfile && (
            <button
              type="button"
              onClick={() => navigate('/settings')}
              className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-lg bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:bg-[var(--border-hairline)]/60 active:scale-[0.98] transition-all whitespace-nowrap self-start cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
              {tr('Editar perfil y avatar', 'Edit profile & avatar')}
            </button>
          )}
        </div>

        {/* Compact Tabular Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-5 border-t border-[var(--border-hairline)]">
          <div>
            <span className="block text-[11px] text-[var(--text-muted)]">
              {tr('Pruebas aprobadas', 'Approved tests')}
            </span>
            <span className="font-mono tabular-nums text-lg font-semibold text-[var(--text-primary)]">
              {profile.approvedTestsCount}
            </span>
          </div>
          <div>
            <span className="block text-[11px] text-[var(--text-muted)]">
              {tr('Votos Útil', 'Helpful votes')}
            </span>
            <span className="font-mono tabular-nums text-lg font-semibold text-[var(--text-primary)]">
              {helpfulTotal}
            </span>
          </div>
          <div>
            <span className="block text-[11px] text-[var(--text-muted)]">
              {tr('Apps publicadas', 'Published apps')}
            </span>
            <span className="font-mono tabular-nums text-lg font-semibold text-[var(--text-primary)]">
              {publishedApps.length}
            </span>
          </div>
          <div>
            <span className="block text-[11px] text-[var(--text-muted)]">
              {isOwnProfile
                ? tr('Saldo disponible', 'Available balance')
                : tr('Experiencia', 'Experience')}
            </span>
            <span className="font-mono tabular-nums text-lg font-semibold text-[var(--accent-primary)]">
              {isOwnProfile
                ? profile.systemRole === 'admin'
                  ? '∞ cr'
                  : `${profile.creditsBalance} cr`
                : `${profile.xpPoints} XP`}
            </span>
          </div>
        </div>
      </header>

      <LevelProgressCard profile={profile} isOwnProfile={isOwnProfile} />
      <ProfileBadgesCard badges={badges} />
      <ActivityHeatmap90d
        submissions={store.submissions}
        userId={profile.id}
        streak={streak ?? undefined}
      />
      <ProfileActivityLists
        publishedApps={publishedApps}
        approvedReviews={approvedReviews}
        ledgerEntries={ledgerEntries}
        isOwnProfile={isOwnProfile}
      />
    </div>
  );
};
