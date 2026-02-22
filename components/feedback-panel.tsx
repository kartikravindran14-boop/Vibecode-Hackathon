'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { GenerationStatus } from '@/lib/types';
import {
  StopCircle,
  Sparkles,
  GitBranch,
  Mic,
  MicOff,
  Send,
  RotateCcw,
  X,
  MessageCircle,
  Zap,
} from 'lucide-react';

interface FeedbackPanelProps {
  status: GenerationStatus;
  correctingStepId: number | null;
  correctingStepSummary: string | null;
  correctingStepReasoning: string | null;
  onStop: () => void;
  onSubmitCorrection: (correction: string) => void;
  onCancelCorrection: () => void;
  onNewGeneration: () => void;
}

export function FeedbackPanel({
  status,
  correctingStepId,
  correctingStepSummary,
  correctingStepReasoning,
  onStop,
  onSubmitCorrection,
  onCancelCorrection,
  onNewGeneration,
}: FeedbackPanelProps) {
  const [feedback, setFeedback] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [hasSpeechAPI, setHasSpeechAPI] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  const isGenerating = status === 'generating' || status === 'resuming';
  const isDone = status === 'done';
  const isStopped = status === 'stopped';
  const isCorrecting = status === 'correcting';
  const isCorrectionMode = correctingStepId !== null && (isDone || isStopped);

  // Initialize speech recognition
  useEffect(() => {
    if (typeof window !== 'undefined') {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const w = window as any;
      const SpeechRecognitionAPI = w.SpeechRecognition || w.webkitSpeechRecognition;
      if (SpeechRecognitionAPI) {
        const recognition = new SpeechRecognitionAPI();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        recognition.onresult = (event: any) => {
          let interim = '';
          let finalText = '';
          for (let i = 0; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalText += transcript;
            } else {
              interim = transcript;
            }
          }
          if (finalText) {
            setFeedback((prev) => prev + (prev ? ' ' : '') + finalText);
            setVoiceTranscript('');
          } else {
            setVoiceTranscript(interim);
          }
        };

        recognition.onend = () => {
          setIsListening(false);
          setVoiceTranscript('');
        };
        recognition.onerror = () => {
          setIsListening(false);
          setVoiceTranscript('');
        };

        recognitionRef.current = recognition;
        setHasSpeechAPI(true);
      }
    }
  }, []);

  // Focus and clear when entering correction mode
  useEffect(() => {
    if (isCorrectionMode && textareaRef.current) {
      setFeedback('');
      textareaRef.current.focus();
    }
  }, [isCorrectionMode, correctingStepId]);

  const toggleVoice = useCallback(() => {
    if (!recognitionRef.current) return;
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch {
        // Already started
      }
    }
  }, [isListening]);

  const handleSubmit = () => {
    if (!feedback.trim()) return;
    onSubmitCorrection(feedback.trim());
    setFeedback('');
    setVoiceTranscript('');
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
    if (e.key === 'Escape') {
      onCancelCorrection();
    }
  };

  return (
    <div className="border-t border-white/5 bg-surface-50/50">
      <AnimatePresence mode="wait">
        {/* ─── GENERATING STATE ─── */}
        {isGenerating && (
          <motion.div
            key="generating"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-4"
          >
            <button
              onClick={onStop}
              className={cn(
                'w-full flex items-center justify-center gap-3 py-3.5 px-6 rounded-xl',
                'bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 hover:border-red-500/50',
                'text-red-400 hover:text-red-300 font-semibold text-sm',
                'transition-all duration-200 group'
              )}
            >
              <StopCircle className="w-5 h-5 group-hover:scale-110 transition-transform" />
              <span>Stop & Intervene</span>
              <kbd className="ml-2 px-1.5 py-0.5 text-[10px] bg-red-500/10 border border-red-500/20 rounded text-red-400/60 font-mono">
                ESC
              </kbd>
            </button>
            <p className="text-[11px] text-gray-600 text-center mt-2">
              Stop generation to review steps and change the agent's trajectory
            </p>
          </motion.div>
        )}

        {/* ─── CORRECTING STATE (cascading) ─── */}
        {isCorrecting && (
          <motion.div
            key="correcting"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-4"
          >
            <div className="flex items-center gap-3 px-4 py-4 rounded-xl bg-gradient-to-r from-blue-500/10 to-cyan-500/10 border border-cyan-500/20">
              <div className="relative">
                <div className="w-8 h-8 border-2 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin" />
                <GitBranch className="w-3.5 h-3.5 text-cyan-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
              </div>
              <div>
                <p className="text-sm font-semibold text-cyan-200">Cascading trajectory correction...</p>
                <p className="text-[11px] text-cyan-400/60 mt-0.5">
                  Agent is rethinking ALL downstream steps from the correction point
                </p>
                <p className="text-[10px] text-gray-600 mt-1">
                  Not rollback — the agent sees your feedback and regenerates with a new direction
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {/* ─── CORRECTION MODE — step selected ─── */}
        {isCorrectionMode && !isCorrecting && (
          <motion.div
            key="correction-mode"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-4 space-y-3"
          >
            {/* What step is being corrected */}
            <div className="relative bg-gradient-to-r from-blue-500/5 to-purple-500/5 rounded-xl border border-blue-500/20 px-3.5 py-3">
              <button
                onClick={onCancelCorrection}
                className="absolute top-2 right-2 text-gray-500 hover:text-gray-300 transition p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
              <div className="flex items-center gap-2 mb-1.5">
                <GitBranch className="w-3.5 h-3.5 text-blue-400" />
                <span className="text-[11px] font-bold text-blue-300 uppercase tracking-wider">
                  Correcting Step #{correctingStepId}
                </span>
              </div>
              <p className="text-xs text-gray-300 font-medium">{correctingStepSummary}</p>
              {correctingStepReasoning && (
                <p className="text-[10px] text-gray-500 mt-1 line-clamp-2">
                  Current reasoning: {correctingStepReasoning}
                </p>
              )}
            </div>

            {/* Input area with voice visualization */}
            <div className="relative">
              <textarea
                ref={textareaRef}
                value={feedback + (voiceTranscript ? ` ${voiceTranscript}` : '')}
                onChange={(e) => setFeedback(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Tell the agent what approach to take instead... e.g. 'Use CSS Grid instead of Flexbox' or 'Add error handling with try-catch'"
                rows={3}
                className={cn(
                  'w-full px-4 py-3 rounded-xl text-sm',
                  'bg-surface-100 border border-white/10 focus:border-blue-500/50',
                  'text-gray-200 placeholder-gray-600',
                  'resize-none transition-all',
                  'focus:ring-1 focus:ring-blue-500/20',
                  isListening && 'border-red-400/40 ring-1 ring-red-400/15'
                )}
              />

              {/* Voice active indicator */}
              {isListening && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="absolute top-2 right-2 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-500/15 border border-red-500/30"
                >
                  {/* Voice bars animation */}
                  <div className="flex items-end gap-0.5 h-3">
                    {[0, 1, 2, 3].map((i) => (
                      <motion.div
                        key={i}
                        className="w-0.5 bg-red-400 rounded-full"
                        animate={{
                          height: ['4px', '12px', '6px', '10px', '4px'],
                        }}
                        transition={{
                          duration: 0.8,
                          repeat: Infinity,
                          delay: i * 0.15,
                        }}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] text-red-300 font-medium">Listening</span>
                </motion.div>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2">
              {/* Voice button */}
              <button
                onClick={toggleVoice}
                disabled={!hasSpeechAPI}
                className={cn(
                  'flex items-center justify-center w-11 h-11 rounded-xl transition-all',
                  !hasSpeechAPI
                    ? 'bg-surface-200 border border-white/5 text-gray-700 cursor-not-allowed opacity-50'
                    : isListening
                      ? 'bg-red-500/20 border-2 border-red-500/50 text-red-400 shadow-lg shadow-red-500/10'
                      : 'bg-surface-100 border border-white/10 text-gray-400 hover:text-gray-200 hover:border-white/20 hover:bg-surface-200'
                )}
                title={!hasSpeechAPI ? 'Voice not supported in this browser' : isListening ? 'Stop listening' : 'Speak your correction'}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

              {/* Submit correction */}
              <button
                onClick={handleSubmit}
                disabled={!feedback.trim()}
                className={cn(
                  'flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold transition-all',
                  feedback.trim()
                    ? 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white shadow-lg shadow-blue-500/15 hover:shadow-blue-500/25 hover:scale-[1.01] active:scale-[0.99]'
                    : 'bg-surface-200 text-gray-600 cursor-not-allowed'
                )}
              >
                <GitBranch className="w-4 h-4" />
                <span>Correct Trajectory</span>
                <Send className="w-3.5 h-3.5 ml-1" />
              </button>
            </div>

            <p className="text-[10px] text-gray-600 text-center">
              💡 Be specific about WHAT approach to take — the agent will rethink its strategy
            </p>
          </motion.div>
        )}

        {/* ─── DONE STATE (no correction active) ─── */}
        {isDone && !isCorrectionMode && (
          <motion.div
            key="done"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-4 space-y-3"
          >
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-500/5 border border-emerald-500/20">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-xs text-emerald-300">Generation complete!</span>
            </div>
            <p className="text-[11px] text-gray-500 text-center">
              <MessageCircle className="w-3 h-3 inline mr-1" />
              Expand any step above to read its reasoning and change its trajectory
            </p>
            <button
              onClick={onNewGeneration}
              className={cn(
                'w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold',
                'bg-gradient-to-r from-purple-600/80 to-blue-600/80 hover:from-purple-500 hover:to-blue-500',
                'text-white transition-all shadow-lg shadow-purple-500/10'
              )}
            >
              <Zap className="w-4 h-4" />
              New Generation
            </button>
          </motion.div>
        )}

        {/* ─── STOPPED STATE ─── */}
        {isStopped && !isCorrectionMode && (
          <motion.div
            key="stopped"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-4 space-y-3"
          >
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-500/5 border border-amber-500/20">
              <StopCircle className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-xs text-amber-300">Generation stopped</span>
            </div>
            <p className="text-[11px] text-gray-500 text-center">
              Expand any step above to review reasoning and change trajectory
            </p>
            <button
              onClick={onNewGeneration}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold bg-surface-200 hover:bg-surface-300 text-gray-300 transition-all"
            >
              <RotateCcw className="w-4 h-4" />
              Start Over
            </button>
          </motion.div>
        )}

        {/* ─── ERROR STATE ─── */}
        {status === 'error' && (
          <motion.div
            key="error"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-4"
          >
            <button
              onClick={onNewGeneration}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold bg-gradient-to-r from-purple-600/80 to-blue-600/80 hover:from-purple-500 hover:to-blue-500 text-white transition-all"
            >
              <RotateCcw className="w-4 h-4" />
              Try Again
            </button>
          </motion.div>
        )}

        {/* ─── IDLE STATE ─── */}
        {status === 'idle' && (
          <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-4">
            <div className="text-center py-2">
              <p className="text-xs text-gray-600">
                <Mic className="w-3 h-3 inline mr-1" />
                Voice & text controls appear during generation
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
