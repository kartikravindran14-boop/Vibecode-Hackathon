import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}

export function getEmojiForStep(text: string): string {
  const lower = text.toLowerCase();
  if (lower.includes('plan') || lower.includes('design') || lower.includes('architect') || lower.includes('structur')) return '⚡';
  if (lower.includes('hero') || lower.includes('header') || lower.includes('headline') || lower.includes('banner')) return '🏠';
  if (lower.includes('creat') || lower.includes('build') || lower.includes('implement') || lower.includes('generat')) return '🔧';
  if (lower.includes('style') || lower.includes('theme') || lower.includes('css') || lower.includes('color') || lower.includes('tailwind')) return '🎨';
  if (lower.includes('api') || lower.includes('endpoint') || lower.includes('fetch') || lower.includes('request')) return '🔌';
  if (lower.includes('database') || lower.includes('schema') || lower.includes('model') || lower.includes('data')) return '💾';
  if (lower.includes('chart') || lower.includes('graph') || lower.includes('visual') || lower.includes('metric')) return '📊';
  if (lower.includes('nav') || lower.includes('menu') || lower.includes('sidebar') || lower.includes('link')) return '🧭';
  if (lower.includes('animat') || lower.includes('transition') || lower.includes('motion') || lower.includes('effect')) return '✨';
  if (lower.includes('test') || lower.includes('debug') || lower.includes('fix') || lower.includes('error')) return '🧪';
  if (lower.includes('deploy') || lower.includes('config') || lower.includes('setup') || lower.includes('install')) return '🚀';
  if (lower.includes('correct') || lower.includes('adjust') || lower.includes('modif') || lower.includes('chang')) return '🔄';
  if (lower.includes('component') || lower.includes('ui') || lower.includes('layout') || lower.includes('section')) return '🏗️';
  if (lower.includes('state') || lower.includes('logic') || lower.includes('hook') || lower.includes('function')) return '⚙️';
  if (lower.includes('type') || lower.includes('interface') || lower.includes('prop')) return '📝';
  if (lower.includes('responsive') || lower.includes('mobile') || lower.includes('adapt') || lower.includes('grid')) return '📱';
  if (lower.includes('import') || lower.includes('depend') || lower.includes('package') || lower.includes('librar')) return '📦';
  if (lower.includes('pric') || lower.includes('card') || lower.includes('tier') || lower.includes('plan')) return '💰';
  if (lower.includes('form') || lower.includes('input') || lower.includes('field') || lower.includes('button')) return '📋';
  if (lower.includes('image') || lower.includes('icon') || lower.includes('photo') || lower.includes('media')) return '🖼️';
  if (lower.includes('footer') || lower.includes('bottom') || lower.includes('copyright')) return '🦶';
  if (lower.includes('testimon') || lower.includes('review') || lower.includes('feedback') || lower.includes('social')) return '💬';
  if (lower.includes('final') || lower.includes('finish') || lower.includes('complet') || lower.includes('polish') || lower.includes('wrap')) return '🎯';
  return '🔄';
}

/**
 * Parse step content that contains summary ||| reasoning.
 * Falls back gracefully if no separator is present.
 */
export function parseStepContent(raw: string): { summary: string; reasoning: string } {
  const separatorIdx = raw.indexOf('|||');
  if (separatorIdx === -1) {
    return { summary: raw.trim(), reasoning: '' };
  }
  return {
    summary: raw.slice(0, separatorIdx).trim(),
    reasoning: raw.slice(separatorIdx + 3).trim(),
  };
}

/**
 * Streaming parser for <step>...</step> tags in LLM output.
 * Extracts step descriptions (with summary ||| reasoning) and separates them from code/content output.
 */
export class StepParser {
  private buffer = '';
  private insideStep = false;
  private stepContent = '';

  processToken(token: string): { outputs: string[]; steps: string[] } {
    this.buffer += token;
    const outputs: string[] = [];
    const steps: string[] = [];

    let iterations = 0;
    while (this.buffer.length > 0 && iterations < 100) {
      iterations++;

      if (this.insideStep) {
        const closeIdx = this.buffer.indexOf('</step>');
        if (closeIdx !== -1) {
          this.stepContent += this.buffer.slice(0, closeIdx);
          steps.push(this.stepContent.trim());
          this.stepContent = '';
          this.insideStep = false;
          this.buffer = this.buffer.slice(closeIdx + 7);
        } else {
          const partialClose = this.findPartialTag(this.buffer, '</step>');
          if (partialClose !== -1) {
            this.stepContent += this.buffer.slice(0, partialClose);
            this.buffer = this.buffer.slice(partialClose);
            break;
          } else {
            this.stepContent += this.buffer;
            this.buffer = '';
          }
        }
      } else {
        const openIdx = this.buffer.indexOf('<step>');
        if (openIdx !== -1) {
          if (openIdx > 0) {
            outputs.push(this.buffer.slice(0, openIdx));
          }
          this.insideStep = true;
          this.buffer = this.buffer.slice(openIdx + 6);
        } else {
          const partialOpen = this.findPartialTag(this.buffer, '<step>');
          if (partialOpen !== -1 && partialOpen < this.buffer.length) {
            if (partialOpen > 0) {
              outputs.push(this.buffer.slice(0, partialOpen));
            }
            this.buffer = this.buffer.slice(partialOpen);
            break;
          } else {
            outputs.push(this.buffer);
            this.buffer = '';
          }
        }
      }
    }

    return { outputs, steps };
  }

  private findPartialTag(text: string, tag: string): number {
    for (let i = 1; i < tag.length; i++) {
      if (text.endsWith(tag.slice(0, i))) {
        return text.length - i;
      }
    }
    return -1;
  }

  flush(): string {
    const remaining = this.buffer + this.stepContent;
    this.buffer = '';
    this.stepContent = '';
    return remaining;
  }
}

/**
 * Extracts tech stack tags from code content.
 */
export function extractTechTags(code: string): string[] {
  if (!code || code.length < 10) return [];
  const tags: string[] = [];
  const c = code;

  // React
  if (c.includes('useState') || c.includes('useEffect') || c.includes('useCallback') || c.includes('useRef') || c.includes('useMemo'))
    tags.push('React Hooks');
  if (c.includes('React.FC') || c.includes('JSX.Element') || c.includes('ReactNode'))
    tags.push('React');
  if ((c.includes('<div') || c.includes('<section') || c.includes('<button')) && !tags.includes('React'))
    tags.push('JSX');

  // Styling
  if (c.includes('className='))
    tags.push('Tailwind CSS');
  if (c.includes('grid') && (c.includes('col-') || c.includes('grid-cols')))
    tags.push('CSS Grid');
  if (c.includes('flex') && (c.includes('items-') || c.includes('justify-')))
    tags.push('Flexbox');
  if (c.includes('backdrop-blur') || c.includes('bg-white/') || c.includes('bg-opacity'))
    tags.push('Glassmorphism');
  if (c.includes('bg-gradient') || c.includes('from-') && c.includes('to-'))
    tags.push('Gradients');
  if (c.includes('animate-') || c.includes('transition') || c.includes('@keyframes'))
    tags.push('CSS Animations');

  // TypeScript
  if (c.includes('interface ') || (c.includes('type ') && c.includes(' = {')))
    tags.push('TypeScript');

  // Libraries
  if (c.includes('motion.') || c.includes('framer-motion'))
    tags.push('Framer Motion');

  // Patterns
  if (c.includes('async ') || c.includes('await '))
    tags.push('Async/Await');
  if (c.includes('fetch(') || c.includes('axios'))
    tags.push('API Call');
  if (c.includes('.map(') || c.includes('.filter('))
    tags.push('Array Methods');

  // Responsiveness
  if (c.includes('md:') || c.includes('lg:') || c.includes('sm:'))
    tags.push('Responsive');

  return Array.from(new Set(tags)).slice(0, 5);
}

/**
 * Computes per-step output from cumulative outputs.
 */
export function computeStepOutput(
  cumulativeOutput: string,
  previousCumulativeOutput: string
): string {
  if (!previousCumulativeOutput) return cumulativeOutput;
  if (cumulativeOutput.startsWith(previousCumulativeOutput)) {
    return cumulativeOutput.slice(previousCumulativeOutput.length);
  }
  return cumulativeOutput;
}

/**
 * Extracts code metrics from output text.
 */
export function extractCodeMetrics(code: string): {
  lines: number;
  components: number;
  functions: number;
  complexity: 'Low' | 'Medium' | 'High';
} {
  if (!code) return { lines: 0, components: 0, functions: 0, complexity: 'Low' };

  const lines = code.split('\n').length;

  // Count components (React function components)
  const componentMatches = code.match(/(?:export\s+)?(?:default\s+)?function\s+[A-Z]\w*|const\s+[A-Z]\w*\s*[=:]/g);
  const components = componentMatches ? componentMatches.length : 0;

  // Count functions
  const fnMatches = code.match(/(?:function\s+\w+|const\s+\w+\s*=\s*(?:\([^)]*\)|[^=])\s*=>|(?:async\s+)?(?:function|=>))/g);
  const functions = fnMatches ? fnMatches.length : 0;

  // Estimate complexity based on nesting and conditionals
  const conditionals = (code.match(/\b(?:if|else|switch|case|for|while|try|catch)\b/g) || []).length;
  const nestingDepth = Math.max(...code.split('\n').map(l => {
    const match = l.match(/^(\s*)/);
    return match ? Math.floor(match[1].length / 2) : 0;
  }));

  let complexity: 'Low' | 'Medium' | 'High' = 'Low';
  if (conditionals > 10 || nestingDepth > 6 || lines > 200) complexity = 'High';
  else if (conditionals > 4 || nestingDepth > 4 || lines > 80) complexity = 'Medium';

  return { lines, components, functions, complexity };
}
