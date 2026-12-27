import { pool } from "../config/db.js";
import { randomBytes, createHash } from "node:crypto";
import {sendVerificationEmail} from "../util/sendVerificationMail.js";
import {getVerificationTokenHash} from  "../util/createVerificationTokenHash.js"

// Auth middleware to check if user is already logged in or not?

export const noSessionActive = async (req, res, next) => {

    try {

        const { session_token } = req.cookies;

        if (!session_token) {
            return next();
        }

        //Create Hash of session token in cookie
        const sessionTokenHash = createHash("sha256").update(session_token).digest("hex");

        //Fetch session details from sessions table
        const result = await pool.query(`
            SELECT * FROM sessions WHERE session_token_hash = $1 AND expires_at > NOW()`, [sessionTokenHash]);

        if(result.rows.length===0){
            res.clearCookie("session_token", {
                httpOnly: true,
                secure: true,
                sameSite: "lax",
                path: "/"
            })

            return next();
        }

        const user = result.rows[0].user_id;

        //Fetch user Details from users table.
        const userResult = await pool.query(`SELECT * FROM users WHERE user_id = $1`, [user]);

        const userData = userResult.rows[0];

        // Determine the next expiry data either its after 7 days or 30 days ending first.
        const ultimateExpiry = new Date(new Date(result.rows[0].created_at).getTime() + (30 * 24 * 60 * 60 * 1000));

        const nextExpectedExpire = new Date(Date.now() + (7 * 24 * 60 * 60 * 1000));

        const newExpire = new Date(Math.min(ultimateExpiry, nextExpectedExpire));


        // Update the sessions table for the session token
        const newSessionData = await pool.query(`
            UPDATE sessions SET expires_at = $1, last_activity_at = NOW() WHERE session_token_hash = $2 RETURNING session_id, expires_at`, [newExpire, sessionTokenHash]);

        const remainingTime = new Date(newSessionData.rows[0].expires_at).getTime() - Date.now();

        res.cookie("session_token", session_token, {
            httpOnly: true,
            secure: true,
            sameSite: "lax",
            maxAge: remainingTime,
            path: "/"
        });

        return res.status(200).json({
            success: true,
            message: "User Already logged in.",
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

}


// Auth middleware to check if user is already logged out or not?
export const isSessionActive = async (req, res, next) => {

    try {
        const {session_token} = req.cookies;

        if(session_token){
            return next();
        }

        res.status(200).json({
            success: true,
            message: "User already logged out."
        });

    } catch (err) {
        next(err);
    }
}


// Is email verified middleware
export const isEmailVerified = async (req, res, next) => {

    try {
        
        const {email, password} = req.body;

        if(!email || !password){
            const error = new Error("Please provide all the required credentials.");
            error.statusCode = 400;
            throw error;
        }

        // Check if email is verified or not
        const userResults = await pool.query(`SELECT user_id, is_email_verified FROM users WHERE email = $1`, [email]);

        if(userResults.rows.length === 0){
            const error = new Error("Incorrect email or password");
            error.statusCode = 400;
            throw error;
        }

        const userId = userResults.rows[0].user_id;
        const isEmailVerified = userResults.rows[0].is_email_verified;

        // If email is verified, move the request to login controller.
        if(isEmailVerified){
            return next();
        }

        // Removing expired or already used verification tokens.
        await pool.query(`DELETE FROM email_verifications WHERE user_id = $1 AND (expires_at < NOW() OR verified_at IS NOT NULL)`, [userId]);

        // Checking for if any active verification token is there or not.

        const validTokenData = await pool.query(`SELECT count(*) AS valid_token FROM email_verifications WHERE user_id = $1 AND expires_at > NOW() AND verified_at IS NULL`, [userId]);

        const validTokens = validTokenData.rows[0].valid_token;

        // If active token found, just respond the user to verify the mail.
        if(validTokens > 0){
            return res.status(200).json({
                success: true,
                message: "Email verification link has been sent already to your registered mail. Kindly verify the Email."
            });
        }

        // Generate verification Token and its hash
        const newTokenData = await getVerificationTokenHash();

        const verificationToken = newTokenData.verifyToken;
        const verificationTokenHash = newTokenData.verifyTokenHash;


        // Add the verification token into database
        const verificationData = await pool.query(`INSERT INTO email_verifications (user_id, token_hash, expires_at) VALUES ($1, $2, NOW() + INTERVAL '15 minutes') RETURNING *`, [userId, verificationTokenHash]);

        const verificationId = verificationData.rows[0].email_verify_id;

        // Calling validation mail sending service

        try {
            await sendVerificationEmail(email, verificationToken);

        } catch (err) {
            // Invalidate the token if email delivery fails
            await pool.query(`DELETE FROM email_verifications WHERE email_verify_id = $1`, [verificationId]);
            throw err;
        }

        return res.status(200).json({
            success: true,
            message: "Verification mail has been sent on your registered email. Kindly verify your email."
        });

    } catch (err) {
        next(err);
    }
}