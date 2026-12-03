import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface SettingsContextType {
  reduceMotion: boolean;
  crtOff: boolean;
  soundOff: boolean;
  setReduceMotion: (v: boolean) => void;
  setCrtOff: (v: boolean) => void;
  setSoundOff: (v: boolean) => void;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

const readBool = (key: string) => localStorage.getItem(key) === 'true';
const writeBool = (key: string, v: boolean) => localStorage.setItem(key, String(v));

export const SettingsProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [reduceMotion, setReduceMotionState] = useState(() => readBool('lia_reduce_motion'));
  const [crtOff, setCrtOffState]             = useState(() => readBool('lia_crt_off'));
  const [soundOff, setSoundOffState]         = useState(() => readBool('lia_sound_off'));

  // Sync CRT setting to a data attribute so CSS can hide all scanline elements globally
  useEffect(() => {
    if (crtOff) {
      document.documentElement.setAttribute('data-crt-off', '');
    } else {
      document.documentElement.removeAttribute('data-crt-off');
    }
  }, [crtOff]);

  // Sync reduceMotion to a data attribute so CSS can pause cloud animations globally
  useEffect(() => {
    if (reduceMotion) {
      document.documentElement.setAttribute('data-reduce-motion', '');
    } else {
      document.documentElement.removeAttribute('data-reduce-motion');
    }
  }, [reduceMotion]);

  // Init data attributes on mount (settings may already be stored)
  useEffect(() => {
    if (readBool('lia_crt_off')) {
      document.documentElement.setAttribute('data-crt-off', '');
    }
    if (readBool('lia_reduce_motion')) {
      document.documentElement.setAttribute('data-reduce-motion', '');
    }
  }, []);

  const setReduceMotion = (v: boolean) => { writeBool('lia_reduce_motion', v); setReduceMotionState(v); };
  const setCrtOff       = (v: boolean) => { writeBool('lia_crt_off', v);       setCrtOffState(v); };
  const setSoundOff     = (v: boolean) => { writeBool('lia_sound_off', v);     setSoundOffState(v); };

  return (
    <SettingsContext.Provider value={{ reduceMotion, crtOff, soundOff, setReduceMotion, setCrtOff, setSoundOff }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = (): SettingsContextType => {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
};
