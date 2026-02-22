// ─── Core Generation Types ───

export interface ThoughtStep {
  id: number;
  summary: string;
  reasoning: string;
  emoji: string;
  rawTokens: string;
  cumulativeOutput: string;
  stepOutput: string;
  techTags: string[];
  status: 'completed' | 'active' | 'partial' | 'corrected' | 'editing' | 'edited';
  timestamp: number;
  originalSummary?: string;
  originalReasoning?: string;
  originalStepOutput?: string;
  correctionFeedback?: string;
  cascadedFromStepId?: number;
}

export interface TrajectoryCorrectionRequest {
  originalPrompt: string;
  stepSummary: string;
  stepReasoning: string;
  stepOutput: string;
  contextBefore: string;
  contextAfter: string;
  userCorrection: string;
}

export type GenerationStatus =
  | 'idle'
  | 'generating'
  | 'stopped'
  | 'resuming'
  | 'done'
  | 'error'
  | 'correcting';

// ─── Real-Time Diagnostics ───

export interface DiagnosticIssue {
  id: string;
  severity: 'error' | 'warning' | 'info' | 'success';
  category: 'accessibility' | 'performance' | 'best-practice' | 'seo' | 'syntax';
  message: string;
  suggestion?: string;
  timestamp: number;
}

export interface QualityScores {
  overall: number;       // 0-100
  performance: number;
  accessibility: number;
  bestPractices: number;
  seo: number;
}

export interface LiveCodeMetrics {
  totalLines: number;
  elements: number;
  interactiveElements: number;
  images: number;
  links: number;
  sections: number;
  headings: number;
}

// ─── Unified Activity Log ───

export interface ActivityEvent {
  id: string;
  timestamp: number;
  type: 'step' | 'issue' | 'intervention' | 'system' | 'preview';
  icon: string;
  title: string;
  detail?: string;
  severity?: 'info' | 'warning' | 'error' | 'success';
  stepId?: number;
}

// ─── SSE Event Types ───

export interface StreamThinkingEvent {
  stepId: number;
  summary: string;
  reasoning: string;
  emoji: string;
  cumulativeOutput: string;
}

export interface StreamTokenEvent {
  token: string;
}

export interface SSEEvent {
  type: 'thinking' | 'token' | 'done' | 'error' | 'aborted';
  data: StreamThinkingEvent | StreamTokenEvent | { message?: string };
}
