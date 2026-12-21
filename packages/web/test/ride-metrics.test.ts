import { test } from "bun:test";

import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

test("the dashboard and history use the same power, time and distance", () => {
  const scenario = fileURLToPath(
    new URL("./helpers/check-ride-metrics.ts", import.meta.url),
  );
  execFileSync(process.execPath, ["--conditions=source", scenario]);
});
