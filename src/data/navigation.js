// Role navigation. Each item: [viewId, label, icon]
export const NAV = {
  'Business Owner': [
    ['dashboard', 'Home', 'dashboard'], ['monitor', 'Monitoring', 'performance'], ['leads', 'Leads', 'leads'], ['pipeline', 'Pipeline', 'leads'], ['bucket', 'Lead bucket', 'leads'], ['followups', 'Follow-ups', 'followups'], ['meetings', 'Meetings', 'meetings'],
    ['calls', 'Calls', 'calls'], ['import', 'Import leads', 'import'], ['messages', 'Messages', 'messages'], ['team', 'Team', 'team'],
    ['sales', 'Sales dashboard', 'reports'], ['orders', 'Orders', 'tasks'], ['sreports', 'Sales reports', 'reports'], ['incentives', 'Incentives', 'performance'], ['cycle', 'Sales cycle', 'performance'],
    ['reports', 'Reports', 'reports'], ['alerts', 'Notifications', 'alerts'], ['notiset', 'Notification rules', 'alerts'], ['settings', 'Settings', 'settings'],
  ],
  Manager: [
    ['dashboard', 'Home', 'dashboard'], ['monitor', 'Monitoring', 'performance'], ['leads', 'Leads & assignment', 'leads'], ['pipeline', 'Pipeline', 'leads'], ['bucket', 'Lead bucket', 'leads'], ['import', 'Import leads', 'import'], ['followups', 'Follow-up monitoring', 'followups'],
    ['meetings', 'Meetings', 'meetings'], ['calls', 'Call activity', 'calls'], ['team', 'Team & performance', 'performance'], ['messages', 'Messages', 'messages'],
    ['sales', 'Sales dashboard', 'reports'], ['orders', 'Orders', 'tasks'], ['sreports', 'Sales reports', 'reports'], ['incentives', 'Incentives', 'performance'],
    ['reports', 'Reports', 'reports'], ['alerts', 'Notifications', 'alerts'], ['notiset', 'Notification rules', 'alerts'],
  ],
  'Sales Executive': [
    ['dashboard', 'Home', 'dashboard'], ['leads', 'My leads', 'leads'], ['pipeline', 'My pipeline', 'leads'], ['followups', 'Follow-ups', 'followups'], ['meetings', 'My meetings', 'meetings'],
    ['calls', 'My calls', 'calls'], ['orders', 'My orders', 'tasks'], ['incentives', 'My earnings', 'performance'], ['cycle', 'My sales cycle', 'performance'], ['tasks', 'Tasks', 'tasks'], ['performance', 'My performance', 'performance'], ['alerts', 'Notifications', 'alerts'],
  ],
}
export const ROLE_OF_HASH = { bo: 'Business Owner', mg: 'Manager', se: 'Sales Executive' }
export const HASH_OF_ROLE = { 'Business Owner': 'bo', Manager: 'mg', 'Sales Executive': 'se' }
