const ConsentService = {
  preferences: {
    analytics: false,
    youtube: false,
    necessary: true
  },

  init() {
    const saved = localStorage.getItem('music-cli-consent');
    if (saved) {
      try {
        this.preferences = JSON.parse(saved);
        this.applyConsent();
      } catch (e) {
        console.error('Error parsing consent data', e);
      }
    }
  },

  hasConsent(category) {
    return this.preferences[category] || false;
  },

  saveConsent(newPreferences) {
    this.preferences = { ...this.preferences, ...newPreferences, necessary: true };
    localStorage.setItem('music-cli-consent', JSON.stringify(this.preferences));
    this.applyConsent();
    
    window.dispatchEvent(new CustomEvent('consent-changed', { detail: this.preferences }));
  },

  applyConsent() {
    if (this.preferences.analytics) {
      this.loadGoogleAnalytics();
    }
  },

  loadGoogleAnalytics() {
    if (window.gtag_initialized) return;
    
    const GA_ID = 'G-GY8RFCKBS0';
    const script = document.createElement('script');
    script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
    script.async = true;
    document.head.appendChild(script);

    script.onload = () => {
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      gtag('config', GA_ID);
      window.gtag_initialized = true;
    };
  }
};

export default ConsentService;
