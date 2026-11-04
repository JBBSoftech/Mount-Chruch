import {
  SUNDAY_MOUNT_FIELDS,
  KIDS_FIELDS,
  YOUTH_BOYS_FIELDS,
  YOUTH_GIRLS_FIELDS,
  VILLAGE_SUNDAY_SCHOOL_FIELDS,
  VILLAGE_PRAYER_CELL_FIELDS,
  VILLAGE_SERVICE_FIELDS,
  SERVICE_FIELDS,
  CARE_CELL_FIELDS,
  HOUSE_VISITING_FIELDS,
  HOSPITAL_VISITING_FIELDS,
  STOCK_DETAILS_FIELDS,
  VEHICLE_MAINTAINED_FIELDS,
  GENSET_MAINTAINED_FIELDS,
  AC_MAINTAINED_FIELDS,
} from './serviceFields';

/** Table column presets matching Figma / service type */
export const SUNDAY_MOUNT_TABLE_COLS = [
  { name: 'date', label: 'Date', type: 'date' },
  { name: 'serviceNumber', label: 'Services' },
  { name: 'song', label: 'Song' },
  { name: 'worship', label: 'Worship' },
  { name: 'prayer', label: 'Prayer' },
];

export const KIDS_TABLE_COLS = [
  { name: 'date', label: 'Date', type: 'date' },
  { name: 'song', label: 'Song' },
  { name: 'prayer', label: 'Prayer' },
  { name: 'total', label: 'Attendance' },
];

export const YOUTH_TABLE_COLS = [
  { name: 'date', label: 'Date', type: 'date' },
  { name: 'song', label: 'Song' },
  { name: 'prayer', label: 'Prayer' },
  { name: 'total', label: 'Total' },
];

export const VILLAGE_SUNDAY_TABLE_COLS = [
  { name: 'date', label: 'Date', type: 'date' },
  { name: 'village', label: 'Village' },
  { name: 'PrayerLeadby', label: 'Prayer Lead By' },
  { name: 'total', label: 'Attendance' },
  { name: 'ministerTotal', label: 'Ministers' },
];

export const VILLAGE_PRAYER_TABLE_COLS = [
  { name: 'date', label: 'Date', type: 'date' },
  { name: 'village', label: 'Village' },
  { name: 'prayer', label: 'Prayer' },
  { name: 'total', label: 'Attendance' },
  { name: 'ministerTotal', label: 'Ministers' },
];

export const SUNDAY_SERVICE_TABS = [
  {
    id: 'sunday-mount',
    label: 'Mount Services',
    title: 'Sunday Service',
    subtitle: 'Mark attendance for Sunday Service and Ministers',
    endpoint: 'sunday-mount',
    fields: SUNDAY_MOUNT_FIELDS,
    tableColumns: SUNDAY_MOUNT_TABLE_COLS,
  },
  {
    id: 'kids',
    label: 'Kids Services',
    title: 'Kids Service',
    subtitle: "Kids' ministry service records",
    endpoint: 'kids',
    fields: KIDS_FIELDS,
    tableColumns: KIDS_TABLE_COLS,
  },
  {
    id: 'youth-boys',
    label: 'Youth Boys Meeting',
    title: 'Youth Boys Meeting',
    subtitle: "Youth boys' ministry meeting records",
    endpoint: 'youth-boys',
    fields: YOUTH_BOYS_FIELDS,
    tableColumns: YOUTH_TABLE_COLS,
  },
  {
    id: 'youth-girls',
    label: 'Youth Girls Meeting',
    title: 'Youth Girls Meeting',
    subtitle: "Youth girls' ministry meeting records",
    endpoint: 'youth-girls',
    fields: YOUTH_GIRLS_FIELDS,
    tableColumns: YOUTH_TABLE_COLS,
  },
];

export const VILLAGE_MINISTRY_TABS = [
  {
    id: 'village-sunday-school',
    label: 'Sunday School',
    title: 'Village Sunday School',
    subtitle: 'Village Sunday school ministry records',
    endpoint: 'village-sunday-school',
    fields: VILLAGE_SUNDAY_SCHOOL_FIELDS,
    tableColumns: VILLAGE_SUNDAY_TABLE_COLS,
  },
  {
    id: 'village-prayer-cell',
    label: 'Prayer Cell Service',
    title: 'Village Prayer Cell',
    subtitle: 'Village prayer cell ministry records',
    endpoint: 'village-prayer-cell',
    fields: VILLAGE_PRAYER_CELL_FIELDS,
    tableColumns: VILLAGE_PRAYER_TABLE_COLS,
  },
  {
    id: 'village-service',
    label: 'Village Minister Service',
    title: 'Village Minister Service',
    subtitle: 'Village service ministry records',
    endpoint: 'village-service',
    fields: VILLAGE_SERVICE_FIELDS,
    tableColumns: [
      { name: 'date', label: 'Date', type: 'date' },
      { name: 'village', label: 'Village' },
      { name: 'total', label: 'Attendance' },
      { name: 'ministerTotal', label: 'Ministers' },
    ],
  },
];

export const BELIEVERS_TABS = [
  {
    id: 'care-cell',
    label: 'Care Cell',
    title: 'Care Cell',
    subtitle: 'Care cell visiting records',
    endpoint: 'care-cell',
    fields: CARE_CELL_FIELDS,
    tableColumns: null,
  },
  {
    id: 'house-visiting',
    label: 'House Visiting',
    title: 'House Visiting',
    subtitle: 'House visiting records',
    endpoint: 'house-visiting',
    fields: HOUSE_VISITING_FIELDS,
    tableColumns: null,
  },
  {
    id: 'hospital-visiting',
    label: 'Hospital Visiting',
    title: 'Hospital Visiting',
    subtitle: 'Hospital visiting records',
    endpoint: 'hospital-visiting',
    fields: HOSPITAL_VISITING_FIELDS,
    tableColumns: null,
  },
];

export const STOCKS_TABS = [
  {
    id: 'stock-details',
    label: 'Stock Details',
    title: 'Stock Details',
    subtitle: 'Stock inventory and details',
    endpoint: 'stock-details',
    fields: STOCK_DETAILS_FIELDS,
    tableColumns: null,
  },
  {
    id: 'vehicle-maintained',
    label: 'Vehicle Maintained',
    title: 'Vehicle Maintained',
    subtitle: 'Vehicle maintenance records',
    endpoint: 'vehicle-maintained',
    fields: VEHICLE_MAINTAINED_FIELDS,
    tableColumns: null,
  },
  {
    id: 'genset-maintained',
    label: 'Genset Maintained',
    title: 'Genset Maintained',
    subtitle: 'Genset maintenance records',
    endpoint: 'genset-maintained',
    fields: GENSET_MAINTAINED_FIELDS,
    tableColumns: null,
  },
  {
    id: 'ac-maintained',
    label: 'AC Maintained',
    title: 'AC Maintained',
    subtitle: 'AC maintenance records',
    endpoint: 'ac-maintained',
    fields: AC_MAINTAINED_FIELDS,
    tableColumns: null,
  },
];