/**
 * MCP over stdio, with NO SDK.
 *
 * `@modelcontextprotocol/sdk` used to provide this, as a devDependency — which was fine while the
 * server only ever ran from a repo checkout. It stopped being fine the moment the server had to
 * reach a consumer who installed the package from npm: `scripts/` is not in `files`, so the only
 * way to run it was `git clone`, and a dependency added to `jenosize-ui` for the SDK would be
 * installed by every app that wanted a Button.
 *
 * The whole transport is below because it is genuinely small: MCP stdio is JSON-RPC 2.0 in
 * newline-delimited JSON on stdin/stdout, and the server side of it is a handshake plus two
 * methods. Zero dependencies is what lets the bin ship inside `dist/`.
 *
 * Two invariants the protocol will not forgive:
 *   - **stdout carries ONLY protocol frames.** Every log goes to stderr. One stray `console.log`
 *     and the client's parser desynchronises on a frame it cannot read.
 *   - **A notification (no `id`) gets NO response.** Replying to one is a protocol violation, and
 *     `notifications/initialized` — sent by every client, immediately — is the one you meet first.
 */

/* Newest first. The client names its version in `initialize`; we echo that back when we know it and
 * fall back to our newest when we do not, which is what the spec prescribes for a mismatch. Kept as
 * a list rather than a single string because a client pinned to an older revision is common and
 * refusing it buys nothing — the three revisions differ in ways this server does not use. */
const SUPPORTED = ["2025-06-18", "2025-03-26", "2024-11-05"];

const isPlainObject = (v) => typeof v === "object" && v !== null && !Array.isArray(v);

/** JSON-RPC error codes, plus MCP's convention that a tool FAILURE is a result, not an error. */
const PARSE_ERROR = -32700;
const INVALID_REQUEST = -32600;
const METHOD_NOT_FOUND = -32601;
const INTERNAL_ERROR = -32603;

/**
 * Serve one MCP session over a duplex pair (defaults to this process's stdio).
 *
 * @param {object} options
 * @param {{ name: string, version: string }} options.serverInfo
 * @param {Record<string, { description: string, inputSchema: object, run: (args: object) => object }>} options.tools
 * @param {NodeJS.ReadableStream} [options.input]
 * @param {NodeJS.WritableStream} [options.output]
 * @returns {Promise<void>} resolves when the input stream ends (the client disconnected)
 */
export function serve({ serverInfo, tools, input = process.stdin, output = process.stdout }) {
  const send = (message) => output.write(`${JSON.stringify(message)}\n`);
  const result = (id, value) => send({ jsonrpc: "2.0", id, result: value });
  const failure = (id, code, message) => send({ jsonrpc: "2.0", id, error: { code, message } });

  /** A tool that throws is reported as a tool RESULT with `isError`, never as a JSON-RPC error —
   * the distinction the spec draws is "the call failed" (the model should see it and can recover)
   * versus "the request was malformed" (the client is broken). Collapsing them hides the first. */
  const callTool = (params) => {
    const name = params?.name;
    const tool = Object.hasOwn(tools, name) ? tools[name] : undefined;
    if (!tool) return { content: [{ type: "text", text: `Unknown tool "${name}". Available: ${Object.keys(tools).join(", ")}` }], isError: true };
    try {
      return tool.run(params?.arguments ?? {});
    } catch (error) {
      return { content: [{ type: "text", text: `Error: ${error?.message ?? String(error)}` }], isError: true };
    }
  };

  const handle = (message) => {
    if (!isPlainObject(message)) return failure(null, INVALID_REQUEST, "Expected a JSON-RPC object.");
    const { id, method } = message;
    // A response/notification has no method; a notification has no id. Neither is answered — and the
    // `id == null` test is deliberate, since id 0 is a legal request id that `!id` would swallow.
    const isNotification = id === undefined || id === null;
    if (typeof method !== "string") return isNotification ? undefined : failure(id, INVALID_REQUEST, "Missing `method`.");

    switch (method) {
      case "initialize": {
        const asked = message.params?.protocolVersion;
        return result(id, {
          protocolVersion: SUPPORTED.includes(asked) ? asked : SUPPORTED[0],
          capabilities: { tools: {} },
          serverInfo,
        });
      }
      case "ping":
        return result(id, {});
      case "tools/list":
        return result(id, {
          tools: Object.entries(tools).map(([name, t]) => ({ name, description: t.description, inputSchema: t.inputSchema })),
        });
      case "tools/call":
        return result(id, callTool(message.params));
      default:
        // Every `notifications/*` lands here, which is exactly right: unanswered.
        return isNotification ? undefined : failure(id, METHOD_NOT_FOUND, `Unknown method "${method}".`);
    }
  };

  return new Promise((resolve) => {
    /* Frames are newline-delimited, and a chunk boundary falls wherever the OS pipe put it — so a
     * frame arrives split, or three arrive together. Buffer until a newline; never assume one
     * chunk is one message. */
    let buffer = "";
    input.setEncoding("utf8");
    input.on("data", (chunk) => {
      buffer += chunk;
      let cut;
      while ((cut = buffer.indexOf("\n")) !== -1) {
        const line = buffer.slice(0, cut).trim();
        buffer = buffer.slice(cut + 1);
        if (!line) continue;
        let parsed;
        try {
          parsed = JSON.parse(line);
        } catch {
          failure(null, PARSE_ERROR, "Invalid JSON.");
          continue;
        }
        try {
          // An array is a JSON-RPC batch. 2025-06-18 removed batching, but an older client may
          // still send one and handling it is two lines.
          if (Array.isArray(parsed)) for (const one of parsed) handle(one);
          else handle(parsed);
        } catch (error) {
          failure(isPlainObject(parsed) ? (parsed.id ?? null) : null, INTERNAL_ERROR, error?.message ?? String(error));
        }
      }
    });
    input.on("end", resolve);
    input.on("close", resolve);
  });
}
