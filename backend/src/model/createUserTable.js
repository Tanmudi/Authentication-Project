import {pool} from "../config/db.js";

export const createUserTable = async ()=>{
    const genderQuery = `DO $$
    BEGIN
        CREATE TYPE gender_type AS ENUM (
            'Male',
            'Female',
            'Transgender'
        );
    EXCEPTION
        WHEN duplicate_object THEN NULL;
    END $$;`

    const userTableQuery = `CREATE TABLE IF NOT EXISTS users (
    user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100),
    mobile_number VARCHAR(20) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    gender gender_type NOT NULL,
    profile_photo TEXT,
    is_email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);`

    try {
        await pool.query(genderQuery);
        await pool.query(userTableQuery);
        console.log("User Table Created Successfully");
    } catch (err) {
        throw(err);
    }
};