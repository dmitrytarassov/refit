import { test } from "bun:test";

import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

test("history and all downloads use the saved trim", () => {
  const scenario = fileURLToPath(
    new URL("./helpers/check-trim-download.ts", import.meta.url),
  );
  execFileSync(process.execPath, ["--conditions=source", scenario]);
});
