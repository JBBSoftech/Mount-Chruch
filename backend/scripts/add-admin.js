const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function addSystemAdmin() {
  try {
    // Hash the password
    const hashedPassword = await bcrypt.hash('admin123', 10);
    
    // Create the system admin
    const admin = await prisma.user.create({
      data: {
        name: 'System Administrator',
        email: 'system@admin.com',
        password: hashedPassword,
        role: 'SYSTEM_ADMIN',
        // churchId is null for system admin (can access all churches)
      }
    });
    
    console.log('System admin created successfully:');
    console.log('Email: system@admin.com');
    console.log('Password: admin123');
    console.log('Role: SYSTEM_ADMIN');
    console.log('User ID:', admin.id);
    
  } catch (error) {
    if (error.code === 'P2002') {
      console.log('User with this email already exists');
    } else {
      console.error('Error creating admin:', error);
    }
  } finally {
    await prisma.$disconnect();
  }
}

addSystemAdmin();
