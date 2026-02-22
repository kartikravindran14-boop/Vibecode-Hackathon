'use client';

import { useState, useCallback } from 'react';
import { cn } from '@/lib/utils';
import { CodeOutput } from './code-output';
import { LivePreview } from './live-preview';
import { Code2, Eye, FileJson, FileText } from 'lucide-react';
import { ThoughtStep } from '@/lib/types';

type OutputTab = 'code' | 'preview';

interface OutputPanelProps {
  code: string;
  isStreaming: boolean;
  steps: ThoughtStep[];
  originalPrompt: string;
  correctionCount: number;
}

/**
 * Exports the full reasoning trace as structured JSON.
 */
function exportReasoningJSON(steps: ThoughtStep[], prompt: string, code: string, corrections: number) {
  const trace = {
    metadata: {
      tool: 'StreamPilot',
      exportedAt: new Date().toISOString(),
      prompt,
      totalSteps: steps.length,
      trajectoryCorrections: corrections,
    },
    steps: steps.map((s, i) => ({
      stepId: s.id,
      order: i + 1,
      summary: s.summary,
      reasoning: s.reasoning,
      emoji: s.emoji,
      techTags: s.techTags,
      status: s.status,
      codeLines: s.stepOutput ? s.stepOutput.split('\n').length : 0,
      code: s.stepOutput || '',
      // Cascade tracking — which step's correction spawned this step
      ...(s.cascadedFromStepId && { cascadedFromStepId: s.cascadedFromStepId }),
      // Diff data for corrected steps
      ...(s.originalSummary && {
        original: {
          summary: s.originalSummary,
          reasoning: s.originalReasoning || '',
          code: s.originalStepOutput || '',
        },
        correctionFeedback: s.correctionFeedback || '',
      }),
    })),
    finalOutput: code,
    outputStats: {
      totalLines: code.split('\n').length,
      totalChars: code.length,
    },
  };

  const blob = new Blob([JSON.stringify(trace, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `streampilot-reasoning-trace-${Date.now()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Exports the reasoning trace as readable Markdown.
 */
function exportReasoningMarkdown(steps: ThoughtStep[], prompt: string, code: string, corrections: number) {
  let md = `# StreamPilot Reasoning Trace\n\n`;
  md += `**Prompt:** ${prompt}\n\n`;
  md += `**Generated:** ${new Date().toISOString()}\n\n`;
  md += `**Steps:** ${steps.length} | **Trajectory Corrections:** ${corrections}\n\n`;
  md += `---\n\n`;

  for (const step of steps) {
    const statusBadge =
      step.status === 'edited' ? ' *(trajectory corrected)*' :
      step.cascadedFromStepId ? ` *(cascaded from step ${step.cascadedFromStepId} correction)*` : '';

    md += `## Step ${step.id}: ${step.emoji} ${step.summary}${statusBadge}\n\n`;

    if (step.techTags.length > 0) {
      md += `**Tech:** ${step.techTags.join(', ')}\n\n`;
    }

    // Show diff for corrected steps
    if (step.status === 'edited' && step.originalSummary) {
      md += `### Original Approach\n`;
      md += `> **Summary:** ${step.originalSummary}\n>\n`;
      if (step.originalReasoning) md += `> **Reasoning:** ${step.originalReasoning}\n\n`;
      md += `### User's Correction\n`;
      md += `> ${step.correctionFeedback || 'N/A'}\n\n`;
      md += `### New Approach\n`;
    }

    if (step.reasoning) {
      md += `**Reasoning:** ${step.reasoning}\n\n`;
    }

    if (step.stepOutput) {
      md += `**Code:**\n\`\`\`\n${step.stepOutput.trim()}\n\`\`\`\n\n`;
    }

    md += `---\n\n`;
  }

  md += `## Full Output\n\n\`\`\`\n${code}\n\`\`\`\n`;

  const blob = new Blob([md], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `streampilot-reasoning-trace-${Date.now()}.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function OutputPanel({ code, isStreaming, steps, originalPrompt, correctionCount }: OutputPanelProps) {
  const [activeTab, setActiveTab] = useState<OutputTab>('preview');

  const handleExportJSON = useCallback(() => {
    exportReasoningJSON(steps, originalPrompt, code, correctionCount);
  }, [steps, originalPrompt, code, correctionCount]);

  const handleExportMarkdown = useCallback(() => {
    exportReasoningMarkdown(steps, originalPrompt, code, correctionCount);
  }, [steps, originalPrompt, code, correctionCount]);

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Tab Bar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-white/5 bg-surface-50/20 flex-shrink-0">
        <div className="flex items-center gap-1">
          {/* Window dots */}
          <div className="flex gap-1.5 mr-3">
            <div className="w-3 h-3 rounded-full bg-red-500/60" />
            <div className="w-3 h-3 rounded-full bg-amber-500/60" />
            <div className="w-3 h-3 rounded-full bg-emerald-500/60" />
          </div>

          {/* Tabs */}
          <button
            onClick={() => setActiveTab('preview')}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition',
              activeTab === 'preview'
                ? 'bg-purple-500/15 text-purple-300 border border-purple-500/25'
                : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'
            )}
          >
            <Eye className="w-3 h-3" />
            Preview
            {isStreaming && activeTab === 'preview' && (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            )}
          </button>
          <button
            onClick={() => setActiveTab('code')}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition',
              activeTab === 'code'
                ? 'bg-purple-500/15 text-purple-300 border border-purple-500/25'
                : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'
            )}
          >
            <Code2 className="w-3 h-3" />
            Code
          </button>
        </div>

        {/* Export buttons */}
        {steps.length > 0 && (
          <div className="flex items-center gap-1">
            <button
              onClick={handleExportJSON}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs text-gray-500 hover:text-gray-300 hover:bg-white/5 transition"
              title="Export reasoning trace as JSON (for agent evaluation)"
            >
              <FileJson className="w-3 h-3" />
              <span className="hidden lg:inline">Export JSON</span>
            </button>
            <button
              onClick={handleExportMarkdown}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs text-gray-500 hover:text-gray-300 hover:bg-white/5 transition"
              title="Export reasoning trace as Markdown"
            >
              <FileText className="w-3 h-3" />
              <span className="hidden lg:inline">Export MD</span>
            </button>
          </div>
        )}
      </div>

      {/* Tab Content */}
      {activeTab === 'code' ? (
        <CodeOutput code={code} isStreaming={isStreaming} />
      ) : (
        <LivePreview code={code} isStreaming={isStreaming} />
      )}
    </div>
  );
}
