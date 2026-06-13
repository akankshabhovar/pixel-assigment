const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database via Prisma...');

  // 1. Clean up tables
  await prisma.notification.deleteMany({});
  await prisma.timelineEvent.deleteMany({});
  await prisma.issue.deleteMany({});
  await prisma.website.deleteMany({});
  await prisma.user.deleteMany({});

  console.log('Cleaned up existing records.');

  // 2. Seed Users
  const clientUser = await prisma.user.create({
    data: {
      id: 'usr_client_1',
      email: 'client@demo.com',
      name: 'Alice Carter',
      role: 'CLIENT',
    }
  });

  const managerUser = await prisma.user.create({
    data: {
      id: 'usr_manager_1',
      email: 'manager@demo.com',
      name: 'Bob Miller',
      role: 'MANAGER',
    }
  });

  console.log('Seeded Users: Alice (Client), Bob (Manager)');

  // 3. Seed Websites
  const webAcme = await prisma.website.create({
    data: {
      id: 'web_acme',
      name: 'Acme Corp Portal',
      url: 'https://acme-portal.com',
      status: 'ONLINE',
      lastChecked: new Date(Date.now() - 5 * 60000),
      clientId: 'usr_client_1',
    }
  });

  const webBlog = await prisma.website.create({
    data: {
      id: 'web_blog',
      name: 'Client Blog',
      url: 'https://aliceblog.io',
      status: 'DEGRADED',
      lastChecked: new Date(Date.now() - 12 * 60000),
      clientId: 'usr_client_1',
    }
  });

  const webShop = await prisma.website.create({
    data: {
      id: 'web_shop',
      name: 'E-Commerce Store',
      url: 'https://cartshop.com',
      status: 'DOWN',
      lastChecked: new Date(Date.now() - 2 * 60000),
      clientId: 'usr_client_1',
    }
  });

  console.log('Seeded Websites assigned to Alice');

  // 4. Seed Issues
  const issCheckout = await prisma.issue.create({
    data: {
      id: 'iss_checkout_bug',
      title: 'Payment Gateway Connection Timeout',
      description: 'Getting a connection timeout whenever a customer attempts to pay using credit cards. The checkout page spinner keeps rotating and eventually displays a 504 error.',
      category: 'BUG',
      severity: 'CRITICAL',
      status: 'OPEN',
      createdAt: new Date(Date.now() - 2 * 3600000),
      updatedAt: new Date(Date.now() - 2 * 3600000),
      websiteId: 'web_shop',
      clientId: 'usr_client_1',
    }
  });

  const issSpeed = await prisma.issue.create({
    data: {
      id: 'iss_speed_degrad',
      title: 'Homepage load speed has degraded significantly',
      description: 'The homepage takes over 8 seconds to load images. Seems like there is no caching or image compression implemented on the main banner assets.',
      category: 'FEEDBACK',
      severity: 'MEDIUM',
      status: 'IN_PROGRESS',
      createdAt: new Date(Date.now() - 24 * 3600000),
      updatedAt: new Date(Date.now() - 4 * 3600000),
      websiteId: 'web_blog',
      clientId: 'usr_client_1',
    }
  });

  const issTypo = await prisma.issue.create({
    data: {
      id: 'iss_text_improve',
      title: 'Typo in footer copyright notice',
      description: 'The footer says Copyright 2024 instead of 2026. Needs a simple update.',
      category: 'IMPROVEMENT',
      severity: 'LOW',
      status: 'RESOLVED',
      createdAt: new Date(Date.now() - 72 * 3600000),
      updatedAt: new Date(Date.now() - 48 * 3600000),
      websiteId: 'web_acme',
      clientId: 'usr_client_1',
    }
  });

  console.log('Seeded initial Issues');

  // 5. Seed Timeline Events
  await prisma.timelineEvent.createMany({
    data: [
      {
        id: 'evt_checkout_1',
        issueId: 'iss_checkout_bug',
        type: 'CREATED',
        message: 'Alice Carter reported: Payment Gateway Connection Timeout',
        actorName: 'Alice Carter',
        actorRole: 'CLIENT',
        createdAt: new Date(Date.now() - 2 * 3600000),
      },
      {
        id: 'evt_speed_1',
        issueId: 'iss_speed_degrad',
        type: 'CREATED',
        message: 'Alice Carter reported: Homepage load speed has degraded significantly',
        actorName: 'Alice Carter',
        actorRole: 'CLIENT',
        createdAt: new Date(Date.now() - 24 * 3600000),
      },
      {
        id: 'evt_speed_2',
        issueId: 'iss_speed_degrad',
        type: 'STATUS_CHANGE',
        message: 'Bob Miller updated status from OPEN to IN_PROGRESS',
        actorName: 'Bob Miller',
        actorRole: 'MANAGER',
        createdAt: new Date(Date.now() - 10 * 3600000),
      },
      {
        id: 'evt_speed_3',
        issueId: 'iss_speed_degrad',
        type: 'COMMENT',
        message: 'Bob Miller commented: We are looking into this, Alice. We are planning to enable Cloudflare CDN caching and run image optimizations on the asset folder.',
        actorName: 'Bob Miller',
        actorRole: 'MANAGER',
        createdAt: new Date(Date.now() - 9 * 3600000),
      },
      {
        id: 'evt_typo_1',
        issueId: 'iss_text_improve',
        type: 'CREATED',
        message: 'Alice Carter reported: Typo in footer copyright notice',
        actorName: 'Alice Carter',
        actorRole: 'CLIENT',
        createdAt: new Date(Date.now() - 72 * 3600000),
      },
      {
        id: 'evt_typo_2',
        issueId: 'iss_text_improve',
        type: 'STATUS_CHANGE',
        message: 'Bob Miller updated status from OPEN to IN_PROGRESS',
        actorName: 'Bob Miller',
        actorRole: 'MANAGER',
        createdAt: new Date(Date.now() - 60 * 3600000),
      },
      {
        id: 'evt_typo_3',
        issueId: 'iss_text_improve',
        type: 'COMMENT',
        message: 'Bob Miller commented: Fixed in commit #aef283a. Deploying now.',
        actorName: 'Bob Miller',
        actorRole: 'MANAGER',
        createdAt: new Date(Date.now() - 49 * 3600000),
      },
      {
        id: 'evt_typo_4',
        issueId: 'iss_text_improve',
        type: 'STATUS_CHANGE',
        message: 'Bob Miller updated status from IN_PROGRESS to RESOLVED',
        actorName: 'Bob Miller',
        actorRole: 'MANAGER',
        createdAt: new Date(Date.now() - 48 * 3600000),
      }
    ]
  });

  console.log('Seeded Timeline events');

  // 6. Seed Notifications
  await prisma.notification.create({
    data: {
      id: 'ntf_typo_resolved',
      userId: 'usr_client_1',
      message: 'Issue "Typo in footer copyright notice" has been resolved by Bob Miller.',
      read: false,
      createdAt: new Date(Date.now() - 48 * 3600000),
    }
  });

  console.log('Seeded notifications');
  console.log('Prisma Database Seeding Complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
