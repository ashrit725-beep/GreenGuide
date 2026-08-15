// Consent Management Utilities

/**
 * Check if user has given consent for a specific storage type
 * @param {string} storageType - 'ad_storage', 'analytics_storage', 'personalization_storage'
 * @param {object} consent - Consent object from ConsentContext
 * @returns {boolean} - Whether user has granted consent
 */
export const hasConsent = (storageType, consent) => {
  if (!consent) return false;
  return consent[storageType] === 'granted';
};

/**
 * Load external script only if user has consented
 * @param {string} scriptUrl - URL of the script to load
 * @param {boolean} hasUserConsent - Whether user has given consent
 * @param {object} attributes - Additional script attributes
 */
export const loadConditionalScript = (scriptUrl, hasUserConsent, attributes = {}) => {
  if (!hasUserConsent) return;

  const script = document.createElement('script');
  script.src = scriptUrl;
  script.async = true;

  Object.keys(attributes).forEach((key) => {
    script.setAttribute(key, attributes[key]);
  });

  document.head.appendChild(script);
};

/**
 * Update Google Analytics consent status
 * @param {object} consent - Consent object from ConsentContext
 */
export const updateGAConsent = (consent) => {
  if (!window.gtag) return;

  window.gtag('consent', 'update', {
    'analytics_storage': consent.analytics_storage,
  });
};

/**
 * Update Google Ads consent status
 * @param {object} consent - Consent object from ConsentContext
 */
export const updateAdConsent = (consent) => {
  if (!window.gtag) return;

  window.gtag('consent', 'update', {
    'ad_storage': consent.ad_storage,
    'personalization_storage': consent.personalization_storage,
  });
};

/**
 * Revoke all consents
 */
export const revokeAllConsents = () => {
  localStorage.removeItem('userConsent');
  localStorage.removeItem('consentTimestamp');
  
  if (window.gtag) {
    window.gtag('consent', 'update', {
      'ad_storage': 'denied',
      'analytics_storage': 'denied',
      'personalization_storage': 'denied',
    });
  }
};

/**
 * Get user's current consent status
 * @returns {object|null} - Consent object or null if not set
 */
export const getCurrentConsent = () => {
  try {
    const consent = localStorage.getItem('userConsent');
    return consent ? JSON.parse(consent) : null;
  } catch (error) {
    console.error('Failed to get current consent:', error);
    return null;
  }
};

/**
 * Get consent timestamp
 * @returns {string|null} - ISO timestamp of when consent was given
 */
export const getConsentTimestamp = () => {
  return localStorage.getItem('consentTimestamp');
};

/**
 * Check if consent needs to be renewed (older than 12 months)
 * @returns {boolean} - Whether consent should be renewed
 */
export const shouldRenewConsent = () => {
  const timestamp = getConsentTimestamp();
  if (!timestamp) return true;

  const consentDate = new Date(timestamp);
  const now = new Date();
  const monthsAgo = new Date(now.getFullYear(), now.getMonth() - 12, now.getDate());

  return consentDate < monthsAgo;
};
