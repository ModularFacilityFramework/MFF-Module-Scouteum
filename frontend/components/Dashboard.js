// This module's top-level content - the component actually passed to
// registerDashboardTab/registerMenuPage in frontend/index.js. Renders inside
// core's own Dashboard content wrapper (registerDashboardTab case) or inside
// the persistent shell (registerMenuPage case) - either way core already
// applies the outer page padding/background, so this component starts
// directly with its own sub-tab bar, no full-page wrapper of its own and no
// page heading (the tab already names the page). Colours are core's CSS
// variables only, never hex, so dark mode comes for free - see
// docs/MFF-Core_module-ui-guide.md, "Theme and layout" and "Colours".
//
// Add a new tab here for every real page/section this module grows.
// Who may open this page is decided by core's Access page only (user's rule,
// 08/12/2026): this module keeps no access setting or role gate of its own,
// so everyone who reaches the page sees every sub-tab.
import React from 'react';
import manifest from '../../module.manifest.json';
import OverviewTab from './OverviewTab';

const TABS = [
  { key: 'overview', label: 'Overview', component: OverviewTab }
];

// Every tab key a user could have saved as their selected tab. Passed to
// usePageState as its `validate` list, so a saved value that is no longer a
// real tab (a tab removed from this module later) silently becomes the
// default instead of an error.
const ALL_TAB_KEYS = TABS.map(t => t.key);

// Sub-tab bar, same rules as core's own tab row (ui-guide, "Recurring layout
// patterns"). Core already pads the page by 8 px, so there is no padding or
// card of our own around the content, only a small gap under the bar.
const tabBarStyle = {
  display: 'flex',
  borderBottom: '1px solid var(--line)',
  marginBottom: 'var(--page-padding)',
  backgroundColor: 'var(--surface-alt)'
};

function tabStyle(isActive) {
  return {
    padding: '6px 14px',
    cursor: 'pointer',
    backgroundColor: isActive ? 'var(--surface)' : 'transparent',
    borderBottom: isActive ? '2px solid var(--brand)' : '2px solid transparent',
    color: isActive ? 'var(--brand)' : 'var(--ink)',
    fontWeight: isActive ? 600 : 'normal',
    fontSize: '13px'
  };
}

const helpIconStyle = { marginLeft: 'auto', display: 'flex', alignItems: 'center', padding: '0 8px' };

function Dashboard({ coreApi }) {
  const { usePageState } = coreApi;
  // User help (core >= 0.1.303): a "?" for the open sub-tab, at its page in
  // docs/help/scouteum/. An older core has no HelpIcon, so it draws nothing.
  const HelpIcon = (coreApi.ui && coreApi.ui.HelpIcon) || (() => null);
  // The selected tab is remembered per user (survives leaving the page, a
  // reload and a logout) - see "usePageState" in docs/MFF-Core_module-core-api.md.
  // Key shape: <moduleId>.<page>.<what>. A saved tab that no longer exists
  // falls back to the first one without an error.
  const [activeTab, setActiveTab] = usePageState(`${manifest.id}.dashboard.tab`, 'overview', ALL_TAB_KEYS);

  const currentTab = TABS.find(t => t.key === activeTab) || TABS[0];
  const ActiveComponent = currentTab.component;

  return (
    <div>
      <div style={tabBarStyle}>
        {TABS.map(tab => (
          <div
            key={tab.key}
            style={tabStyle(tab.key === currentTab.key)}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </div>
        ))}
        <div style={helpIconStyle}>
          <HelpIcon module={manifest.id} page={currentTab.key} label={currentTab.label} />
        </div>
      </div>
      <ActiveComponent coreApi={coreApi} />
    </div>
  );
}

export default Dashboard;
