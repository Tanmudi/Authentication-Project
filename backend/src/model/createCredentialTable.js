import {pool} from "../config/db.js";

export const createCredentialTable = async ()=>{
    const credentialTableQuery = `CREATE TABLE IF NOT EXISTS credentials (
    cred_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
    curr_password_hash TEXT NOT NULL,
    prev_password_hash TEXT,
    failed_attempts INTEGER NOT NULL DEFAULT 0 CHECK (failed_attempts BETWEEN 0 AND 5),
    locked_until TIMESTAMPTZ,
    password_changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);`

    try {
        await pool.query(credentialTableQuery);
        console.log("Credentials Table Created Successfully");
    } catch (err) {
        throw(err);
    }
};