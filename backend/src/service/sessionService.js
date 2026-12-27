import {pool} from "../config/db.js";
import { randomBytes, createHash } from "node:crypto";
import {getVerificationTokenHash} from  "../util/createVerificationTokenHash.js"

// Create Session Service 

export const createSession = async (userId, ipAddress, userAgent) => {
    const client = await pool.connect();

    try {
        
        await client.query("BEGIN");

        // Generate a secure random session token
        const newTokenData = await getVerificationTokenHash();

        const sessionToken = newTokenData.verifyToken;

        const sessionTokenHash = newTokenData.verifyTokenHash;

        // Lock the  user row to prevent concurrent session creation
        await client.query(`SELECT user_id FROM users WHERE user_id = $1 FOR UPDATE`, [userId]);


        // Count active Sessions
        const result = await client.query(`SELECT COUNT(*) AS active_sessions FROM sessions WHERE user_id = $1 AND expires_at > NOW()`, [userId]);


        const activeSessions = Number(result.rows[0].active_sessions);

        // Check maximum session limit
        if(activeSessions >= 3){
            const error = new Error("Maximum active sessions reached. Please logout from another device to continue.");
            error.statusCode = 409;
            throw error;
        }


        // Create New Session

        const sessionResult = await client.query(`
            INSERT INTO sessions (user_id, session_token_hash, ip_address, user_agent, expires_at) VALUES ($1, $2, $3, $4, NOW() + INTERVAL '7 days') RETURNING session_id, expires_at`, [userId, sessionTokenHash, ipAddress, userAgent]);

        
        // Commit Transaction
        await client.query("COMMIT");

        // Return session Details
        return {
            sessionId: sessionResult.rows[0].session_id,
            sessionToken,
            expiresAt: sessionResult.rows[0].expires_at
        };

    } catch (err) {
        await client.query("ROLLBACK");
        throw err;
    } finally {
        client.release();
    }
}


// Delete Session Service.

export const deleteSession = async (sessionToken) => {

    const client = await pool.connect();

    try {

        // Begin the transactions
        await client.query("BEGIN");

        // Hash the incoming token
        const sessionTokenHash = createHash("sha256").update(sessionToken).digest("hex");

        // Delete the token from DB
        const deleteResult = await client.query(`DELETE FROM sessions WHERE session_token_hash = $1 RETURNING *`, [sessionTokenHash]);

        // Commit transactions.
        await client.query("COMMIT");

        return deleteResult.rowCount > 0;
        
    } catch (err) {
        await client.query("ROLLBACK");
        throw err;
    } finally {
        client.release();
    }
}