'use client';

import { useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { ActivityEvent, GenerationStatus } from '@/lib/types';
import { Brain, Radio } from 'lucide-react';

interface ActivityLogProps {
  events: ActivityEvent[];
  status: GenerationStatus;
}

export function ActivityLog({ events, status }: ActivityLogProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const isActive = status === 'generating' || status === 'correcting';

  // Auto-scroll to bottom on new events
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [events.length]);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-2.5 px-4 py-3 border-b border-white/5 flex-shrink-0">
        <div className={cn(
          'w-2 h-2 rounded-full',
          isActive ? 'bg-emerald-400 animate-pulse' : status === 'done' ? 'bg-emerald-400' : 'bg-gray-500'
        )} />
        <Brain className="w-4 h-4 text-purple-400/80" />
        <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider">Activity</h3>
        <span className="text-[10px] text-gray-600 ml-auto">{events.length} events</span>
      </div>

      {/* Events */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto scrollbar-thin px-3 py-2 space-y-1">
        {events.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <Radio className="w-8 h-8 text-gray-700" />
            <p className="text-xs text-gray-600 text-center">
              Real-time events will stream here
              <br />
              <span className="text-gray-700">Steps • Issues • Interventions</span>
            </p>
          </div>
        )}

        <AnimatePresence mode="popLayout">
          {events.map((event) => (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, x: -8, height: 0 }}
              animate={{ opacity: 1, x: 0, height: 'auto' }}
              transition={{ duration: 0.2 }}
              className={cn(
                'flex items-start gap-2.5 py-2 px-2.5 rounded-lg text-xs transition',
                event.type === 'step' && 'hover:bg-white/[0.02]',
                event.type === 'intervention' && 'bg-blue-500/5 border border-blue-500/10',
                event.severity === 'error' && 'bg-red-500/5',
                event.severity === 'warning' && event.type === 'issue' && 'bg-amber-500/3',
                event.severity === 'success' && event.type === 'issue' && 'bg-emerald-500/3',
              )}
            >
              {/* Icon */}
              <span className="text-sm flex-shrink-0 mt-0.5 w-5 text-center">
                {event.icon}
              </span>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  {/* Type badge */}
                  <span className={cn(
                    'text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded',
                    event.type === 'step' && 'bg-purple-500/10 text-purple-300/70',
                    event.type === 'issue' && event.severity === 'warning' && 'bg-amber-500/10 text-amber-300/70',
                    event.type === 'issue' && event.severity === 'error' && 'bg-red-500/10 text-red-300/70',
                    event.type === 'issue' && event.severity === 'info' && 'bg-blue-500/10 text-blue-300/70',
                    event.type === 'issue' && event.severity === 'success' && 'bg-emerald-500/10 text-emerald-300/70',
                    event.type === 'intervention' && 'bg-cyan-500/10 text-cyan-300/70',
                    event.type === 'system' && 'bg-gray-500/10 text-gray-400',
                    event.type === 'preview' && 'bg-purple-500/10 text-purple-300/70',
                  )}>
                    {event.type}
                  </span>
                  {/* Timestamp */}
                  <span className="text-[9px] text-gray-700 font-mono">
                    {new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                </div>

                {/* Title */}
                <p className={cn(
                  'text-[11px] leading-relaxed mt-1',
                  event.severity === 'error' && 'text-red-300',
                  event.severity === 'warning' && 'text-amber-200/80',
                  event.severity === 'success' && 'text-emerald-300/80',
                  event.type === 'intervention' && 'text-cyan-200/90',
                  !event.severity && event.type === 'step' && 'text-gray-200',
                  event.severity === 'info' && 'text-gray-300',
                )}>
                  {event.title}
                </p>

                {/* Detail */}
                {event.detail && (
                  <p className="text-[10px] text-gray-500 mt-0.5 line-clamp-2 leading-relaxed">
                    {event.detail}
                  </p>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Live indicator */}
        {isActive && events.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center gap-2 py-2 px-3"
          >
            <div className="flex gap-1">
              <div className="w-1 h-1 rounded-full bg-purple-400 animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-1 h-1 rounded-full bg-purple-400 animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-1 h-1 rounded-full bg-purple-400 animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
            <span className="text-[10px] text-gray-600">
              {status === 'correcting' ? 'Applying course correction...' : 'Generating...'}
            </span>
          </motion.div>
        )}
      </div>
    </div>
  );
}
