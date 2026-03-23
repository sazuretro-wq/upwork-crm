import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function getUserId() {
  const session = await getServerSession(authOptions);
  return (session?.user as { id: string })?.id;
}

export async function GET(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const serviceType = searchParams.get("serviceType");
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const where: Record<string, unknown> = { userId };
  if (status) where.status = status;
  if (serviceType) where.serviceType = serviceType;
  if (from || to) {
    where.dateSent = {};
    if (from) (where.dateSent as Record<string, Date>).gte = new Date(from);
    if (to) (where.dateSent as Record<string, Date>).lte = new Date(to);
  }

  const bids = await prisma.bid.findMany({
    where,
    orderBy: { dateSent: "desc" },
  });

  return NextResponse.json(bids);
}

export async function POST(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const data = await req.json();
  const bid = await prisma.bid.create({
    data: { ...data, userId },
  });

  return NextResponse.json(bid);
}
