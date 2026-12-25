import {pool} from "../config/db.js";

export const createUserRoleTable = async ()=>{

    const userRoleTableQuery = `CREATE TABLE IF NOT EXISTS user_roles (
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    role_id INTEGER NOT NULL REFERENCES roles(role_id) ON DELETE CASCADE,
    assigned_by UUID REFERENCES users(user_id) ON DELETE SET NULL,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT pk_user_roles
        PRIMARY KEY (user_id, role_id)
);`

    try {
        await pool.query(userRoleTableQuery);
        console.log("User_Roles Table Created Successfully");
    } catch (err) {
        throw(err);
    }
};