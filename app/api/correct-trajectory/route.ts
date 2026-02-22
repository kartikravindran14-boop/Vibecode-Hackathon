import Anthropic from '@anthropic-ai/sdk';
import { TrajectoryCorrectionRequest } from '@/lib/types';
import { StepParser, getEmojiForStep, parseStepContent } from '@/lib/utils';

/**
 * CASCADING TRAJECTORY CORRECTION
 *
 * This is NOT rollback. Here's what makes it fundamentally different:
 *
 * Rollback:  Go back to step N → lose steps N+1, N+2, ... → re-prompt from scratch
 * Revert:    Undo step N → redo step N → steps N+1... are stale/disconnected
 *
 * Trajectory Correction:
 *   1. Keep everything before step N (the "foundation" — it was correct)
 *   2. Tell the agent: "Here's what you built so far. Here's where you went wrong.
 *      Here's the user's new direction. Now RETHINK from this point forward."
 *   3. The agent streams NEW thinking steps that CASCADE from the correction point
 *   4. Each new step is aware of the correction and builds on the new trajectory
 *   5. The agent sees its own original reasoning + why the user disagreed
 *
 * The key insight: the agent doesn't just redo one step — it reconsiders its
 * ENTIRE downstream plan. Step N changes? Steps N+1, N+2, N+3 all get new
 * reasoning that accounts for the course correction.
 *
 * This is like a GPS recalculating your route, not rewinding the car.
 */

const CASCADE_SYSTEM_PROMPT = `You are an expert AI coding agent performing a CASCADING TRAJECTORY CORRECTION.

CONTEXT: You previously generated code for a user. They were watching your thinking process in real-time and DISAGREED with your approach at a specific step. They've provided feedback on how to change your thinking direction.

You now need to RETHINK your approach FROM THAT STEP FORWARD. This means:
1. You have the code that was correct BEFORE the problematic step (the foundation)
2. You know what approach you originally took (and why the user disagreed)
3. You have the user's new direction
4. You must now generate NEW code from the correction point onward — with a completely different trajectory

CRITICAL: Structure your work in clear steps using <step> tags, exactly like the original generation:

<step>Short summary (max 10 words) ||| Detailed reasoning: WHY this new approach is better than what you originally did. Reference the user's correction and explain how this step addresses their feedback. 2-3 sentences.</step>

Then output the code for that step.

RULES:
- Your first step MUST directly address the user's correction
- Subsequent steps should CASCADE from the new direction — they are downstream consequences
- Each step's reasoning must explain how it follows from the corrected trajectory
- Do NOT repeat code from the "foundation" (contextBefore) — only generate NEW code from the correction point
- Write clean, production-quality code
- 3-8 steps depending on how much needs to change
- Maintain the same coding style and conventions as the existing code`;

export async function POST(req: Request) {
  const body: TrajectoryCorrectionRequest = await req.json();

  const hasApiKey = process.env.ANTHROPIC_API_KEY;
  if (!hasApiKey) {
    return Response.json({ error: 'No API key configured' }, { status: 500 });
  }

  const anthropic = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY,
  });

  const encoder = new TextEncoder();

  // Send more context for better continuity
  const contextWindow = body.contextBefore.length > 12000
    ? `...TRUNCATED...\n${body.contextBefore.slice(-12000)}`
    : body.contextBefore;

  const userMessage = `ORIGINAL USER PROMPT: "${body.originalPrompt}"

═══ FOUNDATION (correct code already rendered — DO NOT repeat any of it) ═══
${contextWindow}

═══ STEP THAT WENT WRONG ═══
Summary: "${body.stepSummary}"
Original Reasoning: "${body.stepReasoning}"
Original Code:
${body.stepOutput}

═══ USER'S TRAJECTORY CORRECTION ═══
"${body.userCorrection}"

═══ WHAT YOU NEED TO DO ═══
Generate ONLY new HTML from this point forward. The foundation above is already rendered — your output will be appended directly after it. Use <step> tags for thinking. Output raw HTML with Tailwind classes (no markdown fences, no framework syntax).

This isn't just about fixing one step. The user wants a FUNDAMENTALLY DIFFERENT DIRECTION from this point. Every subsequent step should reflect the new trajectory.`;

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;

      const enqueue = (event: string, data: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        } catch {
          closed = true;
        }
      };

      const close = () => {
        if (closed) return;
        closed = true;
        try { controller.close(); } catch { /* already closed */ }
      };

      try {
        const model = process.env.LLM_MODEL || 'claude-opus-4-6';

        const anthropicStream = anthropic.messages.stream({
          model,
          system: CASCADE_SYSTEM_PROMPT,
          messages: [{ role: 'user', content: userMessage }],
          max_tokens: 16384,
          temperature: 0.4,
        });

        const parser = new StepParser();
        let stepId = 1;
        let allOutputTokens = '';

        anthropicStream.on('text', (text) => {
          const { outputs, steps } = parser.processToken(text);

          for (const output of outputs) {
            allOutputTokens += output;
            enqueue('token', { token: output });
          }

          for (const stepText of steps) {
            const { summary, reasoning } = parseStepContent(stepText);
            const emoji = getEmojiForStep(summary);
            enqueue('thinking', {
              stepId,
              summary,
              reasoning,
              emoji,
              cumulativeOutput: allOutputTokens,
            });
            stepId++;
          }
        });

        await anthropicStream.finalMessage();

        const remaining = parser.flush();
        if (remaining) {
          allOutputTokens += remaining;
          enqueue('token', { token: remaining });
        }

        enqueue('done', {});
        close();
      } catch (error: unknown) {
        const err = error as Error & { name?: string };
        if (err.name === 'AbortError') {
          enqueue('aborted', {});
        } else {
          console.error('Cascade correction error:', err.message);
          enqueue('error', { message: err.message || 'Unknown error' });
        }
        close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
