'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { cn } from '@/lib/utils';
import { Monitor, Smartphone, Tablet, RefreshCw, Code2, Eye, ExternalLink } from 'lucide-react';
import { stripMarkdownFences } from '@/lib/analyzer';

interface LivePreviewProps {
  code: string;
  isStreaming: boolean;
  onPreviewError?: (message: string) => void;
}

type Viewport = 'desktop' | 'tablet' | 'mobile';
type ViewMode = 'preview' | 'code';

const VIEWPORT_STYLES: Record<Viewport, React.CSSProperties> = {
  desktop: { width: '100%', height: '100%' },
  tablet: { width: '768px', height: '100%', maxWidth: '100%' },
  mobile: { width: '375px', height: '100%', maxWidth: '100%' },
};

/**
 * The base HTML loaded into the iframe ONCE.
 * It includes Tailwind CDN and a postMessage listener for live updates.
 * This never changes — we only send content updates via postMessage.
 */
const IFRAME_BASE_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <script src="https://cdn.tailwindcss.com"><\/script>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      background: #0a0a0f;
      color: #e4e4e7;
      font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
      overflow-x: hidden;
    }
    #root { min-height: 100vh; }
    /* Smooth transitions for content updates */
    #root > * { animation: fadeIn 0.15s ease-out; }
    @keyframes fadeIn { from { opacity: 0.7; } to { opacity: 1; } }
  </style>
</head>
<body>
  <div id="root">
    <div style="display:flex;align-items:center;justify-content:center;min-height:100vh;color:#555;font-size:14px;">
      <div style="text-align:center;">
        <div style="font-size:48px;margin-bottom:16px;opacity:0.3;">🖥️</div>
        <div>Live preview will appear here...</div>
      </div>
    </div>
  </div>
  <script>
    window.addEventListener('message', function(e) {
      if (e.data && e.data.type === 'update-preview') {
        var root = document.getElementById('root');
        if (root) root.innerHTML = e.data.html;
      }
    });
    window.onerror = function(msg, url, line) {
      try {
        parent.postMessage({ type: 'preview-error', message: String(msg), line: line }, '*');
      } catch(e) {}
      return true;
    };
  <\/script>
</body>
</html>`;

export function LivePreview({ code, isStreaming, onPreviewError }: LivePreviewProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [view, setView] = useState<ViewMode>('preview');
  const [viewport, setViewport] = useState<Viewport>('desktop');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSentRef = useRef('');

  // Clean code for rendering
  const renderableCode = useMemo(() => stripMarkdownFences(code), [code]);

  // Handle iframe load
  const handleIframeLoad = useCallback(() => {
    setIsLoaded(true);
    // Send any pending code
    if (renderableCode && iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { type: 'update-preview', html: renderableCode },
        '*'
      );
      lastSentRef.current = renderableCode;
    }
  }, [renderableCode]);

  // Listen for errors from iframe
  useEffect(() => {
    const handler = (e: MessageEvent) => {
      if (e.data?.type === 'preview-error' && onPreviewError) {
        onPreviewError(e.data.message);
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [onPreviewError]);

  // Debounced code updates via postMessage
  useEffect(() => {
    if (!isLoaded || !iframeRef.current?.contentWindow) return;
    if (renderableCode === lastSentRef.current) return;

    if (debounceRef.current) clearTimeout(debounceRef.current);

    const delay = isStreaming ? 600 : 100;
    debounceRef.current = setTimeout(() => {
      if (iframeRef.current?.contentWindow) {
        iframeRef.current.contentWindow.postMessage(
          { type: 'update-preview', html: renderableCode },
          '*'
        );
        lastSentRef.current = renderableCode;
      }
    }, delay);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [renderableCode, isLoaded, isStreaming]);

  const handleRefresh = () => {
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { type: 'update-preview', html: renderableCode },
        '*'
      );
    }
  };

  const handleOpenExternal = () => {
    const w = window.open('', '_blank');
    if (w) {
      w.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>StreamPilot Preview</title>
  <script src="https://cdn.tailwindcss.com"><\/script>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 0; background: #0a0a0f; color: #e4e4e7; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; overflow-x: hidden; }
  </style>
</head>
<body>
  ${renderableCode}
</body>
</html>`);
      w.document.close();
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-white/5 bg-surface-50/30 flex-shrink-0">
        <div className="flex items-center gap-1">
          {/* View toggle */}
          <button
            onClick={() => setView('preview')}
            className={cn(
              'flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition',
              view === 'preview'
                ? 'bg-purple-500/15 text-purple-300 border border-purple-500/25'
                : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'
            )}
          >
            <Eye className="w-3 h-3" /> Preview
            {isStreaming && view === 'preview' && (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            )}
          </button>
          <button
            onClick={() => setView('code')}
            className={cn(
              'flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition',
              view === 'code'
                ? 'bg-purple-500/15 text-purple-300 border border-purple-500/25'
                : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'
            )}
          >
            <Code2 className="w-3 h-3" /> Code
          </button>
        </div>

        <div className="flex items-center gap-1">
          {view === 'preview' && (
            <>
              {/* Viewport selector */}
              <div className="flex rounded-md border border-white/10 bg-surface-100 mr-1">
                {([['desktop', Monitor], ['tablet', Tablet], ['mobile', Smartphone]] as const).map(([v, Icon]) => (
                  <button
                    key={v}
                    onClick={() => setViewport(v)}
                    className={cn(
                      'p-1 text-gray-500 hover:text-white transition',
                      viewport === v && 'bg-purple-600/20 text-purple-300',
                      v === 'desktop' && 'rounded-l-md',
                      v === 'mobile' && 'rounded-r-md'
                    )}
                  >
                    <Icon className="w-3 h-3" />
                  </button>
                ))}
              </div>
              <button onClick={handleRefresh} className="p-1 text-gray-500 hover:text-gray-300 transition" title="Refresh">
                <RefreshCw className="w-3 h-3" />
              </button>
              <button onClick={handleOpenExternal} className="p-1 text-gray-500 hover:text-gray-300 transition" title="Open in new tab">
                <ExternalLink className="w-3 h-3" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Content */}
      {view === 'preview' ? (
        <div className="flex-1 flex items-start justify-center p-2 bg-surface-100 overflow-auto">
          <iframe
            ref={iframeRef}
            srcDoc={IFRAME_BASE_HTML}
            sandbox="allow-scripts allow-same-origin"
            onLoad={handleIframeLoad}
            className="bg-[#0a0a0f] rounded-lg border border-white/5 shadow-xl"
            style={{
              ...VIEWPORT_STYLES[viewport],
              minHeight: viewport === 'desktop' ? '100%' : '600px',
            }}
            title="Live Preview"
          />
        </div>
      ) : (
        <div className="flex-1 overflow-auto bg-surface p-4">
          <pre className="text-xs font-mono text-gray-300 leading-relaxed whitespace-pre-wrap break-words">
            {code || '// Code will appear here as the AI generates...'}
          </pre>
        </div>
      )}
    </div>
  );
}
