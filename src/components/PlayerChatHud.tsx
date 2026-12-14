import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  MessageCircle,
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { PlayerChatMessage } from '../hooks/useMultiplayerWorldSync';
import { AudioMgr } from '../utils/audio';
import { filterSafeChatText, type ChatVoiceLang } from '../utils/chatFilter';

// Minimal SpeechRecognition type declarations for cross-browser TypeScript safety
interface BrowserSpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: BrowserSpeechRecognitionResult;
  };
}

interface BrowserSpeechRecognitionErrorEvent extends Event {
  error: string;
}

interface BrowserSpeechRecognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: ((ev: Event) => void) | null;
  onresult: ((ev: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((ev: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: ((ev: Event) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

const QUICK_CHATS: Record<ChatVoiceLang, string[]> = {
  'id-ID': [
    'Halo teman-teman!',
    'Ayo main bareng!',
    'Keren banget!',
    'Tunggu aku ya!',
  ],
  'en-US': [
    'Hello everyone!',
    "Let's play together!",
    'Awesome!',
    'Wait for me!',
  ],
};

export interface PlayerChatHudProps {
  messages: PlayerChatMessage[];
  isMultiplayer: boolean;
  roomLabel: string;
  voiceLang: ChatVoiceLang;
  ttsEnabled: boolean;
  onChangeVoiceLang: (lang: ChatVoiceLang) => void;
  onToggleTts: () => void;
  onSendSafeMessage: (cleanText: string, lang: ChatVoiceLang, isVoice: boolean) => void;
  onShowWarning: (msg: string) => void;
  emoteControls?: React.ReactNode;
  sprintButton?: React.ReactNode;
  jumpButton?: React.ReactNode;
  sitButton?: React.ReactNode;
  dismountButton?: React.ReactNode;
}

export const PlayerChatHud: React.FC<PlayerChatHudProps> = ({
  messages,
  isMultiplayer,
  roomLabel,
  voiceLang,
  ttsEnabled,
  onChangeVoiceLang,
  onToggleTts,
  onSendSafeMessage,
  onShowWarning,
  emoteControls,
  sprintButton,
  jumpButton,
  sitButton,
  dismountButton,
}) => {
  const [panelOpen, setPanelOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [localNotice, setLocalNotice] = useState<{
    kind: 'warning' | 'info';
    text: string;
  } | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  const speechSupported = getSpeechRecognitionCtor() !== null;

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const isListeningRef = useRef(false);
  const voiceLangRef = useRef(voiceLang);
  voiceLangRef.current = voiceLang;
  const pressStartTimeRef = useRef<number>(0);
  const holdReleaseActiveRef = useRef<boolean>(false);
  const finalTranscriptRef = useRef<string>('');
  const noticeTimerRef = useRef<number | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const prevMsgCountRef = useRef(messages.length);

  const flashNotice = useCallback((kind: 'warning' | 'info', text: string, durationMs = 4200) => {
    setLocalNotice({ kind, text });
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setLocalNotice(null);
      noticeTimerRef.current = null;
    }, durationMs);
  }, []);

  // Track unread badge when new remote messages arrive while panel is closed
  useEffect(() => {
    if (messages.length > prevMsgCountRef.current) {
      const added = messages.slice(prevMsgCountRef.current);
      const remoteAdded = added.filter((m) => !m.isLocal).length;
      if (!panelOpen && remoteAdded > 0) {
        setUnreadCount((c) => Math.min(99, c + remoteAdded));
      }
    }
    prevMsgCountRef.current = messages.length;
  }, [messages, panelOpen]);

  useEffect(() => {
    if (panelOpen) {
      setUnreadCount(0);
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    }
  }, [panelOpen, messages.length]);

  const submitMessage = useCallback(
    (raw: string, isVoice: boolean) => {
      const result = filterSafeChatText(raw, isVoice);
      if (result.blocked) {
        AudioMgr.playSFX('wrong');
        const warn =
          result.warningMessage ??
          'Message contains inappropriate words and was not sent.';
        flashNotice('warning', warn, 4800);
        onShowWarning(warn);
        return false;
      }
      if (!result.allowed || !result.filteredText) {
        return false;
      }

      AudioMgr.playSFX('click');
      onSendSafeMessage(result.filteredText, voiceLangRef.current, isVoice);
      if (result.censoredCount > 0) {
        flashNotice('info', 'Some words were automatically filtered to keep chat safe.', 2800);
      }
      return true;
    },
    [flashNotice, onSendSafeMessage, onShowWarning],
  );

  const stopVoiceCapture = useCallback(() => {
    if (!recognitionRef.current) return;
    try {
      recognitionRef.current.stop();
    } catch {
      // Ignore stop errors if already ended
    }
  }, []);

  const startVoiceCapture = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      const msg =
        'Voice microphone is not supported in this browser. You can still type or use Quick Chat!';
      flashNotice('info', msg, 4500);
      onShowWarning(msg);
      setPanelOpen(true);
      return;
    }

    if (isListeningRef.current) {
      stopVoiceCapture();
      return;
    }

    // Abort any stale instance cleanly
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }

    try {
      const rec = new Ctor();
      rec.lang = voiceLangRef.current;
      rec.continuous = false;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      finalTranscriptRef.current = '';
      setInterimText('');

      rec.onstart = () => {
        isListeningRef.current = true;
        setIsListening(true);
        AudioMgr.playSFX('click');
      };

      rec.onresult = (event: BrowserSpeechRecognitionEvent) => {
        let finalChunk = '';
        let interimChunk = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          const text = res[0]?.transcript ?? '';
          if (res.isFinal) {
            finalChunk += `${text} `;
          } else {
            interimChunk += text;
          }
        }
        if (finalChunk.trim()) {
          finalTranscriptRef.current = `${finalTranscriptRef.current} ${finalChunk}`.trim();
        }
        setInterimText((interimChunk || finalTranscriptRef.current).trim());
      };

      rec.onerror = (event: BrowserSpeechRecognitionErrorEvent) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          const msg = 'Microphone permission is blocked. Allow mic access in your browser or type a message!';
          flashNotice('info', msg, 4200);
          onShowWarning(msg);
        } else if (event.error === 'no-speech') {
          flashNotice('info', 'No speech detected. Hold the mic button and speak clearly.', 2600);
        } else if (event.error !== 'aborted') {
          flashNotice('info', 'Voice recognition disconnected. Please try again or type your message.', 2800);
        }
      };

      rec.onend = () => {
        isListeningRef.current = false;
        setIsListening(false);
        const captured = finalTranscriptRef.current.trim();
        finalTranscriptRef.current = '';
        setInterimText('');
        if (recognitionRef.current === rec) {
          recognitionRef.current = null;
        }
        if (captured) {
          submitMessage(captured, true);
        }
      };

      recognitionRef.current = rec;
      rec.start();
    } catch {
      isListeningRef.current = false;
      setIsListening(false);
      const msg = 'Microphone is currently unavailable. You can still type or use Quick Chat!';
      flashNotice('info', msg, 4000);
      onShowWarning(msg);
    }
  }, [flashNotice, onShowWarning, stopVoiceCapture, submitMessage]);

  // Clean up speech recognition & timers on unmount
  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  // Dual ergonomic Push-to-Talk + Tap-to-Talk pointer handlers
  const handleMicPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!speechSupported) {
      startVoiceCapture();
      return;
    }
    if (isListeningRef.current) {
      // Second tap stops & finalizes current capture
      holdReleaseActiveRef.current = false;
      stopVoiceCapture();
      return;
    }
    pressStartTimeRef.current = Date.now();
    holdReleaseActiveRef.current = true;
    startVoiceCapture();
  };

  const handleMicPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!holdReleaseActiveRef.current) return;
    holdReleaseActiveRef.current = false;
    const heldMs = Date.now() - pressStartTimeRef.current;
    // If held > 280ms (classic Push-to-Talk), release stops & sends immediately.
    // If quick tap (< 280ms), stays listening automatically until speech finishes!
    if (heldMs >= 280 && isListeningRef.current) {
      stopVoiceCapture();
    }
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed) return;
    const sent = submitMessage(trimmed, false);
    if (sent) {
      setInputText('');
    }
  };

  const quickChats = QUICK_CHATS[voiceLang];
  const hasActionGrid = Boolean(sprintButton || jumpButton || sitButton);

  const speakButton = (
    <button
      type="button"
      onPointerDown={handleMicPointerDown}
      onPointerUp={handleMicPointerUp}
      onPointerCancel={handleMicPointerUp}
      aria-label="Hold or tap to Speak"
      title={`Hold or tap to speak (${voiceLang === 'id-ID' ? 'Indonesian' : 'English'})`}
      className={`relative flex h-12 w-[58px] cursor-pointer touch-none flex-col items-center justify-center rounded-xl border-2 px-1.5 text-[10px] leading-none font-black transition-transform select-none active:scale-95 sm:w-[66px] ${
        isListening
          ? 'border-rose-100 bg-gradient-to-b from-rose-500 to-red-600 text-white shadow-[0_3px_0_#881337,0_0_20px_rgba(244,63,94,0.8)]'
          : speechSupported
            ? 'border-emerald-200 bg-gradient-to-b from-emerald-400 via-teal-500 to-sky-600 text-white shadow-[0_3px_0_#0f766e,0_6px_16px_rgba(14,165,233,0.42)] hover:brightness-105'
            : 'border-slate-500 bg-slate-800/95 text-slate-300 shadow-[0_3px_0_#0f172a]'
      }`}
    >
      {isListening && (
        <span className="pointer-events-none absolute -inset-1 animate-ping rounded-xl border-2 border-rose-400/75" />
      )}
      {speechSupported ? (
        <Mic className="h-4 w-4 drop-shadow" />
      ) : (
        <MicOff className="h-4 w-4" />
      )}
      <span className="mt-0.5 truncate">{isListening ? 'Stop' : 'Speak'}</span>
    </button>
  );

  return (
    <>
      {/* Floating Chat Panel, Listening Status & Notices (neatly above all bottom controls) */}
      <div className="pointer-events-none fixed right-[calc(14px_+_env(safe-area-inset-right,0px))] bottom-[calc(154px_+_env(safe-area-inset-bottom,0px))] z-40 flex flex-col items-end gap-2 sm:right-5 sm:bottom-[164px]">
      {/* Live Pulsing "Mendengarkan..." Indicator Pill */}
      {isListening && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-auto flex max-w-[290px] items-center gap-2 rounded-2xl border-2 border-rose-300 bg-slate-950/95 px-3.5 py-2 text-xs font-extrabold text-white shadow-[0_6px_24px_rgba(244,63,94,0.45)] backdrop-blur-md"
        >
          <span className="relative flex h-3 w-3 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-85" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-rose-500" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-rose-200">
              <span>Listening...</span>
              <span className="rounded bg-rose-500/30 px-1.5 py-0.5 text-[10px] font-black text-white">
                {voiceLang === 'id-ID' ? 'ID' : 'EN'}
              </span>
            </div>
            {interimText && (
              <p className="mt-0.5 truncate text-[11px] font-bold text-white">
                “{interimText}”
              </p>
            )}
          </div>
        </div>
      )}

      {/* Compact Warning / Notice Pill when chat panel is closed */}
      {!panelOpen && localNotice && (
        <div
          role="alert"
          className={`pointer-events-auto flex max-w-[300px] items-start gap-2 rounded-2xl border-2 px-3 py-2 text-[11px] font-extrabold shadow-xl backdrop-blur-md ${
            localNotice.kind === 'warning'
              ? 'border-rose-400 bg-rose-950/95 text-rose-100'
              : 'border-sky-400/80 bg-slate-950/95 text-sky-100'
          }`}
        >
          <AlertTriangle
            className={`mt-0.5 h-4 w-4 shrink-0 ${
              localNotice.kind === 'warning' ? 'text-rose-300' : 'text-sky-300'
            }`}
          />
          <span className="leading-snug">{localNotice.text}</span>
        </div>
      )}

      {/* Expandable Player Chat Panel */}
      {panelOpen && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="pointer-events-auto flex w-[min(340px,calc(100vw-24px))] flex-col overflow-hidden rounded-2xl border-2 border-sky-400/70 bg-slate-950/94 text-white shadow-[0_14px_38px_rgba(2,6,23,0.75)] backdrop-blur-md"
        >
          {/* Header: Title + [ID]/[EN] selector + Suara Chat TTS Toggle + Close */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-slate-700/80 bg-slate-900/95 px-3 py-2">
            <div className="flex items-center gap-1.5">
              <MessageCircle className="h-4 w-4 text-sky-400" />
              <span className="text-xs font-black tracking-tight text-white">
                Chat {isMultiplayer ? `· ${roomLabel}` : '· Solo'}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {/* Language Switcher [ID] / [EN] */}
              <div
                role="group"
                aria-label="Bahasa Pengenalan Suara"
                className="inline-flex overflow-hidden rounded-lg border border-slate-600 bg-slate-950 p-0.5 text-[10px] font-black"
              >
                <button
                  type="button"
                  onClick={() => {
                    AudioMgr.playSFX('click');
                    onChangeVoiceLang('id-ID');
                  }}
                  className={`cursor-pointer rounded-md px-1.5 py-0.5 transition-colors ${
                    voiceLang === 'id-ID'
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  ID
                </button>
                <button
                  type="button"
                  onClick={() => {
                    AudioMgr.playSFX('click');
                    onChangeVoiceLang('en-US');
                  }}
                  className={`cursor-pointer rounded-md px-1.5 py-0.5 transition-colors ${
                    voiceLang === 'en-US'
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  EN
                </button>
              </div>

              {/* Proximity TTS Switch: Suara Chat ON/OFF */}
              <button
                type="button"
                onClick={() => {
                  AudioMgr.playSFX('click');
                  onToggleTts();
                }}
                title="Toggle automatic voice reading (TTS) for nearby player chat"
                className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-black transition-colors ${
                  ttsEnabled
                    ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                    : 'border-slate-600 bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {ttsEnabled ? (
                  <Volume2 className="h-3 w-3 text-emerald-300" />
                ) : (
                  <VolumeX className="h-3 w-3 text-slate-400" />
                )}
                <span>Chat Voice: {ttsEnabled ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  AudioMgr.playSFX('click');
                  setPanelOpen(false);
                }}
                aria-label="Close Chat Panel"
                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Inline Warning / Compatibility Banner */}
          {localNotice && (
            <div
              role="alert"
              className={`flex items-start gap-2 border-b px-3 py-1.5 text-[11px] font-bold ${
                localNotice.kind === 'warning'
                  ? 'border-rose-500/50 bg-rose-950/90 text-rose-100'
                  : 'border-sky-500/40 bg-sky-950/85 text-sky-100'
              }`}
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
              <span className="leading-snug">{localNotice.text}</span>
            </div>
          )}

          {!speechSupported && !localNotice && (
            <div className="border-b border-amber-500/30 bg-amber-950/60 px-3 py-1.5 text-[10.5px] font-bold text-amber-200">
              Voice mic is not supported in this browser. You can type or tap Quick Chat!
            </div>
          )}

          {/* Chat Message History */}
          <div
            ref={scrollRef}
            className="flex max-h-[168px] min-h-[96px] flex-col gap-1.5 overflow-y-auto px-3 py-2 text-xs"
          >
            {messages.length === 0 ? (
              <div className="my-auto text-center text-[11px] font-semibold text-slate-400">
                No messages yet. Hold or tap 🎙️ Speak or choose a Quick Chat below!
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-xl px-2.5 py-1.5 ${
                    msg.isLocal
                      ? 'self-end border border-sky-400/40 bg-sky-500/20 text-right'
                      : 'self-start border border-slate-700 bg-slate-900/90 text-left'
                  } max-w-[92%]`}
                >
                  <div
                    className={`mb-0.5 flex items-center gap-1.5 text-[10px] font-black ${
                      msg.isLocal ? 'justify-end text-sky-300' : 'text-emerald-300'
                    }`}
                  >
                    <span>{msg.isVoice ? '🎙️' : '💬'}</span>
                    <span className="truncate">{msg.displayName}</span>
                    <span className="rounded bg-slate-800 px-1 text-[9px] text-slate-300">
                      {msg.lang === 'en-US' ? 'EN' : 'ID'}
                    </span>
                  </div>
                  <p className="break-words text-xs leading-snug font-bold text-white">
                    {msg.text}
                  </p>
                </div>
              ))
            )}
          </div>

          {/* Kid-Friendly Quick Chat Chips */}
          <div className="flex flex-wrap gap-1 border-t border-slate-800 bg-slate-900/75 px-2.5 py-1.5">
            {quickChats.map((phrase) => (
              <button
                key={phrase}
                type="button"
                onClick={() => submitMessage(phrase, false)}
                className="cursor-pointer rounded-full border border-sky-400/35 bg-slate-800/95 px-2.5 py-0.5 text-[10.5px] font-bold text-sky-100 transition-colors hover:border-sky-300 hover:bg-sky-600/40 active:scale-95"
              >
                {phrase}
              </button>
            ))}
          </div>

          {/* Input Row with Inline Round Mic Button + Send */}
          <form
            onSubmit={handleSubmitForm}
            className="flex items-center gap-1.5 border-t border-slate-700/80 bg-slate-950/95 p-2"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              maxLength={120}
              placeholder="Type a safe message..."
              className="min-w-0 flex-1 rounded-xl border border-slate-600 bg-slate-900 px-3 py-2 text-xs font-bold text-white placeholder-slate-400 outline-none focus:border-sky-400"
            />
            <button
              type="button"
              onPointerDown={handleMicPointerDown}
              onPointerUp={handleMicPointerUp}
              onPointerCancel={handleMicPointerUp}
              title={
                speechSupported
                  ? `Hold or tap to speak (${voiceLang === 'id-ID' ? 'Indonesian' : 'English'})`
                  : 'Microphone not supported in this browser'
              }
              aria-label="Push-to-Talk Microphone"
              className={`relative flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 transition-transform active:scale-95 ${
                isListening
                  ? 'border-rose-200 bg-gradient-to-b from-rose-500 to-red-600 text-white shadow-[0_0_16px_rgba(244,63,94,0.75)]'
                  : speechSupported
                    ? 'border-sky-200/80 bg-gradient-to-b from-sky-500 to-blue-600 text-white hover:brightness-110'
                    : 'border-slate-600 bg-slate-800 text-slate-400'
              }`}
            >
              {isListening ? (
                <Mic className="h-4 w-4 animate-pulse" />
              ) : speechSupported ? (
                <Mic className="h-4 w-4" />
              ) : (
                <MicOff className="h-4 w-4" />
              )}
            </button>
            <button
              type="submit"
              disabled={!inputText.trim()}
              aria-label="Send Message"
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-emerald-500 text-slate-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
      </div>

      {/* Bottom-Center Cluster: Dismount (10px above when riding) + Compact Chat ID Button */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="pointer-events-none fixed bottom-[calc(24px_+_env(safe-area-inset-bottom,0px))] left-1/2 z-35 flex -translate-x-1/2 flex-col items-center gap-[10px]"
      >
        {dismountButton && <div className="pointer-events-auto">{dismountButton}</div>}

        <button
          type="button"
          onClick={() => {
            AudioMgr.playSFX('click');
            setPanelOpen((prev) => !prev);
          }}
          aria-label="Open Player Chat"
          className={`pointer-events-auto relative inline-flex h-11 cursor-pointer items-center gap-1 rounded-full border-2 px-3 text-[11px] font-black whitespace-nowrap shadow-lg transition-transform active:scale-95 sm:h-12 sm:gap-1.5 sm:px-3.5 sm:text-xs ${
            panelOpen
              ? 'border-sky-200 bg-sky-500 text-slate-950 shadow-[0_3px_0_#0369a1]'
              : 'border-sky-300/80 bg-slate-950/92 text-white shadow-[0_3px_0_#0f172a] hover:bg-slate-900'
          }`}
        >
          <MessageCircle className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
          <span>Chat</span>
          <span
            className={`rounded-md px-1 py-0.5 text-[9px] font-black ${
              panelOpen ? 'bg-slate-950/20 text-slate-950' : 'bg-sky-500/25 text-sky-200'
            }`}
          >
            {voiceLang === 'id-ID' ? 'ID' : 'EN'}
          </span>
          {unreadCount > 0 && !panelOpen && (
            <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full border-2 border-slate-950 bg-amber-400 px-1 text-[10px] font-black text-slate-950">
              {unreadCount}
            </span>
          )}
        </button>
      </div>

      {/* Bottom-Right Cluster: Clean 2x2 Action & Speak Grid (gap: 10px, uniform height, zero overlap) */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="pointer-events-none fixed right-[calc(14px_+_env(safe-area-inset-right,0px))] bottom-[calc(24px_+_env(safe-area-inset-bottom,0px))] z-35 flex flex-col items-end gap-[10px] sm:right-5"
      >
        {emoteControls && <div className="pointer-events-auto flex flex-col items-end gap-1.5">{emoteControls}</div>}

        {hasActionGrid ? (
          <div className="pointer-events-auto grid grid-cols-2 gap-[10px]">
            {sprintButton}
            {jumpButton}
            {sitButton}
            {speakButton}
          </div>
        ) : (
          <div className="pointer-events-auto">{speakButton}</div>
        )}
      </div>
    </>
  );
};
