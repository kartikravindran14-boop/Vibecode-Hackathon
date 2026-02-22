import { DiagnosticIssue, QualityScores, LiveCodeMetrics } from './types';

function issue(
  severity: DiagnosticIssue['severity'],
  category: DiagnosticIssue['category'],
  message: string,
  suggestion?: string
): DiagnosticIssue {
  return {
    id: `${category}-${message}`, // deterministic ID for dedup
    severity,
    category,
    message,
    suggestion,
    timestamp: Date.now(),
  };
}

/**
 * Real-time code analysis engine.
 * Runs on every debounced output update during streaming.
 * Returns issues, metrics, and quality scores.
 */
export function analyzeCode(code: string): {
  issues: DiagnosticIssue[];
  metrics: LiveCodeMetrics;
  scores: QualityScores;
} {
  const emptyResult = {
    issues: [] as DiagnosticIssue[],
    metrics: { totalLines: 0, elements: 0, interactiveElements: 0, images: 0, links: 0, sections: 0, headings: 0 },
    scores: { overall: 0, performance: 0, accessibility: 0, bestPractices: 0, seo: 0 },
  };

  if (!code || code.trim().length < 10) return emptyResult;

  const issues: DiagnosticIssue[] = [];
  const lines = code.split('\n');
  const totalLines = lines.length;

  // ─── Count Elements ───
  const allTags = code.match(/<[a-zA-Z][^>]*>/g) || [];
  const elements = allTags.length;
  const interactiveElements = (code.match(/<(button|a|input|select|textarea)\b[^>]*>/gi) || []).length;
  const images = (code.match(/<img\b[^>]*>/gi) || []).length;
  const links = (code.match(/<a\b[^>]*>/gi) || []).length;
  const sections = (code.match(/<(section|article|aside|main|header|footer|nav)\b[^>]*>/gi) || []).length;
  const headings = (code.match(/<h[1-6]\b[^>]*>/gi) || []).length;

  // ─── Accessibility Checks ───

  // Images without alt
  const imgTags = code.match(/<img\b[^>]*>/gi) || [];
  let missingAlts = 0;
  for (const img of imgTags) {
    if (!img.includes('alt=')) missingAlts++;
  }
  if (missingAlts > 0) {
    issues.push(issue('warning', 'accessibility', `${missingAlts} image(s) missing alt attribute`, 'Add alt="description" for screen readers'));
  }

  // Buttons without accessible text
  const emptyButtons = (code.match(/<button[^>]*>\s*<\/button>/gi) || []).length;
  if (emptyButtons > 0) {
    issues.push(issue('warning', 'accessibility', `${emptyButtons} empty button(s) without text`, 'Add text content or aria-label'));
  }

  // Form inputs without labels
  const inputCount = (code.match(/<input\b[^>]*>/gi) || []).length;
  const labelCount = (code.match(/<label\b[^>]*>/gi) || []).length;
  if (inputCount > 0 && labelCount === 0) {
    issues.push(issue('warning', 'accessibility', `${inputCount} input(s) without labels`, 'Add <label> or aria-label for form accessibility'));
  }

  // Heading hierarchy
  if (headings > 0) {
    const hasH1 = /<h1\b/i.test(code);
    if (!hasH1) {
      issues.push(issue('info', 'accessibility', 'No <h1> heading found', 'Add a primary heading for document structure'));
    } else {
      issues.push(issue('success', 'accessibility', 'Proper heading hierarchy with <h1>', ''));
    }
  }

  // Color contrast heuristic
  if (
    (code.includes('text-gray-300') || code.includes('text-gray-400')) &&
    (code.includes('bg-white') || code.includes('bg-gray-100'))
  ) {
    issues.push(issue('warning', 'accessibility', 'Potential low contrast: light text on light background', 'Use darker text or lighter background'));
  }

  // ─── Performance Checks ───

  // Lazy loading
  if (images > 2) {
    const lazyCount = (code.match(/loading=["']lazy["']/gi) || []).length;
    if (lazyCount < images - 1) {
      issues.push(issue('info', 'performance', `${images - lazyCount} image(s) without lazy loading`, 'Add loading="lazy" for off-screen images'));
    }
  }

  // Large inline styles
  const bigInlineStyles = (code.match(/style="[^"]{80,}"/g) || []).length;
  if (bigInlineStyles > 0) {
    issues.push(issue('warning', 'performance', `${bigInlineStyles} large inline style block(s)`, 'Use CSS classes instead'));
  }

  // Deep nesting
  const maxNesting = Math.max(0, ...lines.map(l => {
    const m = l.match(/^(\s*)/);
    return m ? Math.floor(m[1].length / 2) : 0;
  }));
  if (maxNesting > 15) {
    issues.push(issue('warning', 'performance', `Deep DOM nesting (${maxNesting} levels)`, 'Flatten DOM structure'));
  }

  // ─── Best Practice Checks ───

  // Semantic HTML
  if (sections >= 3) {
    issues.push(issue('success', 'best-practice', `Using ${sections} semantic HTML elements`, ''));
  } else if (elements > 15 && sections === 0) {
    issues.push(issue('info', 'best-practice', 'No semantic HTML elements', 'Use <section>, <nav>, <article> instead of <div>'));
  }

  // Responsive design
  const responsiveClasses = (code.match(/\b(?:sm|md|lg|xl|2xl):/g) || []).length;
  if (responsiveClasses > 0) {
    issues.push(issue('success', 'best-practice', `${responsiveClasses} responsive breakpoints`, ''));
  } else if (totalLines > 30) {
    issues.push(issue('warning', 'best-practice', 'No responsive breakpoints detected', 'Add sm:, md:, lg: Tailwind classes'));
  }

  // Interactive states
  const hoverStates = (code.match(/hover:/g) || []).length;
  if (hoverStates > 0) {
    issues.push(issue('success', 'best-practice', `${hoverStates} hover states for interactivity`, ''));
  }

  // Transitions
  const transitions = (code.match(/\btransition\b/g) || []).length;
  if (transitions > 0) {
    issues.push(issue('success', 'best-practice', `${transitions} CSS transitions for smooth UX`, ''));
  }

  // ─── SEO Checks ───

  if (headings === 0 && totalLines > 20) {
    issues.push(issue('warning', 'seo', 'No heading elements found', 'Add headings for SEO structure'));
  }
  if (links > 0) {
    // Check for links with no text
    const emptyLinks = (code.match(/<a[^>]*>\s*<\/a>/gi) || []).length;
    if (emptyLinks > 0) {
      issues.push(issue('warning', 'seo', `${emptyLinks} link(s) without text content`, 'Add descriptive text inside <a> tags'));
    }
  }

  // ─── Calculate Scores ───

  const a11yIssues = issues.filter(i => i.category === 'accessibility');
  const perfIssues = issues.filter(i => i.category === 'performance');
  const bpIssues = issues.filter(i => i.category === 'best-practice');
  const seoIssues = issues.filter(i => i.category === 'seo');

  function calcScore(categoryIssues: DiagnosticIssue[]): number {
    let score = 100;
    for (const i of categoryIssues) {
      if (i.severity === 'error') score -= 25;
      else if (i.severity === 'warning') score -= 12;
      else if (i.severity === 'info') score -= 4;
      else if (i.severity === 'success') score += 3;
    }
    return Math.max(0, Math.min(100, score));
  }

  const accessibility = calcScore(a11yIssues);
  const performance = calcScore(perfIssues);
  const bestPractices = calcScore(bpIssues);
  const seo = calcScore(seoIssues);
  const overall = Math.round((accessibility + performance + bestPractices + seo) / 4);

  return {
    issues,
    metrics: { totalLines, elements, interactiveElements, images, links, sections, headings },
    scores: { overall, performance, accessibility, bestPractices, seo },
  };
}

/**
 * Strips markdown code fences from AI output so raw HTML is renderable.
 */
export function stripMarkdownFences(code: string): string {
  return code
    .replace(/```(?:html|htm|jsx|tsx)?\s*\n?/gi, '')
    .replace(/\n?```\s*/g, '')
    .trim();
}
