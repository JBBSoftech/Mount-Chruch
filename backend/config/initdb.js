const { Pool } = require('pg');
require('dotenv').config();

// Parse DATABASE_URL or use individual environment variables
let poolConfig;

if (process.env.DATABASE_URL) {
    // Parse DATABASE_URL: postgresql://username:password@host:port/database
    const dbUrl = new URL(process.env.DATABASE_URL);
    poolConfig = {
        user: dbUrl.username,
        host: dbUrl.hostname,
        database: dbUrl.pathname.substring(1), // Remove leading slash
        password: dbUrl.password,
        port: dbUrl.port || 5432,
        ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
    };
} else {
    // Fallback to individual environment variables
    poolConfig = {
        user: process.env.DB_USER || 'postgres',
        host: process.env.DB_HOST || 'localhost',
        database: process.env.DB_NAME || 'mount_church_db',
        password: process.env.DB_PASSWORD || 'postgres',
        port: process.env.DB_PORT || 5432,
    };
}

const pool = new Pool(poolConfig);

// Complete SQL Schema
const schemaSQL = `
-- ============================================================
-- MOUNT CHURCH MANAGEMENT SYSTEM
-- Complete PostgreSQL Database Schema
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- 1. USERS & ROLES
-- ============================================================

CREATE TABLE IF NOT EXISTS roles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(50) NOT NULL UNIQUE, -- ORGANIZER, ADMIN, USER
    description TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role_id UUID REFERENCES roles(id),
    otp VARCHAR(10),
    otp_expires_at TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    last_login TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- 2. CHURCH SETTINGS
-- ============================================================

CREATE TABLE IF NOT EXISTS church_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    church_name VARCHAR(255) NOT NULL DEFAULT 'Mount Church',
    church_address TEXT,
    church_phone VARCHAR(20),
    church_email VARCHAR(255),
    church_logo VARCHAR(500),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- 3. FAMILIES
-- ============================================================

CREATE TABLE IF NOT EXISTS families (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    family_id_no VARCHAR(50) NOT NULL UNIQUE,    -- e.g. F001
    family_head_name VARCHAR(150) NOT NULL,
    member_type VARCHAR(20) DEFAULT 'Regular'    -- Regular / Special / Guest
        CHECK (member_type IN ('Regular','Special','Guest')),
    family_photo VARCHAR(500),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- 4. MEMBERS
-- ============================================================

CREATE TABLE IF NOT EXISTS members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    family_id UUID REFERENCES families(id) ON DELETE SET NULL,

    -- Identity
    title VARCHAR(10) CHECK (title IN ('Mr.','Mrs.','Ms.','Baby')),
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    relationship VARCHAR(100),          -- Relationship with family head
    gender VARCHAR(10) CHECK (gender IN ('Male','Female')),
    status VARCHAR(20) CHECK (status IN ('Married','Children','Youth','Baby')),
    member_type VARCHAR(20) DEFAULT 'Regular'
        CHECK (member_type IN ('Regular','Special','Guest')),
    photo VARCHAR(500),

    -- Important Dates
    date_of_birth DATE,
    age INTEGER,
    date_of_wedding DATE,
    wedding_years INTEGER,
    date_of_baptism DATE,
    baptism_years INTEGER,

    -- Contact
    contact_no VARCHAR(20),
    whatsapp_no VARCHAR(20),

    -- Address
    door_no VARCHAR(50),
    building_name VARCHAR(150),
    street VARCHAR(200),
    area VARCHAR(150),
    area_code VARCHAR(20),
    taluk VARCHAR(100),
    pincode VARCHAR(10),

    -- Qualification
    education_detail TEXT,
    std_degree VARCHAR(100),
    pass_year VARCHAR(10),
    occupation VARCHAR(20) CHECK (occupation IN ('Business','Work','Student','Homemaker','Other')),
    business_profession VARCHAR(200),
    job_title VARCHAR(200),
    company_name VARCHAR(200),
    office_address TEXT,
    work_status VARCHAR(30) CHECK (work_status IN ('Currently Working','Currently Not Working')),

    -- Tracking
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Auto-update age trigger
CREATE OR REPLACE FUNCTION update_member_timestamps()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER members_updated
BEFORE UPDATE ON members
FOR EACH ROW EXECUTE FUNCTION update_member_timestamps();

-- ============================================================
-- 5. VISITORS
-- ============================================================

CREATE TABLE IF NOT EXISTS visitors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(200) NOT NULL,
    contact_no VARCHAR(20),
    address TEXT,
    visited_date DATE DEFAULT CURRENT_DATE,
    visit_purpose TEXT,
    invited_by VARCHAR(200),
    follow_up_status VARCHAR(50) DEFAULT 'Pending'
        CHECK (follow_up_status IN ('Pending','Contacted','Joined','Not Interested')),
    notes TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- 6. ATTENDANCE (General)
-- ============================================================

CREATE TABLE IF NOT EXISTS attendance (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    member_id UUID REFERENCES members(id) ON DELETE CASCADE,
    service_type VARCHAR(100) NOT NULL,
    service_date DATE NOT NULL,
    is_present BOOLEAN DEFAULT TRUE,
    group_type VARCHAR(50) CHECK (group_type IN ('Men','Women','Youth','Children')),
    notes TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(member_id, service_type, service_date)
);

-- ============================================================
-- 7. CHURCH SERVICES — PRAYER SERVICES
-- ============================================================

-- 7a. Morning Devotion
CREATE TABLE IF NOT EXISTS svc_morning_devotion (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,
    song TEXT,
    worship TEXT,
    prayer TEXT,
    bible_reading TEXT,
    bible_portion TEXT,
    meditation TEXT,
    lead_by VARCHAR(200),
    total_male INTEGER DEFAULT 0,
    total_female INTEGER DEFAULT 0,
    total_children INTEGER DEFAULT 0,
    total INTEGER DEFAULT 0,
    non_member_count INTEGER DEFAULT 0,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 7b. A Cry for Revival
CREATE TABLE IF NOT EXISTS svc_cry_for_revival (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,
    song TEXT,
    worship TEXT,
    prayer TEXT,
    bible_meditation TEXT,
    lead_by VARCHAR(200),
    total_male INTEGER DEFAULT 0,
    total_female INTEGER DEFAULT 0,
    total_children INTEGER DEFAULT 0,
    total INTEGER DEFAULT 0,
    non_member_count INTEGER DEFAULT 0,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 7c. Rounds Prayer
CREATE TABLE IF NOT EXISTS svc_rounds_prayer (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,
    which_area VARCHAR(200),
    prayer TEXT,
    lead_by VARCHAR(200),
    total_male INTEGER DEFAULT 0,
    non_member_count INTEGER DEFAULT 0,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 7d. Ministers Prayer
CREATE TABLE IF NOT EXISTS svc_ministers_prayer (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,
    song TEXT,
    worship TEXT,
    prayer TEXT,
    bible_meditation TEXT,
    lead_by VARCHAR(200),
    non_member_count INTEGER DEFAULT 0,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Ministers Prayer Attendance (linked to members)
CREATE TABLE IF NOT EXISTS svc_ministers_prayer_attendance (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    prayer_id UUID REFERENCES svc_ministers_prayer(id) ON DELETE CASCADE,
    member_id UUID REFERENCES members(id),
    is_member BOOLEAN DEFAULT TRUE,
    minister_name VARCHAR(200),
    is_present BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- 7e. Blessing Prayer
CREATE TABLE IF NOT EXISTS svc_blessing_prayer (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,
    song TEXT,
    worship TEXT,
    prayer TEXT,
    message TEXT,
    message_heading TEXT,
    lead_by VARCHAR(200),
    total_male INTEGER DEFAULT 0,
    total_female INTEGER DEFAULT 0,
    total_children INTEGER DEFAULT 0,
    total INTEGER DEFAULT 0,
    non_member_count INTEGER DEFAULT 0,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 7f. Watchman Prayer
CREATE TABLE IF NOT EXISTS svc_watchman_prayer (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,
    song TEXT,
    worship TEXT,
    prayer TEXT,
    lead_by VARCHAR(200),
    total_male INTEGER DEFAULT 0,
    non_member_count INTEGER DEFAULT 0,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 7g. Women's Prayer
CREATE TABLE IF NOT EXISTS svc_womens_prayer (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,
    song TEXT,
    worship TEXT,
    bible_reading TEXT,
    prayer TEXT,
    message TEXT,
    message_heading TEXT,
    lead_by VARCHAR(200),
    total_female INTEGER DEFAULT 0,
    non_member_count INTEGER DEFAULT 0,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 7h. Discipleship Prayer
CREATE TABLE IF NOT EXISTS svc_discipleship_prayer (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,
    song TEXT,
    worship TEXT,
    prayer TEXT,
    bible_meditation TEXT,
    lead_by VARCHAR(200),
    total_male INTEGER DEFAULT 0,
    total_female INTEGER DEFAULT 0,
    total_children INTEGER DEFAULT 0,
    total INTEGER DEFAULT 0,
    non_member_count INTEGER DEFAULT 0,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 7i. Breaking Prayer
CREATE TABLE IF NOT EXISTS svc_breaking_prayer (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,
    song TEXT,
    worship TEXT,
    prayer TEXT,
    lead_by VARCHAR(200),
    total_male INTEGER DEFAULT 0,
    total_female INTEGER DEFAULT 0,
    total INTEGER DEFAULT 0,
    non_member_count INTEGER DEFAULT 0,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 7j. Gospel Ministry
CREATE TABLE IF NOT EXISTS svc_gospel_ministry (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,
    which_area VARCHAR(200),
    track_given TEXT,
    lead_by VARCHAR(200),
    total_male INTEGER DEFAULT 0,
    total_female INTEGER DEFAULT 0,
    total INTEGER DEFAULT 0,
    non_member_count INTEGER DEFAULT 0,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 7k. Bible Study
CREATE TABLE IF NOT EXISTS svc_bible_study (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,
    song TEXT,
    worship TEXT,
    prayer TEXT,
    message TEXT,
    message_heading TEXT,
    lead_by VARCHAR(200),
    total_male INTEGER DEFAULT 0,
    total_female INTEGER DEFAULT 0,
    total_children INTEGER DEFAULT 0,
    total INTEGER DEFAULT 0,
    non_member_count INTEGER DEFAULT 0,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 7l. Fasting Prayer
CREATE TABLE IF NOT EXISTS svc_fasting_prayer (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,
    song TEXT,
    worship TEXT,
    prayer TEXT,
    message TEXT,
    message_heading TEXT,
    lead_by VARCHAR(200),
    total_male INTEGER DEFAULT 0,
    total_female INTEGER DEFAULT 0,
    total_children INTEGER DEFAULT 0,
    total INTEGER DEFAULT 0,
    non_member_count INTEGER DEFAULT 0,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 7m. Healing Prayer
CREATE TABLE IF NOT EXISTS svc_healing_prayer (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,
    song TEXT,
    worship TEXT,
    prayer TEXT,
    message TEXT,
    message_heading TEXT,
    lead_by VARCHAR(200),
    total_male INTEGER DEFAULT 0,
    total_female INTEGER DEFAULT 0,
    total_children INTEGER DEFAULT 0,
    total INTEGER DEFAULT 0,
    non_member_count INTEGER DEFAULT 0,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 7n. Preparation Prayer
CREATE TABLE IF NOT EXISTS svc_preparation_prayer (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,
    song TEXT,
    worship TEXT,
    prayer TEXT,
    lead_by VARCHAR(200),
    total_male INTEGER DEFAULT 0,
    total_female INTEGER DEFAULT 0,
    total INTEGER DEFAULT 0,
    non_member_count INTEGER DEFAULT 0,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- 8. VISITING BELIEVERS
-- ============================================================

-- 8a. Care Cell / House Prayer
CREATE TABLE IF NOT EXISTS svc_care_cell (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,
    area VARCHAR(200),
    believer_name VARCHAR(200),
    song TEXT,
    worship TEXT,
    prayer TEXT,
    message TEXT,
    message_heading TEXT,
    lead_by VARCHAR(200),
    non_believers INTEGER DEFAULT 0,
    total_male INTEGER DEFAULT 0,
    total_female INTEGER DEFAULT 0,
    total_children INTEGER DEFAULT 0,
    total INTEGER DEFAULT 0,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 8b. House Visiting
CREATE TABLE IF NOT EXISTS svc_house_visiting (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    visit_date DATE NOT NULL,
    visit_time TIME,
    member_name VARCHAR(200),
    area VARCHAR(200),
    who_went TEXT,  -- comma-separated names or JSON
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW()
);

-- 8c. Hospital Visiting
CREATE TABLE IF NOT EXISTS svc_hospital_visiting (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    visit_date DATE NOT NULL,
    visit_time TIME,
    patient_name VARCHAR(200),
    hospital_name VARCHAR(200),
    who_went TEXT,
    problem TEXT,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- 9. SUNDAY SERVICES (Visitor / Main Services)
-- ============================================================

-- 9a. Sunday Service - Mount Service
CREATE TABLE IF NOT EXISTS svc_mount_service (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,
    service_number VARCHAR(10) CHECK (service_number IN ('1st','2nd')),
    song TEXT,
    worship TEXT,
    prayer TEXT,
    bible_reading TEXT,
    bible_portion TEXT,
    offering_song TEXT,
    has_communion BOOLEAN DEFAULT FALSE,
    message TEXT,
    message_heading TEXT,
    closing_prayer TEXT,
    lead_by VARCHAR(200),
    total_male INTEGER DEFAULT 0,
    total_female INTEGER DEFAULT 0,
    total_children INTEGER DEFAULT 0,
    total INTEGER DEFAULT 0,
    non_member_count INTEGER DEFAULT 0,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 9b. Kids Service
CREATE TABLE IF NOT EXISTS svc_kids_service (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,
    prayer TEXT,
    song TEXT,
    memory_verse TEXT,
    story TEXT,
    lead_by VARCHAR(200),
    total INTEGER DEFAULT 0,
    snacks TEXT,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 9c. Youth Boys Meeting
CREATE TABLE IF NOT EXISTS svc_youth_boys (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,
    prayer TEXT,
    song TEXT,
    sharing TEXT,
    lead_by VARCHAR(200),
    total INTEGER DEFAULT 0,
    non_member_count INTEGER DEFAULT 0,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 9d. Youth Girls Meeting
CREATE TABLE IF NOT EXISTS svc_youth_girls (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,
    prayer TEXT,
    song TEXT,
    sharing TEXT,
    lead_by VARCHAR(200),
    total INTEGER DEFAULT 0,
    non_member_count INTEGER DEFAULT 0,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- 10. VILLAGE MINISTRIES
-- ============================================================

-- 10a. Village Sunday School
CREATE TABLE IF NOT EXISTS svc_village_sunday_school (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,
    village VARCHAR(200) NOT NULL,
    lead_by VARCHAR(200),
    total INTEGER DEFAULT 0,
    snacks TEXT,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 10b. Village Prayer Cell
CREATE TABLE IF NOT EXISTS svc_village_prayer_cell (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,
    village VARCHAR(200) NOT NULL,
    song_and_worship TEXT,
    prayer TEXT,
    bible_portion TEXT,
    message TEXT,
    message_heading TEXT,
    lead_by VARCHAR(200),
    total INTEGER DEFAULT 0,
    non_member_count INTEGER DEFAULT 0,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 10c. Village Service
CREATE TABLE IF NOT EXISTS svc_village_service (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,
    village VARCHAR(200) NOT NULL,
    song_and_worship TEXT,
    prayer TEXT,
    bible_reading TEXT,
    bible_portion TEXT,
    offering TEXT,
    message TEXT,
    message_heading TEXT,
    lead_by VARCHAR(200),
    total INTEGER DEFAULT 0,
    non_member_count INTEGER DEFAULT 0,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- 11. PROMISE SERVICE
-- ============================================================

CREATE TABLE IF NOT EXISTS svc_promise_service (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,
    song TEXT,
    worship TEXT,
    prayer TEXT,
    message TEXT,
    message_heading TEXT,
    promise_word TEXT,
    offering TEXT,
    lead_by VARCHAR(200),
    total_male INTEGER DEFAULT 0,
    total_female INTEGER DEFAULT 0,
    total_children INTEGER DEFAULT 0,
    total INTEGER DEFAULT 0,
    non_member_count INTEGER DEFAULT 0,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- 12. BABY DEDICATION
-- ============================================================

CREATE TABLE IF NOT EXISTS svc_baby_dedication (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,
    is_member BOOLEAN DEFAULT TRUE,
    member_id UUID REFERENCES members(id) ON DELETE SET NULL,
    baby_name VARCHAR(200) NOT NULL,
    father_name VARCHAR(200),
    mother_name VARCHAR(200),
    date_of_birth DATE,
    phone VARCHAR(20),
    address TEXT,
    given_by VARCHAR(200),     -- Pastor name
    church_place VARCHAR(300), -- Auto-filled from church_settings
    witness VARCHAR(200),
    photo VARCHAR(500),
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- 13. BAPTISM SERVICE
-- ============================================================

CREATE TABLE IF NOT EXISTS svc_baptism (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,
    is_member BOOLEAN DEFAULT TRUE,
    member_id UUID REFERENCES members(id) ON DELETE SET NULL,
    name VARCHAR(200) NOT NULL,
    father_name VARCHAR(200),
    date_of_birth DATE,
    phone VARCHAR(20),
    address TEXT,
    given_by VARCHAR(200),
    church_place VARCHAR(300),
    witness VARCHAR(200),
    photo VARCHAR(500),
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- 14. MARRIAGE SERVICE
-- ============================================================

CREATE TABLE IF NOT EXISTS svc_marriage (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,

    -- Groom
    groom_is_member BOOLEAN DEFAULT TRUE,
    groom_member_id UUID REFERENCES members(id) ON DELETE SET NULL,
    groom_name VARCHAR(200) NOT NULL,
    groom_father_name VARCHAR(200),
    groom_address TEXT,
    groom_dob DATE,
    groom_education VARCHAR(200),
    groom_phone VARCHAR(20),
    groom_work VARCHAR(200),
    groom_witness_name VARCHAR(200),
    groom_witness_address TEXT,

    -- Bride
    bride_is_member BOOLEAN DEFAULT TRUE,
    bride_member_id UUID REFERENCES members(id) ON DELETE SET NULL,
    bride_name VARCHAR(200) NOT NULL,
    bride_father_name VARCHAR(200),
    bride_address TEXT,
    bride_dob DATE,
    bride_education VARCHAR(200),
    bride_phone VARCHAR(20),
    bride_work VARCHAR(200),
    bride_witness_name VARCHAR(200),
    bride_witness_address TEXT,

    -- Ceremony
    who_conducted VARCHAR(200),
    marriage_place VARCHAR(300),

    -- Documents (file paths)
    groom_bride_photo VARCHAR(500),
    groom_aadhar VARCHAR(500),
    bride_aadhar VARCHAR(500),
    groom_tc_xerox VARCHAR(500),
    bride_tc_xerox VARCHAR(500),
    groom_baptism_cert VARCHAR(500),
    bride_baptism_cert VARCHAR(500),
    groom_ration_card VARCHAR(500),
    bride_ration_card VARCHAR(500),
    groom_witness_aadhar VARCHAR(500),
    bride_witness_aadhar VARCHAR(500),
    other_files TEXT[],          -- array of file paths

    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- 15. SPECIAL MEETING
-- ============================================================

CREATE TABLE IF NOT EXISTS svc_special_meeting (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,
    song TEXT,
    worship TEXT,
    prayer TEXT,
    offering_song TEXT,
    message TEXT,
    message_verses TEXT,
    lead_by VARCHAR(200),
    total_male INTEGER DEFAULT 0,
    total_female INTEGER DEFAULT 0,
    total_children INTEGER DEFAULT 0,
    total INTEGER DEFAULT 0,
    non_member_count INTEGER DEFAULT 0,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- 16. VISION FASTING PRAYER
-- ============================================================

CREATE TABLE IF NOT EXISTS svc_vision_fasting (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,
    song TEXT,
    worship TEXT,
    prayer TEXT,
    prayer_lead_by TEXT,    -- supports multiple names
    message TEXT,
    message_heading TEXT,
    lead_by VARCHAR(200),
    total_male INTEGER DEFAULT 0,
    total_female INTEGER DEFAULT 0,
    total_children INTEGER DEFAULT 0,
    total INTEGER DEFAULT 0,
    non_member_count INTEGER DEFAULT 0,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- 17. REVIVAL PRAYER MEETING
-- ============================================================

CREATE TABLE IF NOT EXISTS svc_revival_prayer (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,
    song TEXT,
    worship TEXT,
    prayer TEXT,
    prayer_lead_by TEXT,
    message TEXT,
    message_heading TEXT,
    lead_by VARCHAR(200),
    total_male INTEGER DEFAULT 0,
    total_female INTEGER DEFAULT 0,
    total_children INTEGER DEFAULT 0,
    total INTEGER DEFAULT 0,
    non_member_count INTEGER DEFAULT 0,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- 18. 40 DAYS FASTING PRAYER
-- ============================================================

CREATE TABLE IF NOT EXISTS svc_fasting_40days (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,
    song TEXT,
    worship TEXT,
    prayer TEXT,
    prayer_lead_by TEXT,
    message TEXT,
    message_heading TEXT,
    lead_by VARCHAR(200),
    total_male INTEGER DEFAULT 0,
    total_female INTEGER DEFAULT 0,
    total_children INTEGER DEFAULT 0,
    total INTEGER DEFAULT 0,
    non_member_count INTEGER DEFAULT 0,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- 19. FUNERAL SERVICE
-- ============================================================

CREATE TABLE IF NOT EXISTS svc_funeral (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_date DATE NOT NULL,
    is_member BOOLEAN DEFAULT TRUE,
    member_id UUID REFERENCES members(id) ON DELETE SET NULL,
    deceased_name VARCHAR(200) NOT NULL,
    address TEXT,
    date_of_death DATE,
    song TEXT,
    worship TEXT,
    message TEXT,
    message_heading TEXT,
    lead_by VARCHAR(200),
    church_place VARCHAR(300),
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- 20. EVENT PREPARATION
-- ============================================================

CREATE TABLE IF NOT EXISTS event_preparation (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_date DATE NOT NULL,
    event_name VARCHAR(300) NOT NULL,
    assignee VARCHAR(200),
    action TEXT,
    status VARCHAR(30) DEFAULT 'Pending'
        CHECK (status IN ('Pending','In Progress','Completed','Cancelled')),
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- 21. MANAGEMENT — MAIN CHURCH MINISTERS
-- ============================================================

CREATE TABLE IF NOT EXISTS main_ministers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    is_member BOOLEAN DEFAULT TRUE,
    member_id UUID REFERENCES members(id) ON DELETE SET NULL,
    minister_name VARCHAR(200) NOT NULL,
    designation VARCHAR(200),
    phone VARCHAR(20),
    email VARCHAR(255),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS main_minister_attendance (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    minister_id UUID REFERENCES main_ministers(id) ON DELETE CASCADE,
    attendance_date DATE NOT NULL,
    is_present BOOLEAN DEFAULT TRUE,
    absent_reason TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(minister_id, attendance_date)
);

-- ============================================================
-- 22. MANAGEMENT — PRAYER ROOM MINISTERS
-- ============================================================

CREATE TABLE IF NOT EXISTS prayer_room_ministers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    is_member BOOLEAN DEFAULT TRUE,
    member_id UUID REFERENCES members(id) ON DELETE SET NULL,
    minister_name VARCHAR(200) NOT NULL,
    designation VARCHAR(200),
    phone VARCHAR(20),
    email VARCHAR(255),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS prayer_room_minister_attendance (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    minister_id UUID REFERENCES prayer_room_ministers(id) ON DELETE CASCADE,
    attendance_date DATE NOT NULL,
    is_present BOOLEAN DEFAULT TRUE,
    absent_reason TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(minister_id, attendance_date)
);

-- ============================================================
-- 23. MISSIONARIES
-- ============================================================

CREATE TABLE IF NOT EXISTS missionaries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    state VARCHAR(100),
    field VARCHAR(200),
    name VARCHAR(200) NOT NULL,
    father_name VARCHAR(200),
    gender VARCHAR(10) CHECK (gender IN ('Male','Female')),
    date_of_birth DATE,
    blood_group VARCHAR(10),
    marital_status VARCHAR(30) CHECK (marital_status IN ('Single','Married','Widowed','Divorced')),
    years_of_ministry INTEGER,
    address TEXT,
    city VARCHAR(100),
    pincode VARCHAR(10),
    phone VARCHAR(20),
    whatsapp VARCHAR(20),
    email VARCHAR(255),
    pan_no VARCHAR(20),
    aadhar_no VARCHAR(20),
    family_photo VARCHAR(500),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Missionary Spouse
CREATE TABLE IF NOT EXISTS missionary_spouses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    missionary_id UUID REFERENCES missionaries(id) ON DELETE CASCADE,
    spouse_name VARCHAR(200),
    date_of_birth DATE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Missionary Children
CREATE TABLE IF NOT EXISTS missionary_children (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    missionary_id UUID REFERENCES missionaries(id) ON DELETE CASCADE,
    child_name VARCHAR(200),
    date_of_birth DATE,
    study VARCHAR(200),
    sort_order INTEGER DEFAULT 1,
    created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- 24. MISSIONARY MONTHLY REPORTS
-- ============================================================

CREATE TABLE IF NOT EXISTS missionary_monthly_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    missionary_id UUID REFERENCES missionaries(id) ON DELETE CASCADE,
    report_month DATE NOT NULL,             -- store as first day of month
    sponsor_name VARCHAR(200),
    sponsor_is_member BOOLEAN DEFAULT TRUE,
    sponsor_member_id UUID REFERENCES members(id) ON DELETE SET NULL,
    given_amount DECIMAL(12,2),
    missionary_ac_no VARCHAR(50),
    ac_name VARCHAR(200),
    ifsc_code VARCHAR(20),
    transfer_amount DECIMAL(12,2),
    report_file VARCHAR(500),               -- uploaded monthly report PDF
    report_received BOOLEAN DEFAULT FALSE,
    received_date TIMESTAMP,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(missionary_id, report_month)
);

-- ============================================================
-- 25. INDEXES FOR PERFORMANCE
-- ============================================================

-- Users & Roles
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role_id ON users(role_id);
CREATE INDEX IF NOT EXISTS idx_users_is_active ON users(is_active);

-- Members & Families
CREATE INDEX IF NOT EXISTS idx_members_family_id ON members(family_id);
CREATE INDEX IF NOT EXISTS idx_members_is_active ON members(is_active);
CREATE INDEX IF NOT EXISTS idx_families_family_id_no ON families(family_id_no);

-- Services - Date indexes for common queries
CREATE INDEX IF NOT EXISTS idx_svc_morning_devotion_date ON svc_morning_devotion(service_date);
CREATE INDEX IF NOT EXISTS idx_svc_cry_for_revival_date ON svc_cry_for_revival(service_date);
CREATE INDEX IF NOT EXISTS idx_svc_mount_service_date ON svc_mount_service(service_date);
CREATE INDEX IF NOT EXISTS idx_svc_baby_dedication_date ON svc_baby_dedication(service_date);
CREATE INDEX IF NOT EXISTS idx_svc_baptism_date ON svc_baptism(service_date);
CREATE INDEX IF NOT EXISTS idx_svc_marriage_date ON svc_marriage(service_date);
CREATE INDEX IF NOT EXISTS idx_svc_funeral_date ON svc_funeral(service_date);

-- Attendance
CREATE INDEX IF NOT EXISTS idx_attendance_member_date ON attendance(member_id, service_date);
CREATE INDEX IF NOT EXISTS idx_attendance_service_date ON attendance(service_date);

-- Missionaries
CREATE INDEX IF NOT EXISTS idx_missionaries_is_active ON missionaries(is_active);
CREATE INDEX IF NOT EXISTS idx_missionary_reports_missionary_month ON missionary_monthly_reports(missionary_id, report_month);

-- Event Preparation
CREATE INDEX IF NOT EXISTS idx_event_preparation_date ON event_preparation(event_date);
CREATE INDEX IF NOT EXISTS idx_event_preparation_status ON event_preparation(status);
`;

// Initial data insertion
const initialDataSQL = `
-- Insert default roles
INSERT INTO roles (name, description) VALUES 
('ADMIN', 'System Administrator with full access'),
('ORGANIZER', 'Church organizer with management access'),
('USER', 'Regular user with limited access')
ON CONFLICT (name) DO NOTHING;

-- Insert default church settings
INSERT INTO church_settings (church_name, church_address, church_phone, church_email) VALUES 
('Mount Church', 'Default Church Address', '0000000000', 'info@mountchurch.com')
ON CONFLICT DO NOTHING;

-- Insert default admin user (password: admin123)
INSERT INTO users (name, email, password_hash, role_id, is_active) VALUES 
('Administrator', 'admin@mountchurch.com', '$2b$10$rOzJqQjQjQjQjQjQjQjQjOzJqQjQjQjQjQjQjQjQjQjQjQjQjQjQjQjQjQ', 
 (SELECT id FROM roles WHERE name = 'ADMIN' LIMIT 1), true)
ON CONFLICT (email) DO NOTHING;
`;

async function initializeDatabase() {
    const client = await pool.connect();
    
    try {
        console.log('Starting database initialization...');
        
        // Start transaction
        await client.query('BEGIN');
        
        // Execute schema creation
        console.log('Creating database schema...');
        await client.query(schemaSQL);
        console.log('✓ Database schema created successfully');
        
        // Insert initial data
        console.log('Inserting initial data...');
        await client.query(initialDataSQL);
        console.log('✓ Initial data inserted successfully');
        
        // Commit transaction
        await client.query('COMMIT');
        console.log('✓ Database initialization completed successfully!');
        
    } catch (error) {
        // Rollback on error
        await client.query('ROLLBACK');
        console.error('❌ Database initialization failed:', error);
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

// Run initialization if this file is executed directly
if (require.main === module) {
    initializeDatabase()
        .then(() => {
            console.log('🎉 Database setup complete!');
            process.exit(0);
        })
        .catch((error) => {
            console.error('💥 Setup failed:', error);
            process.exit(1);
        });
}

module.exports = { initializeDatabase, pool };
