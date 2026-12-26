# Pesu English
Open index.html for guest practice. The first 50 exercises are preserved. New lessons use Tamil cues and repeated English sentence patterns across 100 topics. Speaking checks compare recognized words, not phoneme accuracy. Speech features depend on browser permissions and platform voices.

## Windows local demo
Install Node.js 24, open a terminal in this folder, run node server.mjs and visit http://127.0.0.1:8080. No npm packages needed. Register via the profile button. Save progress online manually before signing out. Sign in again on refresh. Browser storage persists on shared devices. The server stores progress and password hashes in progress.sqlite. Keep the database private.

## Optional AI
After registering a trusted user, set OPENAI_API_KEY and PESU_AI_USERS (comma-separated exact registered usernames) in the server environment and restart. Never place keys in HTML or commit them. PESU_MODEL overrides the model. AI sends conversation text to OpenAI and may incur API charges. No key is included.

## Android
Serve the app over HTTPS, open in Chrome and use Add to Home screen. Static hosting supports guest lessons only. For accounts and AI use a same-origin reverse proxy preserving Host to the Node server at the domain root. Local demo only. Before public operation restrict registration, add production rate limits, recovery and backups, and review privacy. No native APK included.
