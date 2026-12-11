import dotenv from "dotenv";

dotenv.config();

export const loginData = {
  validUser: {
    username: process.env.TEST_USER_NAME ?? process.env.USERNAME!,
    password: process.env.TEST_PASSWORD ?? process.env.PASSWORD!,
  },

  invalidUser: {
    username: process.env.INVALID_USERNAME!,
    password: process.env.INVALID_PASSWORD!,
  },

  sauceDemoUser: {
    username: process.env.SAUCE_DEMO_USERNAME!,
    password: process.env.SAUCE_DEMO_PASSWORD!,
  },
};