import {pool} from "../config/db.js";
import bcrypt from "bcrypt";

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

// Verify User Credentials Service for Login

export const verifyUserCredentials = async (email, password) => {

    const client = await pool.connect();

    try {
        
        await client.query("BEGIN");

        // Find user and credentials

        const result = await client.query(`
            SELECT u.user_id, u.first_name, u.last_name, u.mobile_number, u.email, u.is_email_verified, c.curr_password_hash, c.failed_attempts, c.locked_until
            FROM users u JOIN credentials c
            ON u.user_id = c.user_id
            WHERE u.email = $1
            FOR UPDATE OF c`, [email]);

        if(result.rows.length === 0){
            const error = new Error("Invalid email or password.");
            error.statusCode = 401;
            throw error;
        }

        const user = result.rows[0];


        // Check account Lock     

        if(user.locked_until && new Date(user.locked_until) > new Date()){
            
            const remainingTime = Math.ceil(
                (new Date(user.locked_until) - new Date()) / 60000
            );

            const remainingHours = Math.floor(remainingTime/60);
            const remainingMinutes = remainingTime % 60;

            const error = new Error(`Account was locked for 24 hours. You need to reset you password to login. Try password reset after ${remainingHours} Hours ${remainingMinutes} minutes.`);
            error.statusCode = 423;
            throw error;
        } else{
            if(user.failed_attempts >= 5){
                const error = new Error("Please reset the password to login.");
                error.statusCode = 423;
                throw error;
            }
        }


        // Verify Password

        const isPasswordValid = await bcrypt.compare(password, user.curr_password_hash);

        if(!isPasswordValid){
            
            const failedAttempts = user.failed_attempts + 1;

            if(failedAttempts >= 5){

                await client.query(`
                    UPDATE credentials SET failed_attempts = 5, locked_until = NOW() + INTERVAL '24 hours', updated_at = NOW() WHERE user_id = $1`, [user.user_id]);
                
                await client.query("COMMIT");

                const error = new Error("Your Account is locked for 24 hours due to multiple failed login attempts. Please reset your password after 24 hours to login.");
                error.statusCode = 423;
                throw error;

            } else{
                await client.query(`UPDATE credentials SET failed_attempts = $1, updated_at = NOW() WHERE user_id = $2`, [failedAttempts, user.user_id]);

                await client.query("COMMIT");
            }

            

            const error = new Error(`Invalid email or password`);
            error.statusCode = 401;
            throw error;

        }

        // Reset failed attempts after successful login

        await client.query(`UPDATE credentials SET failed_attempts = 0, locked_until = NULL, updated_at = NOW() WHERE user_id = $1`, [user.user_id]);

        await client.query("COMMIT");


        // return authenticated user information
        return {
            user_id : user.user_id,
            first_name : user.first_name,
            last_name : user.last_name,
            email : user.email,
            is_email_verified : user.is_email_verified
        };

    } catch (err) {

        await client.query("ROLLBACK");
        throw err;        
    } finally {
        client.release();
    }
};


//