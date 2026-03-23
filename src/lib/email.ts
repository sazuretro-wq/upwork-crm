import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: parseInt(process.env.SMTP_PORT || "587"),
  secure: process.env.SMTP_SECURE === "true",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const FROM = process.env.SMTP_FROM || "Upwork CRM by Creatiqo <noreply@creatiqo.com>";
const APP_URL = process.env.NEXTAUTH_URL || "http://localhost:3000";

function baseTemplate(content: string) {
  return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px">
<tr><td align="center">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.08)">
<tr><td style="padding:32px 32px 0">
<table cellpadding="0" cellspacing="0"><tr>
<td style="background:#000;border-radius:8px;width:36px;height:36px;text-align:center;vertical-align:middle">
<span style="color:#fff;font-weight:700;font-size:14px">C</span>
</td>
<td style="padding-left:12px">
<span style="font-size:16px;font-weight:600;color:#000">Upwork CRM</span>
<span style="font-size:12px;color:#999;margin-left:4px">by Creatiqo</span>
</td>
</tr></table>
</td></tr>
<tr><td style="padding:24px 32px 32px">
${content}
</td></tr>
<tr><td style="padding:20px 32px;border-top:1px solid #f0f0f0;text-align:center">
<p style="margin:0;font-size:12px;color:#999">
<a href="https://creatiqo.com" style="color:#999;text-decoration:none">creatiqo.com</a> — Built for freelancers who take their craft seriously.
</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

export async function sendVerificationEmail(email: string, token: string) {
  const verifyUrl = `${APP_URL}/verify-email?token=${token}`;
  const html = baseTemplate(`
<h2 style="margin:0 0 8px;font-size:20px;font-weight:600;color:#000">Verify your email</h2>
<p style="margin:0 0 24px;font-size:14px;color:#666;line-height:1.6">
Thanks for signing up! Click the button below to verify your email address and activate your account. This link expires in 24 hours.
</p>
<a href="${verifyUrl}" style="display:inline-block;padding:12px 32px;background:#000;color:#fff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:600">
Verify Email
</a>
<p style="margin:24px 0 0;font-size:12px;color:#999;line-height:1.5">
If you didn't create an account, you can safely ignore this email.
</p>
  `);

  await transporter.sendMail({
    from: FROM,
    to: email,
    subject: "Verify your email — Upwork CRM",
    html,
  });
}

export async function sendPasswordResetEmail(email: string, token: string) {
  const resetUrl = `${APP_URL}/reset-password?token=${token}`;
  const html = baseTemplate(`
<h2 style="margin:0 0 8px;font-size:20px;font-weight:600;color:#000">Reset your password</h2>
<p style="margin:0 0 24px;font-size:14px;color:#666;line-height:1.6">
We received a request to reset your password. Click the button below to set a new one. This link expires in 1 hour.
</p>
<a href="${resetUrl}" style="display:inline-block;padding:12px 32px;background:#000;color:#fff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:600">
Reset Password
</a>
<p style="margin:24px 0 0;font-size:12px;color:#999;line-height:1.5">
If you didn't request this, you can safely ignore this email.
</p>
  `);

  await transporter.sendMail({
    from: FROM,
    to: email,
    subject: "Reset your Upwork CRM password",
    html,
  });
}

export async function sendFollowUpReminderEmail(
  email: string,
  bids: { jobTitle: string; clientName: string | null; daysSinceMessage: number }[]
) {
  const bidRows = bids
    .map(
      (b) => `
<tr>
<td style="padding:10px 12px;border-bottom:1px solid #f0f0f0;font-size:13px;color:#333">${b.jobTitle}</td>
<td style="padding:10px 12px;border-bottom:1px solid #f0f0f0;font-size:13px;color:#666">${b.clientName || "—"}</td>
<td style="padding:10px 12px;border-bottom:1px solid #f0f0f0;font-size:13px;text-align:center">
<span style="background:${b.daysSinceMessage >= 2 ? "#fef2f2" : "#fffbeb"};color:${b.daysSinceMessage >= 2 ? "#dc2626" : "#d97706"};padding:2px 8px;border-radius:12px;font-weight:600;font-size:12px">${b.daysSinceMessage}d</span>
</td>
</tr>`
    )
    .join("");

  const html = baseTemplate(`
<h2 style="margin:0 0 8px;font-size:20px;font-weight:600;color:#000">Follow-up Reminder</h2>
<p style="margin:0 0 20px;font-size:14px;color:#666;line-height:1.6">
You have <strong>${bids.length}</strong> bid${bids.length > 1 ? "s" : ""} waiting for follow-up. Don't let anything sit more than 48 hours.
</p>
<table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #f0f0f0;border-radius:8px;overflow:hidden">
<tr style="background:#fafafa">
<th style="padding:10px 12px;text-align:left;font-size:11px;color:#888;text-transform:uppercase;letter-spacing:0.5px">Job</th>
<th style="padding:10px 12px;text-align:left;font-size:11px;color:#888;text-transform:uppercase;letter-spacing:0.5px">Client</th>
<th style="padding:10px 12px;text-align:center;font-size:11px;color:#888;text-transform:uppercase;letter-spacing:0.5px">Waiting</th>
</tr>
${bidRows}
</table>
<div style="margin-top:24px;text-align:center">
<a href="${APP_URL}/bids" style="display:inline-block;padding:12px 32px;background:#000;color:#fff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:600">
View in Upwork CRM
</a>
</div>
  `);

  await transporter.sendMail({
    from: FROM,
    to: email,
    subject: `${bids.length} bid${bids.length > 1 ? "s" : ""} need follow-up — Upwork CRM`,
    html,
  });
}

export async function send24hInsightsReminderEmail(
  email: string,
  bids: { jobTitle: string; dateSent: string }[]
) {
  const bidRows = bids
    .map(
      (b) => `
<tr>
<td style="padding:10px 12px;border-bottom:1px solid #f0f0f0;font-size:13px;color:#333">${b.jobTitle}</td>
<td style="padding:10px 12px;border-bottom:1px solid #f0f0f0;font-size:13px;color:#666">${new Date(b.dateSent).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</td>
</tr>`
    )
    .join("");

  const html = baseTemplate(`
<h2 style="margin:0 0 8px;font-size:20px;font-weight:600;color:#000">24h Insights Ready</h2>
<p style="margin:0 0 20px;font-size:14px;color:#666;line-height:1.6">
<strong>${bids.length}</strong> bid${bids.length > 1 ? "s" : ""} are past 24 hours and need insight data from Upwork. Check each job's Insights tab and fill in: Total Proposals, Unopened, Opened, Shortlisted, Messaged.
</p>
<table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #f0f0f0;border-radius:8px;overflow:hidden">
<tr style="background:#fafafa">
<th style="padding:10px 12px;text-align:left;font-size:11px;color:#888;text-transform:uppercase;letter-spacing:0.5px">Job</th>
<th style="padding:10px 12px;text-align:left;font-size:11px;color:#888;text-transform:uppercase;letter-spacing:0.5px">Sent</th>
</tr>
${bidRows}
</table>
<div style="margin-top:24px;text-align:center">
<a href="${APP_URL}/bids" style="display:inline-block;padding:12px 32px;background:#000;color:#fff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:600">
Fill Insights
</a>
</div>
  `);

  await transporter.sendMail({
    from: FROM,
    to: email,
    subject: `${bids.length} bid${bids.length > 1 ? "s" : ""} need 24h insights — Upwork CRM`,
    html,
  });
}
