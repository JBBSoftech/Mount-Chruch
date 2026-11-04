/**
 * Prayer / Church service hub: static labels, routes, and filtering (matches Sidebar rules).
 */

export const PRAYER_HUB_LINKS = [
  { key: 'morning-devotion', label: 'Morning Devotion', href: '/dashboard/services/morning-devotion', icon: '✦' },
  { key: 'cry-for-revival', label: 'A Cry for Revival', href: '/dashboard/services/cry-for-revival', icon: '✦' },
  { key: 'rounds-prayer', label: 'Rounds Prayer', href: '/dashboard/services/rounds-prayer', icon: '✦' },
  { key: 'ministers-prayer', label: 'Ministers Prayer', href: '/dashboard/services/ministers-prayer', icon: '✦' },
  { key: 'blessing-prayer', label: 'Blessing Prayer', href: '/dashboard/services/blessing-prayer', icon: '✦' },
  { key: 'watchman-prayer', label: 'Watchman Prayer', href: '/dashboard/services/watchman-prayer', icon: '✦' },
  { key: 'womens-prayer', label: 'Womens Prayer', href: '/dashboard/services/womens-prayer', icon: '✦' },
  { key: 'discipleship-prayer', label: 'Discipleship Prayer', href: '/dashboard/services/discipleship-prayer', icon: '✦' },
  { key: 'breaking-prayer', label: 'Breaking Prayer', href: '/dashboard/services/breaking-prayer', icon: '✦' },
  { key: 'gospel-ministry', label: 'Gospel Ministry', href: '/dashboard/services/gospel-ministry', icon: '✦' },
  { key: 'bible-study', label: 'Bible Study', href: '/dashboard/services/bible-study', icon: '✦' },
  { key: 'fasting-prayer', label: 'Fasting Prayer', href: '/dashboard/services/fasting-prayer', icon: '✦' },
  { key: 'healing-prayer', label: 'Healing Prayer', href: '/dashboard/services/healing-prayer', icon: '✦' },
  { key: 'preparation-prayer', label: 'Preparation Prayer', href: '/dashboard/services/preparation-prayer', icon: '✦' },
];

const CHURCH_LIST_EXCLUDED_KEYS = ['sunday-mount', 'village-sunday-school', 'village-prayer-cell', 'village-service'];

export const CHURCH_HUB_LINKS = [
  { key: 'sunday', label: 'Sunday Service', href: '/dashboard/services/sunday', icon: '●', kind: 'landing' },
  { key: 'village', label: 'Village Ministry Service', href: '/dashboard/services/village', icon: '●', kind: 'landing' },
  { key: 'promise', label: 'Promise Service', href: '/dashboard/services/promise', icon: '●' },
  { key: 'baby-dedication', label: 'Baby Dedication', href: '/dashboard/services/baby-dedication', icon: '●' },
  { key: 'baptism', label: 'Baptism Service', href: '/dashboard/services/baptism', icon: '●' },
  { key: 'marriage', label: 'Marriage Service', href: '/dashboard/services/marriage', icon: '●' },
  { key: 'funeral', label: 'Funeral Service', href: '/dashboard/services/funeral', icon: '●' },
  { key: 'special-meeting', label: 'Special Meeting', href: '/dashboard/services/special-meeting', icon: '●' },
  { key: 'vision-fasting', label: 'Vision Fasting Prayer', href: '/dashboard/services/vision-fasting', icon: '●' },
  { key: 'fasting-40days', label: '40 Days Fasting Prayer', href: '/dashboard/services/fasting-40days', icon: '●' },
  { key: 'revival-prayer', label: 'Revival Prayer Meeting', href: '/dashboard/services/revival-prayer', icon: '●' },
  { key: 'event-prep', label: 'Event Preparations', href: '/dashboard/services/event-prep', icon: '●' },
];

const SUNDAY_SUB_PREFIXES = [
  '/dashboard/services/sunday',
  '/dashboard/services/sunday-mount',
  '/dashboard/services/kids',
  '/dashboard/services/youth-boys',
  '/dashboard/services/youth-girls',
];

const VILLAGE_SUB_PREFIXES = [
  '/dashboard/services/village',
  '/dashboard/services/village-sunday-school',
  '/dashboard/services/village-prayer-cell',
  '/dashboard/services/village-service',
];

function pathnameMatchesPrefix(pathname, prefix) {
  const p = (pathname || '').toLowerCase();
  const pre = (prefix || '').toLowerCase();
  if (p === pre) return true;
  return p.startsWith(`${pre}/`);
}

function adminHasSunday(user, enabledServices) {
  const admin = user?.role === 'ADMIN' && Array.isArray(user.allowedServiceKeys);
  if (!admin) return true; // SUPER_ADMIN and SYSTEM_ADMIN can see if enabled
  if (!enabledServices || !Array.isArray(enabledServices)) return false;
  const enabledKeys = new Set(enabledServices.map(s => s.key));
  return enabledKeys.has('sunday') || enabledKeys.has('sunday-mount');
}

function adminHasVillage(user, enabledServices) {
  const admin = user?.role === 'ADMIN' && Array.isArray(user.allowedServiceKeys);
  if (!admin) return true; // SUPER_ADMIN and SYSTEM_ADMIN can see if enabled
  if (!enabledServices || !Array.isArray(enabledServices)) return false;
  const enabledKeys = new Set(enabledServices.map(s => s.key));
  return enabledKeys.has('village') || enabledKeys.has('village-service');
}

/**
 * Prayer cards: same membership as legacy sidebar (enabled prayers except village prayer cell).
 */
export function filterPrayerHubLinks(enabledServices, user) {
  const list = Array.isArray(enabledServices) ? enabledServices : [];
  const keys = new Set(list.filter((s) => s.category === 'prayers' && s.key !== 'village-prayer-cell').map((s) => s.key));
  return PRAYER_HUB_LINKS.filter((item) => keys.has(item.key));
}

/**
 * Church cards: Sunday/Village landings + enabled church services (excluding bundled village/sunday keys).
 * Only show if the service is actually enabled in the database.
 */
export function filterChurchHubLinks(enabledServices, user) {
  const list = Array.isArray(enabledServices) ? enabledServices : [];
  const keys = new Set(list.map((s) => s.key));

  const out = [];
  for (const item of CHURCH_HUB_LINKS) {
    if (item.kind === 'landing') {
      // Only show landing pages if the service is enabled
      if (item.key === 'sunday' && adminHasSunday(user, enabledServices) && (keys.has('sunday') || keys.has('sunday-mount'))) {
        out.push(item);
      }
      if (item.key === 'village' && adminHasVillage(user, enabledServices) && (keys.has('village') || keys.has('village-service'))) {
        out.push(item);
      }
      continue;
    }
    // Only show if the service key is in enabled services
    if (keys.has(item.key) && list.some((s) => s.key === item.key && s.category === 'church' && !CHURCH_LIST_EXCLUDED_KEYS.includes(s.key))) {
      out.push(item);
    }
  }
  return out;
}

const OFFERING_SERVICE_KEYS = [
  'sunday-mount',
  'kids',
  'youth-boys',
  'youth-girls',
  'village-sunday-school',
  'morning-devotion',
  'village-prayer-cell',
  'village-service',
  'promise',
  'vision-fasting',
  'revival-prayer',
  'fasting-40days',
  'baby-dedication',
  'baptism',
  'marriage',
  'funeral',
  'special-meeting',
  'event-prep',
  'cry-for-revival',
  'rounds-prayer',
  'ministers-prayer',
  'blessing-prayer',
  'watchman-prayer',
  'womens-prayer',
  'discipleship-prayer',
  'breaking-prayer',
  'bible-study',
  'fasting-prayer',
  'healing-prayer',
  'preparation-prayer',
  'gospel-ministry',
  'care-cell',
  'house-visiting',
  'hospital-visiting',
];

export function getOfferingServiceOptions(enabledServices) {
  const list = Array.isArray(enabledServices) ? enabledServices : [];
  const serviceMap = new Map(list.map((service) => [service.key, service.label || service.key]));
  return OFFERING_SERVICE_KEYS.filter((key) => serviceMap.has(key)).map((key) => ({
    value: serviceMap.get(key),
    label: serviceMap.get(key),
  }));
}

const SERVICE_SEARCH_EXCLUDED_SLUGS = new Set([
  'prayer-services',
  'church-services',
  'believers',
  'offerings',
  'care-cell',
  'house-visiting',
  'hospital-visiting',
]);

const SEARCHABLE_SERVICE_PREFIXES = (() => {
  const hrefs = new Set();
  for (const link of PRAYER_HUB_LINKS) hrefs.add(link.href);
  for (const link of CHURCH_HUB_LINKS) hrefs.add(link.href);
  for (const pre of SUNDAY_SUB_PREFIXES) hrefs.add(pre);
  for (const pre of VILLAGE_SUB_PREFIXES) hrefs.add(pre);
  hrefs.add('/dashboard/services/service');
  hrefs.add('/dashboard/services/missionary-monthly-report');
  return [...hrefs];
})();

const TABBED_SERVICE_LABELS = [
  { prefix: '/dashboard/services/sunday', label: 'Sunday Service' },
  { prefix: '/dashboard/services/village', label: 'Village Ministry Service' },
  { prefix: '/dashboard/services/sunday-mount', label: 'Sunday Service' },
  { prefix: '/dashboard/services/kids', label: "Kids' Ministry" },
  { prefix: '/dashboard/services/youth-boys', label: "Youth Boys' Ministry" },
  { prefix: '/dashboard/services/youth-girls', label: "Youth Girls' Ministry" },
  { prefix: '/dashboard/services/village-sunday-school', label: 'Village Sunday School' },
  { prefix: '/dashboard/services/village-prayer-cell', label: 'Village Prayer Cell' },
  { prefix: '/dashboard/services/village-service', label: 'Village Service' },
];

function serviceSlugFromPathname(pathname) {
  const p = (pathname || '').toLowerCase();
  if (!p.startsWith('/dashboard/services/')) return '';
  return p.slice('/dashboard/services/'.length).split('/')[0];
}

/**
 * Header search + filter config for prayer / church service record pages (ServicePage / TabbedServiceHub).
 */
export function getPrayerOrChurchServiceSearchConfig(pathname) {
  const slug = serviceSlugFromPathname(pathname);
  if (!slug || SERVICE_SEARCH_EXCLUDED_SLUGS.has(slug)) return null;

  const matches = SEARCHABLE_SERVICE_PREFIXES.some((pre) => pathnameMatchesPrefix(pathname, pre));
  if (!matches) return null;

  const prayerLink = PRAYER_HUB_LINKS.find((l) => pathnameMatchesPrefix(pathname, l.href));
  const churchLink = CHURCH_HUB_LINKS.find((l) => pathnameMatchesPrefix(pathname, l.href));
  const tabbed = TABBED_SERVICE_LABELS.find((t) => pathnameMatchesPrefix(pathname, t.prefix));
  const label =
    prayerLink?.label ||
    churchLink?.label ||
    tabbed?.label ||
    slug.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

  return {
    enabled: true,
    hidden: false,
    placeholder: `Search ${label.toLowerCase()}…`,
  };
}

/**
 * Expand the Services hub when user is on hub pages or any linked church/prayer form (including Sunday/Village sub-routes).
 */
export function isServicesHubActivePath(pathname, enabledServices, user) {
  const p = (pathname || '').toLowerCase();
  if (!p.startsWith('/dashboard/services/')) return false;

  if (p.startsWith('/dashboard/services/offerings')) return false;
  if (p.startsWith('/dashboard/services/missionary-monthly-report')) return false;

  if (p.startsWith('/dashboard/services/believers')) return true;

  const visitingKeys = ['care-cell', 'house-visiting', 'hospital-visiting'];
  if (visitingKeys.some((k) => p.startsWith(`/dashboard/services/${k}`))) return true;

  if (p.startsWith('/dashboard/services/prayer-services')) return true;
  if (p.startsWith('/dashboard/services/church-services')) return true;

  // Only show Sunday/Village if they are actually enabled
  if (adminHasSunday(user, enabledServices) && SUNDAY_SUB_PREFIXES.some((pre) => pathnameMatchesPrefix(pathname, pre))) {
    const keys = new Set(Array.isArray(enabledServices) ? enabledServices.map(s => s.key) : []);
    if (keys.has('sunday') || keys.has('sunday-mount')) return true;
  }
  if (adminHasVillage(user, enabledServices) && VILLAGE_SUB_PREFIXES.some((pre) => pathnameMatchesPrefix(pathname, pre))) {
    const keys = new Set(Array.isArray(enabledServices) ? enabledServices.map(s => s.key) : []);
    if (keys.has('village') || keys.has('village-service')) return true;
  }

  const prayer = filterPrayerHubLinks(enabledServices, user);
  for (const { href } of prayer) {
    if (pathnameMatchesPrefix(pathname, href)) return true;
  }

  const church = filterChurchHubLinks(enabledServices, user);
  for (const { href } of church) {
    if (pathnameMatchesPrefix(pathname, href)) return true;
  }

  return false;
}