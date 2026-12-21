import React, { useEffect, useRef, useState } from 'react';
import { Check, HelpCircle, Mic, MicOff, RotateCcw, Shield, Sparkles, Volume2, X } from 'lucide-react';
import { ActiveBuffs, InputMode, MissionSet } from '../types/game';
import { MISSION_CATEGORY_META } from '../data/missions';
import { AudioMgr, VoiceMgr } from '../utils/audio';
import { applyCoinMultiplier } from '../utils/buffs';
import {
  formatPlayerText,
  getInputMode,
  normalizeSentence,
  sentenceMatchScore,
  shuffleWordsNonIdentical,
} from '../utils/storage';

interface SpeechOption {
  text: string;
  isCorrect: boolean;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: { [index: number]: SpeechRecognitionResultLike };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  abort: () => void;
}

interface DialogPanelProps {
  mission: MissionSet;
  lessonIdx: number;
  rankIndex: number;
  star: number;
  buffs: ActiveBuffs;
  playerDisplayName?: string;
  missionShieldUsed: boolean;
  missionHintsUsed: number;
  onUseMistakeShield: () => void;
  onUseUntilHint: () => void;
  onRecordMistake: () => void;
  onAdvanceLesson: (nextIdx: number) => void;
  onAwardLessonCoins: (baseAmount: number) => number;
  onMissionComplete: () => void;
  onClose: () => void;
}

export const DialogPanel: React.FC<DialogPanelProps> = ({
  mission,
  lessonIdx,
  rankIndex,
  star,
  buffs,
  playerDisplayName = 'Explorer',
  missionShieldUsed,
  missionHintsUsed,
  onUseMistakeShield,
  onUseUntilHint,
  onRecordMistake,
  onAdvanceLesson,
  onAwardLessonCoins,
  onMissionComplete,
  onClose,
}) => {
  const lesson = mission.lessons[lessonIdx] ?? mission.lessons[0];
  const npcLine = formatPlayerText(lesson.npc, playerDisplayName);
  const indoHelpLine = formatPlayerText(lesson.indoHelp, playerDisplayName);
  const mode: InputMode = getInputMode(rankIndex, star);
  const isVocabQuiz =
    Array.isArray(lesson.vocabOptions) &&
    lesson.vocabOptions.length > 0;
  const npcVoiceProfile = mission.npcVoice ?? 'adult_male';
  const categoryStyle = mission.category ? MISSION_CATEGORY_META[mission.category] : null;
  const sanitizedTypingPrompt = (lesson.typingCue || '')
    .replace(/"[^"]*"/g, '')
    .replace(/:\s*$/, '')
    .trim();
  const maskedTypingPattern = lesson.answer
    .map((word) => (word.length <= 1 ? word : `${word[0]}${'_'.repeat(Math.min(word.length - 1, 5))}`))
    .join(' ');

  const [hearts, setHearts] = useState(buffs.maxHearts);
  const [locked, setLocked] = useState(false);
  const [feedbackSpeaking, setFeedbackSpeaking] = useState(false);
  const [showIndoHelp, setShowIndoHelp] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string; shield?: boolean } | null>(
    null,
  );

  // Mode 0: Vocabulary Quiz (4 multiple-choice cards)
  const [shuffledVocabOptions, setShuffledVocabOptions] = useState<string[]>([]);
  const [selectedVocabOption, setSelectedVocabOption] = useState<string | null>(null);

  // Mode 1: Word blocks
  const [shuffledWords, setShuffledWords] = useState<string[]>([]);
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);

  // Mode 2: Typing
  const [typedValue, setTypedValue] = useState('');
  const typingInputRef = useRef<HTMLInputElement | null>(null);

  // Mode 3: Speech
  const [speechOptions, setSpeechOptions] = useState<SpeechOption[]>([]);
  const [selectedSimIdx, setSelectedSimIdx] = useState(-1);
  const [isListening, setIsListening] = useState(false);
  const [micTranscript, setMicTranscript] = useState(
    'Press the microphone and read the correct sentence clearly!',
  );

  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const cancelPendingVoiceRef = useRef<(() => void) | null>(null);
  const coinSfxTimerRef = useRef<number | null>(null);

  const clearPendingVoiceCallback = () => {
    if (cancelPendingVoiceRef.current) {
      cancelPendingVoiceRef.current();
      cancelPendingVoiceRef.current = null;
    }
    if (coinSfxTimerRef.current !== null) {
      window.clearTimeout(coinSfxTimerRef.current);
      coinSfxTimerRef.current = null;
    }
  };

  const stopSpeechRecognition = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  };

  // Initialize lesson whenever lessonIdx, mission, rankIndex, or star changes
  useEffect(() => {
    stopSpeechRecognition();
    clearPendingVoiceCallback();

    setHearts(buffs.maxHearts);
    setLocked(false);
    setFeedbackSpeaking(false);
    setShowIndoHelp(false);
    setFeedback(null);
    setSelectedIndices([]);
    setTypedValue('');
    setSelectedSimIdx(-1);
    setSelectedVocabOption(null);

    if (isVocabQuiz && lesson.vocabOptions) {
      const opts = lesson.vocabOptions.slice();
      for (let i = opts.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [opts[i], opts[j]] = [opts[j], opts[i]];
      }
      setShuffledVocabOptions(opts);
    } else if (mode === 'blocks') {
      let pool = lesson.answer.slice();
      if (rankIndex === 0 && star === 3) {
        pool = pool.concat(lesson.distractors.slice(0, 1));
      } else if (rankIndex === 0 && star >= 4) {
        pool = pool.concat(lesson.distractors);
      }
      setShuffledWords(shuffleWordsNonIdentical(pool));
    } else if (mode === 'typing') {
      window.setTimeout(() => typingInputRef.current?.focus(), 140);
    } else {
      const correctSentence = `${lesson.answer.join(' ')}.`;
      const opts: SpeechOption[] = [
        { text: correctSentence, isCorrect: true },
        { text: lesson.speechWrong[0], isCorrect: false },
        { text: lesson.speechWrong[1], isCorrect: false },
      ];
      for (let i = opts.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [opts[i], opts[j]] = [opts[j], opts[i]];
      }
      setSpeechOptions(opts);
      setMicTranscript('Press the microphone and read the correct sentence clearly!');
    }

    // Never cancel ongoing speech when a new question appears
    VoiceMgr.speak(npcLine, 'en-US', { interrupt: false, voiceProfile: npcVoiceProfile });

    return () => {
      stopSpeechRecognition();
      clearPendingVoiceCallback();
    };
  }, [lessonIdx, mission, rankIndex, star, mode, isVocabQuiz, lesson, npcLine, npcVoiceProfile, buffs.maxHearts]);

  const hintsRemaining = Math.max(0, buffs.untilHintQuota - missionHintsUsed);
  const canUseUntilHint = !locked && (
    showIndoHelp ||
    (buffs.untilEmergencyOnly ? hearts === 1 : hintsRemaining > 0)
  );
  const shieldReady = buffs.hasMistakeShield && !missionShieldUsed;

  const handleAnswerResult = (isCorrect: boolean, customErrorMsg?: string) => {
    if (locked || feedbackSpeaking) return;

    if (isCorrect) {
      setLocked(true);
      stopSpeechRecognition();
      clearPendingVoiceCallback();
      const awarded = onAwardLessonCoins(5);
      AudioMgr.playSFX('correct');
      coinSfxTimerRef.current = window.setTimeout(() => {
        coinSfxTimerRef.current = null;
        AudioMgr.playSFX('coin');
      }, 220);

      const bonusSuffix = buffs.coinBonusPct > 0 ? ` (+${buffs.coinBonusPct}% buff)` : '';
      setFeedback({ ok: true, text: `Correct! +${awarded} LexBux!${bonusSuffix}` });

      const praises = [
        `Awesome! You earned ${awarded} LexBux!`,
        `Great job, ${playerDisplayName}! Plus ${awarded} LexBux!`,
        'Fantastic answer! Keep going!',
      ];

      cancelPendingVoiceRef.current = VoiceMgr.speak(
        praises[lessonIdx % praises.length],
        'en-US',
        {
          interrupt: false,
          voiceProfile: 'robot',
          postEndDelayMs: 400,
          fallbackTimeoutMs: 4500,
          onComplete: () => {
            cancelPendingVoiceRef.current = null;
            if (lessonIdx < mission.lessons.length - 1) {
              onAdvanceLesson(lessonIdx + 1);
            } else {
              onMissionComplete();
            }
          },
        },
      );
    } else {
      // Check Accessory Mistake Shield first!
      if (shieldReady) {
        onUseMistakeShield();
        AudioMgr.playSFX('evolve');
        setFeedbackSpeaking(true);
        setFeedback({
          ok: false,
          shield: true,
          text: 'Perisai Kesalahan aktif! Nyawa tetap utuh — coba jawab lagi!',
        });
        clearPendingVoiceCallback();
        cancelPendingVoiceRef.current = VoiceMgr.speak(
          `Mistake shield activated! No heart lost. Try again, ${playerDisplayName}!`,
          'en-US',
          {
            interrupt: false,
            voiceProfile: 'robot',
            postEndDelayMs: 400,
            fallbackTimeoutMs: 4500,
            onComplete: () => {
              cancelPendingVoiceRef.current = null;
              setFeedbackSpeaking(false);
            },
          },
        );
        return;
      }

      onRecordMistake();
      const nextHearts = hearts - 1;
      setHearts(nextHearts);
      AudioMgr.playSFX('wrong');

      if (nextHearts >= 2) {
        setFeedbackSpeaking(true);
        setFeedback({
          ok: false,
          text: customErrorMsg || 'Not quite right! You lost 1 heart. Try again!',
        });
        clearPendingVoiceCallback();
        cancelPendingVoiceRef.current = VoiceMgr.speak(
          'Oops! That is not quite right. You lost one heart. Try again!',
          'en-US',
          {
            interrupt: false,
            voiceProfile: 'robot',
            postEndDelayMs: 400,
            fallbackTimeoutMs: 4500,
            onComplete: () => {
              cancelPendingVoiceRef.current = null;
              setFeedbackSpeaking(false);
            },
          },
        );
      } else if (nextHearts === 1) {
        setFeedbackSpeaking(true);
        setFeedback({
          ok: false,
          text: '1 heart left! You can do it! Tap glowing Until for a hint!',
        });
        clearPendingVoiceCallback();
        cancelPendingVoiceRef.current = VoiceMgr.speak(
          `Careful, ${playerDisplayName}! Only one heart left! You can do it! Tap Until if you need help.`,
          'en-US',
          {
            interrupt: false,
            voiceProfile: 'robot',
            postEndDelayMs: 400,
            fallbackTimeoutMs: 4500,
            onComplete: () => {
              cancelPendingVoiceRef.current = null;
              setFeedbackSpeaking(false);
            },
          },
        );
      } else {
        setLocked(true);
        stopSpeechRecognition();
        clearPendingVoiceCallback();
        setFeedback({
          ok: false,
          text: 'Out of hearts! Resetting this lesson so you can master it!',
        });
        cancelPendingVoiceRef.current = VoiceMgr.speak(
          'Oh no! You ran out of hearts. Do not give up! Let us try this lesson again.',
          'en-US',
          {
            interrupt: false,
            voiceProfile: 'robot',
            postEndDelayMs: 400,
            fallbackTimeoutMs: 4500,
            onComplete: () => {
              cancelPendingVoiceRef.current = null;
              setHearts(buffs.maxHearts);
              setLocked(false);
              setFeedbackSpeaking(false);
              setShowIndoHelp(false);
              setFeedback(null);
              setSelectedIndices([]);
              setTypedValue('');
              setSelectedSimIdx(-1);
              setSelectedVocabOption(null);
              VoiceMgr.speak(npcLine, 'en-US', {
                interrupt: false,
                voiceProfile: npcVoiceProfile,
              });
            },
          },
        );
      }
    }
  };

  const handleSelectVocabOption = (opt: string) => {
    if (locked || feedbackSpeaking) return;
    AudioMgr.playSFX('click');
    setSelectedVocabOption(opt);
    const expected = normalizeSentence(lesson.vocabCorrect ?? lesson.answer.join(' '));
    handleAnswerResult(normalizeSentence(opt) === expected);
  };

  const handleCheckBlocks = () => {
    if (locked || feedbackSpeaking) return;
    const userWords = selectedIndices.map((idx) => shuffledWords[idx]);
    if (userWords.length === 0) {
      setFeedback({ ok: false, text: 'Please select word blocks first!' });
      VoiceMgr.speak('Please pick some word blocks first!', 'en-US', {
        interrupt: false,
        voiceProfile: 'robot',
      });
      return;
    }
    const ok = normalizeSentence(userWords.join(' ')) === normalizeSentence(lesson.answer.join(' '));
    handleAnswerResult(ok);
  };

  const handleSubmitTyping = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (locked || feedbackSpeaking) return;
    const typed = normalizeSentence(typedValue);
    if (!typed) {
      setFeedback({ ok: false, text: 'Please type your English answer first!' });
      VoiceMgr.speak('Please type your English sentence first!', 'en-US', {
        interrupt: false,
        voiceProfile: 'robot',
      });
      return;
    }
    const expected = normalizeSentence(lesson.answer.join(' '));
    handleAnswerResult(typed === expected);
  };

  const evaluateSpokenText = (transcript: string) => {
    if (locked || feedbackSpeaking) return;
    const target = lesson.answer.join(' ');
    setMicTranscript(`You said: "${transcript}"`);
    const score = sentenceMatchScore(transcript, target);
    if (score >= 0.75) {
      handleAnswerResult(true);
    } else {
      handleAnswerResult(false, `Heard: "${transcript}". Speak the correct English sentence!`);
    }
  };

  const handleMicClick = () => {
    if (locked || feedbackSpeaking) return;
    if (isListening) {
      stopSpeechRecognition();
      return;
    }

    const SpeechRecCtor =
      (
        window as unknown as {
          SpeechRecognition?: new () => SpeechRecognitionInstanceLike;
          webkitSpeechRecognition?: new () => SpeechRecognitionInstanceLike;
        }
      ).SpeechRecognition ||
      (
        window as unknown as {
          webkitSpeechRecognition?: new () => SpeechRecognitionInstanceLike;
        }
      ).webkitSpeechRecognition;

    if (!SpeechRecCtor) {
      AudioMgr.playSFX('wrong');
      setMicTranscript(
        'Microphone API not supported in this browser. Select an option above & click "Simulate Mic"!',
      );
      VoiceMgr.speak(
        'Microphone is not supported here. Select an option and tap simulate mic to test!',
        'en-US',
        { voiceProfile: 'robot' },
      );
      return;
    }

    VoiceMgr.stop();
    AudioMgr.playSFX('click');

    try {
      const rec = new SpeechRecCtor();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 3;

      recognitionRef.current = rec;
      setIsListening(true);
      setMicTranscript('Listening to your voice in English...');

      rec.onresult = (ev) => {
        const res = ev.results[0];
        let bestTranscript = res[0].transcript;
        const target = lesson.answer.join(' ');
        for (let i = 0; i < res.length; i++) {
          if (sentenceMatchScore(res[i].transcript, target) >= 0.75) {
            bestTranscript = res[i].transcript;
            break;
          }
        }
        stopSpeechRecognition();
        evaluateSpokenText(bestTranscript);
      };

      rec.onerror = (ev) => {
        stopSpeechRecognition();
        setMicTranscript(`Mic error (${ev.error}). Retry or use "Simulate Mic" below.`);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      rec.start();
    } catch {
      stopSpeechRecognition();
      setMicTranscript('Could not access microphone. Use "Simulate Mic" below to test!');
    }
  };

  const handleSimulateVoice = () => {
    if (locked || feedbackSpeaking) return;
    if (selectedSimIdx < 0 || !speechOptions[selectedSimIdx]) {
      AudioMgr.playSFX('wrong');
      setMicTranscript('Tap 1 of the 3 options above first, then click Simulate Mic!');
      return;
    }
    AudioMgr.playSFX('click');
    evaluateSpokenText(speechOptions[selectedSimIdx].text);
  };

  const handleUntilHelp = () => {
    if (!canUseUntilHint) return;
    AudioMgr.playSFX('click');
    if (!showIndoHelp && !buffs.untilEmergencyOnly) {
      onUseUntilHint();
    }
    setShowIndoHelp(true);
    VoiceMgr.speak(indoHelpLine, 'id-ID', { interrupt: false, voiceProfile: 'robot' });
  };

  const blocksHint =
    rankIndex === 0 && star <= 2
      ? 'Use all word blocks'
      : rankIndex === 0 && star === 3
        ? 'Watch out for 1 extra word!'
        : 'Watch out for extra words!';

  const previewLessonReward = applyCoinMultiplier(5, buffs.coinBonusPct);

  return (
    <div className="absolute right-0 bottom-0 left-0 z-40 mx-auto flex max-h-[68dvh] w-full max-w-2xl flex-col gap-2.5 overflow-y-auto rounded-t-3xl border-t-2 border-sky-400/80 bg-slate-950/96 px-4 pt-3 pb-4 shadow-[0_-12px_36px_rgba(0,0,0,0.75)] sm:bottom-4 sm:rounded-3xl sm:border sm:border-sky-400/50">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
          <span className="font-[var(--font-mono)] text-sky-300 tabular-nums">
            {mission.id ? `Mission #${mission.id}/100` : `Lesson ${lessonIdx + 1}/${mission.lessons.length}`}
          </span>
          {categoryStyle && (
            <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-extrabold ${categoryStyle.badgeClass}`}>
              {categoryStyle.label}
            </span>
          )}
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className="text-emerald-300">
            {isVocabQuiz
              ? 'Vocabulary Quiz'
              : mode === 'blocks'
                ? 'Word Blocks'
                : mode === 'typing'
                  ? 'Text Typing'
                  : 'Mic Speech'}
          </span>
          {mission.lessons.length > 1 && (
            <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/40 bg-amber-500/15 px-1.5 py-0.5 font-[var(--font-mono)] text-[10px] font-extrabold text-amber-200 tabular-nums">
              <span>
                Step {lessonIdx + 1}/{mission.lessons.length}
              </span>
              <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                {mission.lessons.map((_, stepIdx) => (
                  <span
                    key={stepIdx}
                    className={`inline-block h-1.5 w-1.5 rounded-full ${
                      stepIdx < lessonIdx
                        ? 'bg-emerald-400'
                        : stepIdx === lessonIdx
                          ? 'bg-amber-300'
                          : 'bg-slate-600'
                    }`}
                  />
                ))}
              </span>
            </span>
          )}
          {buffs.coinBonusPct > 0 && (
            <>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span className="font-[var(--font-mono)] text-amber-300 tabular-nums">
                +{previewLessonReward}🪙
              </span>
            </>
          )}
        </div>

        {/* Hearts + Mistake Shield */}
        <div className="flex items-center gap-2">
          <div
            className="flex items-center gap-0.5 text-sm sm:text-base"
            aria-label={`${hearts} of ${buffs.maxHearts} hearts left`}
          >
            {Array.from({ length: buffs.maxHearts }).map((_, i) => (
              <span
                key={i}
                className={i < hearts ? 'opacity-100 transition-opacity' : 'opacity-25 grayscale'}
              >
                ❤️
              </span>
            ))}
          </div>

          {buffs.hasMistakeShield && (
            <span
              title={shieldReady ? '1x Free Mistake Shield Ready' : 'Mistake Shield Used'}
              className={`inline-flex items-center gap-1 text-[11px] font-extrabold ${
                shieldReady ? 'text-sky-300' : 'text-slate-500 line-through'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              <span>{shieldReady ? '1x' : '0'}</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!canUseUntilHint}
            onClick={handleUntilHelp}
            title={
              buffs.untilEmergencyOnly
                ? 'Available when 1 heart is left (Until v1.0)'
                : `Until Hint (${hintsRemaining}/${buffs.untilHintQuota} left this mission)`
            }
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-extrabold transition-all ${
              canUseUntilHint
                ? `${hearts === 1 ? 'animate-glow-pulse' : ''} cursor-pointer border-sky-400 bg-gradient-to-br from-[#5D4037] to-[#3E2723] text-white`
                : 'cursor-not-allowed border-slate-700 bg-slate-900 text-slate-500 opacity-55'
            }`}
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span>
              {buffs.untilEmergencyOnly
                ? 'Until Hint'
                : `Until (${hintsRemaining}/${buffs.untilHintQuota})`}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              AudioMgr.playSFX('click');
              stopSpeechRecognition();
              clearPendingVoiceCallback();
              onClose();
            }}
            aria-label="Close Dialog"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-slate-800 text-slate-200 transition-colors hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* NPC Speech Bubble */}
      <div className="flex items-start justify-between gap-3 rounded-2xl border border-sky-300/25 bg-slate-900 px-3.5 py-2.5">
        <div>
          <div className="text-[11px] font-extrabold text-sky-400">{mission.npcName}</div>
          <p className="mt-0.5 text-sm leading-snug font-bold text-white sm:text-base">
            {npcLine}
          </p>
        </div>
        <button
          type="button"
          disabled={locked}
          onClick={() => {
            if (locked) return;
            AudioMgr.playSFX('click');
            clearPendingVoiceCallback();
            setFeedbackSpeaking(false);
            VoiceMgr.speak(npcLine, 'en-US', { interrupt: true, voiceProfile: npcVoiceProfile });
          }}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-extrabold text-white shadow-[0_2px_0_#1e40af] transition-transform ${
            locked
              ? 'cursor-not-allowed opacity-50'
              : 'cursor-pointer hover:bg-blue-500 active:translate-y-0.5'
          }`}
        >
          <Volume2 className="h-3.5 w-3.5" />
          <span>Replay</span>
        </button>
      </div>

      {/* Until v4.0 PRO Automatic First-Word Hint */}
      {buffs.autoFirstWordHint && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/12 px-3 py-1.5 text-xs font-bold text-amber-200">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          <span>
            Until v4.0 Auto-Hint — {isVocabQuiz ? 'Awalan jawaban:' : 'Kata pertama:'}{' '}
            <strong className="text-white">
              &ldquo;{isVocabQuiz ? (lesson.vocabCorrect ?? lesson.answer[0]).slice(0, 3) : lesson.answer[0]}&rdquo;
            </strong>{' '}
            ...
          </span>
        </div>
      )}

      {/* Bahasa Indonesia Help Box */}
      {showIndoHelp && (
        <div className="rounded-xl border border-amber-400/70 bg-gradient-to-br from-[#4E342E] to-slate-900 px-3.5 py-2 text-xs leading-relaxed text-amber-100">
          <strong className="text-amber-300">Bantuan Until:</strong> {indoHelpLine}
        </div>
      )}

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`rounded-xl border px-3 py-1.5 text-center text-xs font-extrabold ${
            feedback.ok
              ? 'border-emerald-500/70 bg-emerald-500/20 text-emerald-200'
              : feedback.shield
                ? 'border-sky-400/70 bg-sky-500/20 text-sky-200'
                : 'border-rose-500/70 bg-rose-500/20 text-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* MODE 0: VOCABULARY QUIZ (4 MULTIPLE-CHOICE CARDS) */}
      {isVocabQuiz && (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-400">
            <span>Choose the best English vocabulary answer:</span>
            <span className="text-sky-400">Tap 1 of 4 choices</span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {shuffledVocabOptions.map((opt, idx) => {
              const letter = ['A', 'B', 'C', 'D'][idx] ?? String(idx + 1);
              const isSelected = selectedVocabOption === opt;
              const isCorrectChoice =
                normalizeSentence(opt) ===
                normalizeSentence(lesson.vocabCorrect ?? lesson.answer.join(' '));
              return (
                <button
                  key={`${opt}-${idx}`}
                  type="button"
                  disabled={locked || feedbackSpeaking}
                  onClick={() => handleSelectVocabOption(opt)}
                  className={`flex items-center gap-2.5 rounded-xl border-2 px-3.5 py-2.5 text-left text-sm font-extrabold transition-all ${
                    isSelected && feedback?.ok && isCorrectChoice
                      ? 'border-emerald-400 bg-emerald-500/25 text-emerald-100'
                      : isSelected && feedback && !feedback.ok
                        ? 'border-rose-400 bg-rose-500/20 text-rose-100'
                        : locked || feedbackSpeaking
                          ? 'cursor-not-allowed border-slate-800 bg-slate-900/70 text-slate-400 opacity-70'
                          : 'cursor-pointer border-slate-700 bg-slate-900 text-white hover:border-sky-400 hover:bg-slate-800 active:translate-y-0.5'
                  }`}
                >
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-sky-500/25 font-[var(--font-mono)] text-xs font-black text-sky-300">
                    {letter}
                  </span>
                  <span className="leading-snug">{opt}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* MODE 1: WORD BLOCKS */}
      {!isVocabQuiz && mode === 'blocks' && (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-400">
            <span>Build {playerDisplayName}&apos;s English reply:</span>
            <span className="text-sky-400">{blocksHint}</span>
          </div>

          <div className="flex min-h-[46px] flex-wrap items-center gap-2 rounded-2xl border-2 border-dashed border-sky-500/45 bg-slate-900/90 p-2">
            {selectedIndices.length === 0 ? (
              <span className="px-1 text-xs text-slate-500">
                Tap English word blocks below to build your sentence...
              </span>
            ) : (
              selectedIndices.map((wordIdx, pos) => {
                const word = shuffledWords[wordIdx];
                return (
                  <button
                    key={`${wordIdx}-${pos}`}
                    type="button"
                    aria-label={`Remove "${word}"`}
                    title="Tap to remove this word"
                    onClick={() => {
                      if (locked) return;
                      AudioMgr.playSFX('click');
                      setSelectedIndices((prev) => prev.filter((_, idx) => idx !== pos));
                    }}
                    className="group inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-b from-emerald-500 to-emerald-600 py-1.5 pr-2 pl-3 text-sm font-extrabold text-white shadow-[0_3px_0_#047857] transition-all hover:brightness-105 active:translate-y-0.5"
                  >
                    <span>{word}</span>
                    <span
                      aria-hidden="true"
                      className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-emerald-950/35 text-[11px] leading-none font-black text-emerald-100 transition-colors group-hover:bg-rose-500/80 group-hover:text-white"
                    >
                      ×
                    </span>
                  </button>
                );
              })
            )}
          </div>

          <div className="flex flex-wrap justify-center gap-2 py-0.5">
            {shuffledWords.map((word, wordIdx) => {
              if (selectedIndices.includes(wordIdx)) return null;
              return (
                <button
                  key={`${word}-${wordIdx}`}
                  type="button"
                  onClick={() => {
                    if (locked) return;
                    AudioMgr.playSFX('click');
                    setSelectedIndices((prev) => [...prev, wordIdx]);
                  }}
                  className="cursor-pointer rounded-xl bg-gradient-to-b from-blue-500 to-blue-600 px-3.5 py-1.5 text-sm font-extrabold text-white shadow-[0_3px_0_#1d4ed8] transition-transform hover:brightness-110 active:translate-y-0.5"
                >
                  {word}
                </button>
              );
            })}
          </div>

          <div className="mt-1 flex gap-2.5">
            <button
              type="button"
              onClick={() => {
                if (locked) return;
                AudioMgr.playSFX('click');
                setSelectedIndices([]);
              }}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-extrabold text-slate-200 transition-colors hover:bg-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Clear</span>
            </button>
            <button
              type="button"
              disabled={locked || feedbackSpeaking}
              onClick={handleCheckBlocks}
              className={`inline-flex flex-[2] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-emerald-500 to-emerald-600 px-4 py-2.5 text-sm font-extrabold text-white shadow-[0_3px_0_#047857] transition-transform ${
                locked || feedbackSpeaking
                  ? 'cursor-not-allowed opacity-60'
                  : 'cursor-pointer hover:brightness-105 active:translate-y-0.5'
              }`}
            >
              <Check className="h-4 w-4" />
              <span>Check Answer</span>
            </button>
          </div>
        </div>
      )}

      {/* MODE 2: TYPING */}
      {!isVocabQuiz && mode === 'typing' && (
        <form onSubmit={handleSubmitTyping} className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-400">
            <span>Type {playerDisplayName}&apos;s English reply:</span>
            <span className="font-[var(--font-mono)] text-emerald-400 tabular-nums">
              {lesson.answer.length} {lesson.answer.length === 1 ? 'word' : 'words'} · Case tolerant
            </span>
          </div>
          <div className="flex flex-col gap-1 rounded-xl border border-sky-400/35 bg-sky-500/10 px-3 py-2 text-xs font-bold text-sky-200">
            <span>
              Prompt: {sanitizedTypingPrompt || 'Write your complete English answer in your own words.'}
            </span>
            {(rankIndex <= 1 || showIndoHelp) && (
              <span className="font-[var(--font-mono)] text-[11px] tracking-wider text-amber-200/95">
                Pattern: {maskedTypingPattern}
              </span>
            )}
            {rankIndex >= 2 && !showIndoHelp && (
              <span className="text-[11px] font-semibold text-slate-300">
                No-spoiler Rank {rankIndex === 2 ? 'ADVENTURER' : 'PRO'} mode — tap Until Hint if you need a clue.
              </span>
            )}
          </div>
          <input
            ref={typingInputRef}
            type="text"
            value={typedValue}
            onChange={(e) => setTypedValue(e.target.value)}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="Type your English sentence here..."
            className="w-full rounded-xl border-2 border-blue-500 bg-slate-900 px-3.5 py-3 text-sm font-bold text-white outline-none placeholder:text-slate-500 focus:border-sky-400"
          />
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => {
                if (locked) return;
                AudioMgr.playSFX('click');
                setTypedValue('');
                typingInputRef.current?.focus();
              }}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-extrabold text-slate-200 hover:bg-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Clear</span>
            </button>
            <button
              type="submit"
              disabled={locked || feedbackSpeaking}
              className={`inline-flex flex-[2] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-emerald-500 to-emerald-600 px-4 py-2.5 text-sm font-extrabold text-white shadow-[0_3px_0_#047857] transition-transform ${
                locked || feedbackSpeaking
                  ? 'cursor-not-allowed opacity-60'
                  : 'cursor-pointer hover:brightness-105 active:translate-y-0.5'
              }`}
            >
              <Check className="h-4 w-4" />
              <span>Submit Reply</span>
            </button>
          </div>
        </form>
      )}

      {/* MODE 3: MICROPHONE SPEECH */}
      {!isVocabQuiz && mode === 'speech' && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-bold text-slate-400">
            <span>Speak the 1 correct sentence aloud:</span>
            <span className="text-pink-400">Mic Required</span>
          </div>

          <div className="flex flex-col gap-1.5">
            {speechOptions.map((opt, idx) => (
              <button
                key={opt.text}
                type="button"
                onClick={() => {
                  if (locked) return;
                  AudioMgr.playSFX('click');
                  setSelectedSimIdx(idx);
                }}
                className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs font-bold transition-colors sm:text-sm ${
                  selectedSimIdx === idx
                    ? 'border-amber-400 bg-amber-500/15 text-amber-100'
                    : 'border-slate-700 bg-slate-900 text-slate-100 hover:border-slate-500'
                }`}
              >
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-600 font-[var(--font-mono)] text-[11px] font-bold text-white">
                  {idx + 1}
                </span>
                <span>&ldquo;{opt.text}&rdquo;</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={locked || feedbackSpeaking}
            onClick={handleMicClick}
            className={`flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-extrabold text-white transition-transform ${
              locked || feedbackSpeaking
                ? 'cursor-not-allowed bg-pink-700/60 opacity-60'
                : isListening
                  ? 'animate-mic-pulse cursor-pointer bg-gradient-to-b from-rose-500 to-rose-700 shadow-[0_4px_0_#881337] active:translate-y-0.5'
                  : 'cursor-pointer bg-gradient-to-b from-pink-500 to-pink-700 shadow-[0_4px_0_#831843] hover:brightness-105 active:translate-y-0.5'
            }`}
          >
            {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            <span>{isListening ? 'LISTENING... SPEAK NOW!' : 'TAP & SPEAK CORRECT ANSWER'}</span>
          </button>

          <div className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-center text-xs font-medium text-sky-300">
            {micTranscript}
          </div>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-slate-700 bg-slate-900/70 px-3 py-1.5 text-[11px] text-slate-300">
            <span>No mic on device? Select an option above, then:</span>
            <button
              type="button"
              disabled={locked || feedbackSpeaking}
              onClick={handleSimulateVoice}
              className={`shrink-0 rounded-lg bg-slate-700 px-3 py-1.5 text-[11px] font-extrabold text-white ${
                locked || feedbackSpeaking
                  ? 'cursor-not-allowed opacity-50'
                  : 'cursor-pointer hover:bg-slate-600'
              }`}
            >
              Simulate Mic
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
