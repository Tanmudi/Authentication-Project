import {pool} from "../config/db.js";

// Find user by email or Mobile
export const findUserByEmailMobile = async (email, mobile)=>{
    const user = await pool.query("SELECT * FROM users WHERE email = $1 OR mobile_number = $2", [email, mobile]);

    return user.rows[0];
};

// Insert new user in users table
export const createUser = async (first_name, last_name, mobile_number, email, gender, profile_photo, hashedPassword)=>{

    // Note:- Instead of using pool.query, should user client and run a procedure so that at any point, if query failed, the other changes should ROLLBACK


    const user = await pool.query("INSERT INTO users (first_name, last_name, mobile_number, email, gender, profile_photo) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *", [first_name, last_name.trim() || null, mobile_number, email, gender, profile_photo || null]);

    const newUser = user.rows[0];

    // Enter Credentials in credential table
    await createCredential(newUser.user_id, hashedPassword);

    // Fetch the role details from role table.
    const defaultRole = await getRole("user");

    if(defaultRole.length === 0){
        const error = new Error("Default user role not found.");
        error.statusCode = 400;
        throw error;
    }

    const userRoleId = defaultRole[0].role_id;

    // Insert User & role details in user_role table to maintain all the roles assigned to user
    const userRole = await createUserRole(newUser.user_id, userRoleId);

    newUser.role = "user";
    return newUser;
};

// Insert Credentials of new user
const createCredential = async(user_id, hashedPassword)=>{

    const cred = await pool.query("INSERT INTO credentials (user_id, curr_password_hash) VALUES ($1, $2)", [user_id, hashedPassword]);
};


// Fetch default role for users

const getRole = async(role)=>{
    const roleResult = await pool.query("SELECT role_id FROM roles WHERE role_name = $1", [role]);
    return roleResult.rows;
}


// Insert User Role Data in User Roles table

const createUserRole = async(user_id, role_id)=>{

    const userRoleData = await pool.query("INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2) RETURNING *", [user_id, role_id]);

    return userRoleData.rows[0];
}