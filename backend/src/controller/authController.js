import bcrypt from "bcrypt";
import { randomBytes, createHash } from "node:crypto";
import { findUserByEmailMobile, createUser, verifyUserCredentials } from "../service/userService.js";
import { createSession, deleteSession } from "../service/sessionService.js";
import { getVerificationTokenHash } from "../util/createVerificationTokenHash.js";
import { sendVerificationEmail } from "../util/sendVerificationMail.js";
import { pool } from "../config/db.js";

// Register user Controller

export const registerUserController = async (req, res, next) => {

    try {

        const { first_name, last_name, mobile_number, email, gender, password, profile_photo } = req.body;

        // Validate required Fields

        if (!first_name || !mobile_number || !email || !gender || !password) {
            const error = new Error("Please provide all the required fields.");
            error.statusCode = 400;
            throw error;
        }

        // Normalize Input

        const normalizedEmail = email.trim().toLowerCase();
        const normalizedMobile = mobile_number.trim();
        const normalizedFirstName = first_name.trim();


        // Check existing email or mobile number

        const isRegistered = await findUserByEmailMobile(normalizedEmail, normalizedMobile);

        if (isRegistered) {
            const error = new Error("User already exists.");
            error.statusCode = 409;
            throw error;
        }

        // Validate Gender

        const allowedGenders = ["Male", "Female", "Transgender"];

        if (!allowedGenders.includes(gender)) {
            const error = new Error("Invalid gender value.");
            error.statusCode = 400;
            throw error;
        }


        // Check password is above length 8

        if (password.length < 8 || password.length > 16) {
            const error = new Error("Length of password should be between 8 and 16 characters");
            error.statusCode = 400;
            throw error;
        }

        // Hash Password

        const hashedPassword = await bcrypt.hash(password, 12);

        // Create New user
        const user = await createUser(normalizedFirstName, last_name, normalizedMobile, normalizedEmail, gender, profile_photo, hashedPassword);


        // Generate verification Token and its hash
        const newTokenData = await getVerificationTokenHash();

        const verificationToken = newTokenData.verifyToken;
        const verificationTokenHash = newTokenData.verifyTokenHash;

        // Add the verification token into database
        const verificationData = await pool.query(`INSERT INTO email_verifications (user_id, token_hash, expires_at) VALUES ($1, $2, NOW() + INTERVAL '15 minutes') RETURNING *`, [user.user_id, verificationTokenHash]);

        const verificationId = verificationData.rows[0].email_verify_id;

        // Calling validation mail sending service

        let isMailSent = false;
        try {
            await sendVerificationEmail(email, verificationToken);
            isMailSent = true;

        } catch (err) {
            // Invalidate the token if email delivery fails
            await pool.query(`DELETE FROM email_verifications WHERE email_verify_id = $1`, [verificationId]);
            isMailSent = false;
        }



        // Send successful response
        res.status(201).json({
            success: true,
            message: isMailSent ? "User Registered Successfully. Verification mail sent." : "User Registered Successfully. Faced issues in sending verification mail.",
            data: user
        });

    } catch (err) {
        next(err);
    }
};


// Login web user controller

export const webLoginController = async (req, res, next) => {

    try {

        const { email, password } = req.body;

        // if(!email || !password){
        //     const error = new Error("Please provide all the required credentials.");
        //     error.statusCode = 400;
        //     throw error;
        // }

        // Verify user Credentials
        const userData = await verifyUserCredentials(email, password);


        const sessionData = await createSession(userData.user_id, req.ip, req.get("user-agent"));

        const remainingTime = new Date(sessionData.expiresAt).getTime() - Date.now();

        // Set session
        res.cookie("session_token", sessionData.sessionToken, {
            httpOnly: true,
            secure: true,
            sameSite: "lax",
            maxAge: remainingTime,
            path: "/"
        });


        // Send successful login response
        res.status(200).json({
            success: true,
            message: "Login Successful.",
            user: {
                user_id: userData.user_id,
                first_name: userData.first_name,
                last_name: userData.last_name,
                email: userData.email
            }
        });

    } catch (err) {
        next(err);
    }
};


// Logout Web user controller

export const webLogoutController = async (req, res, next) => {

    try {

        const { session_token } = req.cookies;

        const isSessionDeleted = await deleteSession(session_token);

        res.clearCookie("session_token", {
            httpOnly: true,
            secure: true,
            sameSite: "lax",
            path: "/"
        });

        res.status(200).json({
            success: true,
            message: isSessionDeleted ? "User Logged out successfully." : "Session already expired or invalid. Logged out Sucessfully."
        });

    } catch (err) {
        next(err);
    }
}


// Verify email link controller

export const emailVerifyController = async (req, res, next) => {

    try {

        const { verificationToken } = req.params;

        const verificationTokenHash = createHash("sha256").update(verificationToken).digest("hex");

        // Update the email verification table
        const userData = await pool.query(`UPDATE email_verifications SET verified_at = NOW() WHERE token_hash = $1 RETURNING user_id`, [verificationTokenHash]);

        const userId = userData.rows[0].user_id;

        // Update the users table
        await pool.query(`UPDATE users SET is_email_verified = TRUE WHERE user_id = $1`, [userId]);

        res.status(200).json({
            success: true,
            message: "Email Verified Successfully."
        })

    } catch (err) {
        next(err);
    }
}