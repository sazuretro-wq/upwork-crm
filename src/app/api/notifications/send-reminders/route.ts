import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendFollowUpReminderEmail, send24hInsightsReminderEmail } from "@/lib/email";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id: string })?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { type } = await req.json();
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user?.email) return NextResponse.json({ error: "No email found" }, { status: 400 });

  const bids = await prisma.bid.findMany({ where: { userId } });
  const results: string[] = [];

  if (type === "followups" || type === "all") {
    const pending = bids
      .filter((b) => b.clientMessaged && !b.followUpDone && b.messageDate)
      .map((b) => ({
        jobTitle: b.jobTitle,
        clientName: b.clientName,
        daysSinceMessage: Math.floor((Date.now() - new Date(b.messageDate!).getTime()) / 86400000),
      }))
      .filter((b) => b.daysSinceMessage >= 1);

    if (pending.length > 0) {
      await sendFollowUpReminderEmail(user.email, pending);
      results.push(`Sent follow-up reminder for ${pending.length} bid(s)`);
    } else {
      results.push("No pending follow-ups");
    }
  }

  if (type === "insights" || type === "all") {
    const needs = bids
      .filter(
        (b) =>
          !b.totalProposals24h &&
          Date.now() - new Date(b.dateSent).getTime() > 86400000 &&
          !["Hired", "Rejected", "No Response", "Withdrawn"].includes(b.status)
      )
      .map((b) => ({ jobTitle: b.jobTitle, dateSent: b.dateSent.toISOString() }));

    if (needs.length > 0) {
      await send24hInsightsReminderEmail(user.email, needs);
      results.push(`Sent 24h insights reminder for ${needs.length} bid(s)`);
    } else {
      results.push("No bids need 24h insights");
    }
  }

  return NextResponse.json({ results });
}
