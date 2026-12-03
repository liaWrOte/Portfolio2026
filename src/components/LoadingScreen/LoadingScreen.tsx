import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import './loading-screen.scss';
import LogoSvg from '../Logo/LogoSvg';
import { useSettings } from '../../contexts/SettingsContext';

interface Props {
  onComplete: () => void;
}

const lines = [
  { text: 'INITIALISATION DU PORTFOLIO', status: 'COMPLETED', type: 'success' },
  { text: 'VÉRIFICATION DE LA MÉMOIRE', status: 'OK', type: 'success' },
  { text: 'CHARGEMENT DES PILOTES GRAPHIQUES', status: 'OK', type: 'success' },
  { text: 'DÉTECTION DES PÉRIPHÉRIQUES', status: '4 FOUND', type: 'success' },
  { text: 'CHARGEMENT DES PROJETS', status: '3 FOUND', type: 'success' },
  { text: 'VÉRIFICATION DU CSS', status: 'OK', type: 'success' },
  { text: 'VÉRIFICATION DU TYPESCRIPT', status: 'WARNING, TOO STRICT', type: 'warning' },
  { text: 'CHARGEMENT DES COMPÉTENCES REACT', status: 'OK', type: 'success' },
  { text: 'CHARGEMENT DES CHATS', status: 'NOT FOUND', type: 'warning' },
  { text: 'SCAN DES BUGS', status: 'NOT FOUND', type: 'warning' },
  { text: 'ACTIVATION DU MODE SOMBRE', status: 'PERMISSION DENIED', type: 'error' },
  { text: 'CONNEXION À LA LUNE', status: 'TIMEOUT', type: 'error' },
  { text: 'SCAN INSTAGRAM', status: 'WARNING, TOO MUCH CAT CONTENT', type: 'warning' },
  { text: 'CHARGEMENT DU CV', status: 'COMPLETED', type: 'success' },
  { text: 'VÉRIFICATION DES DROITS UTILISATEUR', status: 'GRANTED', type: 'success' },
  { text: 'INITIALISATION DU BUREAU', status: 'READY', type: 'success' },
];

const STAGGER = 0.09;

const LoadingScreen: React.FC<Props> = ({ onComplete }) => {
  const { reduceMotion } = useSettings();
  const screenRef = useRef<HTMLDivElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  const handleSkip = () => {
    tlRef.current?.kill();
    const screen = screenRef.current;
    if (screen) {
      gsap.to(screen, { opacity: 0, duration: 0.2, onComplete });
    } else {
      onComplete();
    }
  };

  useEffect(() => {
    const screen = screenRef.current;
    const messages = messagesRef.current;
    if (!screen || !messages) return;

    const lineEls = Array.from(messages.querySelectorAll<HTMLElement>('.loading-line'));
    if (!lineEls.length) return;

    if (reduceMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onComplete();
      return;
    }

    gsap.set(lineEls, { opacity: 0 });

    const tl = gsap.timeline();
    tlRef.current = tl;

    tl.to(lineEls, { opacity: 1, stagger: STAGGER, duration: 0 });

    const lineHeight = lineEls[0].offsetHeight + 6;
    const wrapper = messages.parentElement as HTMLElement;
    const availableHeight = wrapper.clientHeight;
    const visibleCount = Math.floor(availableHeight / lineHeight);
    const overflowLines = Math.max(0, lineEls.length - visibleCount);
    const totalScrollPx = overflowLines * lineHeight;

    if (totalScrollPx > 0) {
      const fadeEl = messages.parentElement?.querySelector('.loading-messages-fade');
      gsap.set(fadeEl, { opacity: 0 });
      tl.to(fadeEl, { opacity: 1, duration: 0.4 }, visibleCount * STAGGER);
      tl.to(messages, { y: -totalScrollPx, duration: overflowLines * STAGGER, ease: 'none' }, visibleCount * STAGGER);
    }

    tl.to(screen, { opacity: 0, duration: 0.5 }, `+=${0.6}`);
    tl.call(onComplete);

    return () => { tl.kill(); };
  }, [onComplete]);

  return (
    <div ref={screenRef} className="loading-screen">
      <div className="loading-header">
        <div className="loading-logo">
          <LogoSvg />
        </div>
        <div className="loading-info">
          <p className="loading-title">LIA OS v1.0</p>
          <p>Copyright (C) Sandrine MZE</p>
          <p className="loading-path">C:\portfolio\lia_</p>
        </div>
        <button className="loading-skip" onClick={handleSkip} type="button">
          Passer ›
        </button>
      </div>

      <div className="loading-messages-wrapper">
        <div className="loading-messages-fade" />
        <div ref={messagesRef} className="loading-messages">
          {lines.map((line, i) => (
            <div key={i} className={`loading-line loading-line--${line.type}`}>
              <span className="loading-line__text">{line.text}:</span>
              <span className="loading-line__status">{line.status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default LoadingScreen;
