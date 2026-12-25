import {pool} from "../config/db.js";

export const createRoleTable = async ()=>{

    const roleTableQuery = `CREATE TABLE IF NOT EXISTS roles (
    role_id SERIAL PRIMARY KEY,
    role_name VARCHAR(50) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_by UUID REFERENCES users(user_id) ON DELETE SET NULL
);`

    try {
        await pool.query(roleTableQuery);
        console.log("Roles Table Created Successfully");
    } catch (err) {
        throw(err);
    }
}