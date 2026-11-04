const { Pool } = require('pg');
const fs = require('fs');
require('dotenv').config();

// Parse DATABASE_URL or use individual environment variables
let poolConfig;

if (process.env.DATABASE_URL) {
    const dbUrl = new URL(process.env.DATABASE_URL);
    poolConfig = {
        user: dbUrl.username,
        host: dbUrl.hostname,
        database: dbUrl.pathname.substring(1),
        password: dbUrl.password,
        port: dbUrl.port || 5432,
        ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
    };
} else {
    poolConfig = {
        user: process.env.DB_USER || 'postgres',
        host: process.env.DB_HOST || 'localhost',
        database: process.env.DB_NAME || 'mount_church_db',
        password: process.env.DB_PASSWORD || 'postgres',
        port: process.env.DB_PORT || 5432,
    };
}

const pool = new Pool(poolConfig);

async function applyMigration() {
    const client = await pool.connect();
    
    try {
        console.log('🔍 Applying migration: add_attendance_fields_to_prayer_services.sql\n');
        
        // Read the migration file
        const migrationSQL = fs.readFileSync('./migrations/add_attendance_fields_to_prayer_services.sql', 'utf8');
        
        // Execute the migration
        await client.query(migrationSQL);
        
        console.log('✅ Migration applied successfully!');
        console.log('✅ Added attendance fields to RoundsPrayer and MinistersPrayer tables');
        
    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

applyMigration();
