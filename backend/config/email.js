import nodemailer from "nodemailer";

// Create transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: process.env.SMTP_PORT || 587,
  secure: process.env.SMTP_SECURE === "true" || false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// Send invite email
export const sendInviteEmail = async (toEmail, room, fromUserName) => {
  try {
    const joinUrl = `${process.env.CLIENT_URL || "http://localhost:5173"}/whiteboard/${room.roomId}`;

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #1d4ed8, #2563eb); color: white; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
            .content { padding: 20px; background: #f9fafb; border-radius: 8px; }
            .button { display: inline-block; background: #1d4ed8; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; margin: 20px 0; font-weight: bold; }
            .footer { margin-top: 20px; font-size: 12px; color: #666; border-top: 1px solid #ddd; padding-top: 10px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1 style="margin: 0;">You're Invited to a Whiteboard!</h1>
            </div>
            
            <div class="content">
              <p>Hi there!</p>
              
              <p><strong>${fromUserName}</strong> has invited you to collaborate on a whiteboard session.</p>
              
              <p><strong>Room:</strong> ${room.name || "Untitled Board"}</p>
              <p><strong>Room ID:</strong> <code style="background: #e5e7eb; padding: 4px 8px; border-radius: 4px;">${room.roomId}</code></p>
              
              <p>Click the button below to join and start collaborating:</p>
              
              <a href="${joinUrl}" class="button">Join Whiteboard</a>
              
              <p>Or copy this link if the button doesn't work:</p>
              <p style="word-break: break-all; background: #e5e7eb; padding: 10px; border-radius: 4px; font-size: 12px;">
                ${joinUrl}
              </p>
            </div>
            
            <div class="footer">
              <p>This whiteboard link will remain active for collaborative drawing and real-time updates.</p>
              <p>Happy whiteboarding! 🎨</p>
            </div>
          </div>
        </body>
      </html>
    `;

    await transporter.sendMail({
      from: `Whiteboard <${process.env.SMTP_USER}>`,
      to: toEmail,
      subject: `${fromUserName} invited you to a Whiteboard Session`,
      html: htmlContent,
    });

    console.log(`Invite email sent to ${toEmail}`);
    return true;
  } catch (err) {
    console.error("Failed to send invite email:", err);
    return false;
  }
};

// Verify transporter connection
export const verifyEmailConfig = async () => {
  try {
    await transporter.verify();
    console.log("✅ Email service configured successfully");
    return true;
  } catch (err) {
    console.error("❌ Email service configuration failed:", err);
    return false;
  }
};

export default transporter;
