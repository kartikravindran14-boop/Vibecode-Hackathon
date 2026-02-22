import Anthropic from '@anthropic-ai/sdk';
import { StepParser, getEmojiForStep, parseStepContent } from '@/lib/utils';
import { DEMO_STEPS } from '@/lib/demo-data';

/**
 * System prompt — produces raw HTML fragments that render live in an iframe.
 * The iframe already has: <!DOCTYPE html>, <html>, <head> with Tailwind CDN, <body>.
 * We only need the inner content (sections, navs, divs, etc.).
 */
const SYSTEM_PROMPT = `You build websites by outputting raw HTML that renders live in the user's browser.

## OUTPUT FORMAT — STRICT RULES

Your output is injected into an iframe that already has:
- A <head> with <script src="https://cdn.tailwindcss.com"></script>
- A <body> with dark background (bg: #0a0a0f, text: #e4e4e7)

Therefore:
- Output ONLY HTML elements: <nav>, <section>, <div>, <h1>, <p>, <button>, <img>, etc.
- NEVER output <!DOCTYPE>, <html>, <head>, <body>, or <script src="tailwindcss"> — they already exist.
- NEVER wrap output in markdown code fences (\`\`\`). Your raw text IS the HTML.
- NEVER use React, JSX, Vue, or any framework syntax.
- Use Tailwind CSS utility classes for all styling.
- For placeholder images use: https://picsum.photos/seed/KEYWORD/WIDTH/HEIGHT
- For icons use SVG or emoji characters.
- Use responsive classes (sm:, md:, lg:, xl:) for mobile-friendly layouts.
- Add hover: and transition classes on interactive elements.

## THINKING STEPS

Before each section of HTML, output a thinking marker in this exact format:

<step>Short summary max 10 words ||| 2-3 sentences explaining WHY you chose this approach. What alternatives did you consider? What design trade-offs did you make?</step>

Then output the HTML for that step with NO other commentary.

## EXAMPLE (complete turn)

<step>Dark glassmorphism navbar with gradient brand ||| Fixed navbar with backdrop-blur creates depth while staying accessible during scroll. Using gradient text on brand name for visual anchor. Chose 4 nav links to avoid crowding.</step>
<nav class="fixed top-0 w-full z-50 backdrop-blur-xl bg-black/40 border-b border-white/5">
  <div class="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
    <div class="text-2xl font-bold bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">Brand</div>
    <div class="flex items-center gap-6">
      <a href="#" class="text-sm text-gray-300 hover:text-white transition">Features</a>
      <a href="#" class="text-sm text-gray-300 hover:text-white transition">Pricing</a>
      <button class="bg-purple-600 hover:bg-purple-500 px-5 py-2 rounded-lg text-sm text-white font-medium transition">Get Started</button>
    </div>
  </div>
</nav>

<step>Full-height hero with gradient headline ||| Full-viewport hero immediately communicates the product's value. Gradient text creates a premium feel. Two CTAs — primary (filled) and secondary (outlined) — follow conversion best practices.</step>
<section class="min-h-screen flex items-center justify-center px-6 pt-20 bg-gradient-to-b from-gray-950 via-gray-900 to-black">
  <div class="text-center max-w-4xl">
    <h1 class="text-5xl md:text-7xl font-bold mb-6 bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">Amazing Product</h1>
    <p class="text-xl text-gray-400 mb-10 max-w-2xl mx-auto">The best tool for modern teams</p>
    <div class="flex flex-col sm:flex-row gap-4 justify-center">
      <button class="bg-purple-600 hover:bg-purple-500 px-8 py-4 rounded-xl text-white font-semibold transition shadow-lg shadow-purple-500/25">Get Started Free</button>
      <button class="border border-gray-600 hover:border-gray-400 px-8 py-4 rounded-xl text-gray-300 hover:text-white transition">Learn More →</button>
    </div>
  </div>
</section>

## GUIDELINES
- Produce 5-8 steps for a complete page.
- Default to dark theme unless user specifies otherwise.
- Prioritize visual quality: gradients, shadows, rounded corners, smooth transitions.
- Use semantic HTML: <nav>, <section>, <article>, <footer>.
- Ensure proper heading hierarchy: one <h1>, then <h2>, <h3>.
- ALWAYS include alt text on <img> elements.`;

/**
 * System prompt for mid-stream interventions.
 * The user typed a correction while watching the live preview.
 * We continue from the existing code with the new direction.
 */
const INTERVENTION_PROMPT = `You are an expert web developer CONTINUING a website build that is already partially rendered in the user's browser.

## SITUATION
The user was watching you build their website live. They've now intervened with a course correction — they want you to continue from the current point but change your approach going forward.

## STRICT OUTPUT RULES
- Your output is APPENDED directly after the existing HTML in the live preview iframe.
- The iframe already has Tailwind CDN loaded and a dark background.
- Output ONLY raw HTML elements. No <!DOCTYPE>, <html>, <head>, <body>.
- NEVER use markdown code fences (\`\`\`).
- NEVER repeat HTML that already exists (shown below as "EXISTING CODE").
- Use <step> tags for thinking transparency (same format as before).

## HOW TO HANDLE THE CORRECTION
1. Read the existing code carefully to understand what's already been built.
2. Read the user's correction to understand what direction they want.
3. Your FIRST <step> must directly address the user's correction — explain how you're incorporating their feedback.
4. Then continue building the remaining sections that haven't been built yet, following the new direction.
5. Make sure your new HTML visually connects with what came before (matching styles, colors, layout).

## EXAMPLE STEP FORMAT
<step>Applying user's color correction to features section ||| The user wants blue tones instead of purple. Switching the gradient and accent colors from purple-500 to blue-500 throughout. This creates better visual cohesion with their brand preferences.</step>
<section class="py-20 px-6 bg-gray-950">
  ...new HTML here...
</section>`;

export async function POST(req: Request) {
  const { prompt, demoMode, contextBefore, intervention } = await req.json();

  const hasApiKey = process.env.ANTHROPIC_API_KEY;
  if (demoMode || !hasApiKey) {
    return handleDemoStream();
  }

  return handleRealStream(prompt, contextBefore, intervention);
}

function handleDemoStream(): Response {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let stepId = 1;
      let cumulativeOutput = '';

      for (const step of DEMO_STEPS) {
        await sleep(step.delay);

        cumulativeOutput += step.code;
        const emoji = getEmojiForStep(step.summary);

        safeEnqueue(controller, encoder, 'thinking', {
          stepId,
          summary: step.summary,
          reasoning: step.reasoning || '',
          emoji,
          cumulativeOutput,
        });

        // Stream code characters
        const chars = step.code.split('');
        let batch = '';
        for (let i = 0; i < chars.length; i++) {
          batch += chars[i];
          if (batch.length >= 8 || i === chars.length - 1) {
            safeEnqueue(controller, encoder, 'token', { token: batch });
            batch = '';
            await sleep(10);
          }
        }

        stepId++;
      }

      safeEnqueue(controller, encoder, 'done', {});
      safeClose(controller);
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

async function handleRealStream(
  prompt: string,
  contextBefore?: string,
  intervention?: string
): Promise<Response> {
  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const encoder = new TextEncoder();

  // Build the appropriate message based on whether this is an intervention
  const isIntervention = contextBefore && intervention;
  const systemPrompt = isIntervention ? INTERVENTION_PROMPT : SYSTEM_PROMPT;

  let userMessage: string;
  if (isIntervention) {
    // Send up to 12000 chars of context — enough for most partial pages
    const contextWindow = contextBefore!.length > 12000
      ? `...TRUNCATED...\n${contextBefore!.slice(-12000)}`
      : contextBefore!;
    userMessage = `ORIGINAL REQUEST: "${prompt}"

EXISTING CODE (already rendered in the iframe — DO NOT repeat any of this):
${contextWindow}

USER'S COURSE CORRECTION: "${intervention}"

Continue building from where you left off. Incorporate the user's feedback into everything you generate from this point forward. Output only NEW HTML to be appended.`;
  } else {
    userMessage = prompt;
  }

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      const enqueue = (data: Uint8Array) => {
        if (!closed) { try { controller.enqueue(data); } catch { closed = true; } }
      };
      const close = () => {
        if (!closed) { closed = true; try { controller.close(); } catch { /* */ } }
      };

      try {
        const model = process.env.LLM_MODEL || 'claude-opus-4-6';

        const anthropicStream = anthropic.messages.stream({
          model,
          system: systemPrompt,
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
            enqueue(encoder.encode(`event: token\ndata: ${JSON.stringify({ token: output })}\n\n`));
          }

          for (const stepText of steps) {
            const { summary, reasoning } = parseStepContent(stepText);
            const emoji = getEmojiForStep(summary);
            enqueue(
              encoder.encode(
                `event: thinking\ndata: ${JSON.stringify({
                  stepId,
                  summary,
                  reasoning,
                  emoji,
                  cumulativeOutput: allOutputTokens,
                })}\n\n`
              )
            );
            stepId++;
          }
        });

        await anthropicStream.finalMessage();

        const remaining = parser.flush();
        if (remaining) {
          allOutputTokens += remaining;
          enqueue(encoder.encode(`event: token\ndata: ${JSON.stringify({ token: remaining })}\n\n`));
        }

        enqueue(encoder.encode(`event: done\ndata: {}\n\n`));
        close();
      } catch (error: unknown) {
        const err = error as Error & { name?: string };
        if (err.name === 'AbortError') {
          enqueue(encoder.encode(`event: aborted\ndata: {}\n\n`));
        } else {
          console.error('Stream error:', err.message);
          enqueue(encoder.encode(`event: error\ndata: ${JSON.stringify({ message: err.message || 'Unknown error' })}\n\n`));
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

function safeEnqueue(controller: ReadableStreamDefaultController, encoder: TextEncoder, event: string, data: unknown) {
  try { controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)); } catch { /* closed */ }
}

function safeClose(controller: ReadableStreamDefaultController) {
  try { controller.close(); } catch { /* already closed */ }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
