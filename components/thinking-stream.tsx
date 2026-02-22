'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { ThoughtStep, GenerationStatus } from '@/lib/types';
import {
  Check,
  ChevronDown,
  ChevronRight,
  GitBranch,
  Loader2,
  CheckCircle2,
  MessageSquareWarning,
  Brain,
  Code2,
  Lightbulb,
} from 'lucide-react';

interface ThinkingStreamProps {
  steps: ThoughtStep[];
  status: GenerationStatus;
  correctingStepId: number | null;
  onCorrectTrajectory: (stepId: number) => void;
}

export function ThinkingStream({
  steps,
  status,
  correctingStepId,
  onCorrectTrajectory,
}: ThinkingStreamProps) {
  const [expandedStepId, setExpandedStepId] = useState<number | null>(null);

  const isGenerating = status === 'generating' || status === 'resuming';
  const isCascading = status === 'correcting';
  const canCorrect = status === 'done' || status === 'stopped';

  const toggleExpand = (stepId: number) => {
    setExpandedStepId((prev) => (prev === stepId ? null : stepId));
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-white/5">
        <div className={cn(
          'w-2 h-2 rounded-full',
          isGenerating && 'bg-emerald-400 animate-pulse',
          status === 'stopped' && 'bg-amber-400',
          status === 'done' && 'bg-emerald-400',
          status === 'correcting' && 'bg-blue-400 animate-pulse',
          status === 'idle' && 'bg-gray-500'
        )} />
        <div className="flex items-center gap-2">
          <Brain className="w-4 h-4 text-purple-400/80" />
          <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">
            Agent Thinking
          </h3>
        </div>
        {isGenerating && (
          <span className="text-xs text-gray-500 ml-auto">Step {steps.length}...</span>
        )}
        {status === 'done' && (
          <span className="text-xs text-emerald-400/80 ml-auto">✓ Complete</span>
        )}
        {status === 'correcting' && (
          <span className="text-xs text-blue-400/80 ml-auto flex items-center gap-1">
            <Loader2 className="w-3 h-3 animate-spin" /> Rethinking...
          </span>
        )}
      </div>

      {/* Interactive hint */}
      {canCorrect && steps.length > 0 && (
        <div className="px-4 py-2 border-b border-white/5 bg-gradient-to-r from-blue-500/5 to-purple-500/5">
          <p className="text-[10px] text-blue-300/70 flex items-center gap-1.5">
            <Lightbulb className="w-3 h-3 flex-shrink-0" />
            Click any step to read the agent&apos;s reasoning. Disagree? Change its thinking trajectory.
          </p>
        </div>
      )}

      {/* Cascading indicator */}
      {isCascading && (
        <div className="px-4 py-2.5 border-b border-white/5 bg-gradient-to-r from-blue-500/8 to-cyan-500/8">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 border-2 border-blue-400/40 border-t-blue-400 rounded-full animate-spin flex-shrink-0" />
            <div>
              <p className="text-[11px] text-blue-300 font-semibold">Cascading trajectory correction...</p>
              <p className="text-[10px] text-blue-400/50">
                Agent is rethinking all downstream steps from the correction point
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Steps List */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2">
        {steps.length === 0 && isGenerating && (
          <div className="flex items-center gap-3 py-8 justify-center">
            <div className="w-5 h-5 border-2 border-purple-400/30 border-t-purple-400 rounded-full animate-spin" />
            <span className="text-sm text-gray-500">Agent is thinking...</span>
          </div>
        )}

        {steps.length === 0 && status === 'idle' && (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <div className="text-4xl opacity-30">🧠</div>
            <p className="text-sm text-gray-600 text-center">
              Agent thinking steps will stream here in real-time.
              <br />
              <span className="text-gray-500">Each step shows reasoning + tech decisions.</span>
            </p>
          </div>
        )}

        <AnimatePresence mode="popLayout">
          {steps.map((step, index) => {
            const isActive = index === steps.length - 1 && (isGenerating || isCascading);
            const isExpanded = expandedStepId === step.id;
            const isCorrecting = correctingStepId === step.id;
            const isCascadedStep = !!step.cascadedFromStepId;
            const hasCode = step.stepOutput && step.stepOutput.trim().length > 0;
            const hasReasoning = step.reasoning && step.reasoning.length > 0;
            const codePreviewLines = step.stepOutput
              ? step.stepOutput.trim().split('\n').slice(0, 8)
              : [];

            return (
              <motion.div
                key={step.id}
                initial={{ opacity: 0, y: -10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.98 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
                className={cn(
                  'relative rounded-xl transition-all duration-200 border overflow-hidden',
                  isActive && 'bg-gradient-to-r from-purple-500/5 to-blue-500/5 border-purple-500/20 shadow-lg shadow-purple-500/5',
                  isCorrecting && 'bg-blue-500/8 border-blue-500/30 ring-1 ring-blue-500/20',
                  step.status === 'edited' && 'bg-gradient-to-r from-emerald-500/5 to-teal-500/5 border-emerald-500/20',
                  step.status === 'corrected' && 'bg-blue-500/5 border-blue-500/20',
                  isCascadedStep && step.status !== 'edited' && 'bg-gradient-to-r from-cyan-500/3 to-blue-500/3 border-cyan-500/15 border-l-2 border-l-cyan-500/30',
                  !isActive && !isCorrecting && !isCascadedStep && step.status !== 'corrected' && step.status !== 'edited' && 'border-white/5 hover:border-white/15 hover:bg-white/[0.02]',
                  isExpanded && 'border-white/15 bg-white/[0.02]'
                )}
              >
                {/* Step Header */}
                <div
                  className="flex items-start gap-3 py-3 px-3.5 cursor-pointer"
                  onClick={() => toggleExpand(step.id)}
                >
                  {/* Step Number Badge */}
                  <div className={cn(
                    'flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-[11px] font-bold mt-0.5',
                    isActive && 'bg-purple-500/20 text-purple-300 border border-purple-500/30',
                    isCorrecting && 'bg-blue-500/20 text-blue-300 border border-blue-500/30',
                    step.status === 'edited' && 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
                    !isActive && !isCorrecting && step.status !== 'edited' && 'bg-surface-200 text-gray-400 border border-white/5'
                  )}>
                    {isActive ? (
                      <div className="w-2 h-2 rounded-full bg-purple-400 animate-pulse" />
                    ) : isCorrecting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : step.status === 'edited' ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      step.id
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    {/* Summary line */}
                    <div className="flex items-center gap-2">
                      <span className="text-base">{step.emoji}</span>
                      <span className={cn(
                        'text-sm font-semibold leading-snug',
                        isActive && 'text-purple-200',
                        isCorrecting && 'text-blue-200',
                        step.status === 'edited' && 'text-emerald-200',
                        !isActive && !isCorrecting && step.status !== 'edited' && 'text-gray-200'
                      )}>
                        {step.summary}
                      </span>
                    </div>

                    {/* Reasoning preview (always visible when not expanded) */}
                    {hasReasoning && !isExpanded && (
                      <p className="text-[11px] text-gray-500 mt-1 line-clamp-2 leading-relaxed">
                        {step.reasoning}
                      </p>
                    )}

                    {/* Tech Tags */}
                    {step.techTags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {step.techTags.map((tag) => (
                          <span
                            key={tag}
                            className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-mono bg-purple-500/10 text-purple-300/70 border border-purple-500/15"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Edited badge */}
                    {step.status === 'edited' && (
                      <div className="flex items-center gap-1 mt-1.5">
                        <GitBranch className="w-3 h-3 text-emerald-400/70" />
                        <span className="text-[10px] text-emerald-400/70 font-medium">
                          Trajectory corrected — downstream steps cascaded
                        </span>
                      </div>
                    )}

                    {/* Cascaded step badge */}
                    {isCascadedStep && (
                      <div className="flex items-center gap-1 mt-1.5">
                        <span className="text-[10px] text-cyan-400/60 font-medium flex items-center gap-1">
                          <span className="text-cyan-400/40">↳</span> Cascaded from correction
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Expand arrow */}
                  <div className="text-gray-600 flex-shrink-0 mt-1">
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                  </div>
                </div>

                {/* Expanded Panel */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="px-3.5 pb-3.5 space-y-2.5">
                        {/* Diff View — shows before/after when step has been corrected */}
                        {step.status === 'edited' && step.originalSummary && (
                          <div className="rounded-lg border border-emerald-500/15 overflow-hidden">
                            {/* User's correction feedback */}
                            {step.correctionFeedback && (
                              <div className="px-3 py-2 bg-blue-500/5 border-b border-blue-500/10 flex items-start gap-2">
                                <MessageSquareWarning className="w-3 h-3 text-blue-400/70 mt-0.5 flex-shrink-0" />
                                <div>
                                  <span className="text-[9px] font-bold text-blue-300/70 uppercase tracking-wider">Your Correction</span>
                                  <p className="text-[11px] text-blue-200/80 mt-0.5">{step.correctionFeedback}</p>
                                </div>
                              </div>
                            )}
                            <div className="grid grid-cols-2 divide-x divide-white/5">
                              {/* Before */}
                              <div className="p-2.5 bg-red-500/3">
                                <span className="text-[9px] font-bold text-red-400/60 uppercase tracking-wider block mb-1">Before</span>
                                <p className="text-[10px] text-gray-500 line-through leading-relaxed">{step.originalSummary}</p>
                                {step.originalReasoning && (
                                  <p className="text-[10px] text-gray-600 mt-1 line-clamp-2">{step.originalReasoning}</p>
                                )}
                              </div>
                              {/* After */}
                              <div className="p-2.5 bg-emerald-500/3">
                                <span className="text-[9px] font-bold text-emerald-400/60 uppercase tracking-wider block mb-1">After</span>
                                <p className="text-[10px] text-emerald-200/80 leading-relaxed">{step.summary}</p>
                                {step.reasoning && (
                                  <p className="text-[10px] text-gray-400 mt-1 line-clamp-2">{step.reasoning}</p>
                                )}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Full Reasoning (shown when NOT a diff view) */}
                        {hasReasoning && step.status !== 'edited' && (
                          <div className="bg-gradient-to-r from-purple-500/5 to-transparent rounded-lg border border-purple-500/10 px-3 py-2.5">
                            <div className="flex items-center gap-1.5 mb-1.5">
                              <MessageSquareWarning className="w-3 h-3 text-purple-400/70" />
                              <span className="text-[10px] font-semibold text-purple-300/70 uppercase tracking-wider">
                                Agent&apos;s Reasoning
                              </span>
                            </div>
                            <p className="text-xs text-gray-300 leading-relaxed">
                              {step.reasoning}
                            </p>
                          </div>
                        )}

                        {/* Full Reasoning for edited step (current version) */}
                        {hasReasoning && step.status === 'edited' && !step.originalSummary && (
                          <div className="bg-gradient-to-r from-emerald-500/5 to-transparent rounded-lg border border-emerald-500/10 px-3 py-2.5">
                            <div className="flex items-center gap-1.5 mb-1.5">
                              <MessageSquareWarning className="w-3 h-3 text-emerald-400/70" />
                              <span className="text-[10px] font-semibold text-emerald-300/70 uppercase tracking-wider">
                                Corrected Reasoning
                              </span>
                            </div>
                            <p className="text-xs text-gray-300 leading-relaxed">
                              {step.reasoning}
                            </p>
                          </div>
                        )}

                        {/* Code Preview */}
                        {hasCode && (
                          <div className="bg-surface rounded-lg border border-white/5 overflow-hidden">
                            <div className="px-3 py-1.5 border-b border-white/5 flex items-center gap-1.5">
                              <Code2 className="w-3 h-3 text-gray-500" />
                              <span className="text-[9px] font-mono text-gray-500 uppercase">
                                Code ({step.stepOutput.split('\n').length} lines)
                              </span>
                              {step.originalStepOutput && (
                                <span className="text-[9px] text-emerald-400/60 ml-auto">
                                  was {step.originalStepOutput.split('\n').length} lines
                                </span>
                              )}
                            </div>
                            <pre className="px-3 py-2 text-[11px] font-mono text-gray-400 leading-relaxed overflow-x-auto max-h-36 scrollbar-thin">
                              {codePreviewLines.join('\n')}
                              {step.stepOutput.split('\n').length > 8 && (
                                <span className="text-gray-600 block mt-1">
                                  ⋯ {step.stepOutput.split('\n').length - 8} more lines
                                </span>
                              )}
                            </pre>
                          </div>
                        )}

                        {/* Change Trajectory Button */}
                        {canCorrect && !isCorrecting && step.status !== 'corrected' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onCorrectTrajectory(step.id);
                            }}
                            className={cn(
                              'w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-bold',
                              'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500',
                              'text-white transition-all shadow-lg shadow-blue-500/10',
                              'hover:shadow-blue-500/20 hover:scale-[1.01] active:scale-[0.99]'
                            )}
                          >
                            <GitBranch className="w-3.5 h-3.5" />
                            {step.status === 'edited' ? 'Correct Again' : 'Change Thinking Trajectory'}
                          </button>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {/* Generating indicator */}
        {(isGenerating || isCascading) && steps.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center gap-2 py-3 px-4 ml-1"
          >
            <div className="flex gap-1">
              <div className={cn('w-1.5 h-1.5 rounded-full animate-bounce', isCascading ? 'bg-cyan-400' : 'bg-purple-400')} style={{ animationDelay: '0ms' }} />
              <div className={cn('w-1.5 h-1.5 rounded-full animate-bounce', isCascading ? 'bg-cyan-400' : 'bg-purple-400')} style={{ animationDelay: '150ms' }} />
              <div className={cn('w-1.5 h-1.5 rounded-full animate-bounce', isCascading ? 'bg-cyan-400' : 'bg-purple-400')} style={{ animationDelay: '300ms' }} />
            </div>
            <span className="text-xs text-gray-500">
              {isCascading
                ? 'Cascading new trajectory — rethinking downstream steps...'
                : 'Agent is thinking about next step...'}
            </span>
          </motion.div>
        )}
      </div>
    </div>
  );
}
