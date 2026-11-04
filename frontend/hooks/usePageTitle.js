'use client';
import { usePathname } from 'next/navigation';
import { useMemo } from 'react';

export function usePageTitle() {
  const pathname = usePathname();

  const titleInfo = useMemo(() => {
    // Remove leading slash and split into segments
    const pathSegments = pathname.replace(/^\//, '').split('/');
    
    // Default titles for common routes
    const routeTitles = {
      'dashboard': { title: 'Dashboard', subtitle: 'Welcome to your church management system' },
      'families': { title: 'Families', subtitle: 'Manage family records and relationships' },
      'members': { title: 'Members', subtitle: 'Manage member information and details' },
      'attendance': { title: 'Attendance', subtitle: 'Track and manage attendance records' },
      'offerings': { title: 'Offerings', subtitle: 'Manage financial contributions and offerings' },
      'audit': { title: 'Audit Log', subtitle: 'View system activity and changes' },
      'reports': { title: 'Reports', subtitle: 'Generate and view various reports' },
      'settings': { title: 'Settings', subtitle: 'Configure system settings and preferences' },
      'churches': { title: 'Churches', subtitle: 'Manage church organizations and locations' },
      'service-config': { title: 'Service Configuration', subtitle: 'Configure available services for churches' },
      'systemreports': { title: 'System Reports', subtitle: 'View system-wide reports and analytics' },
      'system-admin': { title: 'Dashboard', subtitle: 'System-wide overview and analytics' },
      'admin': { title: 'Admin Management', subtitle: 'Manage administrators and permissions' }
    };

    // Service-specific titles
    const serviceTitles = {
      'prayer-services': { title: 'Prayer Services', subtitle: 'Open a prayer service form' },
      'church-services': { title: 'Church Services', subtitle: 'Open a church service form' },
      'sunday': { title: 'Sunday Service', subtitle: 'Manage Sunday service records and attendance' },
      'village': { title: 'Village Ministry Service', subtitle: 'Manage village outreach and services' },
      'kids': { title: 'Kids Ministry', subtitle: 'Manage children\'s ministry programs and activities' },
      'youth-boys': { title: 'Youth Boys Ministry', subtitle: 'Manage boys youth ministry programs' },
      'youth-girls': { title: 'Youth Girls Ministry', subtitle: 'Manage girls youth ministry programs' },
      'morning-devotion': { title: 'Morning Devotion', subtitle: 'Manage daily morning devotion services' },
      'cry-for-revival': { title: 'A Cry for Revival', subtitle: 'Manage revival prayer meetings' },
      'vision-fasting': { title: 'Vision Fasting Prayer', subtitle: 'Manage special fasting prayer services' },
      'revival-prayer': { title: 'Revival Prayer Meeting', subtitle: 'Manage revival prayer gatherings' },
      'fasting-40days': { title: '40 Days Fasting Prayer', subtitle: 'Manage extended fasting prayer program' },
      'baby-dedication': { title: 'Baby Dedication', subtitle: 'Manage baby dedication ceremonies' },
      'baptism': { title: 'Baptism Service', subtitle: 'Manage baptism services and records' },
      'marriage': { title: 'Marriage Service', subtitle: 'Manage marriage ceremonies and counseling' },
      'funeral': { title: 'Funeral Service', subtitle: 'Manage funeral services and arrangements' },
      'special-meeting': { title: 'Special Meeting', subtitle: 'Manage special church meetings and events' },
      'event-prep': { title: 'Event Preparations', subtitle: 'Manage event planning and preparations' },
      'MainChurchMinister': { title: 'Main Church Minister', subtitle: 'Manage main church minister services' },
      'PrayerRoomMinister': { title: 'Prayer Room Minister', subtitle: 'Manage prayer room ministry' },
      'missionary-monthly-report': { title: 'Missionaries', subtitle: 'Manage missionary reports and activities' },
      'care-cell': { title: 'Care Cell', subtitle: 'Manage care cell groups and meetings' },
      'hospital-visiting': { title: 'Hospital Visiting', subtitle: 'Manage hospital visitation ministry' },
      'house-visiting': { title: 'House Visiting', subtitle: 'Manage house-to-house visitation' }
    };

    // Handle dashboard routes
    if (pathSegments[0] === 'dashboard') {
      if (pathSegments.length === 1) {
        return routeTitles['dashboard'];
      }
      
      // Handle service routes (/dashboard/services/service-name)
      if (pathSegments[1] === 'services' && pathSegments[2]) {
        const serviceKey = pathSegments[2];
        return serviceTitles[serviceKey] || { 
          title: serviceKey.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' '), 
          subtitle: 'Manage service records and activities' 
        };
      }
      
      // Handle other dashboard routes
      const routeKey = pathSegments[1];
      return routeTitles[routeKey] || { 
        title: routeKey.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' '), 
        subtitle: 'Manage this section' 
      };
    }

    // Default fallback
    return { 
      title: 'Church Management', 
      subtitle: 'Complete church management platform' 
    };
  }, [pathname]);

  return titleInfo;
}