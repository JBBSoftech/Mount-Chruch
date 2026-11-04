const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function createSystemAdmin() {
  try {
    // First create a church
    const church = await prisma.churches.findFirst();
    let churchId;
    
    if (!church) {
      console.log('Creating church...');
      const newChurch = await prisma.churches.create({
        data: {
          id: 'ch_001',
          name: 'Main Church',
          address: '123 Church Street',
          phone: '555-0123',
          email: 'main@church.com',
          updatedAt: new Date()
        }
      });
      churchId = newChurch.id;
      console.log('Church created:', newChurch);
    } else {
      churchId = church.id;
      console.log('Using existing church:', church);
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: 'systemadmin@churchmanagement.com' }
    });

    if (existingUser) {
      console.log('User already exists:', existingUser);
      return;
    }

    // Create system admin user
    const hashedPassword = await bcrypt.hash('SystemAdmin123!', 10);
    
    const user = await prisma.user.create({
      data: {
        id: 'sys_admin_' + Date.now(),
        name: 'System Admin',
        email: 'systemadmin@churchmanagement.com',
        password: hashedPassword,
        role: 'SYSTEM_ADMIN',
        churchId: churchId,
        updatedAt: new Date()
      }
    });

    console.log('System admin created:', {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      churchId: user.churchId
    });

  } catch (error) {
    console.error('Error creating system admin:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createSystemAdmin();
