import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendPasswordResetEmail } from "@/lib/email";
import crypto from "crypto";

export async function POST(req: Request) {
  const { email } = await req.json();
  if (!email) return NextResponse.json({ error: "Email required" }, { status: 400 });

  const user = await prisma.user.findUnique({ where: { email } });

  // Always return success to prevent email enumeration
  if (!user) return NextResponse.json({ message: "If an account exists, a reset link has been sent." });

  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 3600000); // 1 hour

  await prisma.passwordResetToken.create({
    data: { token, userId: user.id, expiresAt },
  });

  try {
    await sendPasswordResetEmail(email, token);
  } catch (e) {
    console.error("Failed to send reset email:", e);
    return NextResponse.json({ error: "Failed to send email. Check SMTP settings." }, { status: 500 });
  }

  return NextResponse.json({ message: "If an account exists, a reset link has been sent." });
}
