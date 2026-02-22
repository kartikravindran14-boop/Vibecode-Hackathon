import Anthropic from '@anthropic-ai/sdk';

const SUGGESTION_PROMPT = `You are a senior creative director and UX consultant reviewing a website being built live. Based on the original user prompt and the code generated so far, suggest 4-6 creative improvements or additions the user could make.

RULES:
- Each suggestion must be ACTIONABLE and within scope of the current project
- Mix practical improvements (accessibility, UX) with creative ideas (animations, interactions, unique sections)
- Be specific — "Add a floating CTA" is better than "Improve the design"
- Consider what's MISSING from the current build that would make it stand out
- Think about what a senior designer would notice is lacking
- Keep suggestions short — 1 sentence title + 1 sentence reason

RESPOND IN THIS EXACT JSON FORMAT (nothing else):
[
  {
    "title": "Add a floating back-to-top button",
    "reason": "Long pages need easy navigation — a subtle animated button improves UX significantly",
    "category": "ux",
    "impact": "medium"
  }
]

Categories: "ux", "visual", "content", "interaction", "accessibility", "performance"
Impact: "low", "medium", "high"

ONLY output the JSON array. No markdown, no explanation, no code fences.`;

export async function POST(req: Request) {
  const { prompt, currentCode, stepCount } = await req.json();

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return Response.json({ suggestions: [] }, { status: 200 });
  }

  try {
    const anthropic = new Anthropic({ apiKey });
    const model = process.env.LLM_MODEL || 'claude-opus-4-6';

    // Send a snapshot of what's been built so far (limit context to save tokens)
    const codeSnapshot = currentCode.length > 6000
      ? currentCode.slice(0, 3000) + '\n\n... (middle truncated) ...\n\n' + currentCode.slice(-3000)
      : currentCode;

    const response = await anthropic.messages.create({
      model,
      max_tokens: 1024,
      temperature: 0.7, // Higher temp for creative suggestions
      system: SUGGESTION_PROMPT,
      messages: [{
        role: 'user',
        content: `ORIGINAL PROMPT: "${prompt}"

STEPS COMPLETED SO FAR: ${stepCount}

CODE GENERATED SO FAR:
${codeSnapshot}

What creative improvements or additions would make this project stand out? Suggest 4-6 ideas.`
      }],
    });

    // Extract text from response
    const text = response.content
      .filter((b): b is Anthropic.TextBlock => b.type === 'text')
      .map(b => b.text)
      .join('');

    // Parse JSON — handle potential markdown fences
    let cleaned = text.trim();
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
    }

    const suggestions = JSON.parse(cleaned);

    return Response.json({ suggestions });
  } catch (error: unknown) {
    const err = error as Error;
    console.error('Suggestion API error:', err.message);
    return Response.json({ suggestions: [], error: err.message }, { status: 200 });
  }
}
