import React, { useRef, useEffect } from 'react';
import gsap from 'gsap';
import { useSettings } from '../../contexts/SettingsContext';
import './settings-panel.scss';

const SettingsPanel: React.FC = () => {
  const { reduceMotion, crtOff, soundOff, setReduceMotion, setCrtOff, setSoundOff } = useSettings();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!rootRef.current) return;
    if (reduceMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const els = rootRef.current.querySelectorAll<HTMLElement>('.sp-in');
    gsap.fromTo(els, { opacity: 0, y: 10 }, { opacity: 1, y: 0, stagger: 0.06, duration: 0.3, ease: 'power2.out', delay: 0.05 });
  }, []);

  const handleResetIntro = () => {
    localStorage.removeItem('lia_os_visited');
  };

  return (
    <div ref={rootRef} className="settings-panel">
      <div className="sp-scanlines" aria-hidden="true" />

      <div className="sp-prompt-line sp-in">
        <span className="sp-prompt-text">C:\PORTFOLIO\SETTINGS.EXE&gt;</span>
        <span className="sp-cursor">█</span>
      </div>

      <div className="sp-section-label sp-in" aria-hidden="true">
        <span>░░</span> PRÉFÉRENCES SYSTÈME <span>░░</span>
      </div>

      <ul className="sp-rows" role="list">
        <li className="sp-row sp-in">
          <div className="sp-row-info">
            <span className="sp-row-label">ANIMATIONS</span>
            <span className="sp-row-hint">désactive GSAP et les transitions</span>
          </div>
          <button
            className={`sp-toggle ${reduceMotion ? 'sp-toggle--off' : 'sp-toggle--on'}`}
            onClick={() => setReduceMotion(!reduceMotion)}
            aria-pressed={!reduceMotion}
            aria-label={`Animations : ${reduceMotion ? 'désactivées' : 'activées'}`}
          >
            {reduceMotion ? 'OFF' : 'ON'}
          </button>
        </li>

        <li className="sp-row sp-in">
          <div className="sp-row-info">
            <span className="sp-row-label">EFFET CRT</span>
            <span className="sp-row-hint">scanlines et vignette à l'écran</span>
          </div>
          <button
            className={`sp-toggle ${crtOff ? 'sp-toggle--off' : 'sp-toggle--on'}`}
            onClick={() => setCrtOff(!crtOff)}
            aria-pressed={!crtOff}
            aria-label={`Effet CRT : ${crtOff ? 'désactivé' : 'activé'}`}
          >
            {crtOff ? 'OFF' : 'ON'}
          </button>
        </li>

        <li className="sp-row sp-in">
          <div className="sp-row-info">
            <span className="sp-row-label">SON</span>
            <span className="sp-row-hint">bip au démarrage du bureau</span>
          </div>
          <button
            className={`sp-toggle ${soundOff ? 'sp-toggle--off' : 'sp-toggle--on'}`}
            onClick={() => setSoundOff(!soundOff)}
            aria-pressed={!soundOff}
            aria-label={`Son : ${soundOff ? 'désactivé' : 'activé'}`}
          >
            {soundOff ? 'OFF' : 'ON'}
          </button>
        </li>

        <li className="sp-row sp-row--reset sp-in">
          <div className="sp-row-info">
            <span className="sp-row-label">INTRO AU BOOT</span>
            <span className="sp-row-hint">relance l'écran de chargement au prochain chargement</span>
          </div>
          <button
            className="sp-btn-reset"
            onClick={handleResetIntro}
            aria-label="Réinitialiser l'intro au démarrage"
          >
            RESET
          </button>
        </li>
      </ul>

      <footer className="sp-footer sp-in">
        <span className="sp-version">
          SETTINGS v1.0 — © {new Date().getFullYear()} SANDRINE M'ZE
        </span>
      </footer>
    </div>
  );
};

export default SettingsPanel;
