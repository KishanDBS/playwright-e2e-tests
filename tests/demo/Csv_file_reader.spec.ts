import { expect, test } from "@playwright/test";

import { readAppointmentData } from "../../data/appointmentData";

test("Read appointment data from CSV", async () => {
  const testData = await readAppointmentData();

  expect(testData.length).toBeGreaterThan(0);
});
