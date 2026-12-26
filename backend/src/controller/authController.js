import bcrypt from "bcrypt";

import {findUserByEmailMobile, createUser, verifyUserCredentials} from "../service/userService.js";
import {createSession} from "../service/sessionService.js";

// Register user Controller

export const registerUserController = async (req, res, next) => {

    try {

        const { first_name, last_name, mobile_number, email, gender, password, profile_photo } = req.body;

        // Validate required Fields

        if (!first_name || !mobile_number || !email || !gender || !password) {
            const error = new Error("Please provide all the required fields.");
            error.statusCode = 400;
            throw error;
        }

        // Normalize Input

        const normalizedEmail = email.trim().toLowerCase();
        const normalizedMobile = mobile_number.trim();
        const normalizedFirstName = first_name.trim();


        // Check existing email or mobile number

        const isRegistered = await findUserByEmailMobile(normalizedEmail, normalizedMobile);

        if(isRegistered){
            const error = new Error("User already exists.");
            error.statusCode = 409;
            throw error;
        }

        // Validate Gender

        const allowedGenders = ["Male", "Female", "Transgender"];

        if (!allowedGenders.includes(gender)) {
            const error = new Error("Invalid gender value.");
            error.statusCode = 400;
            throw error;
        }


        // Check password is above length 8

        if(password.length < 8 || password.length > 16){
            const error = new Error("Length of password should be between 8 and 16 characters");
            error.statusCode = 400;
            throw error;
        }

        // Hash Password

        const hashedPassword = await bcrypt.hash(password, 12);

        // Create New user
        const user = await createUser(normalizedFirstName, last_name, normalizedMobile, normalizedEmail, gender, profile_photo, hashedPassword);

        // Send successful response
        res.status(201).json({
            success: true,
            message: "User Registered Successfully.",
            data: user
        });

    } catch (err) {
        next(err);
    }
};


// Login web user controller

export const webLoginController = async (req, res, next) => {

    try {
        
        const { email, password } = req.body;

        if(!email || !password){
            const error = new Error("Please provide all the required credentials.");
            error.statusCode = 400;
            throw error;
        }

        // Verify user Credentials
        const userData = await verifyUserCredentials(email, password);



        const sessionData = await createSession(userData.user_id, req.ip, req.get("user-agent"));

        const remainingTime = new Date(sessionData.expiresAt).getTime() - Date.now();

        // Set session
        res.cookie("session_token", sessionData.sessionToken, {
            httpOnly: true,
            secure: true,
            sameSite: "lax",
            maxAge: remainingTime,
            path: "/"
        });


        // Send successful login response
        res.status(200).json({
            success: true,
            message: "Login Successful.",
            user: {
                user_id: userData.user_id,
                first_name: userData.first_name,
                last_name: userData.last_name,
                email: userData.email
            }
        });

    } catch (err) {
        next(err);
    }
};


// Logout Web user controller

