'use client';

import { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { ThoughtStep, GenerationStatus, DiagnosticIssue } from '@/lib/types';
import {
  ChevronDown,
  ChevronRight,
  StopCircle,
  Crosshair,
  Code2,
  Brain,
  AlertTriangle,
  CheckCircle2,
  Info,
  XCircle,
  Pause,
  Play,
  FileJson,
  FileText,
} from 'lucide-react';

interface StepTimelineProps {
  steps: ThoughtStep[];
  diagnostics: DiagnosticIssue[];
  status: GenerationStatus;
  tokenCount: number;
  interventionCount: number;
  onStopAtStep: (stepId: number) => void;
  onInterveneAtStep: (stepId: number, feedback: string) => void;
  onExportJSON?: () => void;
  onExportMD?: () => void;
}

/** Compute code produced in a specific step by diffing cumulative outputs */
function computeStepCode(step: ThoughtStep, prevStep: ThoughtStep | null): string {
  if (step.stepOutput) return step.stepOutput;
  if (!prevStep) return step.cumulativeOutput || '';
  const prev = prevStep.cumulativeOutput || '';
  const curr = step.cumulativeOutput || '';
  if (curr.startsWith(prev)) return curr.slice(prev.length);
  return curr;
}

/** Count lines of code for a step */
function countLines(code: string): number {
  if (!code.trim()) return 0;
  return code.split('\n').filter(l => l.trim()).length;
}

function StepCard({
  step,
  stepIndex,
  prevStep,
  isLatest,
  isGenerating,
  diagnostics,
  onStop,
  onIntervene,
}: {
  step: ThoughtStep;
  stepIndex: number;
  prevStep: ThoughtStep | null;
  isLatest: boolean;
  isGenerating: boolean;
  diagnostics: DiagnosticIssue[];
  onStop: () => void;
  onIntervene: (feedback: string) => void;
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [showFeedbackInput, setShowFeedbackInput] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const stepCode = useMemo(() => computeStepCode(step, prevStep), [step, prevStep]);
  const lineCount = useMemo(() => countLines(stepCode), [stepCode]);
  const isActiveStep = isLatest && isGenerating;

  // Auto-expand the latest step while generating
  useEffect(() => {
    if (isActiveStep) setIsExpanded(true);
  }, [isActiveStep]);

  // Focus input when feedback mode opens
  useEffect(() => {
    if (showFeedbackInput && inputRef.current) inputRef.current.focus();
  }, [showFeedbackInput]);

  const handleSubmitFeedback = () => {
    if (!feedbackText.trim()) return;
    onIntervene(feedbackText.trim());
    setFeedbackText('');
    setShowFeedbackInput(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={cn(
        'relative group',
      )}
    >
      {/* Vertical connector line */}
      {stepIndex > 0 && (
        <div className="absolute left-[19px] -top-1 h-2 w-px bg-white/10" />
      )}

      <div className={cn(
        'rounded-xl border transition-all duration-200',
        isActiveStep
          ? 'bg-purple-500/5 border-purple-500/20 shadow-lg shadow-purple-500/5'
          : isExpanded
            ? 'bg-white/[0.03] border-white/10'
            : 'bg-transparent border-transparent hover:bg-white/[0.02] hover:border-white/5',
      )}>
        {/* ─── Header (always visible) ─── */}
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full flex items-start gap-3 px-3 py-3 text-left"
        >
          {/* Step number bubble */}
          <div className={cn(
            'flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold mt-0.5',
            isActiveStep
              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
              : 'bg-white/5 text-gray-500 border border-white/5',
          )}>
            {isActiveStep ? (
              <div className="w-3 h-3 border-2 border-purple-400/40 border-t-purple-400 rounded-full animate-spin" />
            ) : (
              <span>{step.emoji || stepIndex + 1}</span>
            )}
          </div>

          {/* Summary + meta */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className={cn(
                'text-sm font-medium truncate',
                isActiveStep ? 'text-purple-200' : 'text-gray-200',
              )}>
                {step.summary || `Step ${stepIndex + 1}`}
              </p>
              {isExpanded ? (
                <ChevronDown className="w-3.5 h-3.5 text-gray-600 flex-shrink-0" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-gray-600 flex-shrink-0" />
              )}
            </div>

            {/* Collapsed meta line */}
            {!isExpanded && (
              <p className="text-[11px] text-gray-600 mt-0.5 truncate">
                {step.reasoning
                  ? step.reasoning.slice(0, 80) + (step.reasoning.length > 80 ? '...' : '')
                  : 'Expand to see details'}
              </p>
            )}

            {/* Tags */}
            <div className="flex items-center gap-2 mt-1">
              {lineCount > 0 && (
                <span className="text-[9px] text-gray-600 font-mono">
                  {lineCount} lines
                </span>
              )}
              {isActiveStep && (
                <span className="text-[9px] text-purple-400/70 font-medium flex items-center gap-1">
                  <span className="w-1 h-1 rounded-full bg-purple-400 animate-pulse" />
                  Generating...
                </span>
              )}
              {diagnostics.length > 0 && (
                <span className={cn(
                  'text-[9px] font-medium flex items-center gap-0.5',
                  diagnostics.some(d => d.severity === 'error') ? 'text-red-400' :
                  diagnostics.some(d => d.severity === 'warning') ? 'text-amber-400' :
                  'text-emerald-400'
                )}>
                  {diagnostics.some(d => d.severity === 'error') ? (
                    <XCircle className="w-2.5 h-2.5" />
                  ) : diagnostics.some(d => d.severity === 'warning') ? (
                    <AlertTriangle className="w-2.5 h-2.5" />
                  ) : (
                    <CheckCircle2 className="w-2.5 h-2.5" />
                  )}
                  {diagnostics.length} issue{diagnostics.length !== 1 ? 's' : ''}
                </span>
              )}
            </div>
          </div>

          {/* Per-step Stop button — only on the active generating step */}
          {isActiveStep && (
            <button
              onClick={(e) => { e.stopPropagation(); onStop(); }}
              className="flex-shrink-0 flex items-center gap-1 px-2 py-1.5 rounded-lg text-[10px] font-semibold bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 transition"
              title="Stop generation here"
            >
              <StopCircle className="w-3 h-3" />
              Stop
            </button>
          )}
        </button>

        {/* ─── Expanded Details ─── */}
        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="px-3 pb-3 space-y-3">
                {/* Reasoning */}
                {step.reasoning && (
                  <div className="pl-11">
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <Brain className="w-3 h-3 text-purple-400/60" />
                      <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Why this approach</span>
                    </div>
                    <p className="text-xs text-gray-400 leading-relaxed">
                      {step.reasoning}
                    </p>
                  </div>
                )}

                {/* Code preview toggle */}
                {stepCode.trim() && (
                  <div className="pl-11">
                    <button
                      onClick={(e) => { e.stopPropagation(); setShowCode(!showCode); }}
                      className="flex items-center gap-1.5 text-[10px] font-semibold text-gray-500 hover:text-gray-300 transition mb-1.5"
                    >
                      <Code2 className="w-3 h-3" />
                      {showCode ? 'Hide code' : 'Show code'} ({lineCount} lines)
                      {showCode ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                    </button>

                    <AnimatePresence>
                      {showCode && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.15 }}
                        >
                          <pre className="text-[10px] font-mono text-gray-500 leading-relaxed bg-black/30 rounded-lg p-3 overflow-x-auto max-h-[200px] overflow-y-auto border border-white/5 scrollbar-thin">
                            {stepCode.trim().slice(0, 2000)}
                            {stepCode.trim().length > 2000 && '\n... (truncated)'}
                          </pre>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}

                {/* Step diagnostics */}
                {diagnostics.length > 0 && (
                  <div className="pl-11 space-y-1">
                    {diagnostics.map(d => {
                      const Icon = d.severity === 'error' ? XCircle :
                                   d.severity === 'warning' ? AlertTriangle :
                                   d.severity === 'success' ? CheckCircle2 : Info;
                      const color = d.severity === 'error' ? 'text-red-400' :
                                    d.severity === 'warning' ? 'text-amber-400' :
                                    d.severity === 'success' ? 'text-emerald-400' : 'text-blue-400';
                      return (
                        <div key={d.id} className="flex items-start gap-1.5 text-[10px]">
                          <Icon className={cn('w-3 h-3 flex-shrink-0 mt-0.5', color)} />
                          <div>
                            <span className={cn('font-medium', color)}>{d.message}</span>
                            {d.suggestion && (
                              <span className="text-gray-600 ml-1">— {d.suggestion}</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Per-step intervene button */}
                {!isActiveStep && !showFeedbackInput && (
                  <div className="pl-11">
                    <button
                      onClick={(e) => { e.stopPropagation(); setShowFeedbackInput(true); }}
                      className="flex items-center gap-1.5 text-[10px] font-medium text-cyan-400/60 hover:text-cyan-300 transition py-1"
                    >
                      <Crosshair className="w-3 h-3" />
                      Correct from this step
                    </button>
                  </div>
                )}

                {/* Inline feedback input */}
                {showFeedbackInput && (
                  <div className="pl-11">
                    <div className="flex items-center gap-2">
                      <input
                        ref={inputRef}
                        value={feedbackText}
                        onChange={(e) => setFeedbackText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSubmitFeedback();
                          if (e.key === 'Escape') { setShowFeedbackInput(false); setFeedbackText(''); }
                        }}
                        placeholder='e.g. "use blue colors instead", "add a search bar here"'
                        className="flex-1 px-3 py-1.5 rounded-lg text-xs bg-surface-100 border border-cyan-500/20 text-gray-200 placeholder-gray-600 focus:border-cyan-500/40 focus:ring-1 focus:ring-cyan-500/15 transition"
                      />
                      <button
                        onClick={handleSubmitFeedback}
                        disabled={!feedbackText.trim()}
                        className={cn(
                          'px-3 py-1.5 rounded-lg text-[10px] font-semibold transition flex-shrink-0',
                          feedbackText.trim()
                            ? 'bg-cyan-600/20 text-cyan-300 hover:bg-cyan-600/30 border border-cyan-500/30'
                            : 'bg-surface-200 text-gray-600 cursor-not-allowed'
                        )}
                      >
                        Apply
                      </button>
                      <button
                        onClick={() => { setShowFeedbackInput(false); setFeedbackText(''); }}
                        className="text-gray-600 hover:text-gray-400 transition"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}


export function StepTimeline({
  steps,
  diagnostics,
  status,
  tokenCount,
  interventionCount,
  onStopAtStep,
  onInterveneAtStep,
  onExportJSON,
  onExportMD,
}: StepTimelineProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const isActive = status === 'generating' || status === 'correcting';

  // Auto-scroll to bottom when new steps come in
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [steps.length]);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 flex-shrink-0">
        <div className="flex items-center gap-2.5">
          <div className={cn(
            'w-2 h-2 rounded-full',
            isActive ? 'bg-emerald-400 animate-pulse' : status === 'done' ? 'bg-emerald-400' : 'bg-gray-500'
          )} />
          <Brain className="w-4 h-4 text-purple-400/80" />
          <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider">Steps</h3>
          <span className="text-[10px] text-gray-600">{steps.length}</span>
        </div>

        {/* Session meta */}
        <div className="flex items-center gap-3 text-[10px] text-gray-600">
          <span>{tokenCount.toLocaleString()} tokens</span>
          {interventionCount > 0 && (
            <span className="text-cyan-400/60">{interventionCount} corrections</span>
          )}
        </div>
      </div>

      {/* Step Cards */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto scrollbar-thin px-3 py-3 space-y-2">
        {steps.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <Brain className="w-10 h-10 text-gray-700/50" />
            <p className="text-xs text-gray-600 text-center">
              AI thinking steps will appear here
              <br />
              <span className="text-gray-700">Each step is expandable with full reasoning & code</span>
            </p>
          </div>
        )}

        {steps.map((step, i) => (
          <StepCard
            key={step.id}
            step={step}
            stepIndex={i}
            prevStep={i > 0 ? steps[i - 1] : null}
            isLatest={i === steps.length - 1}
            isGenerating={isActive}
            diagnostics={diagnostics.filter(() => {
              // Show diagnostics on the last step for now
              // (in a real impl, you'd associate diagnostics with specific steps)
              return i === steps.length - 1;
            })}
            onStop={() => onStopAtStep(step.id)}
            onIntervene={(feedback) => onInterveneAtStep(step.id, feedback)}
          />
        ))}

        {/* Generating indicator */}
        {isActive && steps.length > 0 && (
          <div className="flex items-center gap-2 py-2 px-3">
            <div className="flex gap-1">
              <div className="w-1 h-1 rounded-full bg-purple-400 animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-1 h-1 rounded-full bg-purple-400 animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-1 h-1 rounded-full bg-purple-400 animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
            <span className="text-[10px] text-gray-600">
              {status === 'correcting' ? 'Applying course correction...' : 'Streaming code...'}
            </span>
          </div>
        )}
      </div>

      {/* Footer: Export buttons */}
      {(onExportJSON || onExportMD) && steps.length > 0 && (
        <div className="flex items-center gap-2 px-4 py-2 border-t border-white/5 flex-shrink-0">
          {onExportJSON && (
            <button
              onClick={onExportJSON}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] text-gray-500 hover:text-gray-300 bg-surface-100/50 hover:bg-surface-100 border border-white/5 transition"
            >
              <FileJson className="w-3 h-3" /> Export JSON
            </button>
          )}
          {onExportMD && (
            <button
              onClick={onExportMD}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] text-gray-500 hover:text-gray-300 bg-surface-100/50 hover:bg-surface-100 border border-white/5 transition"
            >
              <FileText className="w-3 h-3" /> Export MD
            </button>
          )}
        </div>
      )}
    </div>
  );
}
