# Pulse code review changes

## Changes made
- Replaced the dashboard's repeated lifetime-average chart with hourly uptime buckets based on actual Check records from the last 24 hours.
- Changed the dashboard response-time average to be weighted by the number of recorded response-time samples.
- Added HTTP/HTTPS URL checks and rejection of localhost/private/reserved IP targets, plus DNS resolution checks before monitoring.
- Disabled automatic redirect following in the worker so redirects are measured as returned status codes rather than followed to a different host.
- Improved timeout and request-failure messages in Check records.
- Ensured deleting a monitor also removes its Check and Incident history.
- Added a frontend response interceptor that clears an expired session and redirects to login.
- Added basic automated URL-safety tests.
- Added `.env.example` files; copy these to `.env` locally and fill in your own values.

## Important limitations / manual verification still required
- The URL guard performs DNS checks before fetch but does not pin the resolved IP to the socket. For a public production service, add a custom DNS-pinned HTTP dispatcher/agent and revalidate redirects at every hop.
- Access tokens still use the existing 15-minute lifetime; refresh-token rotation has not been implemented.
- No email/Telegram delivery, public status page API/UI, or end-to-end integration test suite was added.
- Frontend production build could not be executed in this environment because the uploaded dependency tree contains Windows-native optional binaries and the current build environment is Linux. Reinstall dependencies on the target OS with `npm ci` before building.
- Existing stored checks are retained. Historical chart points only appear for hours with recorded checks; gaps are intentionally blank.
