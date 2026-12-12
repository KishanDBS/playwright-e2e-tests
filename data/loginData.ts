import dotenv from "dotenv";

dotenv.config();

function requiredEnv(name: string, fallbackName?: string): string {
  const value =
    process.env[name] || (fallbackName ? process.env[fallbackName] : undefined);

  if (!value) {
    const alternatives = fallbackName ? ` or ${fallbackName}` : "";
    throw new Error(
      `Missing required environment variable: ${name}${alternatives}`,
    );
  }

  return value;
}

export const loginData = {
  validUser: {
    username: requiredEnv("TEST_USER_NAME", "USERNAME"),
    password: requiredEnv("TEST_PASSWORD", "PASSWORD"),
  },

  invalidUser: {
    username: process.env.INVALID_USERNAME || "invalid-user",
    password: process.env.INVALID_PASSWORD || "invalid-password",
  },

  sauceDemoUser: {
    username: process.env.SAUCE_DEMO_USERNAME || "standard_user",
    password: process.env.SAUCE_DEMO_PASSWORD || "secret_sauce",
  },
};
