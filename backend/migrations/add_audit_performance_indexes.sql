-- Add performance indexes for audit log queries
-- These indexes will significantly improve the performance of the audit endpoint

-- Index for service models (churchId + createdAt + updatedAt)
CREATE INDEX IF NOT EXISTS idx_sunday_mount_service_audit ON "SundayMountService"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_kids_service_audit ON "KidsService"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_youth_meeting_audit ON "YouthMeeting"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_village_sunday_school_audit ON "VillageSundaySchool"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_prayer_cell_audit ON "VillagePrayerCell"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_service_audit ON "Service"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_promise_service_audit ON "PromiseService"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_baby_dedication_audit ON "BabyDedication"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_baptism_service_audit ON "BaptismService"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_marriage_service_audit ON "MarriageService"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_funeral_service_audit ON "FuneralService"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_special_meeting_audit ON "SpecialMeeting"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_vision_fasting_prayer_audit ON "VisionFastingPrayer"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_fasting_prayer_40_days_audit ON "FastingPrayer40Days"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_revival_prayer_meeting_audit ON "RevivalPrayerMeeting"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_event_preparation_audit ON "EventPreparation"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_morning_devotion_audit ON "MorningDevotion"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_cry_for_revival_audit ON "CryForRevival"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_rounds_prayer_audit ON "RoundsPrayer"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_ministers_prayer_audit ON "MinistersPrayer"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_blessing_prayer_audit ON "BlessingPrayer"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_watchman_prayer_audit ON "WatchmanPrayer"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_womens_prayer_audit ON "WomensPrayer"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_discipleship_prayer_audit ON "DiscipleshipPrayer"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_breaking_prayer_audit ON "BreakingPrayer"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_gospel_ministry_audit ON "GospelMinistry"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_bible_study_audit ON "BibleStudy"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_fasting_prayer_audit ON "FastingPrayer"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_healing_prayer_audit ON "HealingPrayer"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_preparation_prayer_audit ON "PreparationPrayer"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_care_cell_audit ON "CareCell"("churchId", "createdAt", "updatedAt");

-- Index for models without updatedAt (churchId + createdAt)
CREATE INDEX IF NOT EXISTS idx_house_visiting_audit ON "HouseVisiting"("churchId", "createdAt");
CREATE INDEX IF NOT EXISTS idx_hospital_visiting_audit ON "HospitalVisiting"("churchId", "createdAt");
CREATE INDEX IF NOT EXISTS idx_attendance_record_audit ON "AttendanceRecord"("churchId", "createdAt");
CREATE INDEX IF NOT EXISTS idx_main_minister_attendance_audit ON "MainMinisterAttendance"("churchId", "createdAt");

-- Index for attendance models without churchId
CREATE INDEX IF NOT EXISTS idx_ministers_prayer_attendance_audit ON "MinistersPrayerAttendance"("createdAt");
CREATE INDEX IF NOT EXISTS idx_prayer_room_minister_attendance_audit ON "PrayerRoomMinisterAttendance"("createdAt");

-- Index for offering and member/family models
CREATE INDEX IF NOT EXISTS idx_offering_audit ON "Offering"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_member_audit ON "Member"("churchId", "createdAt", "updatedAt");
CREATE INDEX IF NOT EXISTS idx_family_audit ON "Family"("churchId", "createdAt", "updatedAt");

-- Index for updatedById lookups (for admin assignment)
CREATE INDEX IF NOT EXISTS idx_sunday_mount_service_updated_by ON "SundayMountService"("updatedById");
CREATE INDEX IF NOT EXISTS idx_kids_service_updated_by ON "KidsService"("updatedById");
CREATE INDEX IF NOT EXISTS idx_youth_meeting_updated_by ON "YouthMeeting"("updatedById");
CREATE INDEX IF NOT EXISTS idx_village_sunday_school_updated_by ON "VillageSundaySchool"("updatedById");
CREATE INDEX IF NOT EXISTS idx_prayer_cell_updated_by ON "VillagePrayerCell"("updatedById");
CREATE INDEX IF NOT EXISTS idx_service_updated_by ON "Service"("updatedById");
CREATE INDEX IF NOT EXISTS idx_promise_service_updated_by ON "PromiseService"("updatedById");
CREATE INDEX IF NOT EXISTS idx_baby_dedication_updated_by ON "BabyDedication"("updatedById");
CREATE INDEX IF NOT EXISTS idx_baptism_service_updated_by ON "BaptismService"("updatedById");
CREATE INDEX IF NOT EXISTS idx_marriage_service_updated_by ON "MarriageService"("updatedById");
CREATE INDEX IF NOT EXISTS idx_funeral_service_updated_by ON "FuneralService"("updatedById");
CREATE INDEX IF NOT EXISTS idx_special_meeting_updated_by ON "SpecialMeeting"("updatedById");
CREATE INDEX IF NOT EXISTS idx_vision_fasting_prayer_updated_by ON "VisionFastingPrayer"("updatedById");
CREATE INDEX IF NOT EXISTS idx_fasting_prayer_40_days_updated_by ON "FastingPrayer40Days"("updatedById");
CREATE INDEX IF NOT EXISTS idx_revival_prayer_meeting_updated_by ON "RevivalPrayerMeeting"("updatedById");
CREATE INDEX IF NOT EXISTS idx_event_preparation_updated_by ON "EventPreparation"("updatedById");
CREATE INDEX IF NOT EXISTS idx_morning_devotion_updated_by ON "MorningDevotion"("updatedById");
CREATE INDEX IF NOT EXISTS idx_cry_for_revival_updated_by ON "CryForRevival"("updatedById");
CREATE INDEX IF NOT EXISTS idx_rounds_prayer_updated_by ON "RoundsPrayer"("updatedById");
CREATE INDEX IF NOT EXISTS idx_ministers_prayer_updated_by ON "MinistersPrayer"("updatedById");
CREATE INDEX IF NOT EXISTS idx_blessing_prayer_updated_by ON "BlessingPrayer"("updatedById");
CREATE INDEX IF NOT EXISTS idx_watchman_prayer_updated_by ON "WatchmanPrayer"("updatedById");
CREATE INDEX IF NOT EXISTS idx_womens_prayer_updated_by ON "WomensPrayer"("updatedById");
CREATE INDEX IF NOT EXISTS idx_discipleship_prayer_updated_by ON "DiscipleshipPrayer"("updatedById");
CREATE INDEX IF NOT EXISTS idx_breaking_prayer_updated_by ON "BreakingPrayer"("updatedById");
CREATE INDEX IF NOT EXISTS idx_gospel_ministry_updated_by ON "GospelMinistry"("updatedById");
CREATE INDEX IF NOT EXISTS idx_bible_study_updated_by ON "BibleStudy"("updatedById");
CREATE INDEX IF NOT EXISTS idx_fasting_prayer_updated_by ON "FastingPrayer"("updatedById");
CREATE INDEX IF NOT EXISTS idx_healing_prayer_updated_by ON "HealingPrayer"("updatedById");
CREATE INDEX IF NOT EXISTS idx_preparation_prayer_updated_by ON "PreparationPrayer"("updatedById");
CREATE INDEX IF NOT EXISTS idx_care_cell_updated_by ON "CareCell"("updatedById");
CREATE INDEX IF NOT EXISTS idx_house_visiting_updated_by ON "HouseVisiting"("updatedById");
CREATE INDEX IF NOT EXISTS idx_hospital_visiting_updated_by ON "HospitalVisiting"("updatedById");
CREATE INDEX IF NOT EXISTS idx_attendance_record_updated_by ON "AttendanceRecord"("updatedById");
CREATE INDEX IF NOT EXISTS idx_main_minister_attendance_updated_by ON "MainMinisterAttendance"("updatedById");
CREATE INDEX IF NOT EXISTS idx_ministers_prayer_attendance_updated_by ON "MinistersPrayerAttendance"("updatedById");
CREATE INDEX IF NOT EXISTS idx_prayer_room_minister_attendance_updated_by ON "PrayerRoomMinisterAttendance"("updatedById");
CREATE INDEX IF NOT EXISTS idx_offering_updated_by ON "Offering"("updatedById");
CREATE INDEX IF NOT EXISTS idx_member_updated_by ON "Member"("updatedById");
CREATE INDEX IF NOT EXISTS idx_family_updated_by ON "Family"("updatedById");
