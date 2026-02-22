# ⚡ StreamPilot — Mission Control for AI Code Generation

> **Watch AI build your website live. Diagnose issues in real-time. Intervene mid-generation to change direction — no stopping, no rollbacks.**

StreamPilot is a real-time interactive AI code generation platform powered by **Claude Opus 4.6**. Unlike traditional vibe coding tools where you submit a prompt and wait, StreamPilot gives you the **full control room** — live preview, real-time diagnostics, quality scoring, mid-stream steering, and proactive AI suggestions. All in one screen.

![StreamPilot](https://img.shields.io/badge/Powered_by-Claude_Opus_4.6-8B5CF6?style=for-the-badge) ![Next.js](https://img.shields.io/badge/Next.js-14-000000?style=for-the-badge&logo=next.js) ![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript) ![Tailwind](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=for-the-badge&logo=tailwindcss)

---

## 🏆 What Makes StreamPilot Different?

| Feature | Traditional Tools (Bolt, v0, Emergent) | **StreamPilot** |
|---|---|---|
| Generation model | Prompt → Wait → Result | **Live streaming with step-by-step reasoning** |
| Changing direction | Rollback/Revert (lose all progress) | **Mid-stream intervention** (keep progress, redirect) |
| Transparency | Black box — you see output only | **Full reasoning trace** — WHY the AI chose each approach |
| Quality feedback | After deployment (Lighthouse) | **Real-time diagnostics** as code streams in |
| Creative guidance | None — you're on your own | **AI Suggestions Panel** — Opus 4.6 proactively suggests improvements |
| Voice input | ❌ | ✅ **Web Speech API** for hands-free corrections |
| Export | Copy code | **JSON + Markdown reasoning traces** for agent evaluation |

### The Core Innovation: Mid-Stream Intervention (Not Rollback)

```
Traditional Rollback:
  Step 1 → Step 2 → Step 3 → Step 4 → [Unhappy] → ↩️ Go back to Step 2 → LOSE Steps 3, 4 → Start over

StreamPilot Intervention:
  Step 1 → Step 2 → Step 3 → [Type: "use blue instead of purple"] → AI absorbs feedback →
  Step 4 (now blue!) → Step 5 (matches new direction) → NOTHING LOST
```

The AI sees everything built so far + your correction + your original intent, and **continues with the new trajectory**. Like a GPS recalculating your route, not rewinding the car.

---

## 🖥️ Architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│                        StreamPilot UI                                │
│                                                                      │
│  ┌─────────────┐  ┌──────────────────────┐  ┌───────────────────┐   │
│  │   Step       │  │                      │  │  AI Suggestions   │   │
│  │   Timeline   │  │    Live Preview      │  │  Panel            │   │
│  │              │  │    (iframe +         │  │  (Opus 4.6        │   │
│  │  • Reasoning │  │     postMessage)     │  │   creative        │   │
│  │  • Code view │  │                      │  │   director)       │   │
│  │  • Per-step  │  ├──────────────────────┤  │                   │   │
│  │    intervene │  │  Debug Console       │  │  • UX ideas       │   │
│  │  • Export    │  │  (Real-time          │  │  • Visual tweaks  │   │
│  │    JSON/MD   │  │   diagnostics)       │  │  • Accessibility  │   │
│  └─────────────┘  └──────────────────────┘  │  • One-click apply │   │
│                                              └───────────────────┘   │
│  ┌──────────────────────────────────────────────────────────────┐    │
│  │              Intervention Bar (Text + Voice)                  │    │
│  │  [Stop] [   Type correction while generating...   ] [🎤] [→] │    │
│  └──────────────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────┘
         │                    │                      │
         ▼                    ▼                      ▼
  /api/stream          /api/correct-          /api/suggest
  (SSE streaming)      trajectory             (Creative AI)
  Opus 4.6             (Cascading             Opus 4.6
  + StepParser         correction)            temp=0.7
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- An [Anthropic API key](https://console.anthropic.com/)

### Installation

```bash
git clone https://github.com/kartikravindran14-boop/StreamPilot.git
cd StreamPilot
npm install
```

### Configuration

Create a `.env.local` file:

```env
ANTHROPIC_API_KEY=sk-ant-your-key-here
LLM_MODEL=claude-opus-4-6
```

### Run

```bash
npm run dev
# → http://localhost:3000
```

---

## 📁 Project Structure

```
StreamPilot/
├── app/
│   ├── api/
│   │   ├── stream/route.ts           # Main SSE streaming endpoint
│   │   ├── correct-trajectory/route.ts  # Cascading trajectory correction
│   │   └── suggest/route.ts          # AI creative suggestions
│   ├── page.tsx                      # Main app page (landing + mission control)
│   ├── layout.tsx                    # Root layout with metadata
│   └── globals.css                   # Global styles, animations
├── components/
│   ├── step-timeline.tsx             # Left panel: thinking steps with reasoning
│   ├── live-preview.tsx              # Center: live iframe preview
│   ├── debug-console.tsx             # Bottom: real-time diagnostics
│   ├── intervention-bar.tsx          # Bottom bar: text + voice input
│   ├── suggestions-panel.tsx         # Right panel: AI creative suggestions
│   ├── prompt-history.tsx            # Prompt persistence & reuse
│   ├── thinking-stream.tsx           # Alternative thinking display
│   ├── feedback-panel.tsx            # Feedback input component
│   ├── activity-log.tsx              # Unified activity event feed
│   ├── metrics-panel.tsx             # Quality score dashboard
│   ├── output-panel.tsx              # Code output + export tabs
│   ├── code-output.tsx               # Syntax-highlighted code display
│   └── stats-bar.tsx                 # Session statistics bar
├── lib/
│   ├── types.ts                      # TypeScript interfaces
│   ├── utils.ts                      # StepParser, emoji mapping, tech tags
│   ├── analyzer.ts                   # Real-time code quality analysis engine
│   └── demo-data.ts                  # Demo mode mock data
├── tailwind.config.ts                # Custom theme (surface, brand, accent colors)
├── package.json
└── tsconfig.json
```

---

## 🔧 Key Components — How to Reuse

### 1. `StepParser` — Streaming Tag Parser (`lib/utils.ts`)

Parses `<step>Summary ||| Reasoning</step>` tags from a streaming LLM response, separating thinking from code output in real-time.

```typescript
import { StepParser, parseStepContent } from '@/lib/utils';

const parser = new StepParser();

// Feed tokens as they arrive from LLM stream
stream.on('text', (token) => {
  const { outputs, steps } = parser.processToken(token);
  
  // outputs[] = HTML code tokens to render
  // steps[]   = thinking step descriptions to display
  
  for (const stepText of steps) {
    const { summary, reasoning } = parseStepContent(stepText);
    console.log(`Step: ${summary}`);
    console.log(`Why: ${reasoning}`);
  }
});

// After stream ends, flush any remaining buffer
const remaining = parser.flush();
```

**Why it's useful:** Most LLM streaming parsers handle JSON or markdown. This one handles arbitrary XML-like tags embedded in a mixed stream — useful for any "structured thinking + freeform output" agent pattern.

### 2. `analyzeCode()` — Real-Time Quality Engine (`lib/analyzer.ts`)

Runs accessibility, performance, SEO, and best-practice checks on HTML as it streams in. Returns issues + scores.

```typescript
import { analyzeCode } from '@/lib/analyzer';

const { issues, metrics, scores } = analyzeCode(htmlCode);

// issues: DiagnosticIssue[] — individual problems found
// metrics: { totalLines, elements, images, links, sections, headings }
// scores: { overall, performance, accessibility, bestPractices, seo } — 0-100
```

**Checks performed:**
- 🔍 **Accessibility**: Missing alt text, empty buttons, inputs without labels, heading hierarchy, contrast heuristics
- ⚡ **Performance**: Missing lazy loading, large inline styles, deep DOM nesting
- ✅ **Best Practices**: Semantic HTML usage, responsive breakpoints, hover states, transitions
- 🔎 **SEO**: Missing headings, empty links

### 3. `LivePreview` — Sandboxed Live Rendering (`components/live-preview.tsx`)

Renders HTML in a sandboxed iframe with Tailwind CDN, updated via `postMessage` for security.

```typescript
<LivePreview
  code={outputHtml}
  isStreaming={true}
  onPreviewError={(msg) => console.error('Preview error:', msg)}
/>
```

**Features:**
- Viewport switching (desktop/tablet/mobile)
- Preview vs. Code toggle
- Open in new tab
- Debounced updates (600ms during streaming, 100ms when idle)
- Error forwarding from iframe via `postMessage`

### 4. `InterventionBar` — Voice + Text Mid-Stream Input (`components/intervention-bar.tsx`)

Full intervention input with Web Speech API voice recognition, keyboard shortcuts, and state-aware UI.

```typescript
<InterventionBar
  status={generationStatus}
  onIntervene={(feedback) => handleIntervene(feedback)}
  onStop={() => handleStop()}
  onNewGeneration={() => reset()}
/>
```

### 5. `SuggestionsPanel` — AI Creative Director (`components/suggestions-panel.tsx`)

Separate Opus 4.6 call that analyzes your project and proactively suggests improvements.

```typescript
<SuggestionsPanel
  prompt={originalPrompt}
  currentCode={outputHtml}
  stepCount={steps.length}
  status={generationStatus}
  onApplySuggestion={(suggestion) => applyAsIntervention(suggestion)}
/>
```

---

## 🔌 API Endpoints

### `POST /api/stream` — Main Generation

**SSE stream** that generates HTML with embedded thinking steps.

```bash
curl -N -X POST http://localhost:3000/api/stream \
  -H "Content-Type: application/json" \
  -d '{"prompt": "Build a SaaS landing page"}'
```

**Events emitted:**
- `thinking` — `{ stepId, summary, reasoning, emoji, cumulativeOutput }`
- `token` — `{ token }` (HTML fragment)
- `done` — `{}`
- `error` — `{ message }`

**Intervention mode** (continue from existing code):
```json
{
  "prompt": "Build a SaaS landing page",
  "contextBefore": "<nav>...existing code...</nav>",
  "intervention": "Use blue instead of purple for all accent colors"
}
```

### `POST /api/correct-trajectory` — Cascading Correction

**SSE stream** for rethinking the entire downstream trajectory from a specific step.

```json
{
  "originalPrompt": "Build a Netflix clone",
  "stepSummary": "Purple gradient hero section",
  "stepReasoning": "Chose purple for brand identity",
  "stepOutput": "<section>...hero code...</section>",
  "contextBefore": "<nav>...code before this step...</nav>",
  "contextAfter": "",
  "userCorrection": "Netflix uses red and black, not purple"
}
```

### `POST /api/suggest` — AI Creative Suggestions

Returns 4-6 categorized, actionable suggestions for improving the current project.

```json
// Request
{ "prompt": "Build a portfolio site", "currentCode": "<nav>...", "stepCount": 4 }

// Response
{
  "suggestions": [
    {
      "title": "Add a floating back-to-top button",
      "reason": "Long pages need easy navigation",
      "category": "ux",
      "impact": "medium"
    }
  ]
}
```

---

## 🧠 System Prompts — The Secret Sauce

See **[PROMPTS.md](./PROMPTS.md)** for the complete, documented system prompts that power StreamPilot's generation, intervention, trajectory correction, and creative suggestions.

---

## 📊 How StreamPilot Addresses Common AI Code Gen Failures

| Problem | How StreamPilot Handles It |
|---|---|
| **AI generates the wrong thing** | Mid-stream intervention — correct immediately, don't wait |
| **Hard to tell why AI chose X** | Every step has explicit reasoning with trade-off analysis |
| **Accessibility issues in generated code** | Real-time `analyzeCode()` catches missing alts, labels, contrast |
| **Generated code looks generic** | Suggestions Panel pushes for unique, high-impact improvements |
| **No way to evaluate AI decisions** | JSON/MD export captures full reasoning trace for review |
| **Complex prompts produce bad results** | Cascading trajectory correction — fix the root, regenerate downstream |
| **Voice is faster than typing** | Web Speech API with real-time transcription |
| **Stream crashes on long generations** | `safeEnqueue`/`safeClose` wrappers prevent controller errors |

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 14, React 18, TypeScript 5.7 |
| **Styling** | Tailwind CSS 3.4, custom dark theme, Framer Motion |
| **AI** | Anthropic Claude Opus 4.6 via `@anthropic-ai/sdk` |
| **Streaming** | Server-Sent Events (SSE) with custom `StepParser` |
| **Preview** | Sandboxed iframe with `postMessage` + Tailwind CDN |
| **Voice** | Web Speech API (SpeechRecognition) |
| **Analysis** | Custom real-time code quality engine (`lib/analyzer.ts`) |
| **Icons** | Lucide React |
| **Storage** | LocalStorage for prompt history |

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add amazing feature'`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

---

## 📄 License

MIT License — see [LICENSE](./LICENSE) for details.

---

## 👥 Team

Built with ⚡ for the Anthropic hackathon.

---

<p align="center">
  <b>StreamPilot</b> — See Everything. Steer Anything.<br>
  <i>Mission Control for AI Code Generation</i>
</p>
