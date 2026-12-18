// This module's top-level content - the component actually passed to
// registerDashboardTab/registerMenuPage in frontend/index.js. Renders inside
// core's own Dashboard content wrapper (registerDashboardTab case) or inside
// the persistent shell (registerMenuPage case) - either way core already
// applies the outer page padding/background, so this component starts
// directly with its own sub-tab bar (core's shared mff-tabs classes), no
// full-page wrapper of its own and no page heading (the tab already names
// the page). See docs/MFF-Core_module-ui-guide.md, "Shared styles".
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

function Dashboard({ coreApi }) {
  const { usePageState } = coreApi;
  // User help: a "?" for the open sub-tab, at its page in docs/help/scouteum/.
  const { HelpIcon } = coreApi.ui;
  // The selected tab is remembered per user (survives leaving the page, a
  // reload and a logout) - see "usePageState" in docs/MFF-Core_module-core-api.md.
  // Key shape: <moduleId>.<page>.<what>. A saved tab that no longer exists
  // falls back to the first one without an error.
  const [activeTab, setActiveTab] = usePageState(`${manifest.id}.dashboard.tab`, 'overview', ALL_TAB_KEYS);

  const currentTab = TABS.find(t => t.key === activeTab) || TABS[0];
  const ActiveComponent = currentTab.component;

  return (
    <div>
      <div className="mff-tabs mff-subtabs" role="tablist">
        {TABS.map(tab => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            className="mff-tab"
            aria-selected={tab.key === currentTab.key}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
        <span className="mff-spacer" />
        <HelpIcon module={manifest.id} page={currentTab.key} label={currentTab.label} />
      </div>
      <ActiveComponent coreApi={coreApi} />
    </div>
  );
}

export default Dashboard;
