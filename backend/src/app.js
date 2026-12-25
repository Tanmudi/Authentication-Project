import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import {frontendUrl} from "./config/env.js";
import {errorMiddleware} from "./middleware/errorMiddleware.js";

export const app = express();

//Security Middleware
app.use(helmet());


//CORS Configuration
app.use(cors({
    origin: frontendUrl,
    credentials: true
}));

//Request body parsing Middlewares
app.use(express.json());
app.use(express.urlencoded({extended: true}));

//Cookie parser middleware
app.use(cookieParser());

// Routes


// Error Handling Middleware
app.use(errorMiddleware);