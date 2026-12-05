import { AudioEngine } from './audio';
import { INTRO_SUBTITLE_CUES, IntroSubtitleCue } from '../world/introCinematic';

/**
 * Synchronized bilingual narrator voiceover controller for the 60-second anime intro.
 * Uses browser SpeechSynthesis tuned for deep Arabic dramatic narration with Web Audio
 * music ducking and graceful fallback when SpeechSynthesis voices are unavailable.
 */
export class IntroNarratorController {
  private audio: AudioEngine;
  private active = false;
  private muted = false;
  private selectedVoice: SpeechSynthesisVoice | null = null;
  private lastSpokenId: string | null = null;

  constructor(audio: AudioEngine) {
    this.audio = audio;
    this.refreshVoice();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.addEventListener('voiceschanged', this.handleVoicesChanged);
      } catch {
        // Ignore older browsers without addEventListener on speechSynthesis
      }
    }
  }

  private handleVoicesChanged = (): void => {
    this.refreshVoice();
  };

  private refreshVoice(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const voices = window.speechSynthesis.getVoices();
      if (!voices || voices.length === 0) return;

      // Prefer deep Arabic voices first, then any Arabic voice
      const arPreferred = voices.find(
        (v) =>
          v.lang.toLowerCase().startsWith('ar') &&
          /maged|tarik|naayf|hoda|male|damascus|sa/i.test(v.name),
      );
      const arAny = voices.find((v) => v.lang.toLowerCase().startsWith('ar'));
      this.selectedVoice = arPreferred ?? arAny ?? null;
    } catch {
      this.selectedVoice = null;
    }
  }

  public start(muted = false): void {
    this.active = true;
    this.muted = muted;
    this.lastSpokenId = null;
    this.refreshVoice();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.cancelCurrentUtterance();
      this.audio.setIntroNarrationDucked(false);
    }
  }

  public unlockFromUserGesture(currentElapsedSec: number): void {
    if (!this.active || this.muted) return;
    this.refreshVoice();
    // Speak whichever line is currently on-screen if user just unmuted audio
    const current = INTRO_SUBTITLE_CUES.find(
      (c) => currentElapsedSec >= c.startSec && currentElapsedSec <= c.endSec - 0.8,
    );
    if (current && current.id !== this.lastSpokenId) {
      this.speakCue(current);
    }
  }

  public speakCue(cue: IntroSubtitleCue): void {
    if (!this.active || this.muted) return;
    if (this.lastSpokenId === cue.id) return;
    this.lastSpokenId = cue.id;

    // Gentle acoustic cue & music ducking even on devices without Arabic voices
    this.audio.playIntroNarrationPromptTone();

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    if (this.audio.isContextSuspended()) {
      // Wait for user tap to avoid queued blocked speech bursts
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const useArabic = Boolean(this.selectedVoice);
      const utter = new SpeechSynthesisUtterance(useArabic ? cue.textAr : cue.textEn);
      if (this.selectedVoice) {
        utter.voice = this.selectedVoice;
        utter.lang = this.selectedVoice.lang;
        utter.rate = 0.96;
        utter.pitch = 0.86;
      } else {
        // Clear English dramatic narration fallback if OS has no Arabic voice installed
        utter.lang = 'en-US';
        utter.rate = 0.94;
        utter.pitch = 0.84;
      }
      utter.volume = 0.92;
      utter.onstart = () => {
        if (this.active) this.audio.setIntroNarrationDucked(true);
      };
      utter.onend = () => {
        this.audio.setIntroNarrationDucked(false);
      };
      utter.onerror = () => {
        this.audio.setIntroNarrationDucked(false);
      };
      window.speechSynthesis.speak(utter);
    } catch {
      this.audio.setIntroNarrationDucked(false);
    }
  }

  private cancelCurrentUtterance(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }

  public stop(): void {
    this.active = false;
    this.lastSpokenId = null;
    this.cancelCurrentUtterance();
    this.audio.setIntroNarrationDucked(false);
  }

  public dispose(): void {
    this.stop();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.removeEventListener('voiceschanged', this.handleVoicesChanged);
      } catch {
        // Ignore
      }
    }
  }
}
