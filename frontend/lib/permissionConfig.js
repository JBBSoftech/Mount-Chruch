// Permission Configuration Structure
// This defines all possible services, modules, and actions in the system

export const PERMISSION_STRUCTURE = {
  // Core Features
  coreFeatures: {
    id: 'coreFeatures',
    label: 'Core Features',
    icon: '⚙️',
    services: {
      dashboard: {
        id: 'dashboard',
        label: 'Dashboard',
        route: '/dashboard',
        actions: ['view', 'edit'],
      },
      families: {
        id: 'families',
        label: 'Families',
        route: '/dashboard/families',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      members: {
        id: 'members',
        label: 'Members',
        route: '/dashboard/members',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      attendance: {
        id: 'attendance',
        label: 'Attendance',
        route: '/dashboard/attendance',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      offerings: {
        id: 'offerings',
        label: 'Offerings',
        route: '/dashboard/offerings',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      audit: {
        id: 'audit',
        label: 'Audit',
        route: '/dashboard/audit',
        actions: ['view'],
      },
    },
  },

  // Prayer Services
  prayers: {
    id: 'prayers',
    label: 'Prayer Services',
    icon: '✦',
    services: {
      'morning-devotion': {
        id: 'morning-devotion',
        label: 'Morning Devotion',
        route: '/dashboard/prayers/morning-devotion',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'cry-for-revival': {
        id: 'cry-for-revival',
        label: 'A Cry for Revival',
        route: '/dashboard/prayers/cry-for-revival',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'rounds-prayer': {
        id: 'rounds-prayer',
        label: 'Rounds Prayer',
        route: '/dashboard/prayers/rounds-prayer',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'ministers-prayer': {
        id: 'ministers-prayer',
        label: 'Ministers Prayer',
        route: '/dashboard/prayers/ministers-prayer',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'blessing-prayer': {
        id: 'blessing-prayer',
        label: 'Blessing Prayer',
        route: '/dashboard/prayers/blessing-prayer',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'watchman-prayer': {
        id: 'watchman-prayer',
        label: 'Watchman Prayer',
        route: '/dashboard/prayers/watchman-prayer',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'womens-prayer': {
        id: 'womens-prayer',
        label: "Women's Prayer",
        route: '/dashboard/prayers/womens-prayer',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'discipleship-prayer': {
        id: 'discipleship-prayer',
        label: 'Discipleship Prayer',
        route: '/dashboard/prayers/discipleship-prayer',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'breaking-prayer': {
        id: 'breaking-prayer',
        label: 'Breaking Prayer',
        route: '/dashboard/prayers/breaking-prayer',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'gospel-ministry': {
        id: 'gospel-ministry',
        label: 'Gospel Ministry',
        route: '/dashboard/prayers/gospel-ministry',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'bible-study': {
        id: 'bible-study',
        label: 'Bible Study',
        route: '/dashboard/prayers/bible-study',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'fasting-prayer': {
        id: 'fasting-prayer',
        label: 'Fasting Prayer',
        route: '/dashboard/prayers/fasting-prayer',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'healing-prayer': {
        id: 'healing-prayer',
        label: 'Healing Prayer',
        route: '/dashboard/prayers/healing-prayer',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'preparation-prayer': {
        id: 'preparation-prayer',
        label: 'Preparation Prayer',
        route: '/dashboard/prayers/preparation-prayer',
        actions: ['view', 'create', 'edit', 'delete'],
      },
    },
  },

  // Attendance
  attendance: {
    id: 'attendance',
    label: 'Attendance',
    icon: '📋',
    services: {
      attendance: {
        id: 'attendance',
        label: 'Sunday Attendance',
        route: '/dashboard/attendance',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      MainChurchMinisterAttendance: {
        id: 'MainChurchMinisterAttendance',
        label: 'Main Church Minister Attendance',
        route: '/dashboard/attendance/main-church-minister',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      PrayerRoomMinisterAttendance: {
        id: 'PrayerRoomMinisterAttendance',
        label: 'Prayer Room Minister Attendance',
        route: '/dashboard/attendance/prayer-room-minister',
        actions: ['view', 'create', 'edit', 'delete'],
      },
    },
  },

  // Church Services
  church: {
    id: 'church',
    label: 'Church Services',
    icon: '⛪',
    services: {
      'sunday-mount': {
        id: 'sunday-mount',
        label: 'Sunday Service',
        route: '/dashboard/church/sunday-mount',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'sunday': {
        id: 'sunday',
        label: 'Sunday Service',
        route: '/dashboard/church/sunday',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'village': {
        id: 'village',
        label: 'Village Ministry Service',
        route: '/dashboard/church/village',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'village-sunday-school': {
        id: 'village-sunday-school',
        label: 'Village Sunday School',
        route: '/dashboard/church/village-sunday-school',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'village-service': {
        id: 'village-service',
        label: 'Village Ministry Service',
        route: '/dashboard/church/village-service',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'promise-service': {
        id: 'promise-service',
        label: 'Promise Service',
        route: '/dashboard/church/promise-service',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'promise': {
        id: 'promise',
        label: 'Promise Service',
        route: '/dashboard/church/promise',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'baby-dedication': {
        id: 'baby-dedication',
        label: 'Baby Dedication',
        route: '/dashboard/church/baby-dedication',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'baptism-service': {
        id: 'baptism-service',
        label: 'Baptism Service',
        route: '/dashboard/church/baptism-service',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'baptism': {
        id: 'baptism',
        label: 'Baptism Service',
        route: '/dashboard/church/baptism',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'marriage-service': {
        id: 'marriage-service',
        label: 'Marriage Service',
        route: '/dashboard/church/marriage-service',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'marriage': {
        id: 'marriage',
        label: 'Marriage Service',
        route: '/dashboard/church/marriage',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'funeral-service': {
        id: 'funeral-service',
        label: 'Funeral Service',
        route: '/dashboard/church/funeral-service',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'funeral': {
        id: 'funeral',
        label: 'Funeral Service',
        route: '/dashboard/church/funeral',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'special-meeting': {
        id: 'special-meeting',
        label: 'Special Meeting',
        route: '/dashboard/church/special-meeting',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'vision-fasting-prayer': {
        id: 'vision-fasting-prayer',
        label: 'Vision Fasting Prayer',
        route: '/dashboard/church/vision-fasting-prayer',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      '40-days-fasting-prayer': {
        id: '40-days-fasting-prayer',
        label: '40 Days Fasting Prayer',
        route: '/dashboard/church/40-days-fasting-prayer',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'revival-prayer-meeting': {
        id: 'revival-prayer-meeting',
        label: 'Revival Prayer Meeting',
        route: '/dashboard/church/revival-prayer-meeting',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'event-preparations': {
        id: 'event-preparations',
        label: 'Event Preparations',
        route: '/dashboard/church/event-preparations',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'event-prep': {
        id: 'event-prep',
        label: 'Event Preparations',
        route: '/dashboard/church/event-prep',
        actions: ['view', 'create', 'edit', 'delete'],
      },
    },
  },

  // Management
  ministries: {
    id: 'ministries',
    label: 'Management',
    icon: '👥',
    services: {
      MainChurchMinister: {
        id: 'MainChurchMinister',
        label: 'Main Church Minister',
        route: '/dashboard/management/main-church-minister',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      PrayerRoomMinister: {
        id: 'PrayerRoomMinister',
        label: 'Prayer Room Minister',
        route: '/dashboard/management/prayer-room-minister',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'missionary-monthly-report': {
        id: 'missionary-monthly-report',
        label: 'Missionaries',
        route: '/dashboard/management/missionaries',
        actions: ['view', 'create', 'edit', 'delete'],
      },
    },
  },

  // Visitors & Believers
  visiting: {
    id: 'visiting',
    label: 'Visiting',
    icon: '🏠',
    services: {
      'care-cell': {
        id: 'care-cell',
        label: 'Care Cell',
        route: '/dashboard/visiting/care-cell',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'house-visiting': {
        id: 'house-visiting',
        label: 'House Visiting',
        route: '/dashboard/visiting/house-visiting',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'hospital-visiting': {
        id: 'hospital-visiting',
        label: 'Hospital Visiting',
        route: '/dashboard/visiting/hospital-visiting',
        actions: ['view', 'create', 'edit', 'delete'],
      },
    },
  },

  // Stocks
  stocks: {
    id: 'stocks',
    label: 'Stocks',
    icon: '📦',
    services: {
      'stock-details': {
        id: 'stock-details',
        label: 'Stock Details',
        route: '/dashboard/stocks/stock-details',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'vehicle-maintained': {
        id: 'vehicle-maintained',
        label: 'Vehicle Maintained',
        route: '/dashboard/stocks/vehicle-maintained',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'genset-maintained': {
        id: 'genset-maintained',
        label: 'Genset Maintained',
        route: '/dashboard/stocks/genset-maintained',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      'ac-maintained': {
        id: 'ac-maintained',
        label: 'AC Maintained',
        route: '/dashboard/stocks/ac-maintained',
        actions: ['view', 'create', 'edit', 'delete'],
      },
    },
  },
};

// Default configuration structure
export const DEFAULT_PERMISSION_CONFIG = {
  headings: {
    coreFeatures: { enabled: true },
    prayers: { enabled: true },
    church: { enabled: true },
    attendance: { enabled: true },
    ministries: { enabled: true },
    visiting: { enabled: true },
    stocks: { enabled: true },
  },
  services: {},
  actions: {},
};

// Helper function to get all service keys
export const getAllServiceKeys = () => {
  const keys = [];
  Object.values(PERMISSION_STRUCTURE).forEach(category => {
    Object.keys(category.services).forEach(key => {
      keys.push(key);
    });
  });
  return keys;
};

// Helper function to get service by key
export const getServiceByKey = (key) => {
  for (const category of Object.values(PERMISSION_STRUCTURE)) {
    if (category.services[key]) {
      return category.services[key];
    }
  }
  return null;
};

// Helper function to get category by service key
export const getCategoryByServiceKey = (key) => {
  for (const [catId, category] of Object.entries(PERMISSION_STRUCTURE)) {
    if (category.services[key]) {
      return { categoryId: catId, category };
    }
  }
  return null;
};