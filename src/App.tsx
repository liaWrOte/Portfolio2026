import React, { useEffect } from 'react';
import './App.scss';
import Main from './containers/main';
import MobileScreen from './components/MobileScreen/MobileScreen';
import { LanguageProvider, useTranslation } from './contexts/LanguageContext';
import { SettingsProvider } from './contexts/SettingsContext';
import { initRetroClickGlobal } from './utils/retroClick';

const LangSync: React.FC = () => {
  const { language } = useTranslation();
  useEffect(() => { document.documentElement.lang = language; }, [language]);
  return null;
};

const App: React.FC = () => {
  useEffect(() => initRetroClickGlobal(), []);

  return (
    <SettingsProvider>
      <LanguageProvider>
        <a href="#main-content" className="skip-link">Aller au contenu principal</a>
        <LangSync />
        <div className="crt-overlay" aria-hidden="true" />
        <div className="App">
          <MobileScreen />
          <main id="main-content" className="desktop-only">
            <Main />
          </main>
        </div>
      </LanguageProvider>
    </SettingsProvider>
  );
};
export default App;
