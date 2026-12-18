import {
  IconAddressBook,
  IconBuildingBank,
  IconCalendar,
  IconChartBar,
  IconEdit,
  IconFileText,
  IconFolder,
  IconLayoutGrid,
  IconListDetails,
  IconPercentage,
  IconReceiptTax,
  IconScale,
  IconSparkles,
  IconTable,
  IconUsers,
} from '@tabler/icons-react';

export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: IconLayoutGrid, end: true, primary: true },
  { to: '/cases', label: 'My Cases', icon: IconFolder, primary: true },
  { to: '/calendar', label: 'Hearings', icon: IconCalendar, primary: true },
  { to: '/cause-list', label: 'Cause List', icon: IconListDetails, group: 'practice' },
  { to: '/documents', label: 'Documents', icon: IconFileText, group: 'practice' },
  { to: '/delegations', label: 'Juniors', icon: IconUsers, group: 'practice' },
  { to: '/clients', label: 'Clients', icon: IconAddressBook, primary: true },
  { to: '/drafts', label: 'Drafts', icon: IconEdit, group: 'practice' },
  { to: '/ai', label: 'AI Assistant', icon: IconSparkles, group: 'practice' },
  { to: '/research', label: 'Research', icon: IconScale, group: 'practice' },
  { to: '/registry', label: 'Registry', icon: IconBuildingBank, group: 'compliance' },
  { to: '/rate-tables', label: 'Rate tables', icon: IconTable, group: 'compliance' },
  { to: '/itr', label: 'ITR', icon: IconReceiptTax, group: 'compliance' },
  { to: '/gst', label: 'GST', icon: IconPercentage, group: 'compliance' },
  { to: '/reports', label: 'Reports', icon: IconChartBar, group: 'insights' },
];

export const NAV_GROUP_LABELS = {
  practice: 'Practice',
  compliance: 'Compliance',
  insights: 'Insights',
};

export const PRIMARY_TABS = NAV_ITEMS.filter((item) => item.primary);

export const MORE_GROUPS = ['practice', 'compliance', 'insights'].map((id) => ({
  id,
  label: NAV_GROUP_LABELS[id],
  items: NAV_ITEMS.filter((item) => item.group === id),
}));

const PRIMARY_PATHS = PRIMARY_TABS.map((item) => item.to);

export function isPrimaryPath(pathname) {
  return PRIMARY_PATHS.some((to) => (to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`)));
}

export function isNavItemActive(pathname, item) {
  if (item.end || item.to === '/') return pathname === '/';
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}
