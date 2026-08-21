#!/usr/bin/env node
/**
 * `pnpm mcp` — kept as the documented dev entrypoint.
 *
 * The server itself lives in `scripts/mcp/`, because the SAME implementation is bundled to
 * `dist/mcp.js` and published as the `jenosize-ui-mcp` bin. Two files that both "are the server"
 * would drift; this one is a door.
 */
import "./mcp/bin.mjs";
