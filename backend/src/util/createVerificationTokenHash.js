import { randomBytes, createHash } from "node:crypto";


export const getVerificationTokenHash = async () => {

    // Generate verification Token
    const verifyToken = randomBytes(32).toString("hex");


    // Hash verification Token
    const verifyTokenHash = createHash("sha256").update(verifyToken).digest("hex");

    return {
        verifyToken,
        verifyTokenHash
    }
}