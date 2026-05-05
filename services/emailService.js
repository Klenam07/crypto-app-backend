// services/emailService.js — Email sending utility using nodemailer

const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: process.env.EMAIL_SERVICE || "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD,
  },
});

const sendVerificationEmail = async (email, verificationCode) => {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: email,
    subject: "Your Crypto App verification code",
    html: `
      <div style="font-family: Arial, sans-serif; background-color: #0A0B0D; color: #FFFFFF; padding: 24px;">
        <div style="max-width: 520px; margin: 0 auto; background-color: #121417; border-radius: 14px; padding: 32px;">
          <h1 style="color: #0052FF; margin-bottom: 16px;">Crypto App</h1>
          <p style="color: #9AA3B1; font-size: 15px; margin-bottom: 24px;">Use the code below to verify your email and complete signup.</p>
          <div style="background: #0A0B0D; border: 2px solid #0052FF; border-radius: 12px; padding: 24px; text-align: center; margin-bottom: 24px;">
            <p style="font-size: 32px; letter-spacing: 0.3em; margin: 0; color: #FFFFFF;">${verificationCode}</p>
          </div>
          <p style="color: #9AA3B1; font-size: 14px; margin-bottom: 16px;">This code expires in 10 minutes. If you did not request this, you can ignore this message.</p>
          <p style="color: #9AA3B1; font-size: 14px;">Thanks,<br />Crypto App Team</p>
        </div>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    return { success: true };
  } catch (error) {
    console.error("Email send error:", error);
    return { success: false, error: error.message };
  }
};

module.exports = { sendVerificationEmail };
