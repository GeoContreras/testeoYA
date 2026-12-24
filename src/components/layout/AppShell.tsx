import React, {useCallback, useEffect, useState} from 'react';
import {useApp} from '../../context/AppContext';
import {usePWAInstall} from '../../hooks/usePWAInstall';
import {useOnlineStatus} from '../../hooks/useOnlineStatus';
import {TopHeader} from './TopHeader';
import {MobileTabBar} from './MobileTabBar';
import {ShellOverlays} from './ShellOverlays';

export const AppShell: React.FC<{children: React.ReactNode}> = ({children}) => {
  const {
    store,
    currentUser,
    theme,
    toggleTheme,
    lang,
    toggleLang,
    tr,
    path,
    navigate,
    adminPanelOpen,
    openAdminPanel,
    closeAdminPanel,
    toast,
    externalPrompt,
    closeExternalPrompt,
    signOut,
    markNotificationRead,
  } = useApp();

  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const isOnline = useOnlineStatus();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const userNotifications = currentUser
    ? store.notifications.filter((n) => n.userId === currentUser.id)
    : [];
  const canInstall = !isInstalled && (isInstallable || isIOS);

  const handleInstallClick = () => {
    if (isInstallable) void install();
    else setShowIOSGuide(true);
  };

  const isChatViewport = path === '/community' && !adminPanelOpen;

  const handleCloseMenus = useCallback(() => {
    setMenuOpen(false);
    setNotifOpen(false);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setNotifOpen(false);
  }, [path, adminPanelOpen]);

  return (
    <div
      className={`${
        isChatViewport ? 'h-dvh overflow-hidden' : 'min-h-dvh'
      } flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]`}
    >
      <TopHeader
        path={adminPanelOpen ? '' : path}
        theme={theme}
        lang={lang}
        currentUser={currentUser}
        notifications={userNotifications}
        canInstall={canInstall}
        notifOpen={notifOpen}
        menuOpen={menuOpen}
        onToggleNotif={() => {
          setNotifOpen((v) => !v);
          setMenuOpen(false);
        }}
        onToggleMenu={() => {
          setMenuOpen((v) => !v);
          setNotifOpen(false);
        }}
        onCloseMenus={handleCloseMenus}
        onNavigate={navigate}
        onToggleTheme={toggleTheme}
        onToggleLang={toggleLang}
        onInstallClick={handleInstallClick}
        onOpenAdminPanel={openAdminPanel}
        onSelectNotification={(n) => {
          markNotificationRead(n.id);
          navigate(n.linkPath);
        }}
        onSignOut={() => {
          closeAdminPanel();
          signOut();
        }}
      />

      <main
        className={
          isChatViewport
            ? 'flex-1 min-h-0 w-full max-w-7xl mx-auto px-2 sm:px-6 pt-2.5 pb-[calc(4.25rem+env(safe-area-inset-bottom,0px))] md:py-4 flex flex-col overflow-hidden'
            : 'flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-7 pb-[calc(6rem+env(safe-area-inset-bottom,0px))] md:py-10'
        }
      >
        {children}
      </main>

      {!isChatViewport && (
        <footer className="hidden md:block border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] py-7 text-xs text-[var(--text-muted)]">
          <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
            <span>
              {tr(
                'TesteoYA · Intercambio de pruebas entre creadores independientes',
                'TesteoYA · Indie software testing exchange between makers'
              )}
            </span>
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                {tr('Directorio', 'Directory')}
              </button>
              <button
                type="button"
                onClick={() => navigate('/community')}
                className="hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                {tr('Comunidad', 'Community')}
              </button>
              <button
                type="button"
                onClick={() => navigate('/rankings')}
                className="hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                {tr('Liga semanal', 'Weekly league')}
              </button>
            </div>
          </div>
        </footer>
      )}

      <MobileTabBar path={path} onNavigate={navigate} />

      <ShellOverlays
        isOnline={isOnline}
        toast={toast}
        externalPrompt={externalPrompt}
        showIOSGuide={showIOSGuide}
        onCloseExternal={closeExternalPrompt}
        onCloseIOSGuide={() => setShowIOSGuide(false)}
      />
    </div>
  );
};
