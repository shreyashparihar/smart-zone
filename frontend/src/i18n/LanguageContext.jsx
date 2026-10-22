import React, { useState, useEffect, useCallback } from 'react';
import { LanguageContext } from './context';
import {
  SUPPORTED_LANGUAGES,
  ZONE_TRANSLATIONS,
  UI_TRANSLATIONS,
  formatTimeSlotLabel,
} from './translations';

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    try {
      const saved = localStorage.getItem('smartzone_language');
      if (saved && SUPPORTED_LANGUAGES.some((l) => l.code === saved)) {
        return saved;
      }
    } catch {
      // Ignore localStorage errors
    }
    return 'en';
  });

  const setLanguage = useCallback((newLang) => {
    if (!SUPPORTED_LANGUAGES.some((l) => l.code === newLang)) return;
    setLanguageState(newLang);
    try {
      localStorage.setItem('smartzone_language', newLang);
    } catch {
      // Ignore localStorage errors
    }
    document.documentElement.lang = newLang;
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  // Main translation helper with variable interpolation
  const t = useCallback(
    (key, params = {}) => {
      const langDict = UI_TRANSLATIONS[language] || UI_TRANSLATIONS.en;
      let text = langDict[key] || UI_TRANSLATIONS.en[key] || key;

      for (const [pKey, pVal] of Object.entries(params)) {
        text = text.replace(new RegExp(`\\{${pKey}\\}`, 'g'), String(pVal));
      }
      return text;
    },
    [language]
  );

  // Formats a Mumbai locality name
  // mode = 'both': "दादर (Dadar)" (Ideal for clear recognition)
  // mode = 'local': "दादर"
  // mode = 'english': "Dadar"
  const formatZone = useCallback(
    (englishZoneName, mode = 'both') => {
      if (!englishZoneName) return '';
      if (language === 'en' || mode === 'english') {
        return englishZoneName;
      }

      const trans = ZONE_TRANSLATIONS[englishZoneName];
      const localName = trans && trans[language] ? trans[language] : null;

      if (!localName) return englishZoneName;

      if (mode === 'local') return localName;
      return `${localName} (${englishZoneName})`;
    },
    [language]
  );

  // Formats localized trade-off analysis
  const formatTradeOff = useCallback(
    (zoneA, zoneB, startingZoneName) => {
      if (!zoneA || !zoneB) {
        return t('tradeoff.selectTwo');
      }

      const nameA = formatZone(zoneA.zone, 'local');
      const nameB = formatZone(zoneB.zone, 'local');
      const startName = formatZone(startingZoneName, 'local');

      if (zoneA.zone === zoneB.zone) {
        return t('tradeoff.sameZone', { zone: nameA });
      }

      const demandDiff = zoneA.demand - zoneB.demand;
      const distDiff = zoneA.distanceKm - zoneB.distanceKm;

      if (Math.abs(demandDiff) <= 2 && Math.abs(distDiff) <= 1.0) {
        return t('tradeoff.similar', {
          zoneA: nameA,
          zoneB: nameB,
          demandA: zoneA.demand,
          demandB: zoneB.demand,
          distA: zoneA.distanceKm,
          distB: zoneB.distanceKm,
          startZone: startName,
        });
      }

      if (zoneA.demand >= zoneB.demand && zoneA.distanceKm <= zoneB.distanceKm) {
        return t('tradeoff.aBetter', {
          zoneA: nameA,
          zoneB: nameB,
          demandA: zoneA.demand,
          demandB: zoneB.demand,
          distA: zoneA.distanceKm,
          distB: zoneB.distanceKm,
          startZone: startName,
        });
      }

      if (zoneB.demand >= zoneA.demand && zoneB.distanceKm <= zoneA.distanceKm) {
        return t('tradeoff.bBetter', {
          zoneA: nameA,
          zoneB: nameB,
          demandA: zoneA.demand,
          demandB: zoneB.demand,
          distA: zoneA.distanceKm,
          distB: zoneB.distanceKm,
          startZone: startName,
        });
      }

      if (zoneA.demand > zoneB.demand && zoneA.distanceKm > zoneB.distanceKm) {
        return t('tradeoff.aHigherFurther', {
          zoneA: nameA,
          zoneB: nameB,
          demandA: zoneA.demand,
          demandB: zoneB.demand,
          distA: zoneA.distanceKm,
          distB: zoneB.distanceKm,
          startZone: startName,
        });
      }

      return t('tradeoff.bHigherFurther', {
        zoneA: nameA,
        zoneB: nameB,
        demandA: zoneA.demand,
        demandB: zoneB.demand,
        distA: zoneA.distanceKm,
        distB: zoneB.distanceKm,
        startZone: startName,
      });
    },
    [formatZone, t]
  );

  // Localized time slot formatter
  const formatSlot = useCallback(
    (hour) => {
      return formatTimeSlotLabel(hour, language);
    },
    [language]
  );

  const value = {
    language,
    setLanguage,
    t,
    formatZone,
    formatTradeOff,
    formatSlot,
    languages: SUPPORTED_LANGUAGES,
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}
