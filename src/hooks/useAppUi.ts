import {useCallback, useEffect, useMemo, useState} from 'react';
import {validateExternalHttpsUrl} from '../utils/urlSafety';
import {
  getInitialLanguage,
  persistLanguage,
  type AppLanguage,
  type Translator,
} from '../i18n';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'default' | 'success' | 'error';
}

export interface ExternalLinkPrompt {
  url: string;
  appName: string;
}

const THEME_KEY = 'testeoya_theme';

function getInitialTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Safari privado o iframes restringidos
  }
  return 'light';
}

export function useAppUi() {
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [lang, setLangState] = useState<AppLanguage>(getInitialLanguage);
  const [path, setPath] = useState<string>(() => window.location.pathname || '/');
  const [adminPanelOpen, setAdminPanelOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [externalPrompt, setExternalPrompt] = useState<ExternalLinkPrompt | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignorar si el almacenamiento está restringido
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#09090B' : '#FAFAFA');
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
    persistLanguage(lang);
  }, [lang]);

  useEffect(() => {
    const onPopState = () => {
      setAdminPanelOpen(false);
      setPath(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const setLang = useCallback((next: AppLanguage) => {
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'es' ? 'en' : 'es'));
  }, []);

  const tr: Translator = useCallback(
    (es: string, en: string) => (lang === 'en' ? en : es),
    [lang]
  );

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'default') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToast({id, text, tone});
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 4200);
  }, []);

  const navigate = useCallback((to: string) => {
    setAdminPanelOpen(false);
    if (to !== window.location.pathname) {
      window.history.pushState({}, '', to);
    }
    setPath(to);
    window.scrollTo({top: 0, behavior: 'auto'});
  }, []);

  const openAdminPanel = useCallback(() => {
    setAdminPanelOpen(true);
    window.scrollTo({top: 0, behavior: 'auto'});
  }, []);

  const closeAdminPanel = useCallback(() => {
    setAdminPanelOpen(false);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const requestExternalOpen = useCallback(
    (url: string, appName: string) => {
      const check = validateExternalHttpsUrl(url);
      if (!check.valid) {
        showToast(
          check.error ?? (lang === 'en' ? 'Invalid external link.' : 'Enlace externo inválido.'),
          'error'
        );
        return;
      }
      setExternalPrompt({url: check.normalized, appName});
    },
    [showToast, lang]
  );

  const closeExternalPrompt = useCallback(() => setExternalPrompt(null), []);

  return useMemo(
    () => ({
      theme,
      toggleTheme,
      lang,
      setLang,
      toggleLang,
      tr,
      path,
      navigate,
      adminPanelOpen,
      openAdminPanel,
      closeAdminPanel,
      toast,
      showToast,
      externalPrompt,
      requestExternalOpen,
      closeExternalPrompt,
    }),
    [
      theme,
      toggleTheme,
      lang,
      setLang,
      toggleLang,
      tr,
      path,
      navigate,
      adminPanelOpen,
      openAdminPanel,
      closeAdminPanel,
      toast,
      showToast,
      externalPrompt,
      requestExternalOpen,
      closeExternalPrompt,
    ]
  );
}
