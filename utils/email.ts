// utils/email.ts
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
// Load the project's config.env explicitly to ensure credentials are available
dotenv.config({ path: './config.env' });

const username = process.env.ETH_USERNAME?.trim();
const password = process.env.ETH_PASSWORD?.trim();

// Masked username for safe logging
const maskedUsername = username ? username.replace(/(.).+(@)/, '$1***$2') : '(missing)';

const transporter = nodemailer.createTransport({
  host: 'smtp.ethereal.email',
  port: 587,
  secure: false, // use STARTTLS
  auth: {
    user: username,
    pass: password
  },
  tls: {
    rejectUnauthorized: false // ← allow self-signed certs
  }
});

transporter.verify()
  .then(() => console.log('✅ Email transporter is ready — user:', maskedUsername))
  .catch(err => console.error('Email transporter verify failed for', maskedUsername, err));

interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
}

export const sendEmail = async ({ to, subject, html }: SendEmailOptions) => {
  const info = await transporter.sendMail({
    from: `"Your App Name" <${process.env.ETH_USERNAME}>`,
    to,
    subject,
    html,
  });

  console.log('📨 Email sent:', info.messageId);
  console.log('🔍 Preview URL:', nodemailer.getTestMessageUrl(info));
};
