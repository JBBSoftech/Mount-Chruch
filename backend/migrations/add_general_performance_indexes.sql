-- Add performance indexes for general queries across the application
-- These indexes will improve performance for member, family, and other common queries

-- Member table indexes
CREATE INDEX IF NOT EXISTS idx_member_church_id ON "Member"("churchId");
CREATE INDEX IF NOT EXISTS idx_member_family_id ON "Member"("familyId");
CREATE INDEX IF NOT EXISTS idx_member_status ON "Member"("status");
CREATE INDEX IF NOT EXISTS idx_member_member_type ON "Member"("memberType");
CREATE INDEX IF NOT EXISTS idx_member_occupation ON "Member"("occupation");
CREATE INDEX IF NOT EXISTS idx_member_is_deceased ON "Member"("isDeceased");
CREATE INDEX IF NOT EXISTS idx_member_created_at ON "Member"("createdAt");
CREATE INDEX IF NOT EXISTS idx_member_search_name ON "Member"("firstName", "lastName");
CREATE INDEX IF NOT EXISTS idx_member_contact_no ON "Member"("contactNo");
CREATE INDEX IF NOT EXISTS idx_member_church_status ON "Member"("churchId", "status");

-- Family table indexes
CREATE INDEX IF NOT EXISTS idx_family_church_id ON "Family"("churchId");
CREATE INDEX IF NOT EXISTS idx_family_created_at ON "Family"("createdAt");
CREATE INDEX IF NOT EXISTS idx_family_family_id_no ON "Family"("familyIdNo");

-- Offering table indexes
CREATE INDEX IF NOT EXISTS idx_offering_member_id ON "Offering"("memberId");
CREATE INDEX IF NOT EXISTS idx_offering_is_member ON "Offering"("isMember");
CREATE INDEX IF NOT EXISTS idx_offering_date ON "Offering"("date");
CREATE INDEX IF NOT EXISTS idx_offering_month ON "Offering"("month");
CREATE INDEX IF NOT EXISTS idx_offering_church_member_date ON "Offering"("churchId", "memberId", "date");

-- User table indexes
CREATE INDEX IF NOT EXISTS idx_user_church_id ON "User"("churchId");
CREATE INDEX IF NOT EXISTS idx_user_role ON "User"("role");
CREATE INDEX IF NOT EXISTS idx_user_is_active ON "User"("isActive");
CREATE INDEX IF NOT EXISTS idx_user_church_role ON "User"("churchId", "role");

-- Churches table indexes
CREATE INDEX IF NOT EXISTS idx_churches_is_active ON "churches"("isActive");

-- Service date indexes (for reports and filtering)
CREATE INDEX IF NOT EXISTS idx_sunday_mount_service_date ON "SundayMountService"("date");
CREATE INDEX IF NOT EXISTS idx_kids_service_date ON "KidsService"("date");
CREATE INDEX IF NOT EXISTS idx_village_sunday_school_date ON "VillageSundaySchool"("date");
CREATE INDEX IF NOT EXISTS idx_prayer_cell_date ON "VillagePrayerCell"("date");
CREATE INDEX IF NOT EXISTS idx_service_date ON "Service"("date");
CREATE INDEX IF NOT EXISTS idx_promise_service_date ON "PromiseService"("date");
CREATE INDEX IF NOT EXISTS idx_baby_dedication_date ON "BabyDedication"("date");
CREATE INDEX IF NOT EXISTS idx_baptism_service_date ON "BaptismService"("date");
CREATE INDEX IF NOT EXISTS idx_marriage_service_date ON "MarriageService"("date");
CREATE INDEX IF NOT EXISTS idx_funeral_service_date ON "FuneralService"("date");
CREATE INDEX IF NOT EXISTS idx_special_meeting_date ON "SpecialMeeting"("date");
CREATE INDEX IF NOT EXISTS idx_vision_fasting_prayer_date ON "VisionFastingPrayer"("date");
CREATE INDEX IF NOT EXISTS idx_fasting_prayer_40_days_date ON "FastingPrayer40Days"("date");
CREATE INDEX IF NOT EXISTS idx_revival_prayer_meeting_date ON "RevivalPrayerMeeting"("date");
CREATE INDEX IF NOT EXISTS idx_event_preparation_date ON "EventPreparation"("date");
CREATE INDEX IF NOT EXISTS idx_morning_devotion_date ON "MorningDevotion"("date");
CREATE INDEX IF NOT EXISTS idx_cry_for_revival_date ON "CryForRevival"("date");
CREATE INDEX IF NOT EXISTS idx_rounds_prayer_date ON "RoundsPrayer"("date");
CREATE INDEX IF NOT EXISTS idx_ministers_prayer_date ON "MinistersPrayer"("date");
CREATE INDEX IF NOT EXISTS idx_blessing_prayer_date ON "BlessingPrayer"("date");
CREATE INDEX IF NOT EXISTS idx_watchman_prayer_date ON "WatchmanPrayer"("date");
CREATE INDEX IF NOT EXISTS idx_womens_prayer_date ON "WomensPrayer"("date");
CREATE INDEX IF NOT EXISTS idx_discipleship_prayer_date ON "DiscipleshipPrayer"("date");
CREATE INDEX IF NOT EXISTS idx_breaking_prayer_date ON "BreakingPrayer"("date");
CREATE INDEX IF NOT EXISTS idx_gospel_ministry_date ON "GospelMinistry"("date");
CREATE INDEX IF NOT EXISTS idx_bible_study_date ON "BibleStudy"("date");
CREATE INDEX IF NOT EXISTS idx_fasting_prayer_date ON "FastingPrayer"("date");
CREATE INDEX IF NOT EXISTS idx_healing_prayer_date ON "HealingPrayer"("date");
CREATE INDEX IF NOT EXISTS idx_preparation_prayer_date ON "PreparationPrayer"("date");
CREATE INDEX IF NOT EXISTS idx_care_cell_date ON "CareCell"("date");
CREATE INDEX IF NOT EXISTS idx_house_visiting_date ON "HouseVisiting"("date");
CREATE INDEX IF NOT EXISTS idx_hospital_visiting_date ON "HospitalVisiting"("date");
CREATE INDEX IF NOT EXISTS idx_attendance_record_date ON "AttendanceRecord"("date");
CREATE INDEX IF NOT EXISTS idx_main_minister_attendance_date ON "MainMinisterAttendance"("date");
CREATE INDEX IF NOT EXISTS idx_ministers_prayer_attendance_date ON "MinistersPrayerAttendance"("date");
CREATE INDEX IF NOT EXISTS idx_prayer_room_minister_attendance_date ON "PrayerRoomMinisterAttendance"("date");

-- Composite indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_member_church_created ON "Member"("churchId", "createdAt");
CREATE INDEX IF NOT EXISTS idx_family_church_created ON "Family"("churchId", "createdAt");
CREATE INDEX IF NOT EXISTS idx_offering_church_date ON "Offering"("churchId", "date");
CREATE INDEX IF NOT EXISTS idx_service_church_date ON "SundayMountService"("churchId", "date");
