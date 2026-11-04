const { PrismaClient } = require('@prisma/client');
const { Pool } = require('pg');
const { execSync } = require('child_process');
require('dotenv').config();

// Parse DATABASE_URL from .env
const dbUrl = new URL(process.env.DATABASE_URL);
const dbName = dbUrl.pathname.substring(1);

async function createDatabaseIfNotExists() {
  console.log('Database existence check initiated');
  
  // Connect to PostgreSQL default database (postgres) to create our database
  const pool = new Pool({
    user: dbUrl.username,
    host: dbUrl.hostname,
    database: 'postgres', // Connect to default database
    password: dbUrl.password,
    port: dbUrl.port || 5432,
  });

  try {
    const client = await pool.connect();
    
    // Check if database exists
    const result = await client.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [dbName]
    );
    
    if (result.rows.length === 0) {
      console.log(`Database '${dbName}' not found, initiating creation`);
      await client.query(`CREATE DATABASE "${dbName}"`);
      console.log(`Database '${dbName}' created successfully`);
    } else {
      console.log(`Database '${dbName}' exists, skipping creation`);
    }
    
    client.release();
  } catch (error) {
    console.error('Database creation failed:', error.message);
    throw error;
  } finally {
    await pool.end();
  }
}

async function initializeDatabase() {
  try {
    console.log('Database initialization started');

    // Do not attempt CREATE DATABASE on startup.
    // This is frequently blocked in remote/managed Postgres and is unnecessary for normal app runtime.

    const shouldRunPrismaOnStart = String(process.env.RUN_PRISMA_ON_START || '').toLowerCase() === 'true';
    if (shouldRunPrismaOnStart) {
      // Apply database schema (best-effort)
      console.log('Applying database schema');
      try {
        execSync('npx prisma db push', { stdio: 'inherit' });
        console.log('Database schema applied successfully');
      } catch (pushError) {
        console.warn('Schema application failed, server will continue');
        console.warn(`Error details: ${pushError?.message ?? pushError}`);
      }

      // Generate Prisma client (optional - continue if it fails)
      console.log('Generating Prisma client');
      try {
        execSync('npx prisma generate', { stdio: 'inherit' });
        console.log('Prisma client generated successfully');
      } catch (generateError) {
        console.warn('Prisma client generation failed, using existing client');
        console.warn('Run "npx prisma generate" manually if needed');
        console.warn(`Error details: ${generateError?.message ?? generateError}`);
      }
    } else {
      console.log('Prisma operations skipped, set RUN_PRISMA_ON_START=true to enable');
    }

    // Test connection to our database (without initializing Prisma engine)
    try {
      const testPool = new Pool({
        connectionString: process.env.DATABASE_URL,
      });
      const client = await testPool.connect();
      await client.query('SELECT 1');
      client.release();
      await testPool.end();
      console.log('Database connection verified');
    } catch (connError) {
      console.warn('Database connection test failed:', connError.message);
      console.warn('Server will start, queries may fail if DB is unreachable');
    }
    console.log('Database initialization completed');

  } catch (error) {
    console.error('Database initialization failed:', error.message);
    console.error('\nTroubleshooting:');
    console.error(`1. Verify PostgreSQL is reachable on ${dbUrl.hostname}:${dbUrl.port || 5432}`);
    console.error('2. Check .env database credentials');
    console.error('3. Ensure PostgreSQL user has CREATE DATABASE permissions');
    // Do not hard-exit here; let the server decide how to handle startup failure.
    throw error;
  }
}

module.exports = { initializeDatabase };
