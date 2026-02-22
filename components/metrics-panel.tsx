'use client';

import { cn } from '@/lib/utils';
import { QualityScores, LiveCodeMetrics, GenerationStatus } from '@/lib/types';
import { Gauge, Code2, MousePointerClick, Image, Link2, Layout, Heading, TrendingUp, FileJson, FileText, Zap } from 'lucide-react';

interface MetricsPanelProps {
  scores: QualityScores;
  metrics: LiveCodeMetrics;
  status: GenerationStatus;
  tokenCount: number;
  interventionCount: number;
  onExportJSON?: () => void;
  onExportMD?: () => void;
}

function ScoreRing({ value, label, size = 48 }: { value: number; label: string; size?: number }) {
  const radius = (size - 8) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;

  const color =
    value >= 80 ? 'text-emerald-400' :
    value >= 60 ? 'text-amber-400' :
    value >= 40 ? 'text-orange-400' :
    'text-red-400';

  const strokeColor =
    value >= 80 ? '#34d399' :
    value >= 60 ? '#fbbf24' :
    value >= 40 ? '#fb923c' :
    '#f87171';

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2} cy={size / 2} r={radius}
            fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={3}
          />
          <circle
            cx={size / 2} cy={size / 2} r={radius}
            fill="none" stroke={strokeColor} strokeWidth={3}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 0.6s ease-out' }}
          />
        </svg>
        <span className={cn('absolute inset-0 flex items-center justify-center text-xs font-bold', color)}>
          {value}
        </span>
      </div>
      <span className="text-[9px] text-gray-500 uppercase tracking-wider text-center">{label}</span>
    </div>
  );
}

function MetricRow({ icon: Icon, label, value, color }: {
  icon: React.ElementType;
  label: string;
  value: number | string;
  color?: string;
}) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <div className="flex items-center gap-2">
        <Icon className={cn('w-3 h-3', color || 'text-gray-500')} />
        <span className="text-[11px] text-gray-400">{label}</span>
      </div>
      <span className="text-[11px] font-mono text-gray-200 font-medium">{value}</span>
    </div>
  );
}

export function MetricsPanel({
  scores,
  metrics,
  status,
  tokenCount,
  interventionCount,
  onExportJSON,
  onExportMD,
}: MetricsPanelProps) {
  const isActive = status === 'generating' || status === 'correcting';

  return (
    <div className="flex flex-col h-full overflow-y-auto scrollbar-thin">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-white/5 flex-shrink-0">
        <Gauge className="w-4 h-4 text-purple-400/80" />
        <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider">Metrics</h3>
        {isActive && (
          <span className="text-[9px] text-emerald-400/70 ml-auto flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Live
          </span>
        )}
      </div>

      {/* Overall Score */}
      <div className="px-4 py-4 border-b border-white/5">
        <div className="flex justify-center mb-3">
          <ScoreRing value={scores.overall} label="Overall" size={64} />
        </div>
        <div className="grid grid-cols-4 gap-2">
          <ScoreRing value={scores.performance} label="Perf" size={40} />
          <ScoreRing value={scores.accessibility} label="A11y" size={40} />
          <ScoreRing value={scores.bestPractices} label="Best" size={40} />
          <ScoreRing value={scores.seo} label="SEO" size={40} />
        </div>
      </div>

      {/* Code Metrics */}
      <div className="px-4 py-3 border-b border-white/5">
        <p className="text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-2">Code Analysis</p>
        <MetricRow icon={Code2} label="Lines" value={metrics.totalLines} />
        <MetricRow icon={Layout} label="Elements" value={metrics.elements} />
        <MetricRow icon={MousePointerClick} label="Interactive" value={metrics.interactiveElements} color="text-purple-400/60" />
        <MetricRow icon={Heading} label="Headings" value={metrics.headings} />
        <MetricRow icon={Layout} label="Sections" value={metrics.sections} color="text-emerald-400/60" />
        <MetricRow icon={Image} label="Images" value={metrics.images} />
        <MetricRow icon={Link2} label="Links" value={metrics.links} />
      </div>

      {/* Session Metrics */}
      <div className="px-4 py-3 border-b border-white/5">
        <p className="text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-2">Session</p>
        <MetricRow icon={Zap} label="Tokens" value={tokenCount.toLocaleString()} color="text-amber-400/60" />
        <MetricRow icon={TrendingUp} label="Interventions" value={interventionCount} color="text-cyan-400/60" />
        <div className="flex items-center justify-between py-1.5">
          <div className="flex items-center gap-2">
            <div className={cn(
              'w-3 h-3 rounded-full',
              status === 'generating' ? 'bg-purple-400 animate-pulse' :
              status === 'correcting' ? 'bg-cyan-400 animate-pulse' :
              status === 'done' ? 'bg-emerald-400' :
              status === 'error' ? 'bg-red-400' :
              'bg-gray-500'
            )} />
            <span className="text-[11px] text-gray-400">Status</span>
          </div>
          <span className={cn(
            'text-[11px] font-medium capitalize',
            status === 'generating' ? 'text-purple-300' :
            status === 'correcting' ? 'text-cyan-300' :
            status === 'done' ? 'text-emerald-300' :
            status === 'error' ? 'text-red-300' :
            'text-gray-400'
          )}>
            {status}
          </span>
        </div>
      </div>

      {/* Export */}
      {(onExportJSON || onExportMD) && (
        <div className="px-4 py-3">
          <p className="text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-2">Export Trace</p>
          <div className="flex gap-2">
            {onExportJSON && (
              <button
                onClick={onExportJSON}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-[11px] text-gray-400 hover:text-gray-200 bg-surface-100 hover:bg-surface-200 border border-white/5 transition"
              >
                <FileJson className="w-3 h-3" /> JSON
              </button>
            )}
            {onExportMD && (
              <button
                onClick={onExportMD}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-[11px] text-gray-400 hover:text-gray-200 bg-surface-100 hover:bg-surface-200 border border-white/5 transition"
              >
                <FileText className="w-3 h-3" /> Markdown
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
