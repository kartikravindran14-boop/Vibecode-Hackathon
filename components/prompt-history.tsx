'use client';

import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Clock, Trash2, RotateCcw, ChevronDown, ChevronUp } from 'lucide-react';

interface PromptHistoryEntry {
  id: string;
  prompt: string;
  timestamp: number;
  stepCount: number;
  corrections: number;
}

interface PromptHistoryProps {
  onSelectPrompt: (prompt: string) => void;
}

const STORAGE_KEY = 'streampilot-prompt-history';

export function usePromptHistory() {
  const [history, setHistory] = useState<PromptHistoryEntry[]>([]);

  // Load on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setHistory(JSON.parse(stored));
      }
    } catch { /* localStorage not available */ }
  }, []);

  const addEntry = (prompt: string, stepCount: number, corrections: number) => {
    const entry: PromptHistoryEntry = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      prompt,
      timestamp: Date.now(),
      stepCount,
      corrections,
    };

    setHistory(prev => {
      // Deduplicate — don't add if the same prompt was used recently
      const filtered = prev.filter(e => e.prompt !== prompt);
      const updated = [entry, ...filtered].slice(0, 20); // Keep last 20
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch { /* localStorage full or unavailable */ }
      return updated;
    });
  };

  const removeEntry = (id: string) => {
    setHistory(prev => {
      const updated = prev.filter(e => e.id !== id);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch { /* */ }
      return updated;
    });
  };

  const clearHistory = () => {
    setHistory([]);
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* */ }
  };

  return { history, addEntry, removeEntry, clearHistory };
}

export function PromptHistory({ onSelectPrompt }: PromptHistoryProps) {
  const { history, removeEntry, clearHistory } = usePromptHistory();
  const [isExpanded, setIsExpanded] = useState(false);

  if (history.length === 0) return null;

  const displayedHistory = isExpanded ? history : history.slice(0, 3);

  const formatTime = (ts: number) => {
    const diff = Date.now() - ts;
    if (diff < 60000) return 'just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return new Date(ts).toLocaleDateString();
  };

  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Clock className="w-3.5 h-3.5 text-gray-500" />
          <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Recent Prompts
          </span>
        </div>
        {history.length > 3 && (
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-1 text-[10px] text-gray-600 hover:text-gray-400 transition"
          >
            {isExpanded ? (
              <>Show less <ChevronUp className="w-3 h-3" /></>
            ) : (
              <>Show all ({history.length}) <ChevronDown className="w-3 h-3" /></>
            )}
          </button>
        )}
      </div>

      <div className="space-y-1.5">
        {displayedHistory.map((entry) => (
          <div
            key={entry.id}
            className="group flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-50/50 border border-white/5 hover:border-purple-500/20 hover:bg-surface-50 transition cursor-pointer"
            onClick={() => onSelectPrompt(entry.prompt)}
          >
            <RotateCcw className="w-3 h-3 text-gray-600 group-hover:text-purple-400 transition flex-shrink-0" />
            <span className="text-xs text-gray-400 group-hover:text-gray-200 truncate flex-1 transition">
              {entry.prompt}
            </span>
            <div className="flex items-center gap-2 flex-shrink-0">
              {entry.corrections > 0 && (
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400/80 border border-blue-500/15">
                  {entry.corrections} fix{entry.corrections > 1 ? 'es' : ''}
                </span>
              )}
              <span className="text-[10px] text-gray-600">
                {formatTime(entry.timestamp)}
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  removeEntry(entry.id);
                }}
                className="opacity-0 group-hover:opacity-100 text-gray-600 hover:text-red-400 transition p-0.5"
                title="Remove from history"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {history.length > 5 && isExpanded && (
        <button
          onClick={clearHistory}
          className="mt-2 text-[10px] text-gray-600 hover:text-red-400 transition flex items-center gap-1 mx-auto"
        >
          <Trash2 className="w-3 h-3" />
          Clear all history
        </button>
      )}
    </div>
  );
}
