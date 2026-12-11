// import { test } from "@playwright/test";
// import chalk from "chalk";

// type Level = "log" | "info" | "warn" | "error";

// export async function log(level: Level, message: string) {
//     const plainLine = `[${level.toUpperCase()}]: ${message}`;
//     let coloredLine = plainLine;

//     // Pick color based on log level
//     switch (level) {
//         case "info":
//             coloredLine = chalk.blue(plainLine);
//             break;

//         case "warn":
//             coloredLine = chalk.yellow(plainLine);
//             break;

//         case "error":
//             coloredLine = chalk.red(plainLine);
//             break;

//         default:
//             coloredLine = chalk.white(plainLine);
//     }

//     // Print colored text in terminal
//     (console[level] || console.log)(coloredLine);

//     // Send plain text to Allure
//     await test.step(plainLine, async () => {});
// }
import { test } from "@playwright/test";
import chalk from "chalk";

type Level = "log" | "info" | "warn" | "error";

export async function log(level: Level, message: string) {

    const logMessage = `[${level.toUpperCase()}] ${message}`;

    if (level === "info") {
        console.log(chalk.blue(logMessage));
    }
    else if (level === "warn") {
        console.log(chalk.yellow(logMessage));
    }
    else if (level === "error") {
        console.log(chalk.red(logMessage));
    }
    else {
        console.log(chalk.white(logMessage));
    }

    // Add to Playwright/Allure report
    await test.step(logMessage, async () => {});
}
