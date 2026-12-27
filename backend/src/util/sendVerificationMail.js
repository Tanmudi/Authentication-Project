import nodemailer from "nodemailer";
import {smtpHost, smtpPort, smtpUser, smtpPassword, smtpFrom} from "../config/env.js";

// Create mail transporter

const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: Number(smtpPort),
    secure: true,
    auth: {
        user:smtpUser,
        pass: smtpPassword
    }
});


// Reusable email service

export const sendVerificationEmail = async (email, verificationToken) => {

    const verificationLink = `http://localhost:3000/api/v1/auth/verify-email/${verificationToken}`;

    const mailOptions = {
        from: smtpFrom,
        to: email,
        subject: "Verify your Email Address",
        html: `
            <h2> Email Verification</h2>
            <p>Thank you for registering with us.</p>

            <p>Please click the link below to verify your email address:</p>
            
            <a href="${verificationLink}">
                Link
            </a>
            
            <p>This link will expire in 15 minutes.</p>`
    }

    return await transporter.sendMail(mailOptions);
}