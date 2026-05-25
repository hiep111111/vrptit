import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const DEMO_PASSWORD = 'Demo1234!';
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  async function upsertDemoUser(email, fullName, role) {
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      console.log(`Updating ${email}...`);
      return prisma.user.update({ where: { id: existingUser.id }, data: { passwordHash } });
    }

    console.log(`Creating ${email}...`);
    return prisma.user.create({
      data: {
        email,
        fullName,
        role,
        passwordHash,
      },
    });
  }

  await upsertDemoUser('admin@demo.com', 'Admin Demo', 'admin');
  await upsertDemoUser('seller@demo.com', 'Nội Thất Xanh', 'seller');
  await upsertDemoUser('customer@demo.com', 'Khách Demo', 'customer');
  
  // also reset admin@furniture.vn just in case
  await upsertDemoUser('admin@furniture.vn', 'Admin', 'admin');

  console.log('Done creating/updating users!');
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
