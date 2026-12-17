// Example route file - delete/replace once this module has its own real routes.
// Everything this module needs from core comes through coreApi (passed into
// register() in ../index.js and down to here) - never via a relative require
// into an mff-core checkout. See docs/MFF-Core_module-core-api.md for the full contract.
const express = require('express');

module.exports = function buildRouter(coreApi) {
  const router = express.Router();

  // GET /api/scouteum/things - any authenticated user
  // Page access is core's only (manifest "pages": overview).
  router.get('/things', coreApi.authenticateToken, coreApi.requirePage('overview'), async (req, res) => {
    let conn;
    try {
      conn = await coreApi.pool.getConnection();
      const rows = await conn.query(
        'SELECT id, name, owner_id, created_at FROM scouteum_things WHERE owner_id = ? ORDER BY created_at DESC',
        [req.user.id]
      );
      res.json(rows);
    } catch (err) {
      // The reason goes to the server log only, never to the browser.
      console.error(`[scouteum] Failed to fetch things:`, err);
      res.status(500).json({ error: 'Failed to fetch things' });
    } finally {
      if (conn) conn.release();
    }
  });

  return router;
};
