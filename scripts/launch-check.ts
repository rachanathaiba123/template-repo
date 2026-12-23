import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateLaunchReadiness } from "../src/lib/compliance/launch-check";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const report = validateLaunchReadiness(rootDir);

for (const check of report.checks) {
  if (check.ok) {
    console.log(`PASS ${check.name}`);
  } else {
    console.error(`FAIL ${check.name}`);
    for (const error of check.errors) {
      console.error(`  - ${error}`);
    }
  }
}

if (!report.ok) {
  console.error(
    "\nLaunch readiness check failed. Resolve the findings above (see docs/legal/README.md).",
  );
  process.exitCode = 1;
} else {
  console.log("\nLaunch readiness check passed.");
}
