// WeQuote Portal settings. Safe to publish: no secrets here.
window.WQ_PORTAL_CONFIG = {
  // Apps Script web app URL (ends in /exec), deployed 19 Dec 2026. Not secret. Add ?demo=team to the address for the demo with fictional data.
  API_URL: 'https://script.google.com/macros/s/AKfycbz4XfNtR5t_cPTN68a_UzCXUHezx6qHZb_BI_6YvB0h31xa9nNzCupJ3d7ih_CEyRkZvA/exec',
  // OAuth 2.0 Web client ID for "Sign in with Google" (team door). Must match PORTAL.GOOGLE_CLIENT_ID in Portal.gs.
  GOOGLE_CLIENT_ID: '98506162500-jvqkppkpci42vfs4ueet2c7vk2nnu8oa.apps.googleusercontent.com',
  // Google only allows sign-in from the addresses registered on that client ID. Anywhere else (preview links, the demo page)
  // the portal opens on fictional data, with a link to the live portal. Add wequote.com.au in Google Cloud console before relying on it here.
  LIVE_HOSTS: ['wequote.tam-074.workers.dev', 'wequote.com.au', 'www.wequote.com.au'],
  LIVE_URL: 'https://wequote.tam-074.workers.dev/portal/',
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
