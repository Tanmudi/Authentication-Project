import pg from "pg";
import {dbUser, dbHost, dbDatabase, dbPassword, dbPort} from "./env.js";

const {Pool} = pg;

export const pool = new Pool({
    user: dbUser,
    host: dbHost,
    database: dbDatabase,
    password: dbPassword,
    port: dbPort
});

export const connectDB = async ()=>{
    try {
        const client = await pool.connect();
        console.log("PostreSQL Database connected Successfully!");
        client.release();
    } catch (err) {
        console.error("Database connection failed: ", err);
        process.exit(1);
    }
};
