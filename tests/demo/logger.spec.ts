import { test } from "@playwright/test";
import { log } from "../helpers/logger";

test("logger outputs messages", async () => {
  await log("info", "Login successful");
  await log("warn", "Password expires soon");
  await log("error", "Unable to submit appointment");
  await log("log", "Execution completed");
});