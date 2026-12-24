import React, {Suspense, lazy} from 'react';
import {AppProvider, useApp} from './context/AppContext';
import {LandingPage} from './features/landing/LandingPage';
import {SessionSkeleton} from './components/ui/Skeleton';
import {ErrorBoundary} from './components/ui/ErrorBoundary';

const AppShell = lazy(() =>
  import('./components/layout/AppShell').then((m) => ({default: m.AppShell}))
);
const ExplorePreviewPage = lazy(() =>
  import('./features/landing/ExplorePreviewPage').then((m) => ({default: m.ExplorePreviewPage}))
);
const DirectoryPage = lazy(() =>
  import('./features/directory/DirectoryPage').then((m) => ({default: m.DirectoryPage}))
);
const CommunityPage = lazy(() =>
  import('./features/community/CommunityPage').then((m) => ({default: m.CommunityPage}))
);
const AppDetailPage = lazy(() =>
  import('./features/reviews/AppDetailPage').then((m) => ({default: m.AppDetailPage}))
);
const PublishAppPage = lazy(() =>
  import('./features/publish/PublishAppPage').then((m) => ({default: m.PublishAppPage}))
);
const MyAppsPage = lazy(() =>
  import('./features/publish/MyAppsPage').then((m) => ({default: m.MyAppsPage}))
);
const MyTestsPage = lazy(() =>
  import('./features/reviews/MyTestsPage').then((m) => ({default: m.MyTestsPage}))
);
const RankingsPage = lazy(() =>
  import('./features/leaderboard/RankingsPage').then((m) => ({default: m.RankingsPage}))
);
const ProfilePage = lazy(() =>
  import('./features/profile/ProfilePage').then((m) => ({default: m.ProfilePage}))
);
const SettingsPage = lazy(() =>
  import('./features/profile/SettingsPage').then((m) => ({default: m.SettingsPage}))
);
const AuthPage = lazy(() =>
  import('./features/auth/AuthPage').then((m) => ({default: m.AuthPage}))
);
const NotificationsPage = lazy(() =>
  import('./features/notifications/NotificationsPage').then((m) => ({default: m.NotificationsPage}))
);
const AdminPage = lazy(() =>
  import('./features/admin/AdminPage').then((m) => ({default: m.AdminPage}))
);

const RouteFallback: React.FC = () => (
  <div className="space-y-4 py-4" aria-busy="true" aria-label="Cargando">
    <div className="h-7 w-48 rounded-lg skeleton-block" />
    <div className="h-4 w-80 max-w-full rounded-md skeleton-block" />
    <div className="bento-surface rounded-2xl p-5 space-y-3 mt-4">
      <div className="h-14 w-full rounded-xl skeleton-block" />
      <div className="h-14 w-full rounded-xl skeleton-block" />
      <div className="h-14 w-full rounded-xl skeleton-block" />
    </div>
  </div>
);

const AuthenticatedRoutes: React.FC = () => {
  const {path, canAccessAdmin, adminPanelOpen} = useApp();
  const routeKey = adminPanelOpen && canAccessAdmin ? '__admin__' : path;

  const content = (() => {
    if (adminPanelOpen && canAccessAdmin) return <AdminPage />;
    if (path === '/' || path === '' || path === '/explore') return <DirectoryPage />;
    if (path === '/community') return <CommunityPage />;
    if (path.startsWith('/app/')) {
      return <AppDetailPage slug={decodeURIComponent(path.slice('/app/'.length))} />;
    }
    if (path === '/publish') return <PublishAppPage />;
    if (path === '/my-apps') return <MyAppsPage />;
    if (path === '/my-tests') return <MyTestsPage />;
    if (path === '/rankings') return <RankingsPage />;
    if (path === '/settings') return <SettingsPage />;
    if (path === '/notifications') return <NotificationsPage />;
    if (path.startsWith('/@')) {
      return <ProfilePage handle={decodeURIComponent(path.slice(2))} />;
    }
    return <DirectoryPage />;
  })();

  const isChat = routeKey === '/community';
  return (
    <div
      key={routeKey}
      className={isChat ? 'flex-1 min-h-0 flex flex-col animate-page-enter' : 'animate-page-enter'}
    >
      <Suspense fallback={<RouteFallback />}>{content}</Suspense>
    </div>
  );
};

const RootRouter: React.FC = () => {
  const {path, currentUser, authStatus} = useApp();

  if (authStatus === 'checking') {
    return <SessionSkeleton />;
  }

  if (authStatus === 'needs_onboarding') {
    return (
      <Suspense fallback={<SessionSkeleton />}>
        <div key="onboarding" className="animate-page-enter">
          <AuthPage />
        </div>
      </Suspense>
    );
  }

  if (!currentUser) {
    if (path === '/explore') {
      return (
        <Suspense fallback={<SessionSkeleton />}>
          <div key="explore" className="animate-page-enter">
            <ExplorePreviewPage />
          </div>
        </Suspense>
      );
    }
    if (path === '/auth' || path === '/onboarding') {
      return (
        <Suspense fallback={<SessionSkeleton />}>
          <div key="auth" className="animate-page-enter">
            <AuthPage />
          </div>
        </Suspense>
      );
    }
    return (
      <div key="landing" className="animate-page-enter">
        <LandingPage />
      </div>
    );
  }

  return (
    <Suspense fallback={<SessionSkeleton />}>
      <AppShell>
        <AuthenticatedRoutes />
      </AppShell>
    </Suspense>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <RootRouter />
      </AppProvider>
    </ErrorBoundary>
  );
}
