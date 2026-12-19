import { useCallback, useEffect, useRef, useState } from 'react';
import { isNativeAndroidApp, startAndroidVoice } from '../lib/galleryAdapter';

interface SpeechRecognitionResultItem {
  transcript: string;
}

interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      0?: SpeechRecognitionResultItem;
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as Window & {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

const VOICE_ERROR_MESSAGES: Record<string, string> = {
  'not-allowed': 'Microphone permission denied. Allow mic in browser settings.',
  'service-not-allowed': 'Microphone permission denied. Allow mic in browser settings.',
  'audio-capture': 'No microphone detected on this device.',
  network: 'Voice API blocked (Brave disables Web Speech). Works in Chrome, Edge & Android.',
};

export interface UseVoiceSearchOptions {
  onTranscript: (text: string, isFinal: boolean) => void;
  lang?: string;
}

/**
 * Siri / Google-style on-device / browser Voice Search hook (Web Speech API).
 * Zero API keys, $0 cost, streams live interim & final transcripts directly into Search.
 */
export function useVoiceSearch({ onTranscript, lang = 'en-US' }: UseVoiceSearchOptions) {
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const androidStopRef = useRef<(() => void) | null>(null);
  const errorTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const onTranscriptRef = useRef(onTranscript);
  onTranscriptRef.current = onTranscript;

  const isSupported = isNativeAndroidApp() || Boolean(getSpeechRecognitionCtor());

  const clearErrorTimer = useCallback(() => {
    if (errorTimerRef.current !== null) {
      window.clearTimeout(errorTimerRef.current);
      errorTimerRef.current = null;
    }
  }, []);

  const showError = useCallback(
    (msg: string | null) => {
      clearErrorTimer();
      setError(msg);
      if (msg) {
        errorTimerRef.current = window.setTimeout(() => {
          errorTimerRef.current = null;
          if (mountedRef.current) setError(null);
        }, 5500);
      }
    },
    [clearErrorTimer]
  );

  const teardownRecognition = useCallback((useAbort: boolean) => {
    const rec = recognitionRef.current;
    if (!rec) return;
    recognitionRef.current = null;
    rec.onstart = null;
    rec.onresult = null;
    rec.onerror = null;
    rec.onend = null;
    try {
      if (useAbort && rec.abort) rec.abort();
      else rec.stop();
    } catch {
      // Ignore stop/abort errors on teardown
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearErrorTimer();
      recognitionRef.current = null;
      androidStopRef.current?.();
      androidStopRef.current = null;
      teardownRecognition(true);
    };
  }, [clearErrorTimer, teardownRecognition]);

  const stopListening = useCallback(() => {
    teardownRecognition(false);
    setIsListening(false);
  }, [teardownRecognition]);

  const toggleListening = useCallback(async () => {
    if (isNativeAndroidApp()) {
      if (isListening) {
        androidStopRef.current?.();
        androidStopRef.current = null;
        setIsListening(false);
        return;
      }
      showError(null);
      setIsListening(true);
      try {
        const stopFn = await startAndroidVoice(
          (spoken, isFinal) => {
            if (mountedRef.current) onTranscriptRef.current(spoken, isFinal);
          },
          () => {
            androidStopRef.current?.();
            androidStopRef.current = null;
            if (mountedRef.current) setIsListening(false);
          }
        );
        androidStopRef.current = stopFn;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Microphone permission denied.';
        if (mountedRef.current) {
          showError(msg);
          setIsListening(false);
        }
      }
      return;
    }

    if (isListening || recognitionRef.current) {
      stopListening();
      return;
    }

    // Trigger Android WebView / browser runtime microphone permission prompt explicitly
    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        for (const track of stream.getTracks()) track.stop();
      }
    } catch {
      showError('Microphone permission denied. Please allow mic access in Android Settings.');
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      showError('Voice search is supported in Chrome, Edge, and Safari.');
      return;
    }

    showError(null);
    const recognition = new Ctor();
    recognition.lang = lang;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognitionRef.current = recognition;

    recognition.onstart = () => {
      if (!mountedRef.current || recognitionRef.current !== recognition) return;
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      if (!mountedRef.current || recognitionRef.current !== recognition) return;
      const parts: string[] = [];
      let isFinal = false;
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result?.[0]?.transcript?.trim();
        if (text) parts.push(text);
        if (result?.isFinal) isFinal = true;
      }
      const combined = parts.join(' ');
      if (combined) {
        onTranscriptRef.current(combined, isFinal);
      }
    };

    recognition.onerror = (e) => {
      if (!mountedRef.current || recognitionRef.current !== recognition) return;
      const code = e.error ?? 'unknown';
      if (code !== 'aborted' && code !== 'no-speech') {
        const msg =
          VOICE_ERROR_MESSAGES[code] ?? `Voice error (${code}). Try Chrome or Edge.`;
        showError(msg);
      }
      recognitionRef.current = null;
      setIsListening(false);
    };

    recognition.onend = () => {
      if (!mountedRef.current || recognitionRef.current !== recognition) return;
      recognitionRef.current = null;
      setIsListening(false);
    };

    try {
      recognition.start();
    } catch {
      recognitionRef.current = null;
      androidStopRef.current?.();
      androidStopRef.current = null;
      teardownRecognition(true);
      setIsListening(false);
      showError('Could not start microphone. Please try again.');
    }
  }, [isListening, lang, showError, stopListening, teardownRecognition]);

  return {
    isSupported,
    isListening,
    error,
    toggleListening,
    stopListening,
  };
}
