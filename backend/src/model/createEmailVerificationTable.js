import {pool} from "../config/db.js";

export const createEmailVerificationTable = async ()=>{

    const emailVerificationTableQuery = `CREATE TABLE IF NOT EXISTS email_verifications (
    email_verify_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_email_verifications_user_id ON email_verifications(user_id);`

    try {
        await pool.query(emailVerificationTableQuery);
        console.log("Email_Verification Table Created Successfully");
    } catch (err) {
        throw(err);
    }
};