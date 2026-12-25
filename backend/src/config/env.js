import dotenv from "dotenv";

dotenv.config({path: "./src/config/.env"});

export const backendPort = process.env.BACKEND_PORT;
export const frontendUrl = process.env.FRONTEND_URL;
export const dbUser = process.env.DB_USER;
export const dbHost = process.env.DB_HOST;
export const dbDatabase = process.env.DB_DATABASE;
export const dbPassword = process.env.DB_PASSWORD;
export const dbPort = process.env.DB_PORT;