import fs from "node:fs";
import { resolve as resolvePath } from "node:path";
import csv from "csv-parser";

export type HealthcareProgram = "Medicare" | "Medicaid" | "None";

export interface AppointmentData {
  testId: string;
  facility: string;
  program: HealthcareProgram;
  visitDate: string;
}

function isHealthcareProgram(value: string): value is HealthcareProgram {
  return value === "Medicare" || value === "Medicaid" || value === "None";
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const parsedDate = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === value
  );
}

export async function readAppointmentData(): Promise<AppointmentData[]> {
  const rows = await new Promise<Record<string, string>[]>(
    (resolve, reject) => {
      const parsedRows: Record<string, string>[] = [];

      fs.createReadStream(resolvePath(__dirname, "make_Apt.csv"))
        .pipe(csv())
        .on("data", (row: Record<string, string>) => parsedRows.push(row))
        .on("end", () => resolve(parsedRows))
        .on("error", reject);
    },
  );

  if (rows.length === 0) {
    throw new Error("No appointment rows were found in data/make_Apt.csv.");
  }

  return rows.map((row, index) => {
    const rowNumber = index + 2;
    const testId = row.testId?.trim();
    const facility = row.facility?.trim();
    const program = row.program?.trim();
    const visitDate = row.visitDate?.trim();

    if (!testId || !facility || !program || !visitDate) {
      throw new Error(
        `Missing appointment data in data/make_Apt.csv row ${rowNumber}.`,
      );
    }

    if (!isHealthcareProgram(program)) {
      throw new Error(
        `Unsupported healthcare program "${program}" in data/make_Apt.csv row ${rowNumber}.`,
      );
    }

    if (!isValidDate(visitDate)) {
      throw new Error(
        `Invalid visit date "${visitDate}" in data/make_Apt.csv row ${rowNumber}; expected YYYY-MM-DD.`,
      );
    }

    return {
      testId,
      facility,
      program,
      visitDate,
    };
  });
}
