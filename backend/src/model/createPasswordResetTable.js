import {pool} from "../config/db.js";

export const createPasswordResetTable = async ()=>{

    const passwordResetQuery = `CREATE TABLE IF NOT EXISTS password_resets (
    password_reset_id  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_password_reset_user_id ON password_resets(user_id);`

    try {
        await pool.query(passwordResetQuery);
        console.log("Password_Reset Table Created Successfully");
    } catch (err) {
        throw(err);
    }
};