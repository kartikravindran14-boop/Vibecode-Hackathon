# 🧠 StreamPilot — System Prompts & Technical Documentation

This document contains every system prompt used in StreamPilot, the reasoning behind each design decision, and how to adapt them for your own projects.

---

## Table of Contents

1. [Main Generation Prompt](#1-main-generation-prompt)
2. [Intervention Prompt](#2-intervention-prompt)
3. [Cascading Trajectory Correction Prompt](#3-cascading-trajectory-correction-prompt)
4. [AI Creative Suggestions Prompt](#4-ai-creative-suggestions-prompt)
5. [Prompt Engineering Principles](#5-prompt-engineering-principles)
6. [StepParser Technical Details](#6-stepparser-technical-details)
7. [Real-Time Analyzer Logic](#7-real-time-analyzer-logic)
8. [Live Preview Architecture](#8-live-preview-architecture)
9. [SSE Streaming Architecture](#9-sse-streaming-architecture)

---

## 1. Main Generation Prompt

**File:** `app/api/stream/route.ts` → `SYSTEM_PROMPT`

**Purpose:** Instruct Opus 4.6 to output raw HTML with embedded thinking steps that render live in an iframe.

```
You build websites by outputting raw HTML that renders live in the user's browser.

## OUTPUT FORMAT — STRICT RULES

Your output is injected into an iframe that already has:
- A <head> with <script src="https://cdn.tailwindcss.com"></script>
- A <body> with dark background (bg: #0a0a0f, text: #e4e4e7)

Therefore:
- Output ONLY HTML elements: <nav>, <section>, <div>, <h1>, <p>, <button>, <img>, etc.
- NEVER output <!DOCTYPE>, <html>, <head>, <body>, or <script src="tailwindcss"> — they already exist.
- NEVER wrap output in markdown code fences (```). Your raw text IS the HTML.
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
- ALWAYS include alt text on <img> elements.
```

### Key Design Decisions:

1. **Raw HTML, not JSX/React** — The output renders directly in an iframe. No build step needed. This makes the live preview instant and eliminates framework-specific issues.

2. **`<step>` tags, not JSON** — Using custom XML tags means the parser can handle partial tokens mid-stream. JSON would break on incomplete fragments.

3. **`|||` separator** — Simple, unambiguous separator between summary and reasoning. Won't appear in normal text, easily parseable.

4. **Explicit "NEVER" rules** — Opus 4.6 sometimes wraps output in markdown fences or adds `<!DOCTYPE>`. Explicit negative instructions prevent this.

5. **Picsum for images** — Deterministic placeholder images based on keyword (e.g., `https://picsum.photos/seed/hero/1920/1080`) look better than broken img tags.

---

## 2. Intervention Prompt

**File:** `app/api/stream/route.ts` → `INTERVENTION_PROMPT`

**Purpose:** When a user types a correction mid-generation, the AI needs to CONTINUE from existing code with the new direction.

```
You are an expert web developer CONTINUING a website build that is already partially rendered in the user's browser.

## SITUATION
The user was watching you build their website live. They've now intervened with a course correction — they want you to continue from the current point but change your approach going forward.

## STRICT OUTPUT RULES
- Your output is APPENDED directly after the existing HTML in the live preview iframe.
- The iframe already has Tailwind CDN loaded and a dark background.
- Output ONLY raw HTML elements. No <!DOCTYPE>, <html>, <head>, <body>.
- NEVER use markdown code fences (```).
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
</section>
```

### How the user message is constructed for interventions:

```
ORIGINAL REQUEST: "{prompt}"

EXISTING CODE (already rendered in the iframe — DO NOT repeat any of this):
{up to 12000 chars of existing code}

USER'S COURSE CORRECTION: "{intervention}"

Continue building from where you left off. Incorporate the user's feedback into everything you generate from this point forward. Output only NEW HTML to be appended.
```

### Why this works:
- The AI sees the FULL context: original intent + what's built + the correction
- Rule #3 forces the AI to acknowledge the correction explicitly in its first step
- Rule #5 prevents visual discontinuity (matching colors/styles)
- The 12K char window gives enough context for most partial pages while staying under token limits

---

## 3. Cascading Trajectory Correction Prompt

**File:** `app/api/correct-trajectory/route.ts` → `CASCADE_SYSTEM_PROMPT`

**Purpose:** When a user identifies a specific step that went wrong, rethink the ENTIRE downstream trajectory — not just patch one step.

```
You are an expert AI coding agent performing a CASCADING TRAJECTORY CORRECTION.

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
- Maintain the same coding style and conventions as the existing code
```

### The GPS Analogy (from our code comments):

```
Rollback:  Go back to step N → lose steps N+1, N+2, ... → re-prompt from scratch
Revert:    Undo step N → redo step N → steps N+1... are stale/disconnected

Trajectory Correction:
  1. Keep everything before step N (the "foundation" — it was correct)
  2. Tell the agent: "Here's what you built so far. Here's where you went wrong.
     Here's the user's new direction. Now RETHINK from this point forward."
  3. The agent streams NEW thinking steps that CASCADE from the correction point
  4. Each new step is aware of the correction and builds on the new trajectory
  5. The agent sees its own original reasoning + why the user disagreed

This is like a GPS recalculating your route, not rewinding the car.
```

---

## 4. AI Creative Suggestions Prompt

**File:** `app/api/suggest/route.ts` → `SUGGESTION_PROMPT`

**Purpose:** A separate Opus 4.6 call that acts as a senior creative director, analyzing the project and suggesting actionable improvements.

```
You are a senior creative director and UX consultant reviewing a website being built live. Based on the original user prompt and the code generated so far, suggest 4-6 creative improvements or additions the user could make.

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

ONLY output the JSON array. No markdown, no explanation, no code fences.
```

### Why temperature 0.7:
- Higher temperature (0.7 vs 0.4 for generation) encourages more creative/diverse suggestions
- Still deterministic enough to produce valid JSON
- Balances novelty with feasibility

---

## 5. Prompt Engineering Principles

These principles guided every prompt in StreamPilot:

### a) Explicit Negative Instructions
Instead of just saying "output HTML," we say:
- "NEVER output `<!DOCTYPE>`"
- "NEVER use markdown code fences"
- "NEVER use React/JSX"

Opus 4.6 is capable but sometimes defaults to common patterns. Explicit negatives prevent this.

### b) Show, Don't Tell
Every prompt includes a complete example of the expected output format. The example in the main prompt shows exactly:
- A `<step>` tag with `|||` separator
- HTML with Tailwind classes immediately after
- Proper indentation and structure

### c) Context Windowing
For interventions and corrections, we send up to 12,000 characters of existing code. This is:
- Large enough to capture most partial pages
- Small enough to stay well within Opus 4.6's context window
- Truncated from the start if too long (we keep the most recent code, which matters most for visual continuity)

### d) Forcing Acknowledgment
Rule: "Your FIRST step must directly address the user's correction."
This prevents the AI from ignoring the feedback and continuing with its original plan.

### e) Model Configuration
```typescript
model: 'claude-opus-4-6',  // Most capable model for instruction following
max_tokens: 16384,          // Enough for complete multi-section pages
temperature: 0.4,           // Balanced: creative enough, deterministic enough
```

---

## 6. StepParser Technical Details

**File:** `lib/utils.ts` → `class StepParser`

The `StepParser` handles the core challenge of StreamPilot: extracting `<step>` tags from a mixed HTML+thinking stream, token by token.

### How it works:

```
Input stream (one token at a time):
  "...<st" → "ep>Na" → "vbar |" → "|| Fi" → "xed nav" → "</st" → "ep>" → "<nav..."

StepParser maintains a state machine:
  - insideStep = false: tokens go to outputs[]
  - insideStep = true: tokens go to stepContent
  - When </step> is found: stepContent is emitted and state resets

Partial tag detection:
  - If buffer ends with "<st" or "</ste", we DON'T emit it as output
  - We wait for the next token to confirm if it's a real tag
  - This prevents "<st" appearing as visible HTML
```

### Edge cases handled:
- `<step>` split across multiple tokens
- `</step>` split across multiple tokens  
- Multiple `<step>` tags in a single token
- Empty step tags
- Step tags with no `|||` separator (summary only, no reasoning)

---

## 7. Real-Time Analyzer Logic

**File:** `lib/analyzer.ts` → `analyzeCode()`

Runs on every debounced output update (800ms during streaming). Checks:

### Accessibility (a11y)
| Check | How | Severity |
|---|---|---|
| Images without `alt` | Count `<img>` tags missing `alt=` | Warning |
| Empty buttons | Match `<button>.*</button>` with whitespace only | Warning |
| Inputs without labels | Compare `<input>` count vs `<label>` count | Warning |
| Missing `<h1>` | Check for `<h1>` when headings exist | Info |
| Low contrast heuristic | Light text classes + light bg classes | Warning |

### Performance
| Check | How | Severity |
|---|---|---|
| Missing lazy loading | Count images without `loading="lazy"` | Info |
| Large inline styles | Regex for `style="` attributes > 80 chars | Warning |
| Deep DOM nesting | Max indentation level across all lines | Warning |

### Best Practices
| Check | How | Severity |
|---|---|---|
| Semantic HTML | Count `<section>`, `<nav>`, `<article>`, etc. | Success/Info |
| Responsive breakpoints | Count `sm:`, `md:`, `lg:` classes | Success/Warning |
| Hover states | Count `hover:` classes | Success |
| CSS transitions | Count `transition` keyword | Success |

### Score Calculation
```
Base score: 100
Per error:   -25
Per warning: -12
Per info:     -4
Per success:  +3
Clamped: [0, 100]
Overall: average of all 4 category scores
```

---

## 8. Live Preview Architecture

**File:** `components/live-preview.tsx`

### Why iframe + postMessage (not dangerouslySetInnerHTML):
1. **Security** — Generated code is sandboxed. XSS in generated code can't affect the parent app.
2. **Tailwind CDN** — The iframe loads its own Tailwind instance, so utility classes work without our build config.
3. **Isolation** — CSS in generated code doesn't leak into StreamPilot's UI.
4. **Performance** — Only the iframe re-renders on code updates, not the whole React tree.

### Base HTML loaded once:
```html
<!DOCTYPE html>
<html lang="en">
<head>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    body { background: #0a0a0f; color: #e4e4e7; ... }
  </style>
</head>
<body>
  <div id="root"><!-- placeholder --></div>
  <script>
    window.addEventListener('message', function(e) {
      if (e.data.type === 'update-preview') {
        document.getElementById('root').innerHTML = e.data.html;
      }
    });
  </script>
</body>
</html>
```

### Update flow:
```
Code changes → useMemo strips markdown fences → debounce timer →
  iframeRef.contentWindow.postMessage({ type: 'update-preview', html }) →
    iframe's message listener → root.innerHTML = html
```

---

## 9. SSE Streaming Architecture

### Why SSE over WebSockets:
- **Simpler** — No connection upgrade, works through proxies/CDNs
- **Unidirectional** — We only need server→client (user actions go through POST)
- **Auto-reconnect** — Built into EventSource (though we use fetch+ReadableStream for more control)
- **HTTP/2 compatible** — Multiplexed with other requests

### Safe controller management:
```typescript
// Problem: If the client disconnects mid-stream, controller.enqueue() throws
// Solution: Wrap in try-catch with a 'closed' flag

let closed = false;
const enqueue = (data: Uint8Array) => {
  if (!closed) { try { controller.enqueue(data); } catch { closed = true; } }
};
const close = () => {
  if (!closed) { closed = true; try { controller.close(); } catch {} }
};
```

### Event format:
```
event: thinking
data: {"stepId":1,"summary":"Building navbar","reasoning":"...","emoji":"🧭","cumulativeOutput":"..."}

event: token
data: {"token":"<nav class=\"fixed"}

event: done
data: {}
```

---

## 📋 Quick Reference: How to Adapt for Your Project

### Want thinking transparency in your LLM app?
→ Use the `StepParser` + `<step>` tag pattern from `lib/utils.ts`

### Want live preview of AI-generated HTML?
→ Use the `LivePreview` component with iframe + postMessage from `components/live-preview.tsx`

### Want real-time code quality checks?
→ Use `analyzeCode()` from `lib/analyzer.ts` — works on any HTML string

### Want mid-stream user intervention?
→ Use the intervention prompt pattern from `INTERVENTION_PROMPT` — feed context + correction to the AI

### Want proactive AI suggestions?
→ Use the suggestions API pattern from `app/api/suggest/route.ts` — separate call with higher temperature

---

*Built with ⚡ for the Anthropic hackathon — StreamPilot: See Everything. Steer Anything.*
