// secret check is now in one place
import "dotenv/config";
const secret = process.env["JWT_SECRET"];

if (!secret || secret.length < 32) {
    throw new Error("Valid JWT_SECRET is required");
}

export const JWT_SECRET: string = secret;