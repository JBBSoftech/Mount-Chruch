const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const prisma = new PrismaClient();

async function main() {
  // System Admin user
  const systemAdmin = await prisma.user.upsert({
    where: { email: "systemadmin@churchmanagement.com" },
    update: {},
    create: {
      id: "system-admin",
      name: "System Administrator",
      email: "systemadmin@churchmanagement.com",
      password: await bcrypt.hash("SystemAdmin123!", 10),
      role: "SYSTEM_ADMIN",
      updatedAt: new Date(),
    },
  });

  // Admin user
  const admin = await prisma.user.upsert({
    where: { email: "admin@church.com" },
    update: {},
    create: {
      id: "admin-user",
      name: "Admin User",
      email: "admin@church.com",
      password: await bcrypt.hash("admin123", 10),
      role: "ADMIN",
      updatedAt: new Date(),
    },
  });

  // Create a sample church
  const church = await prisma.churches.upsert({
    where: { id: "ch_001" },
    update: {},
    create: {
      id: "ch_001",
      name: "Sample Church",
      description: "A sample church for testing",
      address: "123 Church Street",
      phone: "1234567890",
      email: "info@church.com",
      website: "https://samplechurch.com",
      updatedAt: new Date(),
    },
  });

  // Sample families
  const family1 = await prisma.family.upsert({
    where: { familyIdNo: "F001" },
    update: {},
    create: { 
      id: "family-F001",
      familyIdNo: "F001", 
      headName: "David Samuel",
      churchId: church.id,
      updatedAt: new Date(),
    },
  });

  const family2 = await prisma.family.upsert({
    where: { familyIdNo: "F002" },
    update: {},
    create: { 
      id: "family-F002",
      familyIdNo: "F002", 
      headName: "Paul John",
      churchId: church.id,
      updatedAt: new Date(),
    },
  });

  // Sample members
  await prisma.member.upsert({
    where: { id: "seed-m1" },
    update: {},
    create: {
      id: "seed-m1",
      memberId: "M001",
      familyId: family1.id,
      churchId: church.id,
      memberType: "REGULAR",
      firstName: "David",
      lastName: "Samuel",
      relationship: "Head",
      gender: "MALE",
      status: "MARRIED",
      dob: new Date("1975-03-12"),
      dateOfWedding: new Date("2000-06-15"),
      dateOfBaptism: new Date("1995-08-20"),
      contactNo: "9876543210",
      whatsappNo: "9876543210",
      street: "Church Road",
      area: "Anna Nagar",
      pincode: "641001",
      stdDegree: "B.E.",
      occupation: "WORK",
      jobTitle: "Engineer",
      updatedAt: new Date(),
    },
  });

  await prisma.member.upsert({
    where: { id: "seed-m2" },
    update: {},
    create: {
      id: "seed-m2",
      memberId: "M002",
      familyId: family1.id,
      churchId: church.id,
      memberType: "REGULAR",
      firstName: "Mary",
      lastName: "Samuel",
      relationship: "Spouse",
      gender: "FEMALE",
      status: "MARRIED",
      dob: new Date("1978-07-22"),
      contactNo: "9876543211",
      street: "Church Road",
      area: "Anna Nagar",
      pincode: "641001",
      updatedAt: new Date(),
    },
  });

  try {
    const tamilNaduPostalCodes = require('../../frontend/data/tamilnadu-cities.json');
    if (Array.isArray(tamilNaduPostalCodes)) {
      for (const item of tamilNaduPostalCodes) {
        const city = String(item.city || '').trim();
        const pincode = String(item.pincode || '').trim();
        if (!city || !pincode) continue;

        await prisma.location.upsert({
          where: { city_pincode: { city, pincode } },
          update: {},
          create: {
            city,
            district: item.district ? String(item.district).trim() : null,
            state: item.state ? String(item.state).trim() : 'Tamil Nadu',
            pincode,
          },
        });
      }
    }
  } catch (err) {
    console.warn('Location seed data skipped:', err?.message || err);
  }

  console.log("Seed complete. System Admin: systemadmin@churchmanagement.com / SystemAdmin123!");
  console.log("Seed complete. Admin: admin@church.com / admin123");
}

main().catch(console.error).finally(() => prisma.$disconnect());