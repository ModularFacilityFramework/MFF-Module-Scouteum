// Manages which roles can see which of THIS module's own tabs (see
// KNOWN_PAGES in backend/routes/pageAccessRoutes.js - keep it in sync as
// this module grows more tabs). Entirely module-scoped: backed by this
// module's own dedicated database, gated by this module's own checkRole()
// calls.
//
// Deliberately has no fixed role list/checkboxes - coreApi exposes no
// endpoint to enumerate the roles that exist in core (see docs/MFF-Module-template_coreApi.md),
// so this module isn't the one that gets to decide what roles are real. An
// admin types the exact role name (they already know it from core's own
// Users UI) and this module just stores that string - it has no visibility
// into and reuses nothing from any access-control system core itself
// might have.
import React, { useEffect, useState } from 'react';

const wrapperStyle = { border: '1px solid #ddd', borderRadius: '4px', overflow: 'auto' };
const tableStyle = { width: '100%', borderCollapse: 'collapse' };
const theadStyle = { backgroundColor: '#f8f9fa' };
const thStyle = { padding: '12px', textAlign: 'left', borderBottom: '1px solid #ddd', fontSize: '13px' };
const tdStyle = { padding: '12px', textAlign: 'left', borderBottom: '1px solid #eee', fontSize: '13px' };
const loadingStyle = { textAlign: 'center', padding: '20px' };
const errorStyle = { textAlign: 'center', padding: '20px', color: 'red', backgroundColor: '#ffeeee', borderRadius: '4px', margin: '10px 0' };
const hintStyle = {
  fontSize: '12px', color: '#856404', backgroundColor: '#fff3cd', border: '1px solid #ffc107',
  borderRadius: '4px', padding: '8px 12px', display: 'inline-block', marginBottom: '12px'
};
const saveButtonStyle = {
  padding: '5px 10px', color: 'white', border: 'none', borderRadius: '4px',
  cursor: 'pointer', fontSize: '12px', backgroundColor: '#007bff', marginTop: '12px'
};
const savedChipStyle = {
  display: 'inline-block', padding: '2px 6px', margin: '0 0 0 10px',
  borderRadius: '3px', fontSize: '11px', color: 'white', backgroundColor: '#28a745'
};
const roleChipStyle = {
  display: 'inline-flex', alignItems: 'center', padding: '2px 6px', margin: '1px 4px 1px 0',
  borderRadius: '3px', fontSize: '11px', color: 'white', backgroundColor: '#6c757d'
};
const roleChipRemoveStyle = { marginLeft: '6px', cursor: 'pointer', fontWeight: 'bold' };
const addRoleRowStyle = { marginTop: '6px', display: 'flex', gap: '6px' };
const addRoleInputStyle = { fontSize: '12px', padding: '3px 6px', border: '1px solid #ddd', borderRadius: '4px' };
const addRoleButtonStyle = {
  padding: '4px 10px', color: 'white', border: 'none', borderRadius: '4px',
  cursor: 'pointer', fontSize: '12px', backgroundColor: '#28a745'
};

function PageAccessTab({ coreApi }) {
  const { api, useAuth, useRoles } = coreApi;
  const { userData } = useAuth();
  const { canManageUsers } = useRoles(userData);

  const [pages, setPages] = useState([]);
  const [access, setAccess] = useState({});
  const [newRoleByPage, setNewRoleByPage] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api.get('/example/page-access')
      .then(res => {
        setPages(res.data.pages);
        setAccess(res.data.access);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [api]);

  function addRole(pageKey) {
    if (!canManageUsers) return;
    const role = (newRoleByPage[pageKey] || '').trim();
    if (!role) return;
    setSaved(false);
    setAccess(prev => {
      const current = prev[pageKey] || [];
      if (current.includes(role)) return prev;
      return { ...prev, [pageKey]: [...current, role] };
    });
    setNewRoleByPage(prev => ({ ...prev, [pageKey]: '' }));
  }

  function removeRole(pageKey, role) {
    if (!canManageUsers) return;
    setSaved(false);
    setAccess(prev => ({ ...prev, [pageKey]: (prev[pageKey] || []).filter(r => r !== role) }));
  }

  function handleSave() {
    setSaving(true);
    setError('');
    api.put('/example/page-access', { access })
      .then(() => setSaved(true))
      .catch(err => setError(err.message))
      .finally(() => setSaving(false));
  }

  if (loading) return <div style={loadingStyle}>Loading...</div>;
  if (error) return <div style={errorStyle}>{error}</div>;

  return (
    <div>
      {!canManageUsers && (
        <p style={hintStyle}>Read-only - only staff-level users in this module can change page access.</p>
      )}
      <div style={wrapperStyle}>
        <table style={tableStyle}>
          <thead style={theadStyle}>
            <tr>
              <th style={thStyle}>Page</th>
              <th style={thStyle}>Roles with access</th>
            </tr>
          </thead>
          <tbody>
            {pages.map(page => (
              <tr key={page.key}>
                <td style={tdStyle}>{page.label}</td>
                <td style={tdStyle}>
                  {(access[page.key] || []).map(role => (
                    <span key={role} style={roleChipStyle}>
                      {role}
                      {canManageUsers && (
                        <span style={roleChipRemoveStyle} onClick={() => removeRole(page.key, role)}>&times;</span>
                      )}
                    </span>
                  ))}
                  {canManageUsers && (
                    <div style={addRoleRowStyle}>
                      <input
                        type="text"
                        style={addRoleInputStyle}
                        placeholder="role name"
                        value={newRoleByPage[page.key] || ''}
                        onChange={e => setNewRoleByPage(prev => ({ ...prev, [page.key]: e.target.value }))}
                        onKeyDown={e => { if (e.key === 'Enter') addRole(page.key); }}
                      />
                      <button style={addRoleButtonStyle} onClick={() => addRole(page.key)}>Add</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {canManageUsers && (
        <div>
          <button style={saveButtonStyle} onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save'}
          </button>
          {saved && <span style={savedChipStyle}>Saved</span>}
        </div>
      )}
    </div>
  );
}

export default PageAccessTab;
