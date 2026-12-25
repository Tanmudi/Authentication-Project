import bcrypt from "bcrypt";

import {findUserByEmailMobile, createUser} from "../service/userService.js";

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