import { pool } from "../config/db.js";
import { createHash } from "node:crypto";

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