  // Shared field definitions for all service types
  // All text fields have maxLength (characters), textareas have maxWords, numbers have max

  export const SUNDAY_MOUNT_FIELDS = [
    { type: 'section', label: 'Service Details' },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'serviceNumber', label: 'Service', type: 'text', required: true },
    { name: 'sponsorBy', label: 'Sponsor By', type: 'text', maxLength: 100 },
    { type: 'section', label: 'Worship' },
    { name: 'song', label: 'Song', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'worship', label: 'Worship', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'prayer', label: 'Prayer', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'bibleReading', label: 'Bible Reading', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'biblePortion', label: 'Bible Portion', type: 'bible-api', maxLength: 500 },
    { name: 'offeringSong', label: 'Offering Song', type: 'text', maxLength: 100 },
    { name: 'communionService', label: 'Communion Service', type: 'text', maxLength: 100 },
    { type: 'section', label: 'Message' },
    { name: 'messageHeading', label: 'Message Heading', type: 'text', fullWidth: true, maxLength: 150 },
    { name: 'message', label: 'Message', type: 'text', maxLength: 100 },
    { name: 'closingPrayer', label: 'Closing Prayer', type: 'text', maxLength: 100 },
    { type: 'section', label: 'Attendance' },
    { name: 'totalMale', label: 'Male Count', type: 'number', min: 0, max: 500 },
    { name: 'totalFemale', label: 'Female Count', type: 'number', min: 0, max: 500 },
    { name: 'totalChildren', label: 'Children Count', type: 'number', min: 0, max: 500 },
    { name: 'total', label: 'Total Count', type: 'number', min: 0, max: 1500 },
  ];

  export const KIDS_FIELDS = [
    { name: 'date', label: 'Date', type: 'date', required: true },
{ name: 'prayer', label: 'Prayer', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'song', label: 'Song', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'memoryVerse', label: 'Memory Verse', type: 'text', fullWidth: true, maxLength: 200 },
    { name: 'story', label: 'Story', type: 'textarea', fullWidth: true, maxLength: 1000, maxWords: 150 },
    { name: 'total', label: 'Total', type: 'number', min: 0, max: 500 },
    { name: 'snacks', label: 'Snacks', type: 'text', maxLength: 100 },
    { name: 'sponsorBy', label: 'Sponsor By', type: 'text', maxLength: 100 },
  ];

  export const YOUTH_BOYS_FIELDS = [
    { name: 'date', label: 'Date', type: 'date', required: true },
{ name: 'prayer', label: 'Prayer', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'song', label: 'Song', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'sharing', label: 'Sharing', type: 'textarea', fullWidth: true, maxLength: 800, maxWords: 120 },
    { name: 'total', label: 'Total', type: 'number', min: 0, max: 500 },
  ];

  export const YOUTH_GIRLS_FIELDS = [
    { name: 'date', label: 'Date', type: 'date', required: true },
{ name: 'prayer', label: 'Prayer', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'song', label: 'Song', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'sharing', label: 'Sharing', type: 'textarea', fullWidth: true, maxLength: 800, maxWords: 120 },
    { name: 'total', label: 'Total', type: 'number', min: 0, max: 500 },
  ];

  export const VILLAGE_SUNDAY_SCHOOL_FIELDS = [
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'village', label: 'Village', type: 'text', required: true, maxLength: 100 },
    { name: 'PrayerLeadby', label: 'Prayer Lead By', type: 'text', required: true, maxLength: 100, multi: true, memberOrNot: true },
    { type: 'section', label: 'Attendance' },
    { name: 'totalMale', label: 'Male Count', type: 'number', min: 0, max: 500 },
    { name: 'totalFemale', label: 'Female Count', type: 'number', min: 0, max: 500 },
    { name: 'totalChildren', label: 'Children Count', type: 'number', min: 0, max: 500 },
    { name: 'total', label: 'Total', type: 'number', min: 0, max: 1500 },
    { name: 'snacks', label: 'Snacks', type: 'text', maxLength: 100 },
    { type: 'section', label: 'Ministers' },
    { name: 'ministerMale', label: 'Male Ministers Count', type: 'number', min: 0, max: 100 },
    { name: 'ministerFemale', label: 'Female Ministers Count', type: 'number', min: 0, max: 100 },
    { name: 'ministerChildren', label: 'Children Ministers Count', type: 'number', min: 0, max: 100 },
    { name: 'ministerTotal', label: 'Total Ministers Count', type: 'number', min: 0, max: 300 },
  ];

  export const VILLAGE_PRAYER_CELL_FIELDS = [
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'village', label: 'Village', type: 'text', required: true, maxLength: 100 },
    { name: 'songAndWorship', label: 'Song & Worship', type: 'text', maxLength: 100 },
{ name: 'prayer', label: 'Prayer', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'biblePortion', label: 'Bible Portion', type: 'text', maxLength: 150 },
    { name: 'messageHeading', label: 'Message Heading', type: 'text', maxLength: 150 },
    { name: 'message', label: 'Message', type: 'text', maxLength: 100 },
    { type: 'section', label: 'Attendance' },
    { name: 'totalMale', label: 'Male Count', type: 'number', min: 0, max: 500 },
    { name: 'totalFemale', label: 'Female Count', type: 'number', min: 0, max: 500 },
    { name: 'totalChildren', label: 'Children Count', type: 'number', min: 0, max: 500 },
    { name: 'total', label: 'Total', type: 'number', min: 0, max: 1500 },
    { type: 'section', label: 'Ministers' },
    { name: 'ministerMale', label: 'Male Ministers Count', type: 'number', min: 0, max: 100 },
    { name: 'ministerFemale', label: 'Female Ministers Count', type: 'number', min: 0, max: 100 },
    { name: 'ministerChildren', label: 'Children Ministers Count', type: 'number', min: 0, max: 100 },
    { name: 'ministerTotal', label: 'Total Ministers Count', type: 'number', min: 0, max: 300 },
  ];

  export const VILLAGE_SERVICE_FIELDS = [
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'village', label: 'Village', type: 'text', required: true, maxLength: 100 },
    { name: 'songAndWorship', label: 'Song & Worship', type: 'text', maxLength: 100 },
{ name: 'prayer', label: 'Prayer', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'bibleReading', label: 'Bible Reading', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'biblePortion', label: 'Bible Portion', type: 'text', maxLength: 150 },
    { name: 'offering', label: 'Offering', type: 'text', maxLength: 100 },
    { name: 'messageHeading', label: 'Message Heading', type: 'text', maxLength: 150 },
    { name: 'message', label: 'Message', type: 'text', maxLength: 100 },
    { type: 'section', label: 'Attendance' },
    { name: 'totalMale', label: 'Male Count', type: 'number', min: 0, max: 500 },
    { name: 'totalFemale', label: 'Female Count', type: 'number', min: 0, max: 500 },
    { name: 'totalChildren', label: 'Children Count', type: 'number', min: 0, max: 500 },
    { name: 'total', label: 'Total', type: 'number', min: 0, max: 1500 },
    { type: 'section', label: 'Ministers' },
    { name: 'ministerMale', label: 'Male Ministers Count', type: 'number', min: 0, max: 100 },
    { name: 'ministerFemale', label: 'Female Ministers Count', type: 'number', min: 0, max: 100 },
    { name: 'ministerChildren', label: 'Children Ministers Count', type: 'number', min: 0, max: 100 },
    { name: 'ministerTotal', label: 'Total Ministers Count', type: 'number', min: 0, max: 300 },
  ];

  export const SERVICE_FIELDS = [
    { type: 'section', label: 'Service Details' },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'village', label: 'Village', type: 'text', required: true, maxLength: 100 },
    { type: 'section', label: 'Worship' },
    { name: 'songAndWorship', label: 'Song & Worship', type: 'text', maxLength: 100 },
{ name: 'prayer', label: 'Prayer', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { type: 'section', label: 'Bible Study' },
    { name: 'bibleReading', label: 'Bible Reading', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'biblePortion', label: 'Bible Portion', type: 'text', maxLength: 150 },
    { type: 'section', label: 'Message' },
    { name: 'messageHeading', label: 'Message Heading', type: 'text', fullWidth: true, maxLength: 150 },
    { name: 'message', label: 'Message', type: 'textarea', fullWidth: true, maxLength: 1000, maxWords: 150 },
    { type: 'section', label: 'Offerings & Attendance' },
    { name: 'offering', label: 'Offering', type: 'text', maxLength: 100 },
    { name: 'totalMale', label: 'Male Count', type: 'number', min: 0, max: 500 },
    { name: 'totalFemale', label: 'Female Count', type: 'number', min: 0, max: 500 },
    { name: 'totalChildren', label: 'Children Count', type: 'number', min: 0, max: 500 },
    { name: 'total', label: 'Total', type: 'number', min: 0, max: 1500 },
  ];

  export const PROMISE_FIELDS = [
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'song', label: 'Song', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'worship', label: 'Worship', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'prayer', label: 'Prayer', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'message', label: 'Message', type: 'text', maxLength: 100 },
    { name: 'promiseWord', label: 'Promise Word', type: 'textarea', fullWidth: true, maxLength: 500, maxWords: 80 },
    { name: 'offering', label: 'Offering', type: 'text', maxLength: 100 },
    { name: 'offeringSongs', label: 'Offering Songs', type: 'text', maxLength: 100 },
    { type: 'section', label: 'Attendance' },
    { name: 'totalMale', label: 'Male Count', type: 'number', min: 0, max: 500 },
    { name: 'totalFemale', label: 'Female Count', type: 'number', min: 0, max: 500 },
    { name: 'totalChildren', label: 'Children Count', type: 'number', min: 0, max: 500 },
    { name: 'total', label: 'Total Count', type: 'number', min: 0, max: 1500 },
  ];

  export const BABY_DEDICATION_FIELDS = [
    { type: 'section', label: 'Service Info' },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'isMember', label: 'Member', type: 'checkbox', checkLabel: 'Is church member?' },
    { type: 'section', label: 'Baby Details' },
    { name: 'babyName', label: 'Baby Name', type: 'text', required: true, maxLength: 80 },
    { name: 'fatherName', label: 'Father Name', type: 'text', required: true, maxLength: 80 },
    { name: 'motherName', label: 'Mother Name', type: 'text', required: true, maxLength: 80 },
    { name: 'phone', label: 'Phone', type: 'text', pattern: '^[0-9]{10}$', placeholder: 'e.g., 9876543210', maxLength: 10 },
    { name: 'dob', label: 'Date of Birth', type: 'date', required: true },
    { name: 'address', label: 'Address', type: 'textarea', fullWidth: true, maxLength: 300, maxWords: 50 },
    { type: 'section', label: 'Dedication Info' },
    { name: 'givenBy', label: 'Dedicated By', type: 'text', maxLength: 100 },
    { name: 'churchPlace', label: 'Church Place', type: 'text', maxLength: 100 },
    { type: 'section', label: 'Photo' },
    { name: 'photo', label: 'Photo', type: 'file' },
  ];

  export const BAPTISM_FIELDS = [
    { type: 'section', label: 'Service Info' },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'isMember', label: 'Member', type: 'checkbox', checkLabel: 'Is church member?' },
    { type: 'section', label: 'Candidate Details' },
    { name: 'name', label: 'Name', type: 'text', maxLength: 80 },
    { name: 'phone', label: 'Phone', type: 'text', pattern: '^[0-9]{10}$', placeholder: 'e.g., 9876543210', maxLength: 10 },
    { name: 'fatherName', label: 'Father Name', type: 'text', maxLength: 80 },
    { name: 'dob', label: 'Date of Birth', type: 'date' },
    { name: 'address', label: 'Address', type: 'textarea', fullWidth: true, maxLength: 300, maxWords: 50 },
    { name: 'witness', label: 'Witness Name', type: 'text', maxLength: 80 },
    { type: 'section', label: 'Baptism Info' },
    { name: 'givenBy', label: 'Baptised by', type: 'text', maxLength: 100 },
    { name: 'churchPlace', label: 'Church Place', type: 'text', maxLength: 100 },
    { type: 'section', label: 'Photo' },
    { name: 'photo', label: 'Photo', type: 'file' },
  ];

  export const MARRIAGE_FIELDS = [
    { type: 'section', label: 'Service Info' },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'whoConducuted', label: 'Who Conducted', type: 'text', maxLength: 100 },
    { name: 'marriagePlace', label: 'Marriage Place (Church)', type: 'text', maxLength: 150 },
    { type: 'section', label: 'Groom Details' },
    { name: 'groomIsMember', label: 'Groom Member', type: 'checkbox', checkLabel: 'Groom is church member?' },
    { name: 'groomName', label: 'Groom Name', type: 'text', required: true, maxLength: 80 },
    { name: 'groomFatherName', label: "Groom's Father Name", type: 'text', maxLength: 80 },
    { name: 'groomDob', label: 'Groom DOB', type: 'date' },
    { name: 'groomEducation', label: 'Education', type: 'text', maxLength: 100 },
    { name: 'groomPhone', label: 'Phone', type: 'text', pattern: '^[0-9]{10}$', placeholder: 'e.g., 9876543210', maxLength: 10 },
    { name: 'groomWork', label: 'Work / Occupation', type: 'text', maxLength: 100 },
    { name: 'groomAddress', label: 'Groom Address', type: 'textarea', fullWidth: true, maxLength: 300, maxWords: 50 },
    { name: 'groomWitnessName', label: 'Groom Witness Name', type: 'text', maxLength: 80 },
    { name: 'groomWitnessAddress', label: 'Groom Witness Address', type: 'text', maxLength: 200 },
    { type: 'section', label: 'Bride Details' },
    { name: 'brideIsMember', label: 'Bride Member', type: 'checkbox', checkLabel: 'Bride is church member?' },
    { name: 'brideName', label: 'Bride Name', type: 'text', required: true, maxLength: 80 },
    { name: 'brideFatherName', label: "Bride's Father Name", type: 'text', maxLength: 80 },
    { name: 'brideDob', label: 'Bride DOB', type: 'date' },
    { name: 'brideEducation', label: 'Education', type: 'text', maxLength: 100 },
    { name: 'bridePhone', label: 'Phone', type: 'text', pattern: '^[0-9]{10}$', placeholder: 'e.g., 9876543210', maxLength: 10 },
    { name: 'brideWork', label: 'Work / Occupation', type: 'text', maxLength: 100 },
    { name: 'brideAddress', label: 'Bride Address', type: 'textarea', fullWidth: true, maxLength: 300, maxWords: 50 },
    { name: 'brideWitnessName', label: 'Bride Witness Name', type: 'text', maxLength: 80 },
    { name: 'brideWitnessAddress', label: 'Bride Witness Address', type: 'text', maxLength: 200 },
    { type: 'section', label: 'Documents (file paths after upload)' },
    { name: 'groomPhoto', label: 'Groom Photo', type: 'file' },
    { name: 'bridePhoto', label: 'Bride Photo', type: 'file' },
    { name: 'groomAadhar', label: 'Groom Aadhar', type: 'file' },
    { name: 'brideAadhar', label: 'Bride Aadhar', type: 'file' },
    { name: 'groomTcXerox', label: 'Groom TC Xerox', type: 'file' },
    { name: 'brideTcXerox', label: 'Bride TC Xerox', type: 'file' },
    { name: 'groomBaptismCert', label: 'Groom Baptism Certificate', type: 'file' },
    { name: 'brideBaptismCert', label: 'Bride Baptism Certificate', type: 'file' },
    { name: 'groomRationCard', label: 'Groom Ration Card', type: 'file' },
    { name: 'brideRationCard', label: 'Bride Ration Card', type: 'file' },
    { name: 'groomWitnessAadhar', label: 'Groom Witness Aadhar', type: 'file' },
    { name: 'brideWitnessAadhar', label: 'Bride Witness Aadhar', type: 'file' },
  ];

  export const SPECIAL_MEETING_FIELDS = [
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'meetingName', label: 'Meeting Name', type: 'text', required: true, maxLength: 100 },
    { name: 'song', label: 'Song', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'worship', label: 'Worship', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
{ name: 'prayer', label: 'Prayer', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'offeringSong', label: 'Offering Song', type: 'text', maxLength: 100 },
    { name: 'messageVerse', label: 'Message Verse', type: 'text', maxLength: 150 },
    { name: 'message', label: 'Message', type: 'text', maxLength: 100 },

    { type: 'section', label: 'Attendance' },

    { name: 'totalMale', label: 'Male Count', type: 'number', min: 0, max: 500 },
    { name: 'totalFemale', label: 'Female Count', type: 'number', min: 0, max: 500 },
    { name: 'totalChildren', label: 'Children Count', type: 'number', min: 0, max: 500 },
    { name: 'total', label: 'Total Count', type: 'number', min: 0, max: 1500 },
  ];

  export const VISION_FASTING_FIELDS = [
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'song', label: 'Song', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'worship', label: 'Worship', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
{ name: 'prayer', label: 'Prayer', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'leadBy', label: 'Lead By', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'messageHeading', label: 'Message Heading', type: 'text', maxLength: 150 },
    { name: 'message', label: 'Message', type: 'text', maxLength: 100 },
    { type: 'section', label: 'Attendance' },
    { name: 'totalMale', label: 'Male Count', type: 'number', min: 0, max: 500 },
    { name: 'totalFemale', label: 'Female Count', type: 'number', min: 0, max: 500 },
    { name: 'totalChildren', label: 'Children Count', type: 'number', min: 0, max: 500 },
    { name: 'total', label: 'Total Count', type: 'number', min: 0, max: 1500 },
  ];

  export const REVIVAL_PRAYER_FIELDS = [
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'isMember', label: 'Member', type: 'checkbox', checkLabel: 'Is church member?' },
    { name: 'prayerLead', label: 'Prayer Lead', type: 'text', maxLength: 100 },
    { name: 'song', label: 'Song', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'worship', label: 'Worship', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
{ name: 'prayer', label: 'Prayer', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'messageHeading', label: 'Message Heading', type: 'text', maxLength: 150 },
    { name: 'message', label: 'Message', type: 'text', maxLength: 100 },
    { type: 'section', label: 'Attendance' },
    { name: 'totalMale', label: 'Male Count', type: 'number', min: 0, max: 500 },
    { name: 'totalFemale', label: 'Female Count', type: 'number', min: 0, max: 500 },
    { name: 'totalChildren', label: 'Children Count', type: 'number', min: 0, max: 500 },
    { name: 'total', label: 'Total Count', type: 'number', min: 0, max: 1500 },
  ];

  export const FASTING_40DAYS_FIELDS = [
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'song', label: 'Song', type: 'text', maxLength: 100,  multi: true, memberOrNot: true  },
    { name: 'worship', label: 'Worship', type: 'text', maxLength: 100,multi: true, memberOrNot: true },
    { name: 'prayer', label: 'Prayer', type: 'text', maxLength: 100,  multi: true, memberOrNot: true  },
    { name: 'leadBy', label: 'Lead By', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'messageHeading', label: 'Message Heading', type: 'text', maxLength: 150 },
    { name: 'message', label: 'Message', type: 'text', maxLength: 100 },
    { type: 'section', label: 'Attendance' },
    { name: 'totalMale', label: 'Male Count', type: 'number', min: 0, max: 500 },
    { name: 'totalFemale', label: 'Female Count', type: 'number', min: 0, max: 500 },
    { name: 'totalChildren', label: 'Children Count', type: 'number', min: 0, max: 500 },
    { name: 'total', label: 'Total Count', type: 'number', min: 0, max: 1500 },
  ];

  export const FUNERAL_FIELDS = [
    { type: 'section', label: 'Service Info' },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'isMember', label: 'Member', type: 'checkbox', checkLabel: 'Is church member?' },
    { name: 'churchPlace', label: 'Church Place', type: 'text', maxLength: 100 },
    { type: 'section', label: 'Deceased Details' },
    { name: 'name', label: 'Name', type: 'text', required: true, maxLength: 80 },
    { name: 'address', label: 'Address', type: 'textarea', fullWidth: true, maxLength: 300, maxWords: 50 },
    { name: 'dateOfDeath', label: 'Date of Death', type: 'date' },
    { name: 'aadharNumber', label: 'Aadhar Number', type: 'text', maxLength: 12, placeholder: 'Enter 12-digit Aadhar number' },
    { name: 'photo', label: 'Photo', type: 'file' },
    { type: 'section', label: 'Service Details' },
    { name: 'song', label: 'Song', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'worship', label: 'Worship', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'message', label: 'Message', type: 'text', maxLength: 100 },
  ];

  export const EVENT_PREP_FIELDS = [
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'event', label: 'Event Name', type: 'text', required: true, fullWidth: true, maxLength: 150 },
    { name: 'assignee', label: 'Assignee', type: 'text', maxLength: 100 },
    { name: 'action', label: 'Action / Task', type: 'textarea', fullWidth: true, maxLength: 800, maxWords: 120 },
    { type: 'section', label: 'Attendance' },
    { name: 'totalMale', label: 'Male Count', type: 'number', min: 0, max: 500 },
    { name: 'totalFemale', label: 'Female Count', type: 'number', min: 0, max: 500 },
    { name: 'totalChildren', label: 'Children Count', type: 'number', min: 0, max: 500 },
    { name: 'total', label: 'Total Count', type: 'number', min: 0, max: 1500 },
  ];

  export const MORNING_DEVOTION_FIELDS = [
    { type: 'section', label: 'Service Details' },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'leadBy', label: 'Lead By', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { type: 'section', label: 'Worship' },
    { name: 'song', label: 'Song', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'worship', label: 'Worship', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
{ name: 'prayer', label: 'Prayer', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { type: 'section', label: 'Bible Study' },
    { name: 'bibleReading', label: 'Bible Reading', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'biblePortion', label: 'Bible Portion', type: 'text', maxLength: 150 },
    { name: 'meditation', label: 'Meditation', type: 'textarea', fullWidth: true, maxLength: 800, maxWords: 120 },
    { type: 'section', label: 'Attendance' },
    { name: 'totalMale', label: 'Male Count', type: 'number', min: 0, max: 500 },
    { name: 'totalFemale', label: 'Female Count', type: 'number', min: 0, max: 500 },
    { name: 'totalChildren', label: 'Children Count', type: 'number', min: 0, max: 500 },
    { name: 'total', label: 'Total Count', type: 'number', min: 0, max: 1500 },
  ];

  export const CRY_FOR_REVIVAL_FIELDS = [
    { type: 'section', label: 'Service Details' },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'leadBy', label: 'Lead By', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { type: 'section', label: 'Worship' },
    { name: 'song', label: 'Song', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'worship', label: 'Worship', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
{ name: 'prayer', label: 'Prayer', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'bibleMeditation', label: 'Bible Meditation', type: 'textarea', fullWidth: true, maxLength: 800, maxWords: 120 },
    { type: 'section', label: 'Attendance' },
    { name: 'totalMale', label: 'Male Count', type: 'number', min: 0, max: 500 },
    { name: 'totalFemale', label: 'Female Count', type: 'number', min: 0, max: 500 },
    { name: 'totalChildren', label: 'Children Count', type: 'number', min: 0, max: 500 },
    { name: 'total', label: 'Total Count', type: 'number', min: 0, max: 1500 },
  ];

  export const DISCIPLESHIP_PRAYER_FIELDS = [
    { type: 'section', label: 'Service Details' },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'leadBy', label: 'Lead By', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { type: 'section', label: 'Worship' },
    { name: 'song', label: 'Song', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'worship', label: 'Worship', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
{ name: 'prayer', label: 'Prayer', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'bibleMeditation', label: 'Bible Meditation', type: 'textarea', fullWidth: true, maxLength: 800, maxWords: 120 },
    { type: 'section', label: 'Attendance' },
    { name: 'totalMale', label: 'Male Count', type: 'number', min: 0, max: 500 },
    { name: 'totalFemale', label: 'Female Count', type: 'number', min: 0, max: 500 },
    { name: 'totalChildren', label: 'Children Count', type: 'number', min: 0, max: 500 },
    { name: 'total', label: 'Total Count', type: 'number', min: 0, max: 1500 },
  ];

  export const ROUNDS_PRAYER_FIELDS = [
    { type: 'section', label: 'Service Details' },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'leadBy', label: 'Lead By', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'whichArea', label: 'Which Area', type: 'text', maxLength: 100 },
    { name: 'prayer', label: 'Prayer', type: 'textarea', fullWidth: true, maxLength: 800, maxWords: 120 },
    { type: 'section', label: 'Attendance' },
    { name: 'totalMale', label: 'Male Count', type: 'number', min: 0, max: 500 },
    { name: 'totalFemale', label: 'Female Count', type: 'number', min: 0, max: 500 },
    { name: 'totalChildren', label: 'Children Count', type: 'number', min: 0, max: 500 },
    { name: 'total', label: 'Total Count', type: 'number', min: 0, max: 1500 },
  ];

  export const MINISTERS_PRAYER_FIELDS = [
    { type: 'section', label: 'Service Details' },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'leadBy', label: 'Lead By', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { type: 'section', label: 'Worship' },
    { name: 'song', label: 'Song', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'worship', label: 'Worship', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
{ name: 'prayer', label: 'Prayer', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'bibleMeditation', label: 'Bible Meditation', type: 'textarea', fullWidth: true, maxLength: 800, maxWords: 120 },
    { type: 'section', label: 'Attendance' },
    { name: 'totalMale', label: 'Male Count', type: 'number', min: 0, max: 500 },
    { name: 'totalFemale', label: 'Female Count', type: 'number', min: 0, max: 500 },
    { name: 'totalChildren', label: 'Children Count', type: 'number', min: 0, max: 500 },
    { name: 'total', label: 'Total Count', type: 'number', min: 0, max: 1500 },
  ];

  export const BIBLE_STUDY_FIELDS = [
    { type: 'section', label: 'Service Details' },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'leadBy', label: 'Lead By', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { type: 'section', label: 'Worship' },
    { name: 'song', label: 'Song', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'worship', label: 'Worship', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
{ name: 'prayer', label: 'Prayer', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { type: 'section', label: 'Message' },
    { name: 'message', label: 'Message', type: 'textarea', fullWidth: true, maxLength: 1000, maxWords: 150 },
    { type: 'section', label: 'Attendance' },
    { name: 'totalMale', label: 'Male Count', type: 'number', min: 0, max: 500 },
    { name: 'totalFemale', label: 'Female Count', type: 'number', min: 0, max: 500 },
    { name: 'totalChildren', label: 'Children Count', type: 'number', min: 0, max: 500 },
    { name: 'total', label: 'Total Count', type: 'number', min: 0, max: 1500 },
  ];

  export const FASTING_PRAYER_FIELDS = [
    { type: 'section', label: 'Service Details' },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'leadBy', label: 'Lead By', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { type: 'section', label: 'Worship' },
    { name: 'song', label: 'Song', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'worship', label: 'Worship', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
{ name: 'prayer', label: 'Prayer', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'message', label: 'Message', type: 'textarea', fullWidth: true, maxLength: 1000, maxWords: 150 },
    { type: 'section', label: 'Attendance' },
    { name: 'totalMale', label: 'Male Count', type: 'number', min: 0, max: 500 },
    { name: 'totalFemale', label: 'Female Count', type: 'number', min: 0, max: 500 },
    { name: 'totalChildren', label: 'Children Count', type: 'number', min: 0, max: 500 },
    { name: 'total', label: 'Total Count', type: 'number', min: 0, max: 1500 },
  ];

  export const HEALING_PRAYER_FIELDS = [
    { type: 'section', label: 'Service Details' },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'leadBy', label: 'Lead By', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { type: 'section', label: 'Worship' },
    { name: 'song', label: 'Song', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'worship', label: 'Worship', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
{ name: 'prayer', label: 'Prayer', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { type: 'section', label: 'Message' },
    { name: 'message', label: 'Message', type: 'textarea', fullWidth: true, maxLength: 1000, maxWords: 150 },
    { type: 'section', label: 'Attendance' },
    { name: 'totalMale', label: 'Male Count', type: 'number', min: 0, max: 500 },
    { name: 'totalFemale', label: 'Female Count', type: 'number', min: 0, max: 500 },
    { name: 'totalChildren', label: 'Children Count', type: 'number', min: 0, max: 500 },
    { name: 'total', label: 'Total Count', type: 'number', min: 0, max: 1500 },
  ];

  export const PREPARATION_PRAYER_FIELDS = [
    { type: 'section', label: 'Service Details' },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'leadBy', label: 'Lead By', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { type: 'section', label: 'Worship' },
    { name: 'song', label: 'Song', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'worship', label: 'Worship', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
{ name: 'prayer', label: 'Prayer', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { type: 'section', label: 'Attendance' },
    { name: 'totalMale', label: 'Male Count', type: 'number', min: 0, max: 500 },
    { name: 'totalFemale', label: 'Female Count', type: 'number', min: 0, max: 500 },
    { name: 'totalChildren', label: 'Children Count', type: 'number', min: 0, max: 500 },
    { name: 'total', label: 'Total Count', type: 'number', min: 0, max: 1500 },
  ];

  export const WATCHMAN_PRAYER_FIELDS = [
    { type: 'section', label: 'Service Details' },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'leadBy', label: 'Lead By', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { type: 'section', label: 'Worship' },
    { name: 'song', label: 'Song', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'worship', label: 'Worship', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'prayer', label: 'Prayer By', type: 'text', maxLength: 100, multi: true },
    { name: 'points', label: 'Points', type: 'text', maxLength: 200, multi: true },
    { type: 'section', label: 'Attendance' },
    { name: 'totalMale', label: 'Male Count', type: 'number', min: 0, max: 500 },
    { name: 'totalFemale', label: 'Female Count', type: 'number', min: 0, max: 500 },
    { name: 'totalChildren', label: 'Children Count', type: 'number', min: 0, max: 500 },
    { name: 'total', label: 'Total Count', type: 'number', min: 0, max: 1500 },
  ];

  export const WOMENS_PRAYER_FIELDS = [
    { type: 'section', label: 'Service Details' },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'leadBy', label: 'Lead By', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { type: 'section', label: 'Worship' },
    { name: 'song', label: 'Song', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'worship', label: 'Worship', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'bibleReading', label: 'Bible Reading', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
{ name: 'prayer', label: 'Prayer', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { type: 'section', label: 'Message' },
    { name: 'message', label: 'Message', type: 'textarea', fullWidth: true, maxLength: 1000, maxWords: 150 },
    { type: 'section', label: 'Attendance' },
    { name: 'totalFemale', label: 'Female Count', type: 'number', min: 0, max: 500 },
  ];

  export const BREAKING_PRAYER_FIELDS = [
    { type: 'section', label: 'Service Details' },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'leadBy', label: 'Lead By', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { type: 'section', label: 'Worship' },
    { name: 'song', label: 'Song', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'worship', label: 'Worship', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
{ name: 'prayer', label: 'Prayer', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { type: 'section', label: 'Attendance' },
    { name: 'totalMale', label: 'Male Count', type: 'number', min: 0, max: 500 },
    { name: 'totalFemale', label: 'Female Count', type: 'number', min: 0, max: 500 },
    { name: 'totalChildren', label: 'Children Count', type: 'number', min: 0, max: 500 },
    { name: 'total', label: 'Total Count', type: 'number', min: 0, max: 1500 },
  ];

  export const GOSPEL_MINISTRY_FIELDS = [
    { type: 'section', label: 'Service Details' },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'leadBy', label: 'Lead By', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'whichArea', label: 'Which Area', type: 'text', maxLength: 100 },
    { name: 'trackGiven', label: 'No of tracks given', type: 'text', maxLength: 100 },
    { name: 'notes', label: 'Notes', type: 'textarea', fullWidth: true, maxLength: 500, maxWords: 80 },
    { type: 'section', label: 'Attendance' },
    { name: 'totalMale', label: 'Male Count', type: 'number', min: 0, max: 500 },
    { name: 'totalFemale', label: 'Female Count', type: 'number', min: 0, max: 500 },
    { name: 'totalChildren', label: 'Children Count', type: 'number', min: 0, max: 500 },
    { name: 'total', label: 'Total Count', type: 'number', min: 0, max: 1500 },
  ];

  export const BLESSING_PRAYER_FIELDS = [
    { type: 'section', label: 'Service Details' },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'leadBy', label: 'Lead By', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { type: 'section', label: 'Worship' },
    { name: 'song', label: 'Song', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'worship', label: 'Worship', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
{ name: 'prayer', label: 'Prayer', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'message', label: 'Message', type: 'text', maxLength: 100 },
    { type: 'section', label: 'Attendance' },
    { name: 'totalMale', label: 'Male Count', type: 'number', min: 0, max: 500 },
    { name: 'totalFemale', label: 'Female Count', type: 'number', min: 0, max: 500 },
    { name: 'totalChildren', label: 'Children Count', type: 'number', min: 0, max: 500 },
    { name: 'total', label: 'Total Count', type: 'number', min: 0, max: 1500 },
  ];

  export const CARE_CELL_FIELDS = [
    { type: 'section', label: 'Service Details' },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'area', label: 'Area', type: 'text', required: true, maxLength: 100 },
    { name: 'believerName', label: 'Believer Name', type: 'text', maxLength: 80 },
    { type: 'section', label: 'Worship' },
    { name: 'song', label: 'Song', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'worship', label: 'Worship', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
{ name: 'prayer', label: 'Prayer', type: 'text', maxLength: 100, multi: true, memberOrNot: true },
    { name: 'message', label: 'Message', type: 'text', maxLength: 100 },
    { type: 'section', label: 'Attendance' },
    { name: 'nonBelievers', label: 'Non-Believers Count', type: 'number', min: 0, max: 500 },
    { name: 'totalMale', label: 'Male Count', type: 'number', min: 0, max: 500 },
    { name: 'totalFemale', label: 'Female Count', type: 'number', min: 0, max: 500 },
    { name: 'totalChildren', label: 'Children Count', type: 'number', min: 0, max: 500 },
    { name: 'total', label: 'Total Believer Count', type: 'number', min: 0, max: 2000 },
  ];

  export const HOUSE_VISITING_FIELDS = [
    { type: 'section', label: 'Visit Details' },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'time', label: 'Time', type: 'time' },
    { name: 'name', label: 'Name', type: 'text', maxLength: 80 },
    { name: 'area', label: 'Area', type: 'text', maxLength: 100 },
    { name: 'whoWent', label: 'Who Went', type: 'text', maxLength: 150 },
  ];

  export const HOSPITAL_VISITING_FIELDS = [
    { type: 'section', label: 'Visit Details' },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'time', label: 'Time', type: 'time' },
    { name: 'patientName', label: 'Patient Name', type: 'text', maxLength: 80 },
    { name: 'hospitalName', label: 'Hospital Name', type: 'text', maxLength: 150 },
    { name: 'whoWent', label: 'Who Went', type: 'text', maxLength: 150 },
    { name: 'problem', label: 'Problem / Reason', type: 'textarea', fullWidth: true, maxLength: 500, maxWords: 80 },
  ];

  export const OFFERINGS_FIELDS = [
    { type: 'section', label: 'Offering Details' },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'isMember', label: 'Member', type: 'checkbox', checkLabel: 'Is church member?' },
    { name: 'memberName', label: 'Member Name', type: 'text', maxLength: 80 },
    {
      name: 'offeringService',
      label: 'Offering Service',
      type: 'select',
      options: [
        { value: 'Sunday Service', label: 'Sunday Service' },
        { value: "Kids' Ministry", label: "Kids' Ministry" },
        { value: "Youth Boys' Ministry", label: "Youth Boys' Ministry" },
        { value: "Youth Girls' Ministry", label: "Youth Girls' Ministry" },
        { value: 'Village Sunday School', label: 'Village Sunday School' },
        { value: 'Morning Devotion', label: 'Morning Devotion' },
        { value: 'Village Prayer Cell', label: 'Village Prayer Cell' },
        { value: 'Village Service', label: 'Village Service' },
        { value: 'Promise Service', label: 'Promise Service' },
        { value: 'Vision Fasting Prayer', label: 'Vision Fasting Prayer' },
        { value: 'Revival Prayer', label: 'Revival Prayer' },
        { value: '40 Days Fasting Prayer', label: '40 Days Fasting Prayer' },
        { value: 'Baby Dedication', label: 'Baby Dedication' },
        { value: 'Baptism Service', label: 'Baptism Service' },
        { value: 'Marriage Service', label: 'Marriage Service' },
        { value: 'Funeral Service', label: 'Funeral Service' },
        { value: 'Special Meeting', label: 'Special Meeting' },
        { value: 'Event Preparations', label: 'Event Preparations' },
        { value: 'A cry for revival', label: 'A Cry for Revival' },
        { value: 'Rounds Prayer', label: 'Rounds Prayer' },
        { value: 'Ministers Prayer', label: 'Ministers Prayer' },
        { value: 'Blessing Prayer', label: 'Blessing Prayer' },
        { value: 'Watchman Prayer', label: 'Watchman Prayer' },
        { value: "Women's Prayer", label: "Women's Prayer" },
        { value: 'Discipleship Prayer', label: 'Discipleship Prayer' },
        { value: 'Breaking Prayer', label: 'Breaking Prayer' },
        { value: 'Bible Study', label: 'Bible Study' },
        { value: 'Fasting Prayer', label: 'Fasting Prayer' },
        { value: 'Healing Prayer', label: 'Healing Prayer' },
        { value: 'Preparation Prayer', label: 'Preparation Prayer' },
        { value: 'Gospel Ministry', label: 'Gospel Ministry' },
        { value: 'Care Cell / House Prayer', label: 'Care Cell / House Prayer' },
        { value: 'House Visiting', label: 'House Visiting' },
        { value: 'Hospital Visiting', label: 'Hospital Visiting' },
      ],
    },
    {
      name: 'offeringType',
      label: 'Offerings Type',
      type: 'select',
      options: [
        { value: 'Tithe Offering', label: 'Tithe Offering' },
        { value: 'Missionary Offering', label: 'Missionary Offering' },
        { value: 'Building Fund Offering', label: 'Building Fund Offering' },
        { value: 'Old Age Home offering', label: 'Old Age Home offering' },
        { value: 'Village Ministry Offering', label: 'Village Ministry Offering' },
        { value: 'Thanksgiving Offering', label: 'Thanksgiving Offering' },
        { value: '1st Service Offering', label: '1st Service Offering' },
        { value: 'IInd Service Offering', label: 'IInd Service Offering' },
        { value: 'Promise Service Offering', label: 'Promise Service Offering' },
        { value: 'Family Prayer Offering', label: 'Family Prayer Offering' },
        { value: 'Special Meetings Offering', label: 'Special Meetings Offering' },
        { value: 'Special Missionary Offering', label: 'Special Missionary Offering' },
        { value: 'Box Offering', label: 'Box Offering' },
        { value: 'Other', label: 'Other' },
      ],
    },
    { name: 'customOfferingType', label: 'Custom Offering Type', type: 'text', maxLength: 100, conditional: { field: 'offeringType', value: 'Other' } },
    { name: 'amount', label: 'Amount', type: 'number', step: 1, min: 0, max: 9999999 },
    { name: 'month', label: 'Month', type: 'month' },
  ];

  export const STOCK_DETAILS_FIELDS = [
    { type: 'section', label: 'Stock Details' },
    { name: 'stockName', label: 'Stock Name', type: 'text', required: true, maxLength: 150 },
    { name: 'dayOfEntry', label: 'Day of Entry', type: 'date', required: true },
    { name: 'noOfStock', label: 'No of Stock', type: 'number'},
    { name: 'billDate', label: 'Bill Date', type: 'date' },
    { name: 'warranty', label: 'Warranty', type: 'text', maxLength: 200 },
    { name: 'billAmount', label: 'Bill Amount', type: 'number', step: 1},
    { name: 'sponsor', label: 'Sponsor', type: 'text', maxLength: 100 },
    { name: 'remarks', label: 'Remarks', type: 'textarea', fullWidth: true, maxLength: 500, maxWords: 80 },
  ];

  export const VEHICLE_MAINTAINED_FIELDS = [
    { type: 'section', label: 'Vehicle Maintenance Details' },
    { name: 'vehicleName', label: 'Vehicle Name', type: 'text', required: true, maxLength: 150 },
    { name: 'vehicleNo', label: 'Vehicle No.', type: 'text', required: true, maxLength: 50 },
    { name: 'dateOfMaintained', label: 'Date of Maintained', type: 'date', required: true },
    { name: 'workDone', label: 'Work', type: 'textarea', fullWidth: true, maxLength: 500, maxWords: 80 },
    { name: 'billAmount', label: 'Bill Amount', type: 'number', step: 1},
    { name: 'remarks', label: 'Remarks', type: 'textarea', fullWidth: true, maxLength: 500, maxWords: 80 },
  ];

  export const GENSET_MAINTAINED_FIELDS = [
    { type: 'section', label: 'Genset Maintenance Details' },
    { name: 'gensetName', label: 'Genset Name', type: 'text', required: true, maxLength: 150 },
    { name: 'modelNo', label: 'Model No.', type: 'text', maxLength: 100 },
    { name: 'dateOfMaintained', label: 'Date of Maintained', type: 'date', required: true },
    { name: 'workDone', label: 'Work', type: 'textarea', fullWidth: true, maxLength: 500, maxWords: 80 },
    { name: 'billAmount', label: 'Bill Amount', type: 'number', step: 1 },
    { name: 'remarks', label: 'Remarks', type: 'textarea', fullWidth: true, maxLength: 500, maxWords: 80 },
  ];

  export const AC_MAINTAINED_FIELDS = [
    { type: 'section', label: 'AC Maintenance Details' },
    { name: 'acName', label: 'AC Name', type: 'text', required: true, maxLength: 150 },
    { name: 'modelNo', label: 'Model No.', type: 'text', maxLength: 100 },
    { name: 'dateOfMaintained', label: 'Date of Maintained', type: 'date', required: true },
    { name: 'workDone', label: 'Work', type: 'textarea', fullWidth: true, maxLength: 500, maxWords: 80 },
    { name: 'billAmount', label: 'Bill Amount', type: 'number', step: 1},
    { name: 'remarks', label: 'Remarks', type: 'textarea', fullWidth: true, maxLength: 500, maxWords: 80 },
  ];

  // ─── Limit summary (for reference / validation helpers) ──────────────────────
  //
  // type: 'text'     → maxLength (characters)
  //   Names / people  : 80 chars
  //   Songs / titles  : 100 chars
  //   Bible portions  : 150 chars
  //   Addresses (1-line): 200 chars
  //   Event names     : 150 chars
  //   Phone           : 10 chars (digits only)
  //
  // type: 'textarea' → maxLength (characters) + maxWords
  //   Short address   : 300 chars / 50 words
  //   Short sharing   : 800 chars / 120 words
  //   Standard message: 1000 chars / 150 words
  //   Promise word    : 500 chars / 80 words
  //   Problem/reason  : 500 chars / 80 words
  //   Action/task     : 800 chars / 120 words
  //
  // type: 'number'   → min: 0, max varies
  //   Attendance per gender : 500
  //   Total                  : 1500 (or 1000 / 2000 depending on context)
  //   Ministers             : 200
  //   Amount (offering)     : 9999999