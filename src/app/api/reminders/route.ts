import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id: string })?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const now = new Date();
  const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  // Bids sent 24+ hours ago that are missing 24h insight data
  const needs24hInsights = await prisma.bid.findMany({
    where: {
      userId,
      dateSent: { lte: twentyFourHoursAgo },
      totalProposals24h: null,
      status: { notIn: ["Hired", "Rejected", "No Response", "Withdrawn"] },
    },
    orderBy: { dateSent: "desc" },
  });

  // Bids where client messaged but follow-up not done
  const pendingFollowUps = await prisma.bid.findMany({
    where: {
      userId,
      clientMessaged: true,
      followUpDone: false,
    },
    orderBy: { messageDate: "asc" },
  });

  // Calculate days since message for each pending follow-up
  const followUpsWithDays = pendingFollowUps.map((bid) => {
    const msgDate = bid.messageDate ? new Date(bid.messageDate) : new Date(bid.updatedAt);
    const daysSince = Math.floor((now.getTime() - msgDate.getTime()) / (1000 * 60 * 60 * 24));
    return { ...bid, daysSinceMessage: daysSince };
  });

  return NextResponse.json({
    needs24hInsights,
    pendingFollowUps: followUpsWithDays,
  });
}
