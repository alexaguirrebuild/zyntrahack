const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const clinician = await prisma.user.upsert({
    where: { email: 'clinician@zyntra.com' },
    update: { role: 'CLINICIAN' },
    create: {
      email: 'clinician@zyntra.com',
      name: 'Dr. Martinez',
      role: 'CLINICIAN',
    },
  });
  console.log('Clinician user:', clinician.id, clinician.email, clinician.role);

  const patient = await prisma.user.upsert({
    where: { email: 'demo@zyntra.com' },
    update: { role: 'PATIENT' },
    create: {
      email: 'demo@zyntra.com',
      name: 'María García',
      role: 'PATIENT',
    },
  });
  console.log('Patient user:', patient.id, patient.email, patient.role);

  await prisma.$disconnect();
}

main().catch(console.error);
