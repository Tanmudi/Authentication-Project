import {pool} from "../config/db.js";

export const createSessionTable = async ()=>{

    const sessionTableQuery = `CREATE TABLE IF NOT EXISTS sessions (
    session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    session_token_hash TEXT NOT NULL UNIQUE,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_activity_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);`

    try {
        await pool.query(sessionTableQuery);
        console.log("Sessions Table Created Successfully");
    } catch (err) {
        throw(err);
    }
};