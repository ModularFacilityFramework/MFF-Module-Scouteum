// Example route file - delete/replace once this module has its own real routes.
// Everything this module needs from core comes through coreApi (passed into
// register() in ../index.js and down to here) - never via a relative require
// into an mff-core checkout. See docs/MFF-Core_module-core-api.md for the full contract.
const express = require('express');

module.exports = function buildRouter(coreApi) {
  const router = express.Router();

  // GET /api/scouteum/things - any authenticated user
  // Page access is core's only (manifest "pages": overview, openByDefault =
  // write for everyone with the module). Reading needs the page, adding needs
  // write on it.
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

  // POST /api/scouteum/things - staff-only example (checkRole gate)
  router.post('/things', coreApi.authenticateToken, coreApi.requirePage('overview', { level: 'write' }), coreApi.checkRole(['developer', 'administrator']), async (req, res) => {
    const { name } = req.body || {};
    if (typeof name !== 'string' || !name.trim()) return res.status(400).json({ error: 'name is required' });
    if (name.length > 255) return res.status(400).json({ error: 'name is too long (255 characters at most)' });

    let conn;
    try {
      conn = await coreApi.pool.getConnection();
      const result = await conn.query(
        'INSERT INTO scouteum_things (name, owner_id) VALUES (?, ?)',
        [name, req.user.id]
      );
      // coreApi.pool is created with bigIntAsNumber/insertIdAsNumber (matching
      // core's own pool config) - result.insertId is already a plain Number.
      res.status(201).json({ id: result.insertId, name, owner_id: req.user.id });
    } catch (err) {
      // The reason goes to the server log only, never to the browser.
      console.error(`[scouteum] Failed to create thing:`, err);
      res.status(500).json({ error: 'Failed to create thing' });
    } finally {
      if (conn) conn.release();
    }
  });

  return router;
};
