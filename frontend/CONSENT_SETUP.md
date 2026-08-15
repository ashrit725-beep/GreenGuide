# Consent Management System Documentation

## Overview

This consent management system implements **Google Consent Mode v2** for GDPR/CCPA/Privacy compliance. It automatically detects users in the EEA (European Economic Area), UK, and Switzerland, and displays a consent banner with 3 options:

1. **Accept All** - Grants all consents (analytics, ads, personalization)
2. **Reject All** - Denies non-essential consents
3. **Manage Preferences** - Opens a modal for granular consent control

## Features

✅ **Google Consent Mode v2 Compatible**
- Integrates with Google Analytics, Google Ads, and other Google services
- Automatically sends consent signals to Google
- No revenue loss from serving personalized ads

✅ **Geo-targeted for EEA, UK, and Switzerland**
- Automatic location detection
- Shows banner only for users in regulated regions
- Uses IP-based geolocation

✅ **Persistent Consent Storage**
- Stores user preferences in localStorage
- Tracks consent timestamp
- Can prompt for renewal after 12 months

✅ **Granular Preference Management**
- Analytics Storage
- Ad Storage
- Personalization Storage
- Functionality Storage (always enabled)
- Security Storage (always enabled)

✅ **Accessible & Responsive**
- WCAG 2.1 AA compliant
- Works on mobile, tablet, and desktop
- Keyboard navigation support
- Screen reader friendly

## Installation & Setup

### 1. Files Created

- `src/context/ConsentContext.js` - React Context for consent state management
- `src/components/ConsentBanner.js` - Consent banner and preferences modal
- `src/components/ConsentBanner.css` - Styling for banner and modal
- `src/lib/consentUtils.js` - Utility functions for consent management
- `public/index.html` - Updated with Google Consent Mode v2 script

### 2. Integration

The consent system is already integrated in your `App.js`:

```jsx
<ConsentProvider>
  <AuthProvider>
    <BrowserRouter>
      {/* Routes */}
    </BrowserRouter>
    <ConsentBanner />
  </AuthProvider>
</ConsentProvider>
```

### 3. How It Works

#### On First Visit
1. User's location is checked using IP geolocation API
2. If user is in EEA/UK/Switzerland, consent banner appears
3. All non-essential cookies are denied by default
4. User can:
   - Click "Accept All" to grant all consents
   - Click "Reject All" to deny all consents
   - Click "Manage Preferences" to customize each category

#### On Subsequent Visits
1. App checks localStorage for stored consent
2. If consent exists, banner is not shown
3. Google Consent Mode is updated with stored preferences

## Usage

### Using Consent in Components

```jsx
import { useConsent } from '../context/ConsentContext';

function MyComponent() {
  const { consent, consentGiven, acceptAll, rejectAll, showConsentBanner } = useConsent();

  // Check if user has given consent for analytics
  if (consent.analytics_storage === 'granted') {
    // Initialize analytics
  }

  return (
    <button onClick={showConsentBanner}>
      Show Consent Banner
    </button>
  );
}
```

### Using Utility Functions

```jsx
import { 
  hasConsent, 
  loadConditionalScript, 
  getCurrentConsent,
  shouldRenewConsent 
} from '../lib/consentUtils';

// Check if user consented to analytics
if (hasConsent('analytics_storage', consent)) {
  // Initialize analytics
}

// Load script only if user consented to ads
loadConditionalScript(
  'https://example.com/ad-script.js',
  consent.ad_storage === 'granted'
);

// Get current consent status
const currentConsent = getCurrentConsent();

// Check if consent should be renewed
if (shouldRenewConsent()) {
  // Prompt user to renew consent
}
```

### Consent Object Structure

```javascript
{
  'ad_storage': 'granted' | 'denied',
  'analytics_storage': 'granted' | 'denied',
  'personalization_storage': 'granted' | 'denied',
  'functionality_storage': 'granted' | 'denied' (always granted),
  'security_storage': 'granted' | 'denied' (always granted)
}
```

## Google Consent Mode Configuration

The system is configured in `public/index.html` with Google Consent Mode v2:

```html
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('consent', 'default', {
    'ad_storage': 'denied',
    'analytics_storage': 'denied',
    'personalization_storage': 'denied',
    'functionality_storage': 'granted',
    'security_storage': 'granted',
    'wait_for_update': 500
  });
</script>
```

This ensures:
- All non-essential cookies are denied by default
- Google services wait 500ms for user consent before proceeding
- Consent signals are sent to Google whenever user preferences change

## Customization

### Change Geolocation Service

Edit `src/context/ConsentContext.js` in the `checkUserLocation` function:

```jsx
// Option 1: Use your own backend endpoint
const response = await fetch('/api/geolocation');

// Option 2: Use another geolocation service
const response = await fetch('https://geoip-api.com/geo');
```

### Add Custom Banner Styling

Edit `src/components/ConsentBanner.css` to match your brand:

```css
.consent-btn-primary {
  background-color: #your-brand-color;
}
```

### Customize Consent Categories

Edit `src/components/ConsentBanner.js` to add/remove consent categories in the `ConsentPreferences` component.

### Change Banner Position

Modify `.consent-banner` in `ConsentBanner.css`:

```css
.consent-banner {
  bottom: 0; /* Change to 'top: 0' for top position */
}
```

## Integration with Google Products

### Google Analytics 4 (GA4)

GA4 automatically respects consent mode signals. No additional configuration needed.

### Google Ads

Google Ads automatically respects the `ad_storage` and `personalization_storage` signals.

### Google AdSense

Already configured with the Google Ads script in your HTML.

## Legal Compliance

### GDPR

✅ Clear consent request
✅ Explicit opt-in (not pre-checked)
✅ Opt-out option ("Reject All")
✅ Easy preference management
✅ Transparent about data usage

### CCPA

✅ "Do Not Sell My Personal Information" equivalent (Reject All)
✅ Clear disclosure about data collection
✅ Easy opt-out mechanism

### UK PECR

✅ Explicit consent for marketing cookies
✅ Easy to withdraw consent

### ePrivacy Directive

✅ Consent for non-essential cookies
✅ Clear information about cookie purposes

## Testing

### Test in Chrome DevTools

1. Open DevTools (F12)
2. Set location: `Ctrl+Shift+P` → "Emulate geolocation"
3. Reload page
4. Banner should appear

### Test Consent Updates

```javascript
// In browser console
localStorage.setItem('userConsent', JSON.stringify({
  ad_storage: 'granted',
  analytics_storage: 'granted',
  personalization_storage: 'granted',
  functionality_storage: 'granted',
  security_storage: 'granted'
}));
location.reload();
```

## Troubleshooting

### Banner Not Appearing

1. Check browser console for errors
2. Verify geolocation API is accessible
3. Check localStorage for existing consent
4. Open DevTools → Network tab and reload

### Consent Not Persisting

1. Check if localStorage is enabled
2. Look for errors in console
3. Verify JavaScript is enabled
4. Check browser's privacy/storage settings

### Google Services Not Respecting Consent

1. Ensure Google Consent Mode script is in `<head>`
2. Wait for consent signal (500ms delay configured)
3. Check Google Analytics settings in GCP console
4. Verify Google Ads account settings

## Next Steps

1. **Add Privacy Policy** - Create `/privacy` page
2. **Add Cookie Policy** - Create `/cookies` page
3. **Add Terms of Service** - Create `/terms` page
4. **Configure Your Geolocation API** - Use your own backend endpoint
5. **Monitor Compliance** - Use Google's compliance dashboard
6. **Test with Real Users** - Get feedback from EEA users

## Support

For questions or issues, refer to:
- [Google Consent Mode Documentation](https://support.google.com/analytics/answer/9976101)
- [GDPR Compliance Checklist](https://gdpr-info.eu/)
- [Privacy Shield Framework](https://www.privacyshield.gov/)
