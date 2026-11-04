/**
 * Header search + filter for Management and Attendance sections.
 * Set filterEnabled: false when the page has no filter modal yet.
 */
const MANAGEMENT_ATTENDANCE_ROUTES = {
  '/dashboard/MainChurchMinister': { placeholder: 'Search main church ministers…' },
  '/dashboard/PrayerRoomMinister': { placeholder: 'Search prayer room ministers…' },
  '/dashboard/MainChurchMinisterAttendance': { placeholder: 'Search ministers…' },
  '/dashboard/PrayerRoomMinisterAttendance': { placeholder: 'Search ministers…' },
  '/dashboard/attendance': { placeholder: 'Search families…' },
  '/dashboard/services/missionary-monthly-report': {
    placeholder: 'Search missionaries…',
    filterEnabled: false,
  },
};

export function getManagementAttendanceSearchConfig(pathname) {
  const route = MANAGEMENT_ATTENDANCE_ROUTES[pathname];
  if (!route) return null;
  return {
    enabled: true,
    hidden: false,
    placeholder: route.placeholder,
    filterEnabled: route.filterEnabled !== false,
  };
}
