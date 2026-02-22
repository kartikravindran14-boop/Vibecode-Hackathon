'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { cn } from '@/lib/utils';
import { GenerationStatus } from '@/lib/types';
import { Send, Mic, MicOff, StopCircle, RotateCcw, Zap, Crosshair } from 'lucide-react';

interface InterventionBarProps {
  status: GenerationStatus;
  onIntervene: (feedback: string) => void;
  onStop: () => void;
  onNewGeneration: () => void;
}

export function InterventionBar({ status, onIntervene, onStop, onNewGeneration }: InterventionBarProps) {
  const [feedback, setFeedback] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [hasSpeechAPI, setHasSpeechAPI] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  const isGenerating = status === 'generating' || status === 'resuming';
  const isCorrecting = status === 'correcting';
  const isDone = status === 'done';
  const isStopped = status === 'stopped';
  const isActive = isGenerating || isCorrecting;
  const canIntervene = isGenerating; // can only intervene mid-stream

  // Init speech recognition
  useEffect(() => {
    if (typeof window !== 'undefined') {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const w = window as any;
      const SpeechRecognitionAPI = w.SpeechRecognition || w.webkitSpeechRecognition;
      if (SpeechRecognitionAPI) {
        const rec = new SpeechRecognitionAPI();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = 'en-US';
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        rec.onresult = (event: any) => {
          let interim = '';
          let finalText = '';
          for (let i = 0; i < event.results.length; i++) {
            const t = event.results[i][0].transcript;
            if (event.results[i].isFinal) finalText += t;
            else interim = t;
          }
          if (finalText) {
            setFeedback(prev => prev + (prev ? ' ' : '') + finalText);
            setVoiceTranscript('');
          } else {
            setVoiceTranscript(interim);
          }
        };
        rec.onend = () => { setIsListening(false); setVoiceTranscript(''); };
        rec.onerror = () => { setIsListening(false); setVoiceTranscript(''); };
        recognitionRef.current = rec;
        setHasSpeechAPI(true);
      }
    }
  }, []);

  const toggleVoice = useCallback(() => {
    if (!recognitionRef.current) return;
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try { recognitionRef.current.start(); setIsListening(true); } catch { /* */ }
    }
  }, [isListening]);

  const handleSubmit = () => {
    const text = (feedback + (voiceTranscript ? ' ' + voiceTranscript : '')).trim();
    if (!text) return;
    onIntervene(text);
    setFeedback('');
    setVoiceTranscript('');
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
    if (e.key === 'Escape' && isGenerating) {
      onStop();
    }
  };

  const displayValue = feedback + (voiceTranscript ? ` ${voiceTranscript}` : '');

  return (
    <div className="border-t border-white/5 bg-surface-50/50 px-4 py-2.5 flex-shrink-0">
      <div className="flex items-center gap-2">
        {/* Left: Status/Action buttons */}
        {isGenerating && (
          <button
            onClick={onStop}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 transition flex-shrink-0"
            title="Stop generation (ESC)"
          >
            <StopCircle className="w-3.5 h-3.5" />
            Stop
          </button>
        )}

        {isCorrecting && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex-shrink-0">
            <div className="w-3 h-3 border-2 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin" />
            <span className="text-xs text-cyan-300 font-medium">Applying correction...</span>
          </div>
        )}

        {(isDone || isStopped) && (
          <button
            onClick={onNewGeneration}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/20 text-purple-300 transition flex-shrink-0"
          >
            {isDone ? <Zap className="w-3.5 h-3.5" /> : <RotateCcw className="w-3.5 h-3.5" />}
            {isDone ? 'New' : 'Restart'}
          </button>
        )}

        {/* Center: Intervention input */}
        <div className="flex-1 relative flex items-center">
          <Crosshair className={cn(
            'absolute left-3 w-3.5 h-3.5',
            canIntervene ? 'text-cyan-400/60' : 'text-gray-600'
          )} />
          <input
            ref={inputRef}
            value={displayValue}
            onChange={(e) => setFeedback(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              canIntervene
                ? 'Intervene: "use a darker theme", "add a search bar", "make it more minimal"...'
                : isDone || isStopped
                  ? 'Type to refine: "now add a contact form", "change colors to blue"...'
                  : 'Intervention input...'
            }
            disabled={isCorrecting}
            className={cn(
              'w-full pl-9 pr-3 py-2.5 rounded-lg text-sm',
              'bg-surface-100 border transition',
              'text-gray-200 placeholder-gray-600',
              canIntervene && 'border-cyan-500/20 focus:border-cyan-500/40 focus:ring-1 focus:ring-cyan-500/15',
              !canIntervene && !isDone && !isStopped && 'border-white/5',
              (isDone || isStopped) && 'border-purple-500/15 focus:border-purple-500/30 focus:ring-1 focus:ring-purple-500/10',
              isCorrecting && 'opacity-50 cursor-not-allowed',
              isListening && 'border-red-400/30 ring-1 ring-red-400/10'
            )}
          />
          {isListening && (
            <div className="absolute right-3 flex items-center gap-1">
              <div className="flex items-end gap-0.5 h-3">
                {[0, 1, 2].map(i => (
                  <div
                    key={i}
                    className="w-0.5 bg-red-400 rounded-full animate-pulse"
                    style={{
                      height: `${6 + Math.random() * 8}px`,
                      animationDelay: `${i * 150}ms`,
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Voice + Send */}
        <button
          onClick={toggleVoice}
          disabled={!hasSpeechAPI || isCorrecting}
          className={cn(
            'p-2.5 rounded-lg transition flex-shrink-0',
            !hasSpeechAPI || isCorrecting
              ? 'bg-surface-200 text-gray-700 cursor-not-allowed'
              : isListening
                ? 'bg-red-500/20 border border-red-500/40 text-red-400'
                : 'bg-surface-100 border border-white/10 text-gray-400 hover:text-gray-200'
          )}
          title={isListening ? 'Stop listening' : 'Speak your correction'}
        >
          {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
        </button>

        <button
          onClick={handleSubmit}
          disabled={!displayValue.trim() || isCorrecting}
          className={cn(
            'p-2.5 rounded-lg transition flex-shrink-0',
            displayValue.trim() && !isCorrecting
              ? 'bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white shadow-lg shadow-cyan-500/15'
              : 'bg-surface-200 text-gray-600 cursor-not-allowed'
          )}
          title="Send intervention"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Hint text */}
      <div className="flex items-center justify-between mt-1.5 px-1">
        {canIntervene && (
          <p className="text-[10px] text-cyan-400/40">
            ⚡ Type while generating — the AI will absorb your feedback and continue with the new direction
          </p>
        )}
        {(isDone || isStopped) && (
          <p className="text-[10px] text-gray-600">
            💬 Describe changes — the AI continues from current code with your correction applied
          </p>
        )}
        {isCorrecting && (
          <p className="text-[10px] text-cyan-400/40">
            🔄 Applying your course correction... the preview will update when ready
          </p>
        )}
        {!canIntervene && !isDone && !isStopped && !isCorrecting && (
          <p className="text-[10px] text-gray-700">Intervention controls appear during generation</p>
        )}
        <span className="text-[10px] text-gray-700 flex-shrink-0 ml-4">ESC to stop</span>
      </div>
    </div>
  );
}
