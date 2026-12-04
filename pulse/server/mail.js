import nodemailer from "nodemailer";

let transport;

function getTransport() {
  if (!process.env.SMTP_HOST) return null;
  if (!transport) {
    transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || "" }
        : undefined,
      connectionTimeout: 5000,
      socketTimeout: 8000
    });
  }
  return transport;
}

export async function sendEmail({ to, subject, text }) {
  const mailer = getTransport();
  if (!mailer) return { delivered: false, reason: "smtp_not_configured" };
  await mailer.sendMail({
    from: process.env.SMTP_FROM || "Pulse <noreply@pulse.academy>",
    to,
    subject,
    text
  });
  return { delivered: true };
}
