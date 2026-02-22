'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { ThoughtStep, GenerationStatus, ActivityEvent, DiagnosticIssue } from '@/lib/types';
import { analyzeCode } from '@/lib/analyzer';
import { StepTimeline } from '@/components/step-timeline';
import { LivePreview } from '@/components/live-preview';
import { DebugConsole } from '@/components/debug-console';
import { InterventionBar } from '@/components/intervention-bar';
import { SuggestionsPanel } from '@/components/suggestions-panel';
import { PromptHistory, usePromptHistory } from '@/components/prompt-history';
import { DEMO_PROMPT_SUGGESTIONS } from '@/lib/demo-data';
import {
  Zap,
  ArrowRight,
  Eye,
  ChevronDown,
  Mic,
  Brain,
  Crosshair,
  Terminal,
} from 'lucide-react';

export default function Home() {
  // ─── Core State ───
  const [prompt, setPrompt] = useState('');
  const [status, setStatus] = useState<GenerationStatus>('idle');
  const [steps, setSteps] = useState<ThoughtStep[]>([]);
  const [output, setOutput] = useState('');
  const [originalPrompt, setOriginalPrompt] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [tokenCount, setTokenCount] = useState(0);
  const [interventionCount, setInterventionCount] = useState(0);

  // ─── Diagnostics ───
  const [activityEvents, setActivityEvents] = useState<ActivityEvent[]>([]);
  const [diagnosticIssues, setDiagnosticIssues] = useState<DiagnosticIssue[]>([]);

  // ─── Refs ───
  const abortControllerRef = useRef<AbortController | null>(null);
  const promptInputRef = useRef<HTMLTextAreaElement>(null);
  const analyzerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevIssueKeysRef = useRef<Set<string>>(new Set());

  // ─── Prompt History ───
  const { addEntry: addHistoryEntry } = usePromptHistory();

  // ─── Activity Log Helper ───
  const addActivity = useCallback((event: Omit<ActivityEvent, 'id' | 'timestamp'>) => {
    setActivityEvents(prev => [...prev, {
      ...event,
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
    }]);
  }, []);

  // ─── Real-Time Code Analysis (debounced) ───
  useEffect(() => {
    if (!output || output.trim().length < 10) return;

    if (analyzerTimerRef.current) clearTimeout(analyzerTimerRef.current);
    analyzerTimerRef.current = setTimeout(() => {
      const analysis = analyzeCode(output);
      setDiagnosticIssues(analysis.issues);

      // Add NEW issues to activity log
      const prev = prevIssueKeysRef.current;
      for (const issue of analysis.issues) {
        if (!prev.has(issue.id)) {
          prev.add(issue.id);
          const icon =
            issue.severity === 'error' ? '❌' :
            issue.severity === 'warning' ? '⚠️' :
            issue.severity === 'success' ? '✅' : 'ℹ️';
          addActivity({
            type: 'issue',
            icon,
            title: issue.message,
            detail: issue.suggestion,
            severity: issue.severity,
          });
        }
      }
    }, 800);

    return () => { if (analyzerTimerRef.current) clearTimeout(analyzerTimerRef.current); };
  }, [output, addActivity]);

  // ─── Stream Generation ───
  const startGeneration = useCallback(async (
    userPrompt: string,
    contextBefore?: string,
    intervention?: string
  ) => {
    if (abortControllerRef.current) abortControllerRef.current.abort();

    const controller = new AbortController();
    abortControllerRef.current = controller;

    const isIntervention = !!contextBefore && !!intervention;

    if (!isIntervention) {
      // Fresh generation — reset everything
      setSteps([]);
      setOutput('');
      setOriginalPrompt(userPrompt);
      setTokenCount(0);
      setInterventionCount(0);
      setActivityEvents([]);
      setDiagnosticIssues([]);
      prevIssueKeysRef.current = new Set();
      setErrorMessage(null);

      addActivity({ type: 'system', icon: '🚀', title: `Generation started`, detail: userPrompt, severity: 'info' });
    } else {
      addActivity({ type: 'intervention', icon: '🎯', title: `Course correction: "${intervention}"`, severity: 'info' });
    }

    setStatus(isIntervention ? 'correcting' : 'generating');

    let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;

    try {
      const response = await fetch('/api/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: userPrompt,
          demoMode: false,
          contextBefore,
          intervention,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errText = await response.text().catch(() => 'Unknown error');
        throw new Error(`HTTP ${response.status}: ${errText}`);
      }

      reader = response.body?.getReader() ?? null;
      if (!reader) throw new Error('No response stream');

      const decoder = new TextDecoder();
      let sseBuffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        sseBuffer += decoder.decode(value, { stream: true });
        const parts = sseBuffer.split('\n\n');
        sseBuffer = parts.pop() || '';

        for (const part of parts) {
          if (!part.trim()) continue;

          let eventType = '';
          let eventData = '';
          for (const line of part.split('\n')) {
            if (line.startsWith('event: ')) eventType = line.slice(7);
            if (line.startsWith('data: ')) eventData += line.slice(6);
          }
          if (!eventData) continue;

          try {
            const data = JSON.parse(eventData);

            if (eventType === 'token') {
              setOutput(prev => prev + data.token);
              setTokenCount(prev => prev + Math.max(1, Math.ceil(data.token.length / 4)));
            } else if (eventType === 'thinking') {
              // Add step
              setSteps(prev => [
                ...prev,
                {
                  id: data.stepId + (isIntervention ? 1000 : 0), // offset for intervention steps
                  summary: data.summary,
                  reasoning: data.reasoning || '',
                  emoji: data.emoji,
                  rawTokens: '',
                  cumulativeOutput: data.cumulativeOutput || '',
                  stepOutput: '',
                  techTags: [],
                  status: 'completed',
                  timestamp: Date.now(),
                },
              ]);

              // Add to activity log
              addActivity({
                type: 'step',
                icon: data.emoji || '🔄',
                title: data.summary,
                detail: data.reasoning,
                severity: 'info',
                stepId: data.stepId,
              });
            } else if (eventType === 'done') {
              setStatus('done');
              addActivity({ type: 'system', icon: '✅', title: 'Generation complete', severity: 'success' });
            } else if (eventType === 'error') {
              setErrorMessage(data.message || 'An error occurred.');
              setStatus('error');
              addActivity({ type: 'system', icon: '❌', title: `Error: ${data.message || 'Unknown'}`, severity: 'error' });
            }
          } catch { /* malformed JSON */ }
        }
      }

      setStatus(prev => (prev === 'generating' || prev === 'correcting' ? 'done' : prev));
    } catch (error: unknown) {
      const err = error as Error;
      if (err.name === 'AbortError') {
        if (abortControllerRef.current === controller) {
          setStatus('stopped');
          addActivity({ type: 'system', icon: '⏹️', title: 'Generation stopped by user', severity: 'info' });
        }
      } else {
        setErrorMessage(err.message || 'An unexpected error occurred.');
        setStatus('error');
        addActivity({ type: 'system', icon: '❌', title: `Error: ${err.message}`, severity: 'error' });
      }
    } finally {
      if (reader) { try { reader.releaseLock(); } catch { /* */ } }
    }
  }, [addActivity]);

  // ─── Handlers ───

  const handleGenerate = () => {
    if (!prompt.trim()) return;
    startGeneration(prompt.trim());
  };

  const handleStop = useCallback(() => {
    abortControllerRef.current?.abort();
    setStatus('stopped');
  }, []);

  /**
   * Mid-stream intervention: abort current generation, continue with new direction.
   * This is NOT rollback — the existing code is kept as foundation.
   */
  const handleIntervene = useCallback((feedback: string) => {
    abortControllerRef.current?.abort();
    setInterventionCount(prev => prev + 1);

    // Continue from current output with intervention
    const currentOutput = output; // capture current state
    startGeneration(originalPrompt, currentOutput, feedback);
  }, [output, originalPrompt, startGeneration]);

  /**
   * Stop at a specific step — just aborts the stream.
   */
  const handleStopAtStep = useCallback((_stepId: number) => {
    abortControllerRef.current?.abort();
    setStatus('stopped');
    addActivity({ type: 'system', icon: '⏸️', title: `Generation paused at step`, severity: 'info' });
  }, [addActivity]);

  /**
   * Intervene from a specific step — abort current stream and redirect.
   */
  const handleInterveneAtStep = useCallback((_stepId: number, feedback: string) => {
    abortControllerRef.current?.abort();
    setInterventionCount(prev => prev + 1);
    const currentOutput = output;
    startGeneration(originalPrompt, currentOutput, feedback);
  }, [output, originalPrompt, startGeneration]);

  /**
   * Apply a creative suggestion from the AI Suggestions panel.
   * If generating → treat as intervention. If done/stopped → continue from current output.
   */
  const handleApplySuggestion = useCallback((suggestion: string) => {
    const feedbackText = `Apply this suggestion: ${suggestion}`;
    if (status === 'generating' || status === 'correcting') {
      // Mid-stream intervention
      handleIntervene(feedbackText);
    } else if (output) {
      // Generation is done/stopped — continue from current output
      setInterventionCount(prev => prev + 1);
      addActivity({ type: 'intervention', icon: '💡', title: `Suggestion applied: "${suggestion}"`, severity: 'info' });
      startGeneration(originalPrompt, output, feedbackText);
    }
  }, [status, output, originalPrompt, handleIntervene, startGeneration, addActivity]);

  const handleNewGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setStatus('idle');
    setSteps([]);
    setOutput('');
    setPrompt('');
    setOriginalPrompt('');
    setErrorMessage(null);
    setTokenCount(0);
    setInterventionCount(0);
    setActivityEvents([]);
    setDiagnosticIssues([]);
    prevIssueKeysRef.current = new Set();
    promptInputRef.current?.focus();
  };

  const handlePromptKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleGenerate();
    }
  };

  const handlePreviewError = useCallback((message: string) => {
    addActivity({ type: 'issue', icon: '🐛', title: `Preview error: ${message}`, severity: 'error' });
  }, [addActivity]);

  // Keyboard shortcut: ESC to stop
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && (status === 'generating' || status === 'resuming')) handleStop();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [status, handleStop]);

  // Save to history when done
  useEffect(() => {
    if (status === 'done' && originalPrompt && steps.length > 0) {
      addHistoryEntry(originalPrompt, steps.length, interventionCount);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // Export functions
  const handleExportJSON = useCallback(() => {
    const trace = {
      metadata: { tool: 'StreamPilot', exportedAt: new Date().toISOString(), prompt: originalPrompt, interventions: interventionCount },
      steps: steps.map((s, i) => ({
        step: i + 1,
        summary: s.summary,
        reasoning: s.reasoning,
        emoji: s.emoji,
        linesOfCode: (s.cumulativeOutput || '').split('\n').length,
      })),
      diagnostics: diagnosticIssues,
      events: activityEvents,
      output,
    };
    const blob = new Blob([JSON.stringify(trace, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `streampilot-trace-${Date.now()}.json`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
  }, [originalPrompt, interventionCount, steps, diagnosticIssues, activityEvents, output]);

  const handleExportMD = useCallback(() => {
    let md = `# StreamPilot Session Trace\n\n**Prompt:** ${originalPrompt}\n**Interventions:** ${interventionCount}\n**Steps:** ${steps.length}\n\n---\n\n`;
    md += `## Steps\n\n`;
    steps.forEach((s, i) => {
      md += `### ${s.emoji} Step ${i + 1}: ${s.summary}\n\n`;
      if (s.reasoning) md += `> ${s.reasoning}\n\n`;
    });
    md += `---\n\n## Generated Code\n\n\`\`\`html\n${output}\n\`\`\`\n`;
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `streampilot-trace-${Date.now()}.md`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
  }, [originalPrompt, interventionCount, steps, output]);

  // ─────────────────────────────
  // IDLE / LANDING PAGE
  // ─────────────────────────────

  if (status === 'idle') {
    return (
      <div className="min-h-screen grid-bg">
        <header className="fixed top-0 w-full z-50 backdrop-blur-xl bg-surface/80 border-b border-white/5">
          <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center">
                <Zap className="w-4 h-4 text-white" />
              </div>
              <span className="text-xl font-bold text-white">
                Stream<span className="text-purple-400">Pilot</span>
              </span>
            </div>
          </div>
        </header>

        <main className="pt-24 pb-20 px-6">
          <div className="max-w-4xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="text-center mb-12"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2 }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-purple-500/10 border border-purple-500/20 mb-8"
              >
                <Brain className="w-4 h-4 text-purple-400" />
                <span className="text-sm text-purple-300 font-medium">
                  Mission Control for AI Code Generation
                </span>
              </motion.div>

              <h1 className="text-5xl md:text-7xl font-bold leading-tight mb-6">
                <span className="text-white">See Everything.</span>
                <br />
                <span className="gradient-text">Steer Anything.</span>
              </h1>

              <p className="text-lg md:text-xl text-gray-400 max-w-2xl mx-auto mb-4 leading-relaxed">
                Watch AI build your website live. Diagnose issues in real-time.
                <br />
                <span className="text-gray-300 font-medium">
                  Intervene mid-generation to change direction — no stopping, no rollbacks.
                </span>
              </p>

              <p className="text-sm text-gray-600 mb-10">
                Live preview • Real-time diagnostics • Quality scoring • Mid-stream intervention • AI creative suggestions
              </p>
            </motion.div>

            {/* Prompt Input */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.6 }}
              className="glass-card p-6 mb-8"
            >
              <label className="block text-sm font-medium text-gray-400 mb-3">
                What would you like to build?
              </label>
              <textarea
                ref={promptInputRef}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={handlePromptKeyDown}
                placeholder="e.g., Build me a Netflix clone landing page with a hero section, content rows, and dark theme..."
                rows={3}
                className={cn(
                  'w-full px-4 py-3 rounded-xl text-base',
                  'bg-surface border border-white/10 focus:border-purple-500/50',
                  'text-gray-100 placeholder-gray-600',
                  'resize-none transition-all',
                  'focus:ring-1 focus:ring-purple-500/20'
                )}
              />
              <div className="flex items-center justify-between mt-4">
                <span className="text-xs text-gray-600">Enter to generate • Shift+Enter for new line</span>
                <button
                  onClick={handleGenerate}
                  disabled={!prompt.trim()}
                  className={cn(
                    'flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold transition-all',
                    prompt.trim()
                      ? 'bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white shadow-lg shadow-purple-500/20'
                      : 'bg-surface-200 text-gray-600 cursor-not-allowed'
                  )}
                >
                  <Zap className="w-4 h-4" /> Generate <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>

            {/* Prompt History */}
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
              <PromptHistory onSelectPrompt={(p) => setPrompt(p)} />
            </motion.div>

            {/* Suggestion chips */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="flex flex-wrap gap-2 justify-center mb-16"
            >
              {DEMO_PROMPT_SUGGESTIONS.map((s, i) => (
                <button
                  key={i}
                  onClick={() => setPrompt(s)}
                  className="px-4 py-2 rounded-full text-xs text-gray-400 bg-surface-50 border border-white/5 hover:border-purple-500/30 hover:text-purple-300 transition-all"
                >
                  {s}
                </button>
              ))}
            </motion.div>

            {/* How it works */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}>
              <div className="flex items-center justify-center gap-2 mb-8">
                <ChevronDown className="w-4 h-4 text-gray-600 animate-bounce" />
                <span className="text-sm text-gray-600 uppercase tracking-wider font-medium">How it works</span>
                <ChevronDown className="w-4 h-4 text-gray-600 animate-bounce" />
              </div>

              <div className="grid md:grid-cols-4 gap-5">
                {[
                  { icon: <Eye className="w-6 h-6" />, title: 'Live Preview', desc: 'Watch the website render in real-time as code streams in. Desktop, tablet, and mobile viewports.', color: 'purple' },
                  { icon: <Terminal className="w-6 h-6" />, title: 'Live Diagnostics', desc: 'Real-time accessibility, performance, and best-practice analysis. Issues appear as code is generated.', color: 'amber' },
                  { icon: <Crosshair className="w-6 h-6" />, title: 'Mid-Stream Steering', desc: 'Intervene at any step to change direction. The AI absorbs your feedback and continues — no restarting.', color: 'cyan' },
                  { icon: <Brain className="w-6 h-6" />, title: 'AI Suggestions', desc: 'Opus 4.6 watches what you\'re building and proactively suggests creative improvements within scope.', color: 'emerald' },
                ].map((feature, i) => (
                  <div key={i} className="glass-card glass-card-hover p-5 text-center">
                    <div className={cn(
                      'inline-flex items-center justify-center w-10 h-10 rounded-xl mb-3',
                      feature.color === 'purple' && 'bg-purple-500/10 text-purple-400',
                      feature.color === 'amber' && 'bg-amber-500/10 text-amber-400',
                      feature.color === 'cyan' && 'bg-cyan-500/10 text-cyan-400',
                      feature.color === 'emerald' && 'bg-emerald-500/10 text-emerald-400',
                    )}>
                      {feature.icon}
                    </div>
                    <h3 className="text-base font-semibold text-white mb-1.5">{feature.title}</h3>
                    <p className="text-xs text-gray-400 leading-relaxed">{feature.desc}</p>
                  </div>
                ))}
              </div>

              {/* Positioning */}
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }} className="mt-12 glass-card p-6">
                <div className="flex items-center justify-center gap-2 mb-4">
                  <Mic className="w-5 h-5 text-purple-400" />
                  <h3 className="text-lg font-bold text-white">Mission Control for Vibe Coding</h3>
                </div>
                <p className="text-sm text-gray-400 text-center mb-5 max-w-2xl mx-auto">
                  Other tools generate code in a black box. StreamPilot gives you the <span className="text-gray-200 font-medium">full control room</span> — live preview, real-time diagnostics, quality metrics, and mid-stream steering. All in one screen.
                </p>
                <div className="grid md:grid-cols-3 gap-4 text-left">
                  <div className="p-4 rounded-xl bg-purple-500/5 border border-purple-500/15">
                    <p className="text-xs font-bold text-purple-300/80 uppercase mb-2">See It Build</p>
                    <p className="text-xs text-gray-400">Watch the website render live. Not just code — the actual visual result, updating in real-time.</p>
                  </div>
                  <div className="p-4 rounded-xl bg-cyan-500/5 border border-cyan-500/15">
                    <p className="text-xs font-bold text-cyan-300/80 uppercase mb-2">Diagnose Live</p>
                    <p className="text-xs text-gray-400">Accessibility warnings, performance flags, and best-practice checks — caught as the AI writes, not after.</p>
                  </div>
                  <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/15">
                    <p className="text-xs font-bold text-emerald-300/80 uppercase mb-2">Steer Mid-Flight</p>
                    <p className="text-xs text-gray-400">Don&apos;t wait for it to finish. Type a correction while generating — the AI absorbs it and adjusts course.</p>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </main>
      </div>
    );
  }

  // ─────────────────────────────
  // MISSION CONTROL VIEW
  // ─────────────────────────────

  return (
    <div className="h-screen flex flex-col bg-surface">
      {/* Top Bar */}
      <header className="flex items-center gap-3 px-4 py-2.5 border-b border-white/5 bg-surface-50/50 backdrop-blur-xl flex-shrink-0">
        <button onClick={handleNewGeneration} className="flex items-center gap-2 hover:opacity-80 transition">
          <div className="w-6 h-6 rounded-md bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center">
            <Zap className="w-3 h-3 text-white" />
          </div>
          <span className="text-sm font-bold text-white">
            Stream<span className="text-purple-400">Pilot</span>
          </span>
        </button>

        <div className="h-4 w-px bg-white/10" />

        <div className="flex-1 min-w-0">
          <p className="text-xs text-gray-500 truncate">
            <span className="text-gray-600">Prompt:</span>{' '}
            <span className="text-gray-400">{originalPrompt}</span>
          </p>
        </div>

        {/* Status */}
        <div className={cn(
          'flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium',
          status === 'generating' && 'bg-purple-500/10 text-purple-300 border border-purple-500/20',
          status === 'correcting' && 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/20',
          status === 'stopped' && 'bg-amber-500/10 text-amber-300 border border-amber-500/20',
          status === 'done' && 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20',
          status === 'error' && 'bg-red-500/10 text-red-300 border border-red-500/20',
        )}>
          <div className={cn(
            'w-1.5 h-1.5 rounded-full',
            status === 'generating' && 'bg-purple-400 animate-pulse',
            status === 'correcting' && 'bg-cyan-400 animate-pulse',
            status === 'stopped' && 'bg-amber-400',
            status === 'done' && 'bg-emerald-400',
            status === 'error' && 'bg-red-400',
          )} />
          {status === 'generating' && 'Generating'}
          {status === 'correcting' && 'Correcting'}
          {status === 'stopped' && 'Stopped'}
          {status === 'done' && 'Complete'}
          {status === 'error' && 'Error'}
        </div>
      </header>

      {/* Main Content: 3-column layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* LEFT: Step Timeline */}
        <div className="w-[360px] flex-shrink-0 border-r border-white/5 bg-surface-50/30">
          <StepTimeline
            steps={steps}
            diagnostics={diagnosticIssues}
            status={status}
            tokenCount={tokenCount}
            interventionCount={interventionCount}
            onStopAtStep={handleStopAtStep}
            onInterveneAtStep={handleInterveneAtStep}
            onExportJSON={handleExportJSON}
            onExportMD={handleExportMD}
          />
        </div>

        {/* CENTER: Preview + Debug Console */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <LivePreview
            code={output}
            isStreaming={status === 'generating' || status === 'correcting'}
            onPreviewError={handlePreviewError}
          />
          <DebugConsole issues={diagnosticIssues} />
        </div>

        {/* RIGHT: AI Suggestions Panel (collapsible) */}
        <SuggestionsPanel
          prompt={originalPrompt}
          currentCode={output}
          stepCount={steps.length}
          status={status}
          onApplySuggestion={handleApplySuggestion}
        />
      </div>

      {/* Bottom: Intervention Bar */}
      <InterventionBar
        status={status}
        onIntervene={handleIntervene}
        onStop={handleStop}
        onNewGeneration={handleNewGeneration}
      />

      {/* Error overlay */}
      {status === 'error' && errorMessage && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute bottom-20 left-1/2 -translate-x-1/2 max-w-lg mx-auto px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 flex items-start gap-3 backdrop-blur-xl"
        >
          <span className="text-red-400 text-lg mt-0.5">⚠</span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-red-300">Error</p>
            <p className="text-xs text-red-400/80 mt-1 break-words">{errorMessage}</p>
          </div>
          <button
            onClick={handleNewGeneration}
            className="flex-shrink-0 text-xs text-red-300 hover:text-white px-3 py-1 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 transition"
          >
            Retry
          </button>
        </motion.div>
      )}
    </div>
  );
}
