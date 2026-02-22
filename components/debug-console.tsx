'use client';

import { useRef, useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { DiagnosticIssue } from '@/lib/types';
import { Terminal, ChevronUp, ChevronDown, AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';

interface DebugConsoleProps {
  issues: DiagnosticIssue[];
}

const SEVERITY_CONFIG = {
  error: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/5', label: 'ERROR' },
  warning: { icon: AlertTriangle, color: 'text-amber-400', bg: 'bg-amber-500/5', label: 'WARN' },
  info: { icon: Info, color: 'text-blue-400', bg: 'bg-blue-500/5', label: 'INFO' },
  success: { icon: CheckCircle2, color: 'text-emerald-400', bg: 'bg-emerald-500/5', label: 'PASS' },
};

export function DebugConsole({ issues }: DebugConsoleProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const errorCount = issues.filter(i => i.severity === 'error').length;
  const warningCount = issues.filter(i => i.severity === 'warning').length;
  const passCount = issues.filter(i => i.severity === 'success').length;

  // Auto-scroll to latest
  useEffect(() => {
    if (scrollRef.current && !isCollapsed) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [issues.length, isCollapsed]);

  return (
    <div className={cn(
      'flex flex-col border-t border-white/5 bg-surface-50/30 transition-all',
      isCollapsed ? 'h-[36px]' : 'h-[200px]'
    )}>
      {/* Header */}
      <div
        className="flex items-center justify-between px-3 py-2 border-b border-white/5 cursor-pointer hover:bg-white/[0.02] flex-shrink-0"
        onClick={() => setIsCollapsed(!isCollapsed)}
      >
        <div className="flex items-center gap-2">
          <Terminal className="w-3.5 h-3.5 text-gray-500" />
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Diagnostics</span>

          {/* Counts */}
          {errorCount > 0 && (
            <span className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-red-500/10 text-red-400">
              {errorCount} error{errorCount > 1 ? 's' : ''}
            </span>
          )}
          {warningCount > 0 && (
            <span className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/10 text-amber-400">
              {warningCount} warning{warningCount > 1 ? 's' : ''}
            </span>
          )}
          {passCount > 0 && (
            <span className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/10 text-emerald-400">
              {passCount} pass
            </span>
          )}
        </div>

        {isCollapsed ? (
          <ChevronUp className="w-3.5 h-3.5 text-gray-600" />
        ) : (
          <ChevronDown className="w-3.5 h-3.5 text-gray-600" />
        )}
      </div>

      {/* Issues list */}
      {!isCollapsed && (
        <div ref={scrollRef} className="flex-1 overflow-y-auto scrollbar-thin font-mono">
          {issues.length === 0 && (
            <div className="flex items-center justify-center h-full">
              <p className="text-[11px] text-gray-700">No diagnostics yet — issues appear as code streams in</p>
            </div>
          )}

          {issues.map((issue) => {
            const config = SEVERITY_CONFIG[issue.severity];
            const Icon = config.icon;
            return (
              <div
                key={issue.id}
                className={cn('flex items-start gap-2 px-3 py-1.5 border-b border-white/[0.02]', config.bg)}
              >
                <Icon className={cn('w-3 h-3 flex-shrink-0 mt-0.5', config.color)} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={cn('text-[9px] font-bold uppercase', config.color)}>{config.label}</span>
                    <span className="text-[9px] text-gray-600 uppercase">{issue.category}</span>
                  </div>
                  <p className="text-[11px] text-gray-300 leading-relaxed">{issue.message}</p>
                  {issue.suggestion && (
                    <p className="text-[10px] text-gray-600 mt-0.5">💡 {issue.suggestion}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
