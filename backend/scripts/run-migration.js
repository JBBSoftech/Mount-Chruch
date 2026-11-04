const prisma = require('../src/config/db');

async function runMigration() {
  try {
    console.log('Running migration: Fix marriage ration card field length...');
    
    await prisma.$executeRaw`
      ALTER TABLE "MarriageService" 
      ALTER COLUMN "groomRationCard" TYPE TEXT,
      ALTER COLUMN "brideRationCard" TYPE TEXT
    `;
    
    console.log('Migration completed successfully!');
    console.log('groomRationCard and brideRationCard fields are now TEXT type.');
  } catch (error) {
    console.error('Migration failed:', error.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runMigration();
