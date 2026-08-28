// Manages which roles can see which of THIS module's own tabs (see
// frontend/components/PageAccessTab.js). Entirely module-scoped: stored in
// this module's own dedicated database, gated by this module's own
// checkRole() calls. coreApi exposes no page-access system of core's own,
// and no endpoint to enumerate the roles that exist in core either (see
// docs/MFF-Module-template_coreApi.md) - so this module has no business inventing a fixed role
// catalog of its own. It stores whatever role name string an admin types
// in, verbatim - the admin already knows real role names from core's own
// Users UI, this module just isn't the one that gets to decide the list.
const express = require('express');

// This module's own tabs (see Dashboard.js's TABS) that can be individually
// gated. Add an entry here for every new tab this module registers that
// should be access-controlled - 'page-access' itself is deliberately left
// out, since editing access can't be gated by the access list it edits.
const KNOWN_PAGES = [
  { key: 'overview', label: 'Overview' }
];

const MAX_ROLE_LENGTH = 50; // matches the role column's VARCHAR(50) in schema.sql

module.exports = function buildRouter(coreApi) {
  const router = express.Router();

  // GET /page-access - any authenticated user, so the frontend can decide what to show them
  router.get('/page-access', coreApi.authenticateToken, async (req, res) => {
    const conn = await coreApi.pool.getConnection();
    try {
      const rows = await conn.query('SELECT page_key, role FROM example_page_access');
      const access = {};
      for (const page of KNOWN_PAGES) access[page.key] = [];
      for (const row of rows) {
        if (!access[row.page_key]) access[row.page_key] = [];
        access[row.page_key].push(row.role);
      }
      res.json({ pages: KNOWN_PAGES, access });
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch page access', message: err.message });
    } finally {
      conn.release();
    }
  });

  // PUT /page-access - staff-only, replaces the full access matrix in one go
  router.put('/page-access', coreApi.authenticateToken, coreApi.checkRole(['developer', 'administrator']), async (req, res) => {
    const { access } = req.body;
    if (!access || typeof access !== 'object') return res.status(400).json({ error: 'access object is required' });

    const conn = await coreApi.pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query('DELETE FROM example_page_access');
      for (const page of KNOWN_PAGES) {
        const requestedRoles = Array.isArray(access[page.key]) ? access[page.key] : [];
        const uniqueRoles = new Set();
        for (const role of requestedRoles) {
          const trimmed = typeof role === 'string' ? role.trim() : '';
          if (!trimmed || trimmed.length > MAX_ROLE_LENGTH) continue;
          uniqueRoles.add(trimmed);
        }
        for (const role of uniqueRoles) {
          await conn.query('INSERT INTO example_page_access (page_key, role) VALUES (?, ?)', [page.key, role]);
        }
      }
      await conn.commit();
      res.json({ success: true });
    } catch (err) {
      await conn.rollback();
      res.status(500).json({ error: 'Failed to update page access', message: err.message });
    } finally {
      conn.release();
    }
  });

  return router;
};
