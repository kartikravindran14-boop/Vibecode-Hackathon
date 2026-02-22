'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { GenerationStatus } from '@/lib/types';
import {
  Lightbulb,
  Sparkles,
  ChevronRight,
  Wand2,
  RefreshCw,
  Accessibility,
  Palette,
  MousePointerClick,
  Zap,
  FileText,
  Eye,
  PanelRightClose,
  PanelRightOpen,
} from 'lucide-react';

export interface Suggestion {
  title: string;
  reason: string;
  category: 'ux' | 'visual' | 'content' | 'interaction' | 'accessibility' | 'performance';
  impact: 'low' | 'medium' | 'high';
}

interface SuggestionsPanelProps {
  prompt: string;
  currentCode: string;
  stepCount: number;
  status: GenerationStatus;
  onApplySuggestion: (suggestion: string) => void;
}

const CATEGORY_CONFIG: Record<Suggestion['category'], { icon: typeof Lightbulb; color: string; bg: string }> = {
  ux: { icon: MousePointerClick, color: 'text-blue-400', bg: 'bg-blue-500/10' },
  visual: { icon: Palette, color: 'text-purple-400', bg: 'bg-purple-500/10' },
  content: { icon: FileText, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
  interaction: { icon: Zap, color: 'text-amber-400', bg: 'bg-amber-500/10' },
  accessibility: { icon: Accessibility, color: 'text-cyan-400', bg: 'bg-cyan-500/10' },
  performance: { icon: Eye, color: 'text-red-400', bg: 'bg-red-500/10' },
};

const IMPACT_BADGE: Record<Suggestion['impact'], { label: string; color: string }> = {
  high: { label: 'High Impact', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
  medium: { label: 'Medium', color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
  low: { label: 'Low', color: 'text-gray-400 bg-gray-500/10 border-gray-500/20' },
};

export function SuggestionsPanel({
  prompt,
  currentCode,
  stepCount,
  status,
  onApplySuggestion,
}: SuggestionsPanelProps) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [appliedIndices, setAppliedIndices] = useState<Set<number>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const lastFetchRef = useRef<number>(0);
  const hasFetchedRef = useRef(false);

  // Fetch suggestions when generation completes or after enough steps
  const fetchSuggestions = useCallback(async () => {
    if (!prompt || !currentCode || currentCode.trim().length < 100) return;

    // Throttle: at least 15s between fetches
    const now = Date.now();
    if (now - lastFetchRef.current < 15000) return;
    lastFetchRef.current = now;

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, currentCode, stepCount }),
      });

      const data = await response.json();
      if (data.suggestions && data.suggestions.length > 0) {
        setSuggestions(data.suggestions);
        setAppliedIndices(new Set());
      }
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || 'Failed to fetch suggestions');
    } finally {
      setIsLoading(false);
    }
  }, [prompt, currentCode, stepCount]);

  // Auto-fetch when generation completes (first time) or after 3+ steps
  useEffect(() => {
    if (status === 'done' && !hasFetchedRef.current) {
      hasFetchedRef.current = true;
      fetchSuggestions();
    }
  }, [status, fetchSuggestions]);

  // Also fetch when enough steps have accumulated (for longer generations)
  useEffect(() => {
    if (stepCount >= 3 && !hasFetchedRef.current && currentCode.trim().length > 200) {
      hasFetchedRef.current = true;
      fetchSuggestions();
    }
  }, [stepCount, currentCode, fetchSuggestions]);

  // Reset on new generation
  useEffect(() => {
    if (status === 'generating' && stepCount <= 1) {
      setSuggestions([]);
      setAppliedIndices(new Set());
      hasFetchedRef.current = false;
      setError(null);
    }
  }, [status, stepCount]);

  const handleApply = (suggestion: Suggestion, index: number) => {
    onApplySuggestion(suggestion.title);
    setAppliedIndices(prev => new Set(prev).add(index));
  };

  // Collapsed toggle button
  if (isCollapsed) {
    return (
      <button
        onClick={() => setIsCollapsed(false)}
        className="flex-shrink-0 w-10 border-l border-white/5 bg-surface-50/30 flex flex-col items-center justify-center gap-2 hover:bg-white/[0.02] transition group"
        title="Show AI Suggestions"
      >
        <PanelRightOpen className="w-4 h-4 text-gray-600 group-hover:text-purple-400 transition" />
        <div className="flex flex-col items-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-purple-400/50" />
          {suggestions.length > 0 && (
            <span className="text-[9px] font-bold text-purple-400/60">{suggestions.length}</span>
          )}
        </div>
      </button>
    );
  }

  return (
    <div className="w-[280px] flex-shrink-0 border-l border-white/5 bg-surface-50/30 flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 flex-shrink-0">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-purple-400/80" />
          <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider">AI Suggestions</h3>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={fetchSuggestions}
            disabled={isLoading || !currentCode}
            className={cn(
              'p-1 rounded transition',
              isLoading ? 'text-gray-700 cursor-not-allowed' : 'text-gray-500 hover:text-purple-400'
            )}
            title="Refresh suggestions"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', isLoading && 'animate-spin')} />
          </button>
          <button
            onClick={() => setIsCollapsed(true)}
            className="p-1 text-gray-600 hover:text-gray-400 transition"
            title="Collapse panel"
          >
            <PanelRightClose className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto scrollbar-thin px-3 py-3 space-y-2.5">
        {/* Empty state */}
        {suggestions.length === 0 && !isLoading && !error && (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center">
              <Lightbulb className="w-6 h-6 text-purple-400/40" />
            </div>
            <p className="text-xs text-gray-600 text-center leading-relaxed">
              Creative suggestions will appear here once the AI has enough context to analyze
            </p>
            {currentCode && currentCode.trim().length > 100 && (
              <button
                onClick={fetchSuggestions}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-purple-400 bg-purple-500/10 hover:bg-purple-500/15 border border-purple-500/20 transition"
              >
                <Wand2 className="w-3 h-3" />
                Get suggestions now
              </button>
            )}
          </div>
        )}

        {/* Loading state */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-purple-400 animate-pulse" />
            </div>
            <p className="text-xs text-gray-500 text-center">
              Opus 4.6 is analyzing your project...
            </p>
            <div className="flex gap-1">
              {[0, 1, 2].map(i => (
                <div
                  key={i}
                  className="w-1.5 h-1.5 rounded-full bg-purple-400/50 animate-bounce"
                  style={{ animationDelay: `${i * 200}ms` }}
                />
              ))}
            </div>
          </div>
        )}

        {/* Error state */}
        {error && (
          <div className="p-3 rounded-lg bg-red-500/5 border border-red-500/10 text-xs text-red-400">
            {error}
          </div>
        )}

        {/* Suggestion cards */}
        <AnimatePresence mode="popLayout">
          {suggestions.map((suggestion, index) => {
            const config = CATEGORY_CONFIG[suggestion.category] || CATEGORY_CONFIG.ux;
            const Icon = config.icon;
            const impact = IMPACT_BADGE[suggestion.impact] || IMPACT_BADGE.medium;
            const isApplied = appliedIndices.has(index);

            return (
              <motion.div
                key={`${suggestion.title}-${index}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ delay: index * 0.08 }}
                className={cn(
                  'group rounded-xl border p-3 transition-all duration-200',
                  isApplied
                    ? 'bg-emerald-500/5 border-emerald-500/15 opacity-60'
                    : 'bg-white/[0.02] border-white/5 hover:border-purple-500/20 hover:bg-purple-500/[0.03]',
                )}
              >
                {/* Top: Category icon + impact badge */}
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <div className={cn('w-5 h-5 rounded flex items-center justify-center', config.bg)}>
                      <Icon className={cn('w-3 h-3', config.color)} />
                    </div>
                    <span className={cn('text-[9px] font-bold uppercase tracking-wider', config.color)}>
                      {suggestion.category}
                    </span>
                  </div>
                  <span className={cn('text-[8px] font-bold uppercase px-1.5 py-0.5 rounded border', impact.color)}>
                    {impact.label}
                  </span>
                </div>

                {/* Title */}
                <p className={cn(
                  'text-[12px] font-semibold leading-snug mb-1.5',
                  isApplied ? 'text-emerald-300/60 line-through' : 'text-gray-200',
                )}>
                  {suggestion.title}
                </p>

                {/* Reason */}
                <p className="text-[10px] text-gray-500 leading-relaxed mb-2.5">
                  {suggestion.reason}
                </p>

                {/* Apply button */}
                {!isApplied ? (
                  <button
                    onClick={() => handleApply(suggestion, index)}
                    className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[10px] font-semibold text-purple-300 bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/20 hover:border-purple-500/30 transition group-hover:shadow-sm group-hover:shadow-purple-500/5"
                  >
                    <Wand2 className="w-3 h-3" />
                    Apply this suggestion
                    <ChevronRight className="w-3 h-3" />
                  </button>
                ) : (
                  <div className="flex items-center justify-center gap-1.5 py-1.5 text-[10px] text-emerald-400/60">
                    ✓ Applied
                  </div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Footer hint */}
      {suggestions.length > 0 && (
        <div className="px-4 py-2 border-t border-white/5 flex-shrink-0">
          <p className="text-[9px] text-gray-700 text-center">
            Powered by Opus 4.6 • Click to apply as an intervention
          </p>
        </div>
      )}
    </div>
  );
}
