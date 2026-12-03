import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useTranslation } from '../../contexts/LanguageContext';
import { useSettings } from '../../contexts/SettingsContext';
import ScrambleText from '../ScrambleText/ScrambleText';
import cvPhoto from '../assets/img/cv/photo_portrait.webp';
import './contact-me.scss';

const LIGHTHOUSE_HREF = 'https://googlechrome.github.io/lighthouse/viewer/?psiurl=https%3A%2F%2Fsandrinemze.netlify.app%2Fcontact.me&strategy=desktop&category=performance&category=accessibility&category=best-practices&locale=fr&utm_source=lh-chrome-ext';

const CONTACTS = [
  { num: '02', label: 'LINKEDIN', value: '/in/sandrine-mze', href: 'https://www.linkedin.com/in/sandrinemze/' },
  { num: '03', label: 'GITHUB', value: 'github.com/liaWrOte', href: 'https://github.com/liaWrOte' },
  { num: '04', label: 'LIGHTHOUSE', value: '95 perf · 100 a11y · 100 bp', href: LIGHTHOUSE_HREF },
];

const ContactMe: React.FC = () => {
  const { t } = useTranslation();
  const { reduceMotion } = useSettings();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!rootRef.current) return;
    if (reduceMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const els = rootRef.current.querySelectorAll<HTMLElement>('.cm-in');
    gsap.fromTo(
      els,
      { opacity: 0, y: 14 },
      { opacity: 1, y: 0, stagger: 0.1, duration: 0.4, ease: 'power2.out', delay: 0.05 }
    );
  }, []);

  return (
    <div ref={rootRef} className="contact-me">
      <div className="cm-scanlines" aria-hidden="true" />

      {/* Terminal prompt */}
      <div className="cm-prompt-line cm-in">
        <span className="cm-prompt-text">C:\PORTFOLIO\CONTACT.ME&gt;</span>
        <span className="cm-cursor">█</span>
      </div>

      {/* Welcome banner */}
      <div className="cm-banner cm-in" aria-hidden="true">
        <span className="cm-banner-top">╔{'═'.repeat(34)}╗</span>
        <span className="cm-banner-mid">║{'  '}CONTACT MODULE LOADED{' '.repeat(13)}║</span>
        <span className="cm-banner-bot">╚{'═'.repeat(34)}╝</span>
      </div>

      {/* Identity card */}
      <section className="cm-card cm-in">
        <div className="cm-card-inner">
          <img src={cvPhoto} alt="Sandrine M'Ze" className="cm-photo" />
          <div className="cm-card-text">
            <h1 className="cm-name">SANDRINE M'ZE</h1>
            <ScrambleText text={t('developer')} tag="p" className="cm-role" />
            <div className="cm-traffic-lights">
              <span className="cm-light cm-red" />
              <span className="cm-light cm-yellow" />
              <span className="cm-light cm-green" />
            </div>
          </div>
        </div>
      </section>

      {/* Contact links */}
      <ul className="cm-links">
        {CONTACTS.map((c) => (
          <li key={c.num} className="cm-link-row cm-in">
            <a href={c.href} target="_blank" rel="noopener noreferrer" className="cm-link">
              <span className="cm-num" aria-hidden="true">{c.num}</span>
              <span className="cm-sep">/</span>
              <span className="cm-label">{c.label}</span>
              <span className="cm-fill" />
              <span className="cm-value">{c.value}</span>
              <span className="cm-arrow">›</span>
            </a>
          </li>
        ))}
      </ul>

      {/* Status footer */}
      <footer className="cm-footer cm-in">
        <div className="cm-available">
          <span className="cm-pulse" />
          <ScrambleText text={t('contact_available')} />
          <span className="cm-pulse" />
        </div>
        <ScrambleText
          text={`© ${new Date().getFullYear()} SANDRINE M'ZE — ${t('contact_rights')}`}
          tag="p"
          className="cm-copyright"
        />
      </footer>
    </div>
  );
};

export default ContactMe;
