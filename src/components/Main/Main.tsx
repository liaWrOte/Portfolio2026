import React, { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import gsap from 'gsap';
import { FileSystemNode } from '../../types';
import { openWindow, openFolder, openProject, setLanguage } from '../../actions/main';
import { slugify, categoryToSlug, slugToCategory } from '../../utils/projectSlug';
import { mediaUrl } from '../../middlewares/env';
// Import components
import { Desktop } from '../Desktop/Desktop';
import DesktopBottomBar from '../DesktopBottomBar/DesktopBottomBar';
import LoadingScreen from '../LoadingScreen/LoadingScreen';
import { useSettings } from '../../contexts/SettingsContext';

const DEEP_LINKS: Record<string, string> = {
  '/projets':    'projets',
  '/projects':   'projets',
  '/artquiz':    'artquiz',
  '/stolify':    'stolify',
  '/contact':    'contact_me',
  '/contact.me': 'contact_me',
};

const getWindowToPath = (windowId: string, lang: 'fr' | 'en'): string | null => {
  switch (windowId) {
    case 'artquiz':    return '/artquiz';
    case 'stolify':    return '/stolify';
    case 'contact_me': return '/contact.me';
    default:           return null;
  }
};

// ── Deep-link handler ──────────────────────────────────────────────────────────
// Parses the URL on first render and dispatches the right navigation actions.
// For project URLs (/projets/cat/proj), defers the folder+project navigation
// until the fileSystem arrives from Strapi (async).
const DeepLinkHandler = () => {
  const dispatch = useDispatch();
  const handled = useRef(false);
  const pendingNav = useRef<{ categoryName: string; projectSlug: string } | null>(null);
  const fileSystem    = useSelector((s: any) => s.main.fileSystem);
  const fileSystemEn  = useSelector((s: any) => s.main.fileSystemEn);

  // First render: parse URL
  useEffect(() => {
    if (handled.current) return;
    const path = window.location.pathname.replace(/\/$/, '');

    // Non-project deep links (artquiz, stolify, resume)
    const simpleId = DEEP_LINKS[path];
    if (simpleId && simpleId !== 'projets') {
      handled.current = true;
      dispatch(openWindow(simpleId as any));
      return;
    }

    // Project paths: /projets[/cat[/proj]] or /projects[/cat[/proj]]
    const match = path.match(/^\/(projets|projects)(?:\/([^/]+)(?:\/([^/]+))?)?$/);
    if (match) {
      handled.current = true;
      const lang: 'fr' | 'en' = match[1] === 'projects' ? 'en' : 'fr';
      dispatch(setLanguage(lang));
      dispatch(openWindow('projets' as any));

      const catSlug = match[2] ? decodeURIComponent(match[2]) : undefined;
      const projSlug = match[3] ? decodeURIComponent(match[3]) : undefined;

      if (catSlug) {
        const categoryName = slugToCategory(catSlug);
        if (categoryName) {
          if (projSlug) {
            pendingNav.current = { categoryName, projectSlug: projSlug };
          } else {
            dispatch(openFolder(categoryName));
          }
        }
      }
    }
  }, []);

  // Resolve deferred project navigation when fileSystem(s) arrive
  useEffect(() => {
    if (!pendingNav.current) return;
    if (!fileSystem && !fileSystemEn) return;

    const { categoryName, projectSlug } = pendingNav.current;

    const findProject = (fs: any) => {
      if (!fs) return null;
      const cat = fs.children?.find((c: any) => c.id === categoryName || c.name === categoryName);
      if (!cat) return null;
      return cat.children?.find((p: any) => slugify(p.name) === projectSlug) ?? null;
    };

    const projNode = findProject(fileSystemEn) ?? findProject(fileSystem);

    // Give up if both filesystems are loaded and nothing matched (bad URL)
    if (!projNode) {
      if (fileSystem && fileSystemEn) pendingNav.current = null;
      return;
    }

    pendingNav.current = null;
    dispatch(openFolder(categoryName));
    dispatch(openProject(String(projNode.id)));
  }, [fileSystem, fileSystemEn]);

  return null;
};

// ── URL sync handler ───────────────────────────────────────────────────────────
// Keeps the browser URL in sync with the current Redux navigation state.
const URLSyncHandler = () => {
  const openWindows  = useSelector((s: any) => s.main.openWindows as string[]);
  const windowView   = useSelector((s: any) => s.main.window?.view as string | undefined);
  const navigation   = useSelector((s: any) => s.main.navigation);
  const fileSystem   = useSelector((s: any) => s.main.fileSystem);
  const fileSystemEn = useSelector((s: any) => s.main.fileSystemEn);
  const language     = useSelector((s: any) => s.main.language as 'fr' | 'en');

  useEffect(() => {
    let newPath: string;
    const projetsOpen   = openWindows.includes('projets');
    const otherLinkable = openWindows.filter((id) => getWindowToPath(id, language) !== null);

    if (projetsOpen) {
      const base = language === 'en' ? '/projects' : '/projets';
      const fs   = language === 'en' && fileSystemEn ? fileSystemEn : fileSystem;
      const currentPath: string[] = navigation?.currentPath ?? ['root'];

      if (windowView === 'project' && fs) {
        const projectId = String(currentPath[currentPath.length - 1] ?? '');
        let catId: string | null = null;
        let projNode: any = null;

        if (currentPath.length >= 3) {
          catId = String(currentPath[currentPath.length - 2] ?? '');
          const catNode = fs.children?.find((c: any) => String(c.id) === catId || c.id === catId);
          projNode = catNode?.children?.find((p: any) => String(p.id) === projectId);
        }

        if (!projNode) {
          for (const cat of (fs.children ?? [])) {
            const found = cat.children?.find((p: any) => String(p.id) === projectId);
            if (found) { catId = String(cat.id); projNode = found; break; }
          }
        }

        if (catId && projNode) {
          newPath = `${base}/${categoryToSlug(catId, language)}/${slugify(projNode.name)}`;
        } else {
          newPath = base;
        }
      } else if (windowView === 'folder' && currentPath.length >= 2) {
        const categoryId = String(currentPath[currentPath.length - 1] ?? '');
        if (categoryId && categoryId !== 'root') {
          newPath = `${base}/${categoryToSlug(categoryId, language)}`;
        } else {
          newPath = base;
        }
      } else {
        newPath = base;
      }
    } else if (otherLinkable.length > 0) {
      newPath = getWindowToPath(otherLinkable[otherLinkable.length - 1], language) ?? '/';
    } else {
      newPath = '/';
    }

    if (window.location.pathname.replace(/\/$/, '') !== newPath) {
      window.history.pushState(null, '', newPath);
    }

    // Dynamic page title
    const base = 'Sandrine M\'ZE';
    const proj  = language === 'en' ? 'Projects' : 'Projets';
    let title = base;

    if (openWindows.includes('projets')) {
      const fs = language === 'en' && fileSystemEn ? fileSystemEn : fileSystem;
      const currentPath: string[] = navigation?.currentPath ?? ['root'];

      if (windowView === 'project' && fs) {
        const projectId = String(currentPath[currentPath.length - 1] ?? '');
        let projNode: any = null;
        for (const cat of (fs.children ?? [])) {
          const found = cat.children?.find((p: any) => String(p.id) === projectId);
          if (found) { projNode = found; break; }
        }
        title = projNode ? `${projNode.name} — ${proj} — ${base}` : `${proj} — ${base}`;
      } else if (windowView === 'folder') {
        const catId = String(currentPath[currentPath.length - 1] ?? '');
        const catNode = fs?.children?.find((c: any) => String(c.id) === catId || c.id === catId);
        title = catNode ? `${catNode.name} — ${proj} — ${base}` : `${proj} — ${base}`;
      } else {
        title = `${proj} — ${base}`;
      }
    } else if (openWindows.includes('contact_me')) {
      title = `Contact — ${base}`;
    } else if (openWindows.includes('artquiz')) {
      title = `ArtQuiz — ${base}`;
    } else if (openWindows.includes('stolify')) {
      title = `Stolify — ${base}`;
    } else if (openWindows.includes('settings')) {
      title = `${language === 'en' ? 'Settings' : 'Paramètres'} — ${base}`;
    }

    document.title = title;
  }, [openWindows, windowView, navigation, fileSystem, fileSystemEn, language]);

  return null;
};

// ── Main ───────────────────────────────────────────────────────────────────────

interface MainProps {
  fetchProjects: () => void;
  fileSystem: FileSystemNode | null;
  loadingState: boolean;
}

const _initPath = window.location.pathname.replace(/\/$/, '');
const isDeepLink =
  Object.keys(DEEP_LINKS).includes(_initPath) ||
  /^\/(projets|projects)(\/|$)/.test(_initPath);
const hasVisited = localStorage.getItem('lia_os_visited') === 'true';

const Main: React.FC<MainProps> = ({ fetchProjects, fileSystem, loadingState }) => {
  const [showLoader, setShowLoader] = useState(!isDeepLink && !hasVisited);
  const [desktopReady, setDesktopReady] = useState(false);
  const desktopRef = useRef<HTMLDivElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const dispatch = useDispatch();
  const { soundOff } = useSettings();

  // Auto-open contact.me on desktop load (not on deep links)
  useEffect(() => {
    if (!showLoader && !isDeepLink) {
      dispatch(openWindow('contact_me' as any));
    }
  }, [showLoader]);

  useEffect(() => {
    fetchProjects();
    try {
      audioCtxRef.current = new AudioContext();
      audioCtxRef.current.resume().catch(() => {});
    } catch (_) {}
    return () => { audioCtxRef.current?.close(); };
  }, []);

  // Preload ABSkill image before fading in the desktop
  useEffect(() => {
    if (showLoader || !fileSystem) return;

    const abskillNode = (fileSystem as any).children
      ?.find((c: any) => c.id === 'Développement' || c.name === 'Développement')
      ?.children?.find((p: any) => slugify(p.name) === 'abskill');

    const rawUrl = abskillNode?.logo?.data?.attributes?.url;
    const src = rawUrl ? mediaUrl(rawUrl) : null;

    if (!src) { setDesktopReady(true); return; }

    const img = new Image();
    const timer = setTimeout(() => setDesktopReady(true), 3000);
    img.onload = () => { clearTimeout(timer); setDesktopReady(true); };
    img.onerror = () => { clearTimeout(timer); setDesktopReady(true); };
    img.src = src;

    return () => clearTimeout(timer);
  }, [showLoader, fileSystem]);

  // Fade in desktop once image is ready
  useEffect(() => {
    if (!desktopReady || !desktopRef.current) return;

    const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!rm && !soundOff) {
      try {
        const ctx = audioCtxRef.current;
        if (ctx) {
          const doBeep = () => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'square';
            osc.frequency.value = 880;
            gain.gain.setValueAtTime(0.105, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.2);
          };
          if (ctx.state === 'suspended') {
            ctx.resume().then(doBeep).catch(() => {});
          } else {
            doBeep();
          }
        }
      } catch (_) {}
    }

    gsap.to(desktopRef.current, { opacity: 1, duration: rm ? 0 : 0.5, ease: 'power2.out' });
  }, [desktopReady]);

  if (showLoader) return (
    <LoadingScreen onComplete={() => {
      localStorage.setItem('lia_os_visited', 'true');
      setShowLoader(false);
    }} />
  );
  if (loadingState) return null;
  if (fileSystem === null) return null;

  return (
    <div ref={desktopRef} style={{ opacity: 0 }}>
      <Desktop />
      <DesktopBottomBar />
      <DeepLinkHandler />
      <URLSyncHandler />
    </div>
  );
};
export default Main;
