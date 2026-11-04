'use client';
import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import ServicePage from '../../../../components/services/ServicePage';
import { useEnabledServices } from '../../../../hooks/useEnabledServices';
import { getOfferingServiceOptions } from '../../../../lib/serviceHubLinks';
import {
  SUNDAY_MOUNT_FIELDS,
  KIDS_FIELDS,
  YOUTH_BOYS_FIELDS,
  YOUTH_GIRLS_FIELDS,
  VILLAGE_SUNDAY_SCHOOL_FIELDS,
  MORNING_DEVOTION_FIELDS,
  VILLAGE_PRAYER_CELL_FIELDS,
  VILLAGE_SERVICE_FIELDS,
  PROMISE_FIELDS,
  VISION_FASTING_FIELDS,
  REVIVAL_PRAYER_FIELDS,
  FASTING_40DAYS_FIELDS,
  BABY_DEDICATION_FIELDS,
  BAPTISM_FIELDS,
  MARRIAGE_FIELDS,
  FUNERAL_FIELDS,
  SPECIAL_MEETING_FIELDS,
  EVENT_PREP_FIELDS,
  CRY_FOR_REVIVAL_FIELDS,
  DISCIPLESHIP_PRAYER_FIELDS,
  ROUNDS_PRAYER_FIELDS,
  MINISTERS_PRAYER_FIELDS,
  BIBLE_STUDY_FIELDS,
  FASTING_PRAYER_FIELDS,
  HEALING_PRAYER_FIELDS,
  PREPARATION_PRAYER_FIELDS,
  WATCHMAN_PRAYER_FIELDS,
  WOMENS_PRAYER_FIELDS,
  BREAKING_PRAYER_FIELDS,
  GOSPEL_MINISTRY_FIELDS,
  BLESSING_PRAYER_FIELDS,
  CARE_CELL_FIELDS,
  HOUSE_VISITING_FIELDS,
  HOSPITAL_VISITING_FIELDS,
  OFFERINGS_FIELDS
} from '../../../../lib/serviceFields';

// Service configuration mapping
const SERVICE_CONFIG = {
  'sunday-mount': {
    title: 'Sunday Service',
    endpoint: 'sunday-mount',
    fields: SUNDAY_MOUNT_FIELDS
  },
  'kids': {
    title: "Kids' Ministry",
    endpoint: 'kids',
    fields: KIDS_FIELDS
  },
  'youth-boys': {
    title: "Youth Boys' Ministry",
    endpoint: 'youth-boys',
    fields: YOUTH_BOYS_FIELDS
  },
  'youth-girls': {
    title: "Youth Girls' Ministry",
    endpoint: 'youth-girls',
    fields: YOUTH_GIRLS_FIELDS
  },
  'village-sunday-school': {
    title: 'Village Sunday School',
    endpoint: 'village-sunday-school',
    fields: VILLAGE_SUNDAY_SCHOOL_FIELDS
  },
  'morning-devotion': {
    title: 'Morning Devotion',
    endpoint: 'morning-devotion',
    fields: MORNING_DEVOTION_FIELDS
  },
  'village-prayer-cell': {
    title: 'Village Prayer Cell',
    endpoint: 'village-prayer-cell',
    fields: VILLAGE_PRAYER_CELL_FIELDS
  },
  'village-service': {
    title: 'Village Service',
    endpoint: 'village-service',
    fields: VILLAGE_SERVICE_FIELDS
  },
  'promise': {
    title: 'Promise Service',
    endpoint: 'promise',
    fields: PROMISE_FIELDS
  },
  'vision-fasting': {
    title: 'Vision Fasting Prayer',
    endpoint: 'vision-fasting',
    fields: VISION_FASTING_FIELDS
  },
  'revival-prayer': {
    title: 'Revival Prayer',
    endpoint: 'revival-prayer',
    fields: REVIVAL_PRAYER_FIELDS
  },
  'fasting-40days': {
    title: '40 Days Fasting Prayer',
    endpoint: 'fasting-40days',
    fields: FASTING_40DAYS_FIELDS
  },
  'baby-dedication': {
    title: 'Baby Dedication',
    endpoint: 'baby-dedication',
    fields: BABY_DEDICATION_FIELDS
  },
  'baptism': {
    title: 'Baptism Service',
    endpoint: 'baptism',
    fields: BAPTISM_FIELDS
  },
  'marriage': {
    title: 'Marriage Service',
    endpoint: 'marriage',
    fields: MARRIAGE_FIELDS
  },
  'funeral': {
    title: 'Funeral Service',
    endpoint: 'funeral',
    fields: FUNERAL_FIELDS
  },
  'special-meeting': {
    title: 'Special Meeting',
    endpoint: 'special-meeting',
    fields: SPECIAL_MEETING_FIELDS
  },
  'event-prep': {
    title: 'Event Preparations',
    endpoint: 'event-prep',
    fields: EVENT_PREP_FIELDS
  },
  'cry-for-revival': {
    title: 'A Cry for Revival',
    endpoint: 'cry-for-revival',
    fields: CRY_FOR_REVIVAL_FIELDS
  },

  // Prayer Services (dynamic sidebar)
  'rounds-prayer': {
    title: 'Rounds Prayer',
    endpoint: 'rounds-prayer',
    fields: ROUNDS_PRAYER_FIELDS
  },
  'ministers-prayer': {
    title: 'Ministers Prayer',
    endpoint: 'ministers-prayer',
    fields: MINISTERS_PRAYER_FIELDS
  },
  'blessing-prayer': {
    title: 'Blessing Prayer',
    endpoint: 'blessing-prayer',
    fields: BLESSING_PRAYER_FIELDS
  },
  'watchman-prayer': {
    title: 'Watchman Prayer',
    endpoint: 'watchman-prayer',
    fields: WATCHMAN_PRAYER_FIELDS
  },
  'womens-prayer': {
    title: "Women's Prayer",
    endpoint: 'womens-prayer',
    fields: WOMENS_PRAYER_FIELDS
  },
  'discipleship-prayer': {
    title: 'Discipleship Prayer',
    endpoint: 'discipleship-prayer',
    fields: DISCIPLESHIP_PRAYER_FIELDS
  },
  'breaking-prayer': {
    title: 'Breaking Prayer',
    endpoint: 'breaking-prayer',
    fields: BREAKING_PRAYER_FIELDS
  },
  'bible-study': {
    title: 'Bible Study',
    endpoint: 'bible-study',
    fields: BIBLE_STUDY_FIELDS
  },
  'fasting-prayer': {
    title: 'Fasting Prayer',
    endpoint: 'fasting-prayer',
    fields: FASTING_PRAYER_FIELDS
  },
  'healing-prayer': {
    title: 'Healing Prayer',
    endpoint: 'healing-prayer',
    fields: HEALING_PRAYER_FIELDS
  },
  'preparation-prayer': {
    title: 'Preparation Prayer',
    endpoint: 'preparation-prayer',
    fields: PREPARATION_PRAYER_FIELDS
  },
  'gospel-ministry': {
    title: 'Gospel Ministry',
    endpoint: 'gospel-ministry',
    fields: GOSPEL_MINISTRY_FIELDS
  },
  'care-cell': {
    title: 'Care Cell / House Prayer',
    endpoint: 'care-cell',
    fields: CARE_CELL_FIELDS
  },
  'house-visiting': {
    title: 'House Visiting',
    endpoint: 'house-visiting',
    fields: HOUSE_VISITING_FIELDS
  },
  'hospital-visiting': {
    title: 'Hospital Visiting',
    endpoint: 'hospital-visiting',
    fields: HOSPITAL_VISITING_FIELDS
  },
  'offerings': {
    title: 'Offerings',
    endpoint: 'offerings',
    fields: OFFERINGS_FIELDS
  }
};

export default function ServiceTypePage({ params }) {
  const router = useRouter();
  const serviceType = params.type;
  const { services: enabledServices } = useEnabledServices();
  
  const config = SERVICE_CONFIG[serviceType];
  
  // If service type doesn't exist, show 404
  if (!config) {
    return (
      <div className="page-content">
        <h1>Service Not Found</h1>
        <p>The service "{serviceType}" is not available.</p>
        <button onClick={() => router.push('/dashboard')} className="btn btn-primary">
          Back to Dashboard
        </button>
      </div>
    );
  }

  const fields = useMemo(() => {
    if (serviceType !== 'offerings') return config.fields;

    const offeringServiceOptions = getOfferingServiceOptions(enabledServices);
    return config.fields.map((field) => {
      if (field.name !== 'offeringService') return field;
      return {
        ...field,
        options: offeringServiceOptions.length ? offeringServiceOptions : field.options,
      };
    });
  }, [config.fields, enabledServices, serviceType]);
  
  return <ServicePage title={config.title} endpoint={config.endpoint} fields={fields} />;
}