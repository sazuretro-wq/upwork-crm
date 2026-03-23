import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Clear existing data
  await prisma.bid.deleteMany();
  await prisma.config.deleteMany();
  await prisma.user.deleteMany();

  const hashedPassword = await bcrypt.hash("demo123", 12);

  const user = await prisma.user.upsert({
    where: { email: "demo@upworkcrm.com" },
    update: {},
    create: {
      email: "demo@upworkcrm.com",
      name: "Sazu",
      hashedPassword,
      config: {
        create: {
          connectsPerStandard: 25,
          connectsPerBoosted: 40,
          monthlyConnectBudget: 1330,
          monthlyConnectCost: 200,
          costPerConnect: 0.15,
          hourlyRate: 40,
        },
      },
    },
  });

  const serviceTypes = ["Design Only", "Dev Only", "Full Build", "Redesign", "Consultation"];
  const statuses = ["Sent", "Viewed", "Client Messaged", "Interviewed", "Hired", "Rejected", "No Response"];
  const countries = ["United States", "United Kingdom", "Canada", "Australia", "Germany", "Netherlands", "UAE"];

  const sampleBids = [];
  const now = new Date();

  for (let i = 0; i < 45; i++) {
    const daysAgo = Math.floor(Math.random() * 60);
    const dateSent = new Date(now.getTime() - daysAgo * 86400000);
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    const serviceType = serviceTypes[Math.floor(Math.random() * serviceTypes.length)];
    const bidType = Math.random() > 0.7 ? "Boosted" : "Standard";
    const clientBudget = Math.floor(Math.random() * 4000) + 500;
    const myBid = Math.floor(clientBudget * (0.7 + Math.random() * 0.5));
    const connectsUsed = bidType === "Standard" ? 25 : 40;
    const proposalsWhenBid = Math.floor(Math.random() * 30) + 5;
    const isHired = status === "Hired";
    const clientMessaged = ["Client Messaged", "Interviewed", "Hired"].includes(status);

    // ~30% of bids sent >24h ago should be missing 24h insight data
    const isMissing24h = daysAgo >= 1 && Math.random() < 0.3 && !["Hired", "Rejected", "No Response", "Withdrawn"].includes(status);
    const has24hData = !isMissing24h;

    // Auto-calculate daysToHire from dates
    const hiredDate = isHired ? new Date(dateSent.getTime() + (Math.floor(Math.random() * 14) + 1) * 86400000) : null;
    const daysToHire = isHired && hiredDate ? Math.round((hiredDate.getTime() - dateSent.getTime()) / 86400000) : null;

    sampleBids.push({
      dateSent,
      jobTitle: `${serviceType} — ${["E-commerce Site", "SaaS Dashboard", "Mobile App", "Landing Page", "Portfolio Website", "CRM System", "Admin Panel", "Blog Platform"][Math.floor(Math.random() * 8)]}`,
      jobUrl: `https://www.upwork.com/jobs/~${Math.random().toString(36).slice(2, 20)}`,
      clientName: `Client ${i + 1}`,
      clientCountry: countries[Math.floor(Math.random() * countries.length)],
      serviceType,
      clientBudget,
      myBid,
      bidType,
      connectsUsed,
      connectCost: +(connectsUsed * 0.15).toFixed(2),
      proposalsWhenBid,
      totalProposals24h: has24hData ? proposalsWhenBid + Math.floor(Math.random() * 15) : null,
      unopened24h: has24hData ? Math.floor(Math.random() * 10) : null,
      opened24h: has24hData ? Math.floor(Math.random() * 15) + 5 : null,
      shortlisted24h: has24hData ? Math.floor(Math.random() * 5) : null,
      messaged24h: has24hData ? Math.floor(Math.random() * 3) : null,
      status,
      clientMessaged,
      messageDate: clientMessaged ? new Date(dateSent.getTime() + Math.random() * 3 * 86400000) : null,
      followUpNeeded: clientMessaged && Math.random() > 0.5,
      followUpDone: clientMessaged && Math.random() > 0.6,
      followUpDate: clientMessaged && Math.random() > 0.5 ? new Date(dateSent.getTime() + Math.random() * 5 * 86400000) : null,
      hiredDate,
      finalContract: isHired ? myBid + Math.floor(Math.random() * 500) : null,
      daysToHire,
      notes: Math.random() > 0.7 ? "Good client, responsive communication" : null,
      userId: user.id,
    });
  }

  for (const bid of sampleBids) {
    await prisma.bid.create({ data: bid });
  }

  console.log(`Seeded ${sampleBids.length} bids for user ${user.email}`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
