import React, { useState } from 'react';
import { useConsent } from '../context/ConsentContext';
import './ConsentBanner.css';

const ConsentBanner = () => {
  const { showBanner, setShowBanner, acceptAll, rejectAll } = useConsent();
  const [showPreferences, setShowPreferences] = useState(false);

  if (!showBanner) return null;

  return (
    <>
      <div className="consent-banner-overlay" />
      <div className="consent-banner">
        <div className="consent-banner-content">
          <div className="consent-banner-header">
            <h2>We value your privacy</h2>
            <button
              className="consent-banner-close"
              onClick={() => setShowBanner(false)}
              aria-label="Close consent banner"
            >
              ✕
            </button>
          </div>

          <p className="consent-banner-text">
            We use cookies and similar technologies to enhance your browsing experience, 
            personalize content and ads, and analyze our traffic. By clicking "Accept All", 
            you consent to our use of cookies. You can manage your preferences or reject all 
            non-essential cookies.
          </p>

          <div className="consent-banner-buttons">
            <button
              className="consent-btn consent-btn-secondary"
              onClick={() => {
                setShowPreferences(true);
              }}
            >
              Manage Preferences
            </button>
            <button
              className="consent-btn consent-btn-secondary"
              onClick={rejectAll}
            >
              Reject All
            </button>
            <button
              className="consent-btn consent-btn-primary"
              onClick={acceptAll}
            >
              Accept All
            </button>
          </div>

          <p className="consent-banner-footer">
            <a href="/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</a>
            {' • '}
            <a href="/terms" target="_blank" rel="noopener noreferrer">Terms of Service</a>
            {' • '}
            <a href="/cookies" target="_blank" rel="noopener noreferrer">Cookie Policy</a>
          </p>
        </div>
      </div>

      {showPreferences && (
        <ConsentPreferences
          onClose={() => {
            setShowPreferences(false);
            setShowBanner(false);
          }}
        />
      )}
    </>
  );
};

const ConsentPreferences = ({ onClose }) => {
  const { consent, updateConsent } = useConsent();
  const [preferences, setPreferences] = useState(consent);

  const handleToggle = (key) => {
    if (key === 'functionality_storage' || key === 'security_storage') {
      return; // These cannot be toggled
    }
    setPreferences((prev) => ({
      ...prev,
      [key]: prev[key] === 'granted' ? 'denied' : 'granted',
    }));
  };

  const handleSave = () => {
    updateConsent(preferences);
    onClose();
  };

  return (
    <div className="consent-preferences-modal">
      <div className="consent-preferences-content">
        <div className="consent-preferences-header">
          <h2>Cookie Preferences</h2>
          <button
            className="consent-preferences-close"
            onClick={onClose}
            aria-label="Close preferences"
          >
            ✕
          </button>
        </div>

        <div className="consent-preferences-body">
          <div className="preference-section">
            <div className="preference-item">
              <div className="preference-info">
                <h3>Strictly Necessary</h3>
                <p>
                  These cookies are essential for the website to function properly. 
                  They enable core functionality like security and basic accessibility.
                </p>
              </div>
              <input
                type="checkbox"
                checked={true}
                disabled
                className="preference-toggle"
              />
            </div>
          </div>

          <div className="preference-section">
            <div className="preference-item">
              <div className="preference-info">
                <h3>Analytics</h3>
                <p>
                  These cookies help us understand how you use our site, allowing us 
                  to improve your experience and measure the effectiveness of our content.
                </p>
              </div>
              <input
                type="checkbox"
                checked={preferences.analytics_storage === 'granted'}
                onChange={() => handleToggle('analytics_storage')}
                className="preference-toggle"
              />
            </div>
          </div>

          <div className="preference-section">
            <div className="preference-item">
              <div className="preference-info">
                <h3>Advertisement</h3>
                <p>
                  These cookies are used to deliver personalized ads and measure 
                  advertising performance. They track your behavior across websites.
                </p>
              </div>
              <input
                type="checkbox"
                checked={preferences.ad_storage === 'granted'}
                onChange={() => handleToggle('ad_storage')}
                className="preference-toggle"
              />
            </div>
          </div>

          <div className="preference-section">
            <div className="preference-item">
              <div className="preference-info">
                <h3>Personalization</h3>
                <p>
                  These cookies personalize your experience by remembering your 
                  preferences and providing tailored content recommendations.
                </p>
              </div>
              <input
                type="checkbox"
                checked={preferences.personalization_storage === 'granted'}
                onChange={() => handleToggle('personalization_storage')}
                className="preference-toggle"
              />
            </div>
          </div>
        </div>

        <div className="consent-preferences-buttons">
          <button className="consent-btn consent-btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="consent-btn consent-btn-primary" onClick={handleSave}>
            Save Preferences
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConsentBanner;
