import React, { createContext, useState, useEffect, useCallback } from 'react';

export const ConsentContext = createContext();

const DEFAULT_CONSENT = {
  ad_storage: false,
  analytics_storage: false,
  personalization_storage: false,
  functionality_storage: true,
  security_storage: true,
};

export const ConsentProvider = ({ children }) => {
  const [consent, setConsent] = useState(DEFAULT_CONSENT);
  const [consentGiven, setConsentGiven] = useState(false);
  const [showBanner, setShowBanner] = useState(false);
  const [userInEEA, setUserInEEA] = useState(false);

  // Check if user is in EEA, UK, or Switzerland
  useEffect(() => {
    const checkUserLocation = async () => {
      try {
        // Using ip-api.com for geolocation (free tier available)
        // Alternatively, use your own backend endpoint
        const response = await fetch('https://ipapi.co/json/');
        const data = await response.json();
        const eaaCountries = [
          'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR',
          'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL',
          'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'GB', 'CH' // Added GB and CH
        ];
        
        if (eaaCountries.includes(data.country_code)) {
          setUserInEEA(true);
        }
      } catch (error) {
        console.log('Geolocation check failed, assuming user needs consent');
        // Default to showing banner if geolocation fails (privacy-friendly)
        setUserInEEA(true);
      }
    };

    checkUserLocation();
  }, []);

  // Load consent from localStorage
  useEffect(() => {
    const savedConsent = localStorage.getItem('userConsent');
    const consentTimestamp = localStorage.getItem('consentTimestamp');
    
    if (savedConsent) {
      try {
        const parsed = JSON.parse(savedConsent);
        setConsent(parsed);
        setConsentGiven(true);
      } catch (error) {
        console.error('Failed to parse saved consent:', error);
      }
    } else if (userInEEA) {
      setShowBanner(true);
    }
  }, [userInEEA]);

  // Update Google Consent Mode when consent changes
  const updateGoogleConsent = useCallback((consentData) => {
    if (window.gtag) {
      window.gtag('consent', 'update', consentData);
    }
  }, []);

  const acceptAll = useCallback(() => {
    const fullConsent = {
      ad_storage: 'granted',
      analytics_storage: 'granted',
      personalization_storage: 'granted',
      functionality_storage: 'granted',
      security_storage: 'granted',
    };
    
    setConsent(fullConsent);
    setConsentGiven(true);
    setShowBanner(false);
    localStorage.setItem('userConsent', JSON.stringify(fullConsent));
    localStorage.setItem('consentTimestamp', new Date().toISOString());
    updateGoogleConsent(fullConsent);
  }, [updateGoogleConsent]);

  const rejectAll = useCallback(() => {
    const rejectedConsent = {
      ad_storage: 'denied',
      analytics_storage: 'denied',
      personalization_storage: 'denied',
      functionality_storage: 'granted',
      security_storage: 'granted',
    };
    
    setConsent(rejectedConsent);
    setConsentGiven(true);
    setShowBanner(false);
    localStorage.setItem('userConsent', JSON.stringify(rejectedConsent));
    localStorage.setItem('consentTimestamp', new Date().toISOString());
    updateGoogleConsent(rejectedConsent);
  }, [updateGoogleConsent]);

  const updateConsent = useCallback((newConsent) => {
    setConsent(newConsent);
    setConsentGiven(true);
    setShowBanner(false);
    localStorage.setItem('userConsent', JSON.stringify(newConsent));
    localStorage.setItem('consentTimestamp', new Date().toISOString());
    updateGoogleConsent(newConsent);
  }, [updateGoogleConsent]);

  const showConsentBanner = useCallback(() => {
    setShowBanner(true);
  }, []);

  return (
    <ConsentContext.Provider
      value={{
        consent,
        consentGiven,
        showBanner,
        setShowBanner,
        userInEEA,
        acceptAll,
        rejectAll,
        updateConsent,
        showConsentBanner,
      }}
    >
      {children}
    </ConsentContext.Provider>
  );
};

export const useConsent = () => {
  const context = React.useContext(ConsentContext);
  if (!context) {
    throw new Error('useConsent must be used within a ConsentProvider');
  }
  return context;
};
