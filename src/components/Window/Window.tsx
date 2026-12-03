import React, { useEffect, useState, useRef } from 'react';
import { useSelector } from 'react-redux';
import PropTypes from 'prop-types';
import Draggable from 'react-draggable';
import { getWindowTargetPosition } from '../../utils/windowPosition';
import { FileSystemNode } from '../../types';
import { useTranslation } from '../../contexts/LanguageContext';

import { getCurrentNode, getProjectById } from '../../selectors/explorerSelectors';
import { backendUrl } from '../../middlewares/env';

import './window.scss';

import Loader from '../Loader/Loader';
import WindowHeader from '../../containers/windowHeader';
import SidebarTree from './../../containers/sidebarTree';
import ExplorerView from '../ExplorerView/ExplorerView';
import ProjectView from '../ProjectView/ProjectView';
import IconGrid from '../../containers/iconGrid';
import Stolify from '../Stolify/Stolify';
import ArtQuizApp from '../ArtQuiz/App';
import ContactMe from '../ContactMe/ContactMe';
import SettingsPanel from '../SettingsPanel/SettingsPanel';

interface WindowProps {
  windowItemId: string;
  position?: { x: number; y: number };
  isOpen: boolean;
  fileSystem: FileSystemNode;
  view: string;
  minimizedWindows: string[];
  openWindows: any[];
  currentPath: string[];
  openFolder: (id: string) => void;
}

const Window: React.FC<WindowProps> = ({
  windowItemId,
  position,
  isOpen,
  fileSystem,
  view,
  minimizedWindows,
  openWindows,
  currentPath,
  openFolder
}) => {
  const boxRef        = useRef(null);
  const contactRef    = useRef(null);
  const stolifyRef    = useRef(null);
  const artquizRef    = useRef(null);
  const settingsRef   = useRef(null);

  const getDefaultPosition = (windowId?: string) => {
    if (position && typeof position === 'object') return position;
    return getWindowTargetPosition(windowId, openWindows);
  };

  const projetsPos  = getDefaultPosition('projets');
  const contactPos  = getDefaultPosition('contact_me');
  const stolifyPos  = getDefaultPosition('stolify');
  const artquizPos  = getDefaultPosition('artquiz');
  const settingsPos = getDefaultPosition('settings');

  const [, forceRerender] = useState(0);
  useEffect(() => {
    const handleResize = () => forceRerender((n) => n + 1);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Focus trap: Tab/Shift+Tab cycles within the focused dialog window
  useEffect(() => {
    const handleTab = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const dialog = (document.activeElement as HTMLElement)?.closest<HTMLElement>('[role="dialog"]');
      if (!dialog) return;

      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.offsetParent !== null && !el.closest('[aria-hidden="true"]'));

      if (focusable.length === 0) return;
      const first = focusable[0];
      const last  = focusable[focusable.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === first) { e.preventDefault(); last.focus(); }
      } else {
        if (document.activeElement === last)  { e.preventDefault(); first.focus(); }
      }
    };

    document.addEventListener('keydown', handleTab);
    return () => document.removeEventListener('keydown', handleTab);
  }, []);

  const zIndexCounterRef = useRef(1);
  const [zIndexes, setZIndexes] = useState<Record<string, number>>({});

  const bringToFront = (windowId: string) => {
    if (zIndexes[windowId] === zIndexCounterRef.current) return;
    zIndexCounterRef.current += 1;
    setZIndexes((prev) => ({ ...prev, [windowId]: zIndexCounterRef.current }));
  };

  const getZIndex = (windowId: string) => zIndexes[windowId] ?? 1;

  // Stores the element that had focus when each window was opened
  const triggerElementsRef = useRef<Map<string, HTMLElement>>(new Map());

  const prevOpenWindowsRef = useRef<any[]>([]);
  useEffect(() => {
    const prev = prevOpenWindowsRef.current;
    const newlyOpened = (openWindows || []).filter((id) => !prev.includes(id));
    newlyOpened.forEach((id) => {
      bringToFront(id);
      // Store the trigger: the focused element if meaningful, otherwise the desktop icon
      const active = document.activeElement as HTMLElement | null;
      const desktopIcon = document.querySelector<HTMLElement>(`[data-item-id="${id}"]`);
      const trigger = (active && active !== document.body) ? active : desktopIcon;
      if (trigger) {
        triggerElementsRef.current.set(id, trigger);
      }
      // For auto-opened windows (no fly animation), move focus directly.
      // Windows with an animation are hidden during it; onComplete handles focus there.
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const windowEl = document.querySelector<HTMLElement>(`[data-window-id="${id}"]`);
          if (!windowEl || windowEl.style.visibility === 'hidden') return;
          const focusable = windowEl.querySelector<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
          );
          focusable?.focus();
        });
      });
    });
    prevOpenWindowsRef.current = openWindows || [];
  }, [openWindows]);

  // Restore focus to the trigger element (or desktop icon fallback) when a window is closed.
  // setTimeout(0) ensures we fire AFTER the browser's own focus restoration on DOM removal.
  useEffect(() => {
    const handleClose = (e: Event) => {
      const { windowId } = (e as CustomEvent).detail;
      const trigger = triggerElementsRef.current.get(windowId);
      triggerElementsRef.current.delete(windowId);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const target = (trigger && document.contains(trigger))
            ? trigger
            : document.querySelector<HTMLElement>(`[data-item-id="${windowId}"]`);
          target?.focus();
        });
      });
    };
    document.addEventListener('window-close', handleClose);
    return () => document.removeEventListener('window-close', handleClose);
  }, []);

  useEffect(() => {
    if (windowItemId && openWindows && openWindows.includes(windowItemId)) {
      bringToFront(windowItemId);
    }
  }, [windowItemId]);

  function handleZIndex(windowId: string) {
    bringToFront(windowId);
  }

  const node = useSelector((state: any) => getCurrentNode(state.main));
  const activeProject = useSelector((state: any) => getProjectById(state.main, windowItemId));
  const { t } = useTranslation();

  const rightPaneRef = useRef<HTMLDivElement>(null);
  const displayedId = (activeProject ?? node)?.id;
  useEffect(() => {
    if (!rightPaneRef.current) return;
    rightPaneRef.current.scrollTop = 0;
    // Move focus to the project title when navigating into a project
    if (view === 'project') {
      requestAnimationFrame(() => {
        const title = rightPaneRef.current?.querySelector<HTMLElement>('.project-title');
        title?.focus();
      });
    }
  }, [displayedId]);

  const getWindowLabel = (windowId) => {
    switch (windowId) {
      case 'projets':   return t('projects');
      case 'contact_me': return t('contact');
      case 'artquiz':   return t('artquiz');
      case 'stolify':   return t('stolify');
      case 'settings':  return t('settings');
      default:          return windowId;
    }
  };

  const isWindowMinimized = (windowId) =>
    minimizedWindows && minimizedWindows.includes(windowId);

  const shouldDisplayWindow = (windowId) =>
    openWindows && openWindows.includes(windowId) && !isWindowMinimized(windowId);

  return (
    <>
      {shouldDisplayWindow('projets') && fileSystem && (
        <Draggable
          bounds={'.desktop'}
          handle={'.window-header-container'}
          onStart={() => handleZIndex('projets')}
          key={'projets'}
          defaultPosition={projetsPos}
          nodeRef={boxRef}
        >
          <div
            className="window"
            role="dialog"
            aria-modal="true"
            aria-label={getWindowLabel('projets')}
            onClick={() => handleZIndex('projets')}
            style={{ zIndex: getZIndex('projets') }}
            data-window-id="projets"
            ref={boxRef}
          >
            <WindowHeader
              label={getWindowLabel('projets')}
              itemId={'projets'}
              currentPath={currentPath}
              fileSystem={fileSystem}
              openFolder={openFolder}
            />
            <div className="window-item-container">
              <SidebarTree />
              <div className="window-right-items" ref={rightPaneRef}>
                {fileSystem && view === 'explorer' && (
                  <ExplorerView view={view} node={fileSystem} />
                )}
                {fileSystem && view === 'folder' && node && (
                  <IconGrid items={node.children || []} />
                )}
                {fileSystem && view === 'project' && (
                  <ProjectView node={activeProject ?? node} />
                )}
              </div>
            </div>
          </div>
        </Draggable>
      )}


      {shouldDisplayWindow('contact_me') && (
        <Draggable
          bounds={'.App'}
          onStart={() => handleZIndex('contact_me')}
          handle={'.window-header-container'}
          defaultPosition={contactPos}
          nodeRef={contactRef}
        >
          <div
            ref={contactRef}
            className="window level-class-fourth"
            role="dialog"
            aria-modal="true"
            aria-label={getWindowLabel('contact_me')}
            key={'contact_me'}
            onClick={() => handleZIndex('contact_me')}
            style={{ zIndex: getZIndex('contact_me') }}
            data-window-id="contact_me"
          >
            <WindowHeader
              label={getWindowLabel('contact_me')}
              itemId={'contact_me'}
              useOnlyLabel={true}
            />
            <ContactMe />
          </div>
        </Draggable>
      )}

      {shouldDisplayWindow('stolify') && (
        <Draggable
          bounds={'.App'}
          onStart={() => handleZIndex('stolify')}
          handle={'.window-header-container'}
          defaultPosition={stolifyPos}
          nodeRef={stolifyRef}
        >
          <div
            ref={stolifyRef}
            className="window level-class-fourth stolify-main-window"
            role="dialog"
            aria-modal="true"
            aria-label={getWindowLabel('stolify')}
            key={'stolify'}
            onClick={() => handleZIndex('stolify')}
            style={{ zIndex: getZIndex('stolify') }}
            data-window-id="stolify"
          >
            <WindowHeader
              label={getWindowLabel('stolify')}
              itemId={'stolify'}
              useOnlyLabel={true}
              hideExpandButton={true}
            />
            <div className="window-item-container stolify-window">
              <Stolify />
            </div>
          </div>
        </Draggable>
      )}

      {shouldDisplayWindow('artquiz') && (
        <Draggable
          bounds={'.App'}
          onStart={() => handleZIndex('artquiz')}
          handle={'.window-header-container'}
          defaultPosition={artquizPos}
          nodeRef={artquizRef}
        >
          <div
            ref={artquizRef}
            className="window level-class-fourth artquiz-main-window"
            role="dialog"
            aria-modal="true"
            aria-label={getWindowLabel('artquiz')}
            style={{ width: '450px', height: '620px', zIndex: getZIndex('artquiz') }}
            key={'artquiz'}
            onClick={() => handleZIndex('artquiz')}
            data-window-id="artquiz"
          >
            <WindowHeader
              label={getWindowLabel('artquiz')}
              itemId={'artquiz'}
              useOnlyLabel={true}
              hideExpandButton={true}
            />
            <div className="window-item-container artquiz-window" style={{ width: '100%', height: '100%' }}>
              <ArtQuizApp />
            </div>
          </div>
        </Draggable>
      )}
      {shouldDisplayWindow('settings') && (
        <Draggable
          bounds={'.App'}
          onStart={() => handleZIndex('settings')}
          handle={'.window-header-container'}
          defaultPosition={settingsPos}
          nodeRef={settingsRef}
        >
          <div
            ref={settingsRef}
            className="window settings-window"
            role="dialog"
            aria-modal="true"
            aria-label={getWindowLabel('settings')}
            key={'settings'}
            onClick={() => handleZIndex('settings')}
            style={{ width: '460px', zIndex: getZIndex('settings') }}
            data-window-id="settings"
          >
            <WindowHeader
              label={getWindowLabel('settings')}
              itemId={'settings'}
              useOnlyLabel={true}
              hideExpandButton={true}
            />
            <SettingsPanel />
          </div>
        </Draggable>
      )}
    </>
  );
};

export default Window;
