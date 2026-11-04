const { Pool } = require('pg');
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

async function verifyTables() {
    const client = await pool.connect();
    
    try {
        console.log('🔍 Verifying database tables...\n');
        
        // Get all tables
        const result = await client.query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public' 
            ORDER BY table_name
        `);
        
        console.log(`✅ Found ${result.rows.length} tables:`);
        console.log('─'.repeat(50));
        
        result.rows.forEach((row, index) => {
            console.log(`${(index + 1).toString().padStart(2)}. ${row.table_name}`);
        });
        
        console.log('─'.repeat(50));
        
        // Check specific important tables
        const importantTables = ['users', 'roles', 'members', 'families', 'church_settings'];
        const existingTables = result.rows.map(row => row.table_name);
        
        console.log('\n🎯 Important tables check:');
        importantTables.forEach(table => {
            if (existingTables.includes(table)) {
                console.log(`✅ ${table}`);
            } else {
                console.log(`❌ ${table} - MISSING`);
            }
        });
        
        // Check initial data
        console.log('\n📊 Initial data check:');
        
        const rolesCount = await client.query('SELECT COUNT(*) as count FROM roles');
        console.log(`✅ Roles: ${rolesCount.rows[0].count} records`);
        
        const usersCount = await client.query('SELECT COUNT(*) as count FROM users');
        console.log(`✅ Users: ${usersCount.rows[0].count} records`);
        
        const settingsCount = await client.query('SELECT COUNT(*) as count FROM church_settings');
        console.log(`✅ Church Settings: ${settingsCount.rows[0].count} records`);
        
        console.log('\n🎉 Database verification completed successfully!');
        
    } catch (error) {
        console.error('❌ Verification failed:', error.message);
    } finally {
        client.release();
        await pool.end();
    }
}

verifyTables();
