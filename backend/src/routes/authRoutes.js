import express from "express";

import {registerUserController, webLoginController, webLogoutController, emailVerifyController} from "../controller/authController.js";

import {noSessionActive, isSessionActive, isEmailVerified} from "../middleware/authMiddleware.js";

const authRouter = express.Router();

authRouter.post("/register", registerUserController);
authRouter.post("/web/login", noSessionActive, isEmailVerified, webLoginController);
authRouter.get("/web/logout", isSessionActive, webLogoutController);
authRouter.get("/verify-email/:verificationToken", emailVerifyController);
export default authRouter;