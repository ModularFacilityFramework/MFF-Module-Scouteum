// Standalone Express app for local development - no mff-core checkout needed.
// Requires this module's real backend/index.js against the mock coreApi above,
// so the module's actual production code (never a copy of it) is what's under
// test. Run: npm run dev:backend (or npm run dev to run both sides together).
const express = require('express');
const mockCoreApi = require('./mockCoreApi.backend');
const register = require('../backend/index');
const manifest = require('../module.manifest.json');

const app = express();

// The frontend harness (dev/src) and this backend harness run on different
// ports (real core serves both from the same origin, so this doesn't exist
// there) - without CORS headers here, every fetch from a real browser fails
// before it even reaches a route, silently, since CORS is enforced by the
// browser itself and never shows up testing with curl.
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.use(express.json());

const { router } = register(mockCoreApi);
app.use(`${mockCoreApi.apiBasePath}${manifest.mountPath}`, router);

app.get('/health', (req, res) => res.json({ status: 'ok', module: manifest.id }));

const PORT = process.env.DEV_PORT || 4100;
app.listen(PORT, () => {
  console.log(`[dev] '${manifest.id}' backend harness listening on http://localhost:${PORT}${mockCoreApi.apiBasePath}${manifest.mountPath}`);
  console.log(`[dev] Logged in as devuser (roles: developer). Override with: curl -H "x-mock-roles: administrator" ...`);
});
