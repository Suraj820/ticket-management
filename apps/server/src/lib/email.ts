import nodemailer from 'nodemailer';

export const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
  auth: {
    user: process.env.IMAP_EMAIL,
    pass: process.env.IMAP_PASSWORD,
  },
});

export const sendEmail = async (to: string, subject: string, html: string, inReplyTo?: string) => {
  // 1. Check for Resend API Key to bypass SMTP blocks on cloud hosting platforms
  if (process.env.RESEND_API_KEY) {
    try {
      const fromEmail = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';
      const payload: any = {
        from: fromEmail,
        to: [to],
        subject,
        html
      };

      if (inReplyTo) {
        payload.headers = {
          'In-Reply-To': inReplyTo,
          'References': inReplyTo
        };
      }

      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.RESEND_API_KEY}`
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Resend API returned status ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      console.log(`[Email Service] Sent email to ${to} via Resend HTTPS API: ${data.id}`);
      return { messageId: data.id };
    } catch (error) {
      console.error(`[Email Service] Failed to send email to ${to} via Resend API:`, error);
      // Fallback to SMTP if Resend fails but SMTP credentials are provided
    }
  }

  // 2. SMTP Fallback
  if (!process.env.IMAP_EMAIL || !process.env.IMAP_PASSWORD) {
    console.warn("Email variables not set, skipping sendEmail.");
    return;
  }
  
  const mailOptions: any = {
    from: process.env.IMAP_EMAIL,
    to,
    subject,
    html,
  };

  if (inReplyTo) {
    mailOptions.inReplyTo = inReplyTo;
    mailOptions.references = [inReplyTo];
  }

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`[Email Service] Sent email to ${to}: ${info.messageId}`);
    return info;
  } catch (error) {
    console.error(`[Email Service] Failed to send email to ${to}:`, error);
  }
};
