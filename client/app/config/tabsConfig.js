/**
 * Centralized Navigation & Tabs Registry for Kaevrix
 * Single source of truth for all application views, feature gates, and navigation bars.
 * Adding, removing, or reordering a tab anywhere in the app is configured here in ONE place.
 */

export const APP_TABS = [
  {
    id: "duels",
    label: "Arena",
    shortLabel: "Duels",
    icon: "🎮",
    gateKey: "CLASH_DISABLED",
    showInHeader: true,
    showInBottomBar: true,
    showInSidebar: true,
    showInDrawer: false,
  },
  {
    id: "pathfinder",
    label: "Pathfinder",
    shortLabel: "Pathfinder",
    icon: "🧠",
    gateKey: "PATHFINDER_DISABLED",
    showInHeader: true,
    showInBottomBar: true,
    showInSidebar: true,
    showInDrawer: false,
  },
  {
    id: "chronos",
    label: "Chronos",
    shortLabel: "Chronos",
    icon: "⏱️",
    gateKey: "CHRONOS_DISABLED",
    showInHeader: true,
    showInBottomBar: true,
    showInSidebar: true,
    showInDrawer: false,
  },
  {
    id: "community",
    label: "Community",
    shortLabel: "Community",
    icon: "👥",
    gateKey: "COMMUNITY_DISABLED",
    showInHeader: true,
    showInBottomBar: true,
    showInSidebar: true,
    showInDrawer: false,
  },
  {
    id: "history",
    label: "Study History",
    shortLabel: "History",
    icon: "📖",
    gateKey: "HISTORY_DISABLED",
    showInHeader: false,
    showInBottomBar: false,
    showInSidebar: true,
    showInDrawer: true,
  },
  {
    id: "rankings",
    label: "Global Rankings",
    shortLabel: "Rankings",
    icon: "🏆",
    gateKey: "RANKINGS_DISABLED",
    showInHeader: false,
    showInBottomBar: false,
    showInSidebar: true,
    showInDrawer: true,
  },
  {
    id: "profile",
    label: "Profile",
    shortLabel: "Profile",
    icon: "👤",
    gateKey: "PROFILE_DISABLED",
    showInHeader: false,
    showInBottomBar: true,
    showInSidebar: true,
    showInDrawer: false,
  },
];

export const TAB_GATE_MAP = APP_TABS.reduce((acc, tab) => {
  if (tab.gateKey) acc[tab.id] = tab.gateKey;
  return acc;
}, {});

export const isTabFeatureLocked = (tabId, featureGates = {}) => {
  const gateKey = TAB_GATE_MAP[tabId];
  return gateKey ? !!featureGates[gateKey] : false;
};

export const getTabConfig = (tabId) => {
  return APP_TABS.find((t) => t.id === tabId) || null;
};

export const getHeaderTabs = () => APP_TABS.filter((t) => t.showInHeader);
export const getBottomBarTabs = () => APP_TABS.filter((t) => t.showInBottomBar);
export const getSidebarTabs = () => APP_TABS.filter((t) => t.showInSidebar);
export const getDrawerTabs = () => APP_TABS.filter((t) => t.showInDrawer);

export default APP_TABS;
