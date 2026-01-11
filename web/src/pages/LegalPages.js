export const LegalPages = {
  getPrivacyPolicy() {
    return `
      <div class="legal-content">
        <h1>Privacy Policy</h1>
        <p>Last updated: January 11, 2026</p>
        
        <section>
          <h2>1. Introduction</h2>
          <p>Welcome to music-cli web. We respect your privacy and are committed to protecting your personal data.</p>
        </section>

        <section>
          <h2>2. Data We Collect</h2>
          <p><strong>Analytics:</strong> We use Google Analytics to understand how users interact with our player. This is only enabled if you provide consent.</p>
          <p><strong>YouTube:</strong> When you use the YouTube mode, YouTube may collect data according to their own privacy policy.</p>
        </section>

        <section>
          <h2>3. Cookies</h2>
          <p>We use essential cookies to remember your privacy preferences. Third-party cookies (Analytics/YouTube) are only loaded with your permission.</p>
        </section>

        <section>
          <h2>4. GDPR Compliance</h2>
          <p>If you are in the EU, you have the right to access, rectify, or erase your personal data. You can change your cookie preferences at any time.</p>
        </section>
      </div>
    `;
  },

  getTermsOfService() {
    return `
      <div class="legal-content">
        <h1>Terms of Service</h1>
        <p>Last updated: January 11, 2026</p>

        <section>
          <h2>1. Use of Service</h2>
          <p>music-cli web is a tool for streaming radio and YouTube audio. You agree to use it for personal, non-commercial use only.</p>
        </section>

        <section>
          <h2>2. Third-Party Services</h2>
          <p>Our service integrates with YouTube and various radio streams. We are not responsible for the content or availability of these third-party services.</p>
        </section>

        <section>
          <h2>3. Disclaimer</h2>
          <p>The service is provided "as is" without warranties of any kind.</p>
        </section>
      </div>
    `;
  }
};
