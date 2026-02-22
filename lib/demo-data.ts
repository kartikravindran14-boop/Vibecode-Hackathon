/**
 * Demo data - pure HTML with Tailwind classes for live preview rendering.
 */

export interface DemoStep {
  summary: string;
  reasoning: string;
  code: string;
  delay: number;
}

export const DEMO_STEPS: DemoStep[] = [
  {
    summary: 'Building dark navigation with glassmorphism',
    reasoning:
      'Starting with the nav because it anchors the visual hierarchy. Using fixed positioning with backdrop-blur for glassmorphism — this creates depth while keeping navigation accessible during scroll. Gradient text on the brand name draws the eye.',
    code: `
<!-- Navigation -->
<nav class="fixed top-0 w-full z-50 backdrop-blur-xl bg-black/40 border-b border-white/5">
  <div class="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
    <div class="text-2xl font-bold bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
      Acme AI
    </div>
    <div class="flex items-center gap-6">
      <a href="#features" class="text-sm text-gray-300 hover:text-white transition">Features</a>
      <a href="#pricing" class="text-sm text-gray-300 hover:text-white transition">Pricing</a>
      <a href="#" class="text-sm text-gray-300 hover:text-white transition">Docs</a>
      <button class="bg-purple-600 hover:bg-purple-500 px-5 py-2 rounded-lg text-sm text-white font-medium transition shadow-lg shadow-purple-500/20">
        Get Started
      </button>
    </div>
  </div>
</nav>
`,
    delay: 600,
  },
  {
    summary: 'Creating hero section with gradient headline',
    reasoning:
      'Full-height hero with gradient background because it makes an immediate visual impact. Using bg-gradient-to-b from dark gray through black for depth. Dual CTAs (primary + secondary) follow the proven SaaS pattern: primary for action-ready users, secondary for info-seekers. Scale of text is deliberately large (text-7xl) for maximum punch.',
    code: `
<!-- Hero Section -->
<section class="min-h-screen bg-gradient-to-b from-gray-900 via-black to-gray-900 flex items-center justify-center px-6 pt-20">
  <div class="text-center max-w-5xl mx-auto">
    <span class="inline-block px-4 py-2 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-300 text-sm font-medium mb-8">
      ✨ Now with AI-powered workflows
    </span>
    <h1 class="text-5xl md:text-7xl font-bold leading-tight mb-6 text-white">
      Build Products
      <br />
      <span class="bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent">
        10x Faster
      </span>
    </h1>
    <p class="text-xl text-gray-400 max-w-2xl mx-auto mb-10 leading-relaxed">
      The all-in-one platform that combines AI automation, real-time collaboration,
      and intelligent analytics to supercharge your team's productivity.
    </p>
    <div class="flex gap-4 justify-center flex-wrap">
      <button class="bg-purple-600 hover:bg-purple-500 text-white px-8 py-4 rounded-xl text-lg font-semibold shadow-lg shadow-purple-500/25 transition">
        Start Free Trial
      </button>
      <button class="border border-gray-600 hover:border-gray-400 text-gray-300 hover:text-white px-8 py-4 rounded-xl text-lg font-medium transition">
        Watch Demo →
      </button>
    </div>
  </div>
</section>
`,
    delay: 1200,
  },
  {
    summary: 'Designing feature cards with hover interactivity',
    reasoning:
      'Three-column grid for features because it creates visual symmetry and collapses gracefully on mobile. Each card uses glassmorphism (bg-gray-800/50 + backdrop-blur) for depth. Hover animations on the border and title text create engagement without being distracting. Emoji icons are fast to implement — swap for custom SVGs in production.',
    code: `
<!-- Features Section -->
<section id="features" class="py-24 px-6 bg-black">
  <div class="max-w-6xl mx-auto">
    <h2 class="text-4xl font-bold text-center mb-4 text-white">Everything You Need</h2>
    <p class="text-gray-400 text-center mb-16 text-lg max-w-2xl mx-auto">Powerful features designed to accelerate your workflow and eliminate busywork</p>
    <div class="grid md:grid-cols-3 gap-6">
      <div class="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-2xl p-8 hover:border-purple-500/30 transition group">
        <div class="text-4xl mb-4">⚡</div>
        <h3 class="text-xl font-semibold mb-3 text-white group-hover:text-purple-300 transition">Lightning Fast</h3>
        <p class="text-gray-400 leading-relaxed">Sub-second response times powered by edge computing and smart caching strategies.</p>
      </div>
      <div class="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-2xl p-8 hover:border-purple-500/30 transition group">
        <div class="text-4xl mb-4">🤖</div>
        <h3 class="text-xl font-semibold mb-3 text-white group-hover:text-purple-300 transition">AI Automation</h3>
        <p class="text-gray-400 leading-relaxed">Automate repetitive tasks with intelligent workflows that learn your patterns.</p>
      </div>
      <div class="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-2xl p-8 hover:border-purple-500/30 transition group">
        <div class="text-4xl mb-4">📊</div>
        <h3 class="text-xl font-semibold mb-3 text-white group-hover:text-purple-300 transition">Smart Analytics</h3>
        <p class="text-gray-400 leading-relaxed">Real-time dashboards with predictive insights and customizable reports.</p>
      </div>
      <div class="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-2xl p-8 hover:border-purple-500/30 transition group">
        <div class="text-4xl mb-4">🔒</div>
        <h3 class="text-xl font-semibold mb-3 text-white group-hover:text-purple-300 transition">Enterprise Security</h3>
        <p class="text-gray-400 leading-relaxed">SOC2 compliant with end-to-end encryption and role-based access control.</p>
      </div>
      <div class="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-2xl p-8 hover:border-purple-500/30 transition group">
        <div class="text-4xl mb-4">🔌</div>
        <h3 class="text-xl font-semibold mb-3 text-white group-hover:text-purple-300 transition">API First</h3>
        <p class="text-gray-400 leading-relaxed">RESTful APIs and webhooks for seamless integration with your existing stack.</p>
      </div>
      <div class="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-2xl p-8 hover:border-purple-500/30 transition group">
        <div class="text-4xl mb-4">🌍</div>
        <h3 class="text-xl font-semibold mb-3 text-white group-hover:text-purple-300 transition">Global Scale</h3>
        <p class="text-gray-400 leading-relaxed">Multi-region deployment with 99.99% uptime SLA and automatic failover.</p>
      </div>
    </div>
  </div>
</section>
`,
    delay: 1400,
  },
  {
    summary: 'Building pricing tiers with highlighted Pro plan',
    reasoning:
      'Three pricing tiers is the SaaS standard — anchoring psychology makes the middle tier look like the best value. Pro plan is visually emphasized with scale-105, purple border, and a "Most Popular" badge. Green checkmarks for features enable quick scanning. Enterprise uses "Custom" pricing to signal flexibility for larger deals.',
    code: `
<!-- Pricing Section -->
<section id="pricing" class="py-24 px-6 bg-gradient-to-b from-black to-gray-900">
  <div class="max-w-5xl mx-auto">
    <h2 class="text-4xl font-bold text-center mb-4 text-white">Simple, Transparent Pricing</h2>
    <p class="text-gray-400 text-center mb-16 text-lg">Start free. Scale when you're ready.</p>
    <div class="grid md:grid-cols-3 gap-8 items-start">
      <!-- Free -->
      <div class="rounded-2xl p-8 border bg-gray-800/30 border-gray-700/50 hover:border-gray-600 transition">
        <h3 class="text-xl font-semibold mb-2 text-white">Free</h3>
        <div class="text-4xl font-bold mb-1 text-white">$0</div>
        <p class="text-gray-500 text-sm mb-6">per month</p>
        <ul class="space-y-3 mb-8">
          <li class="flex items-center gap-2 text-gray-300 text-sm"><span class="text-green-400">✓</span> 5 projects</li>
          <li class="flex items-center gap-2 text-gray-300 text-sm"><span class="text-green-400">✓</span> 1GB storage</li>
          <li class="flex items-center gap-2 text-gray-300 text-sm"><span class="text-green-400">✓</span> Community support</li>
        </ul>
        <button class="w-full py-3 rounded-lg font-medium border border-gray-600 text-gray-300 hover:text-white hover:border-gray-400 transition">Get Started</button>
      </div>
      <!-- Pro (highlighted) -->
      <div class="rounded-2xl p-8 border bg-purple-600/10 border-purple-500/50 scale-105 shadow-xl shadow-purple-500/10 relative">
        <div class="absolute -top-3 left-1/2 -translate-x-1/2 bg-purple-600 text-white text-xs font-bold px-4 py-1 rounded-full">Most Popular</div>
        <h3 class="text-xl font-semibold mb-2 text-white">Pro</h3>
        <div class="text-4xl font-bold mb-1 text-white">$29</div>
        <p class="text-gray-500 text-sm mb-6">per month</p>
        <ul class="space-y-3 mb-8">
          <li class="flex items-center gap-2 text-gray-300 text-sm"><span class="text-green-400">✓</span> Unlimited projects</li>
          <li class="flex items-center gap-2 text-gray-300 text-sm"><span class="text-green-400">✓</span> 100GB storage</li>
          <li class="flex items-center gap-2 text-gray-300 text-sm"><span class="text-green-400">✓</span> Priority support</li>
          <li class="flex items-center gap-2 text-gray-300 text-sm"><span class="text-green-400">✓</span> API access</li>
        </ul>
        <button class="w-full py-3 rounded-lg font-medium bg-purple-600 hover:bg-purple-500 text-white transition shadow-lg shadow-purple-500/20">Start Free Trial</button>
      </div>
      <!-- Enterprise -->
      <div class="rounded-2xl p-8 border bg-gray-800/30 border-gray-700/50 hover:border-gray-600 transition">
        <h3 class="text-xl font-semibold mb-2 text-white">Enterprise</h3>
        <div class="text-4xl font-bold mb-1 text-white">Custom</div>
        <p class="text-gray-500 text-sm mb-6">let's talk</p>
        <ul class="space-y-3 mb-8">
          <li class="flex items-center gap-2 text-gray-300 text-sm"><span class="text-green-400">✓</span> Everything in Pro</li>
          <li class="flex items-center gap-2 text-gray-300 text-sm"><span class="text-green-400">✓</span> Unlimited storage</li>
          <li class="flex items-center gap-2 text-gray-300 text-sm"><span class="text-green-400">✓</span> SSO & SAML</li>
          <li class="flex items-center gap-2 text-gray-300 text-sm"><span class="text-green-400">✓</span> Custom SLA</li>
        </ul>
        <button class="w-full py-3 rounded-lg font-medium border border-gray-600 text-gray-300 hover:text-white hover:border-gray-400 transition">Contact Sales</button>
      </div>
    </div>
  </div>
</section>
`,
    delay: 1400,
  },
  {
    summary: 'Adding footer with links and copyright',
    reasoning:
      'Keeping the footer minimal with essential links only — over-engineered footers don\'t improve conversion. Gradient logo creates visual bookending with the navbar. Using flex layout that stacks on mobile (flex-col → md:flex-row).',
    code: `
<!-- Footer -->
<footer class="border-t border-gray-800 py-12 px-6 bg-gray-900">
  <div class="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
    <div class="text-2xl font-bold bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
      Acme AI
    </div>
    <div class="flex gap-8 text-gray-400 text-sm">
      <a href="#" class="hover:text-white transition">Privacy</a>
      <a href="#" class="hover:text-white transition">Terms</a>
      <a href="#" class="hover:text-white transition">Documentation</a>
      <a href="#" class="hover:text-white transition">GitHub</a>
    </div>
    <div class="text-gray-500 text-sm">© 2026 Acme AI. All rights reserved.</div>
  </div>
</footer>
`,
    delay: 600,
  },
];

export const DEMO_PROMPT_SUGGESTIONS = [
  'Build a Netflix clone landing page with dark theme',
  'Create a modern SaaS pricing page with glassmorphism',
  'Design a developer portfolio with project cards',
  'Build a restaurant website with menu and reservations',
];
