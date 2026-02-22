'use client';

import { useEffect, useState, useRef } from 'react';
import { cn } from '@/lib/utils';
import { GenerationStatus } from '@/lib/types';
import { Clock, Cpu, Footprints, Coins, Code2, GitBranch, Gauge } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface StatsBarProps {
  status: GenerationStatus;
  tokenCount: number;
  stepCount: number;
  correctionCount: number;
  codeMetrics: {
    lines: number;
    components: number;
    functions: number;
    complexity: 'Low' | 'Medium' | 'High';
  };
}

export function StatsBar({ status, tokenCount, stepCount, correctionCount, codeMetrics }: StatsBarProps) {
  const [elapsed, setElapsed] = useState(0);
  const startTimeRef = useRef<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (status === 'generating' || status === 'resuming' || status === 'correcting') {
      if (!startTimeRef.current) {
        startTimeRef.current = Date.now();
      }
      intervalRef.current = setInterval(() => {
        if (startTimeRef.current) {
          setElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000));
        }
      }, 1000);
    } else if (status === 'idle') {
      startTimeRef.current = null;
      setElapsed(0);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [status]);

  useEffect(() => {
    if (status === 'generating') {
      startTimeRef.current = Date.now();
      setElapsed(0);
    }
  }, [status === 'generating']);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  };

  const estimatedCost = (tokenCount / 1000) * 0.015;
  const isActive = status === 'generating' || status === 'resuming' || status === 'correcting';

  if (status === 'idle') return null;

  return (
    <div className="flex items-center gap-3 px-4 py-1.5 border-b border-white/5 bg-surface-50/20 text-[11px] font-mono flex-wrap">
      {/* Timer */}
      <div className="flex items-center gap-1.5 text-gray-500">
        <Clock className={cn('w-3 h-3', isActive && 'text-purple-400')} />
        <span className={cn(isActive && 'text-purple-300')}>{formatTime(elapsed)}</span>
      </div>

      <div className="w-px h-3 bg-white/10" />

      {/* Tokens */}
      <div className="flex items-center gap-1.5 text-gray-500">
        <Cpu className="w-3 h-3" />
        <span>{tokenCount.toLocaleString()} tok</span>
      </div>

      <div className="w-px h-3 bg-white/10" />

      {/* Steps */}
      <div className="flex items-center gap-1.5 text-gray-500">
        <Footprints className="w-3 h-3" />
        <span>{stepCount} steps</span>
      </div>

      <div className="w-px h-3 bg-white/10" />

      {/* Lines of code */}
      {codeMetrics.lines > 0 && (
        <>
          <div className="flex items-center gap-1.5 text-gray-500">
            <Code2 className="w-3 h-3" />
            <span>{codeMetrics.lines} lines</span>
          </div>
          <div className="w-px h-3 bg-white/10" />
        </>
      )}

      {/* Complexity */}
      {codeMetrics.lines > 0 && (
        <>
          <div className="flex items-center gap-1.5">
            <Gauge className="w-3 h-3 text-gray-500" />
            <span className={cn(
              codeMetrics.complexity === 'Low' && 'text-emerald-400/80',
              codeMetrics.complexity === 'Medium' && 'text-amber-400/80',
              codeMetrics.complexity === 'High' && 'text-red-400/80',
            )}>
              {codeMetrics.complexity}
            </span>
          </div>
          <div className="w-px h-3 bg-white/10" />
        </>
      )}

      {/* Cost */}
      <div className="flex items-center gap-1.5 text-gray-500">
        <Coins className="w-3 h-3" />
        <span>~${estimatedCost.toFixed(4)}</span>
      </div>

      {/* Corrections */}
      <AnimatePresence>
        {correctionCount > 0 && (
          <motion.div
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
          >
            <div className="flex items-center gap-1.5 text-blue-400/80 bg-blue-500/10 px-2 py-0.5 rounded-full border border-blue-500/15">
              <GitBranch className="w-3 h-3" />
              <span>{correctionCount} correction{correctionCount > 1 ? 's' : ''}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Live indicator */}
      {isActive && (
        <div className="ml-auto flex items-center gap-1.5">
          <div className="relative">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 absolute inset-0 animate-ping" />
          </div>
          <span className="text-emerald-400/70 font-bold">LIVE</span>
        </div>
      )}
    </div>
  );
}
