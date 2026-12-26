import express from "express";

import {registerUserController, webLoginController} from "../controller/authController.js";

import {noSessionActive} from "../middleware/authMiddleware.js";

const authRouter = express.Router();

authRouter.post("/register", registerUserController);
authRouter.post("/web/login", noSessionActive, webLoginController);



export default authRouter;