// WeQuote Portal settings. Safe to publish: no secrets here.
window.WQ_PORTAL_CONFIG = {
  // Apps Script web app URL (ends in /exec). Leave empty to run the demo with fictional sample data.
  API_URL: '',
  // OAuth 2.0 Web client ID for "Sign in with Google" (team door). Must match PORTAL.GOOGLE_CLIENT_ID in Portal.gs.
  GOOGLE_CLIENT_ID: '',
  TEAM_DOMAIN: 'wequote.com.au',
  // V8: the portal is served from the website (wequote.com.au/portal/), so these are relative.
  WEBSITE_URL: '../index.html',
  // Builders log in on the website dashboard; the portal's builder door links there. Set to '' to show the old email-code door.
  CLIENT_LOGIN_URL: '../index.html#login',
  SUPPORT_EMAIL: 'hello@wequote.com.au',
  // Click-to-call on Action items: provider 'hubspot' | 'aircall' | 'justcall' | 'dialpad' | 'tel'. hubspotPortalId = HubSpot account ID (not secret).
  CALLING: { provider: 'hubspot', hubspotPortalId: '' },
  // Documents tab. Leave empty in this public repo: live, the backend lists the shared drive's folders after sign-in
  // (Script property DOCS_DRIVE_ID). Folder links never give access; Google Drive sharing decides who can open them.
  DOCS: { SHARED_DRIVE_URL: '', FOLDERS: {} }
};
