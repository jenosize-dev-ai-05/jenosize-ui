/**
 * LM-judge visual-fidelity eval — the non-deterministic half of the verification
 * layer. For each (component, state) with both a reference (Untitled UI crop) and
 * a candidate (our render), Claude scores the candidate against the reference on a
 * 6-axis rubric and we gate on overall >= 0.9 (each axis >= 0.85).
 *
 * On-demand only (tokens + network + ANTHROPIC_API_KEY):
 *   ANTHROPIC_API_KEY=… pnpm tsx scripts/capture-candidates.ts && pnpm tsx scripts/visual-judge.ts
 */
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import process from "node:process";

import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";

const MODEL = "claude-opus-4-8";
const OVERALL_GATE = 0.9;
const AXIS_GATE = 0.85;

const REFERENCE_DIR = join(process.cwd(), "tests/visual/reference");
const CANDIDATE_DIR = join(process.cwd(), "tests/visual/candidates");
const REPORT = join(process.cwd(), "tests/visual/report.json");

const RubricSchema = z.object({
  spacing: z.number().min(0).max(1),
  color: z.number().min(0).max(1),
  radius: z.number().min(0).max(1),
  shadow: z.number().min(0).max(1),
  typography: z.number().min(0).max(1),
  states: z.number().min(0).max(1),
  overall: z.number().min(0).max(1),
  notes: z.string(),
});
type Rubric = z.infer<typeof RubricSchema>;

const RUBRIC_TEXT = [
  "You are a meticulous design-system reviewer. The FIRST image is the Untitled UI REFERENCE.",
  "The SECOND image is OUR candidate component. Score how closely the candidate matches the reference 1:1",
  "on each axis from 0 (wrong) to 1 (pixel-faithful): spacing (height/padding/gaps), color, radius,",
  "shadow, typography (size/weight/tracking), states (any hover/focus/disabled affordances visible).",
  "`overall` is your holistic 1:1 fidelity score. Put concrete deltas in `notes`. Call report_score exactly once.",
].join(" ");

async function pairs(): Promise<Array<{ component: string; state: string }>> {
  const out: Array<{ component: string; state: string }> = [];
  let components: string[] = [];
  try {
    components = (await readdir(REFERENCE_DIR, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name);
  } catch {
    return out;
  }
  for (const component of components) {
    for (const file of await readdir(join(REFERENCE_DIR, component))) {
      if (file.endsWith(".png")) out.push({ component, state: file.replace(/\.png$/, "") });
    }
  }
  return out;
}

async function toBase64(path: string): Promise<string | undefined> {
  try {
    return (await readFile(path)).toString("base64");
  } catch {
    return undefined;
  }
}

async function main() {
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("[judge] ANTHROPIC_API_KEY is required.");
    process.exit(1);
  }
  const client = new Anthropic();
  const inputSchema = z.toJSONSchema(RubricSchema);

  const results: Array<{ component: string; state: string; score?: Rubric; skipped?: string }> = [];

  for (const { component, state } of await pairs()) {
    const ref = await toBase64(join(REFERENCE_DIR, component, `${state}.png`));
    const cand = await toBase64(join(CANDIDATE_DIR, component, `${state}.png`));
    if (!ref || !cand) {
      results.push({ component, state, skipped: "missing reference or candidate" });
      continue;
    }

    const message = await client.messages.create({
      model: MODEL,
      max_tokens: 2000,
      tools: [{ name: "report_score", description: "Report the fidelity rubric.", input_schema: inputSchema as Anthropic.Tool.InputSchema }],
      tool_choice: { type: "tool", name: "report_score" },
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: "image/png", data: ref } },
            { type: "image", source: { type: "base64", media_type: "image/png", data: cand } },
            { type: "text", text: RUBRIC_TEXT },
          ],
        },
      ],
    });

    const toolUse = message.content.find((block) => block.type === "tool_use");
    const score = RubricSchema.parse(toolUse && "input" in toolUse ? toolUse.input : {});
    results.push({ component, state, score });
    console.warn(`[judge] ${component}/${state}: overall=${score.overall} ${score.notes}`);
  }

  await writeFile(REPORT, JSON.stringify(results, null, 2));

  const failures = results.filter((r) => {
    if (!r.score) return false; // skipped pairs don't fail the gate
    const { overall, notes: _notes, ...axes } = r.score;
    return overall < OVERALL_GATE || Object.values(axes).some((v) => v < AXIS_GATE);
  });

  if (results.every((r) => r.skipped)) {
    console.warn("[judge] nothing to judge (no reference+candidate pairs). Add references first.");
    return;
  }

  if (failures.length > 0) {
    console.error(`[judge] ${failures.length} component(s) below the 1:1 gate:`);
    for (const f of failures) console.error(`  - ${f.component}/${f.state}: overall=${f.score?.overall}`);
    process.exit(1);
  }
  console.warn("[judge] all judged components meet the Untitled UI 1:1 gate ✓");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
