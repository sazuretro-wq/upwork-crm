import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id: string })?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const dateFrom = searchParams.get("dateFrom");
  const dateTo = searchParams.get("dateTo");

  const where: Record<string, unknown> = { userId };
  if (dateFrom || dateTo) {
    where.dateSent = {
      ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
      ...(dateTo ? { lte: new Date(dateTo + "T23:59:59.999Z") } : {}),
    };
  }

  const bids = await prisma.bid.findMany({ where });
  const config = await prisma.config.findUnique({ where: { userId } });

  const totalBids = bids.length;
  const standardBids = bids.filter((b) => b.bidType === "Standard").length;
  const boostedBids = bids.filter((b) => b.bidType === "Boosted").length;
  const totalConnects = bids.reduce((s, b) => s + (b.connectsUsed || 0), 0);
  const totalConnectCost = bids.reduce((s, b) => s + (b.connectCost || 0), 0);

  const serviceBreakdown = ["Design Only", "Dev Only", "Full Build", "Redesign", "Consultation"].map((type) => ({
    name: type,
    count: bids.filter((b) => b.serviceType === type).length,
  }));

  const clientsMessaged = bids.filter((b) => b.clientMessaged).length;
  const pendingFollowUps = bids.filter((b) => b.followUpNeeded && !b.followUpDone).length;
  const followUpsCompleted = bids.filter((b) => b.followUpDone).length;

  const pipeline = {
    sent: bids.filter((b) => b.status === "Sent").length,
    viewed: bids.filter((b) => b.status === "Viewed").length,
    clientMessaged: bids.filter((b) => b.status === "Client Messaged").length,
    interviewed: bids.filter((b) => b.status === "Interviewed").length,
    hired: bids.filter((b) => b.status === "Hired").length,
    rejected: bids.filter((b) => b.status === "Rejected").length,
    noResponse: bids.filter((b) => b.status === "No Response").length,
  };

  const hiredBids = bids.filter((b) => b.status === "Hired");
  const winRate = totalBids > 0 ? hiredBids.length / totalBids : 0;
  const revenueWon = hiredBids.reduce((s, b) => s + (b.finalContract || 0), 0);
  const avgContract = hiredBids.length > 0 ? revenueWon / hiredBids.length : 0;
  const avgDaysToHire = hiredBids.length > 0
    ? hiredBids.reduce((s, b) => s + (b.daysToHire || 0), 0) / hiredBids.length
    : 0;
  const costPerWin = hiredBids.length > 0 ? totalConnectCost / hiredBids.length : 0;
  const roi = totalConnectCost > 0 ? revenueWon / totalConnectCost : 0;

  const bidsWithProposals = bids.filter((b) => b.proposalsWhenBid);
  const avgProposalsWhenBid = bidsWithProposals.length > 0
    ? bidsWithProposals.reduce((s, b) => s + (b.proposalsWhenBid || 0), 0) / bidsWithProposals.length
    : 0;
  const bidsWithTotal24h = bids.filter((b) => b.totalProposals24h);
  const avgTotalProposals24h = bidsWithTotal24h.length > 0
    ? bidsWithTotal24h.reduce((s, b) => s + (b.totalProposals24h || 0), 0) / bidsWithTotal24h.length
    : 0;
  const bidsWithOpened = bids.filter((b) => b.opened24h);
  const avgOpened24h = bidsWithOpened.length > 0
    ? bidsWithOpened.reduce((s, b) => s + (b.opened24h || 0), 0) / bidsWithOpened.length
    : 0;
  const bidsWithShortlisted = bids.filter((b) => b.shortlisted24h);
  const avgShortlisted24h = bidsWithShortlisted.length > 0
    ? bidsWithShortlisted.reduce((s, b) => s + (b.shortlisted24h || 0), 0) / bidsWithShortlisted.length
    : 0;

  const connectsRemaining = (config?.monthlyConnectBudget || 1330) - totalConnects;
  const stdBidsRemaining = Math.floor(connectsRemaining / (config?.connectsPerStandard || 25));

  // Weekly trend data
  const weeklyData: Record<string, { week: string; bids: number; hired: number; revenue: number }> = {};
  bids.forEach((b) => {
    const d = new Date(b.dateSent);
    const weekStart = new Date(d);
    weekStart.setDate(d.getDate() - d.getDay());
    const key = weekStart.toISOString().split("T")[0];
    if (!weeklyData[key]) weeklyData[key] = { week: key, bids: 0, hired: 0, revenue: 0 };
    weeklyData[key].bids++;
    if (b.status === "Hired") {
      weeklyData[key].hired++;
      weeklyData[key].revenue += b.finalContract || 0;
    }
  });

  const trend = Object.values(weeklyData).sort((a, b) => a.week.localeCompare(b.week));

  return NextResponse.json({
    bidActivity: { totalBids, standardBids, boostedBids, totalConnects, totalConnectCost },
    serviceBreakdown,
    followUp: { clientsMessaged, pendingFollowUps, followUpsCompleted },
    pipeline,
    winMetrics: { winRate, revenueWon, avgContract, avgDaysToHire, costPerWin, roi },
    competition: { avgProposalsWhenBid, avgTotalProposals24h, avgOpened24h, avgShortlisted24h },
    resources: { connectsRemaining, stdBidsRemaining },
    trend,
  });
}
