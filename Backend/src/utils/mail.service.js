const nodemailer = require('nodemailer');
const path = require('path');
require('dotenv').config();

// Helper to get transporter
const getTransporter = () => {
    // Reload env to catch any changes
    require('dotenv').config({ path: path.resolve(__dirname, '../../.env'), override: true });

    const user = process.env.EMAIL_USER;
    const pass = process.env.EMAIL_PASS;
    const host = process.env.EMAIL_HOST || 'smtp.gmail.com';
    const port = parseInt(process.env.EMAIL_PORT || '465');

    if (!user || !pass || user.includes('your-email')) {
        console.error(`[MailService] CONFIG ERROR: EMAIL_USER or EMAIL_PASS is missing in Backend/.env`);
        return null;
    }

    return {
        transporter: nodemailer.createTransport({
            host: host,
            port: port,
            secure: port === 465,
            auth: { user, pass }
        }),
        user
    };
};

exports.sendEmail = async ({ to, subject, text, html, attachments }) => {
    const config = getTransporter();
    if (!config) return { success: false, error: 'EMAIL_USER or EMAIL_PASS missing in Backend/.env' };

    const { transporter, user } = config;

    const mailOptions = {
        from: `"VIS ERP System" <${user}>`,
        to,
        subject,
        text,
        html,
        attachments
    };

    if (attachments && attachments.length > 0) {
        console.log(`[MailService] Email has ${attachments.length} attachment(s).`);
    } else {
        console.log(`[MailService] Email has NO attachments.`);
    }

    try {
        console.log(`[MailService] Sending email to ${to}...`);
        const info = await transporter.sendMail(mailOptions);
        console.log('[MailService] Email sent successfully:', info.messageId);
        return { success: true, info };
    } catch (error) {
        console.error('[MailService] FAILED to send email:', error.message);
        // Clean up raw HTML links in error messages if present (e.g., Zoho unblock links)
        const cleanMsg = error.message.replace(/<[^>]*>/g, '');
        return { success: false, error: cleanMsg };
    }
};

exports.sendOTP = async (email, otp) => {
    const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 12px; background-color: #ffffff;">
            <div style="text-align: center; margin-bottom: 20px;">
                <div style="display: inline-block; background: linear-gradient(135deg, #2563eb, #4f46e5); color: white; padding: 15px; border-radius: 50%; width: 40px; height: 40px; line-height: 40px; font-weight: bold; font-size: 20px;">
                    V
                </div>
            </div>
            <h2 style="color: #1e3a8a; text-align: center; margin-bottom: 30px;">Password Reset Request</h2>
            <p style="color: #475569; font-size: 16px; line-height: 1.6;">Hello,</p>
            <p style="color: #475569; font-size: 16px; line-height: 1.6;">We received a request to reset your VIS ERP account password. Please use the verification code below to proceed:</p>
            <div style="text-align: center; margin: 40px 0;">
                <span style="font-family: 'Courier New', Courier, monospace; font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #1e3a8a; background: #f8fafc; padding: 15px 30px; border: 2px dashed #e2e8f0; border-radius: 12px;">${otp}</span>
                <p style="color: #94a3b8; font-size: 12px; margin-top: 10px;">This code is valid for 10 minutes</p>
            </div>
            <p style="color: #475569; font-size: 14px; line-height: 1.6;">If you didn't request this change, you can safely ignore this email.</p>
            <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #f1f5f9; text-align: center;">
                <p style="font-size: 12px; color: #94a3b8; margin: 0;">VIS ERP System &bull; Intelligent Enterprise Solutions</p>
                <p style="font-size: 12px; color: #94a3b8; margin: 5px 0;">&copy; ${new Date().getFullYear()} VIS ERP. All rights reserved.</p>
            </div>
        </div>
    `;

    return exports.sendEmail({
        to: email,
        subject: 'Your Password Reset OTP - VIS ERP',
        html: html
    });
};
