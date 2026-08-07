#!/usr/bin/env node
// Empty dist/ before a build.
//
// This used to be tsup's own `clean: true` on the CLIENT config — but tsup.config.ts exports
// THREE configs and tsup runs them concurrently, so that flag was a race: the client dts pass
// deletes every *.d.ts in the shared outDir, and it landed AFTER the server build had already
// written `dist/theme-script.d.ts`. Result: `jenosize-ui/theme-script` shipped with no types.
// One clean, before anything builds, cannot race with the thing it is cleaning.
import { rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
rmSync(join(ROOT, "dist"), { recursive: true, force: true });
