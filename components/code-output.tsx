'use client';

import { useEffect, useRef, useState } from 'react';
import { Highlight, themes } from 'prism-react-renderer';
import { cn } from '@/lib/utils';
import { Copy, Check, Download, FileCode2 } from 'lucide-react';

interface CodeOutputProps {
  code: string;
  isStreaming: boolean;
}

/**
 * Strips markdown fences (```lang ... ```) from LLM output,
 * detects language, and renders with syntax highlighting.
 */
function parseCodeBlocks(raw: string): { code: string; language: string } {
  // Try to extract from markdown fences
  const fenceMatch = raw.match(/^```(\w+)?\s*\n?([\s\S]*?)```\s*$/m);
  if (fenceMatch) {
    return {
      language: fenceMatch[1] || 'tsx',
      code: fenceMatch[2]?.trim() || raw,
    };
  }

  // Strip leading/trailing fences if partial
  let cleaned = raw;
  // Remove opening fence
  cleaned = cleaned.replace(/^```\w*\s*\n?/, '');
  // Remove closing fence
  cleaned = cleaned.replace(/\n?```\s*$/, '');

  // Detect language from content heuristics
  let language = 'tsx';
  if (cleaned.includes('def ') || cleaned.includes('import os')) language = 'python';
  else if (cleaned.includes('func ') && cleaned.includes('package ')) language = 'go';
  else if (cleaned.includes('fn ') && cleaned.includes('let mut')) language = 'rust';
  else if (cleaned.includes('<html') || cleaned.includes('<!DOCTYPE')) language = 'html';
  else if (cleaned.includes('SELECT ') || cleaned.includes('CREATE TABLE')) language = 'sql';
  else if (cleaned.includes('className') || cleaned.includes('React') || cleaned.includes('tsx'))
    language = 'tsx';
  else if (cleaned.includes('interface ') || cleaned.includes(': string')) language = 'typescript';

  return { code: cleaned, language };
}

export function CodeOutput({ code, isStreaming }: CodeOutputProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  // Auto-scroll to bottom during streaming
  useEffect(() => {
    if (scrollRef.current && isStreaming) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [code, isStreaming]);

  const { code: cleanedCode, language } = parseCodeBlocks(code);

  const handleCopy = () => {
    navigator.clipboard.writeText(cleanedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const ext =
      language === 'tsx' || language === 'typescript'
        ? '.tsx'
        : language === 'python'
        ? '.py'
        : language === 'html'
        ? '.html'
        : language === 'go'
        ? '.go'
        : language === 'rust'
        ? '.rs'
        : '.txt';

    const blob = new Blob([cleanedCode], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `streampilot-output${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (!code) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-gray-600 gap-3 p-8">
        <FileCode2 className="w-10 h-10 opacity-30" />
        <p className="text-sm italic">Output will appear here as the AI generates...</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden relative">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-white/5 bg-surface-50/30 flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-500/10 text-purple-300 border border-purple-500/20 uppercase">
            {language}
          </span>
          <span className="text-[10px] text-gray-600 font-mono">
            {cleanedCode.split('\n').length} lines
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs text-gray-500 hover:text-gray-300 hover:bg-white/5 transition"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" />
                <span className="text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                Copy
              </>
            )}
          </button>
          <button
            onClick={handleDownload}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs text-gray-500 hover:text-gray-300 hover:bg-white/5 transition"
          >
            <Download className="w-3 h-3" />
            Download
          </button>
        </div>
      </div>

      {/* Highlighted code */}
      <div ref={scrollRef} className="flex-1 overflow-auto">
        <Highlight
          theme={themes.nightOwl}
          code={cleanedCode}
          language={language as any}
        >
          {({ className, style, tokens, getLineProps, getTokenProps }) => (
            <pre
              className={cn(className, 'p-4 text-sm leading-relaxed min-h-full')}
              style={{ ...style, background: 'transparent', margin: 0 }}
            >
              {tokens.map((line, i) => {
                const lineProps = getLineProps({ line });
                return (
                  <div
                    key={i}
                    {...lineProps}
                    className={cn(lineProps.className, 'table-row')}
                  >
                    <span className="table-cell pr-4 text-right text-gray-700 select-none text-xs w-8 font-mono">
                      {i + 1}
                    </span>
                    <span className="table-cell">
                      {line.map((token, key) => (
                        <span key={key} {...getTokenProps({ token })} />
                      ))}
                    </span>
                  </div>
                );
              })}
              {isStreaming && (
                <span className="inline-block w-2 h-4 bg-purple-400 animate-pulse ml-0.5 align-middle" />
              )}
            </pre>
          )}
        </Highlight>
      </div>
    </div>
  );
}
