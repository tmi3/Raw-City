import { SurfaceMaterial } from '../types/game';
import type { IntroCueEventId } from '../world/introCinematic';

/**
 * 100% Procedural Web Audio API engine for KIRO CITY.
 * Generates ambient wind, river/fountain water murmur, distant courtyard birds,
 * footsteps matched to ground surface material, and jump/land impacts.
 */
export const BOSS_ROAR_AUDIO_PATH = '/assets/aistudio/eren-titan-roar_a6a37c1e.mp3';
export const BOSS_TRANSFORM_AUDIO_PATH = '/assets/aistudio/attack-titan-transformation_15ecf048.mp3';
export const FOUNDING_BATTLE_MUSIC_PATH = '/assets/aistudio/alexaa221-cinematic-battle-music-271343__1__7f41a480.mp3';
export const SECOND_BOSS_MUSIC_PATH = '/assets/aistudio/universfield-abyssal-fear-246919_d14e5649.mp3';
export const DARKNESS_VOICE_AUDIO_PATH = '/assets/aistudio/voicebosch-monster-grunts-174559_3af6db78.mp3';
export const DARKNESS_LANDING_IMPACT_AUDIO_PATH =
  '/assets/aistudio/black_kumizhi-huge-cinematic-reverb-impact-506132_6ca79374.mp3';
export const INTRO_CINEMATIC_MUSIC_PATH =
  '/assets/aistudio/grand_project-epic-cinematic-intro_60sec-178311_4aa9852e.mp3';
/** Place the attached Pixabay MP3 for the Astral Titan dimensional battle at this path. */
export const ASTRAL_TITAN_MUSIC_PATH = '/assets/aistudio/astral-titan-battle.mp3';
export const GOJO_UNLIMITED_VOID_AUDIO_PATH =
  '/assets/aistudio/Gojo_domain_expansion_-_QuickSounds.com_49693d18.mp3';
export const GOJO_INFINITY_AUDIO_PATH = GOJO_UNLIMITED_VOID_AUDIO_PATH;
export const SWORD_SLASH_AUDIO_PATH = '/assets/aistudio/sfxmint-impact-sword-13.mp3';

export type SecondBossMusicIntensity = 'ambient' | 'battle' | 'enraged';

export type DarknessVoiceCategory =
  | 'heavy-roar'
  | 'short-scream'
  | 'low-growl'
  | 'phase-roar'
  | 'ability-vocalization'
  | 'summon-sound'
  | 'minion-grunt';

interface AudioSliceSpec {
  start: number;
  end: number;
}

const DARKNESS_ENTRANCE_SCREAM_SLICE: AudioSliceSpec = { start: 19.32, end: 20.37 };

const DARKNESS_VOICE_SLICES: Record<DarknessVoiceCategory, readonly AudioSliceSpec[]> = {
  'heavy-roar': [
    { start: 14.51, end: 15.39 },
    { start: 16.96, end: 17.88 },
    { start: 21.88, end: 22.80 },
  ],
  'short-scream': [
    { start: 24.24, end: 24.61 },
    { start: 26.10, end: 26.44 },
    { start: 27.97, end: 28.31 },
    { start: 29.82, end: 30.33 },
    { start: 31.84, end: 32.30 },
    { start: 33.88, end: 34.30 },
    { start: 35.74, end: 36.33 },
  ],
  'low-growl': [
    { start: 0.39, end: 0.77 },
    { start: 2.26, end: 2.63 },
    { start: 4.19, end: 4.78 },
    { start: 6.21, end: 6.74 },
    { start: 8.35, end: 8.90 },
    { start: 10.48, end: 10.98 },
    { start: 12.46, end: 13.07 },
  ],
  'phase-roar': [
    { start: 19.32, end: 20.37 },
    { start: 16.96, end: 17.88 },
    { start: 21.88, end: 22.80 },
    { start: 14.51, end: 15.39 },
  ],
  'ability-vocalization': [
    { start: 73.68, end: 74.21 },
    { start: 75.79, end: 76.15 },
    { start: 77.71, end: 77.97 },
    { start: 79.54, end: 79.77 },
    { start: 81.25, end: 81.55 },
    { start: 83.04, end: 83.42 },
    { start: 84.91, end: 85.23 },
    { start: 86.79, end: 87.40 },
  ],
  'summon-sound': [
    { start: 37.82, end: 38.26 },
    { start: 39.75, end: 40.28 },
    { start: 41.79, end: 42.31 },
    { start: 43.83, end: 44.26 },
    { start: 45.71, end: 46.20 },
  ],
  'minion-grunt': [
    { start: 47.66, end: 47.88 },
    { start: 49.42, end: 49.91 },
    { start: 51.48, end: 52.09 },
    { start: 53.70, end: 53.92 },
    { start: 55.58, end: 55.82 },
    { start: 57.45, end: 58.13 },
    { start: 59.70, end: 60.13 },
    { start: 61.71, end: 62.25 },
    { start: 63.79, end: 64.35 },
    { start: 65.85, end: 66.15 },
  ],
};

const DARKNESS_CATEGORY_COOLDOWN_MS: Record<DarknessVoiceCategory, number> = {
  'heavy-roar': 1600,
  'short-scream': 1250,
  'low-growl': 2400,
  'phase-roar': 2500,
  'ability-vocalization': 1150,
  'summon-sound': 1800,
  'minion-grunt': 1400,
};

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private waterGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private bossRoarBuffer: AudioBuffer | null = null;
  private bossRoarFetchPromise: Promise<void> | null = null;
  private bossRoarActiveSource: AudioBufferSourceNode | null = null;
  private bossRoarElement: HTMLAudioElement | null = null;
  private bossRoarPlaying = false;
  private bossRoarSequenceId: string | null = null;

  // Isolated Phase 2 Transformation Audio Channel (50% HP Event)
  private bossTransformBuffer: AudioBuffer | null = null;
  private bossTransformRawBytes: ArrayBuffer | null = null;
  private bossTransformFetchPromise: Promise<void> | null = null;
  private bossTransformActiveSource: AudioBufferSourceNode | null = null;
  private bossTransformElement: HTMLAudioElement | null = null;
  private bossTransformPlaying = false;
  private bossTransformSequenceId: string | null = null;
  private bossTransformAttemptId = 0;

  // Boss Battle Music Channel
  private foundingMusicBuffer: AudioBuffer | null = null;
  private foundingMusicRawBytes: ArrayBuffer | null = null;
  private foundingMusicFetchPromise: Promise<void> | null = null;
  private foundingMusicMissing = false;
  private foundingMusicSource: AudioBufferSourceNode | null = null;
  private foundingMusicGain: GainNode | null = null;
  private foundingMusicFilter: BiquadFilterNode | null = null;
  private foundingMusicElement: HTMLAudioElement | null = null;
  private foundingMusicPlaying = false;
  private foundingMusicPaused = false;
  private foundingMusicEnraged = false;
  private foundingMusicWantStart = false;
  private foundingMusicPauseOffset = 0;
  private foundingMusicStartTime = 0;
  private procMusicTimer: number | null = null;
  private procMusicStep = 0;
  private procMusicBus: GainNode | null = null;
  private bossMusicDuckCount = 0;
  private bossArenaMusicActive = false;
  private foundingSummonMusicActive = false;
  private summonScreamSeqId: string | null = null;
  private summonScreamAttemptId = 0;

  // Isolated Second Boss World Music Channel (Universfield - Abyssal Fear 246919)
  private secondBossMusicBuffer: AudioBuffer | null = null;
  private secondBossMusicRawBytes: ArrayBuffer | null = null;
  private secondBossMusicFetchPromise: Promise<void> | null = null;
  private secondBossMusicMissing = false;
  private secondBossMusicSource: AudioBufferSourceNode | null = null;
  private secondBossMusicGain: GainNode | null = null;
  private secondBossMusicFilter: BiquadFilterNode | null = null;
  private secondBossMusicElement: HTMLAudioElement | null = null;
  private secondBossMusicPlaying = false;
  private secondBossMusicPaused = false;
  private secondBossMusicWantStart = false;
  private secondBossMusicPauseOffset = 0;
  private secondBossMusicStartTime = 0;
  private secondBossMusicCinematicDuck = false;
  private secondBossMusicIntensity: SecondBossMusicIntensity = 'ambient';
  private secondBossFadeTimer: number | null = null;
  private secondBossStopTimeout: number | null = null;
  private portalHumGain: GainNode | null = null;
  private voidAmbienceGain: GainNode | null = null;

  // Isolated Astral Titan Portal Battle Music Channel (dedicated Pixabay MP3, zero fallback music)
  private astralMusicBuffer: AudioBuffer | null = null;
  private astralMusicRawBytes: ArrayBuffer | null = null;
  private astralMusicFetchPromise: Promise<void> | null = null;
  private astralMusicMissing = false;
  private astralMusicSource: AudioBufferSourceNode | null = null;
  private astralMusicGain: GainNode | null = null;
  private astralMusicElement: HTMLAudioElement | null = null;
  private astralMusicPlaying = false;
  private astralMusicPaused = false;
  private astralMusicWantStart = false;
  private astralMusicPauseOffset = 0;
  private astralMusicStartTime = 0;
  private astralFadeTimer: number | null = null;
  private astralStopTimeout: number | null = null;
  private astralDimensionAmbienceMuted = false;

  // Darkness King 3D Spatial Voice System
  private darknessVoiceBuffer: AudioBuffer | null = null;
  private darknessVoiceRawBytes: ArrayBuffer | null = null;
  private darknessVoiceFetchPromise: Promise<void> | null = null;
  private darknessReverbNode: ConvolverNode | null = null;
  private darknessReverbGain: GainNode | null = null;
  private darknessEntranceSeqId: string | null = null;
  private readonly darknessLastSliceIdx = new Map<DarknessVoiceCategory, number>();
  private readonly darknessLastPlayedAtMs = new Map<DarknessVoiceCategory, number>();
  private readonly darknessActiveVoices = new Set<{
    src: AudioBufferSourceNode;
    gain: GainNode;
    panner?: PannerNode;
    priority: number;
  }>();
  private static readonly MAX_DARKNESS_CONCURRENT_VOICES = 3;

  // Darkness King Landing Impact Channel (black_kumizhi-huge-cinematic-reverb-impact-506132)
  private darknessLandingBuffer: AudioBuffer | null = null;
  private darknessLandingRawBytes: ArrayBuffer | null = null;
  private darknessLandingFetchPromise: Promise<void> | null = null;
  private darknessLandingSeqId: string | null = null;
  private darknessLandingActiveSource: AudioBufferSourceNode | null = null;
  private darknessLandingActiveGain: GainNode | null = null;
  private darknessLandingElement: HTMLAudioElement | null = null;
  private darknessFireLastAtMs = new Map<string, number>();

  private started = false;
  private disposed = false;

  private masterVolume = 0.75;
  private ambientVolume = 0.65;
  private militarySfxVolume = 0.85;
  private militarySfxMuted = false;
  private militaryGain: GainNode | null = null;
  private birdTimer = 0;

  // 60s Intro Cinematic Audio Channel (sole background music: INTRO_CINEMATIC_MUSIC_PATH)
  private introMusicBuffer: AudioBuffer | null = null;
  private introMusicRawBytes: ArrayBuffer | null = null;
  private introMusicFetchPromise: Promise<void> | null = null;
  private introMusicWantStart = false;
  private introMusicPlaying = false;
  private introMusicOffsetSec = 0;
  private introMusicStartCtxTime = 0;
  private introMusicStartOffsetSec = 0;
  private introMusicSource: AudioBufferSourceNode | null = null;
  private introMusicGain: GainNode | null = null;
  private introMusicElement: HTMLAudioElement | null = null;
  private gojoVoidAudioEl: HTMLAudioElement | null = null;
  private gojoInfinityBuffer: AudioBuffer | null = null;
  private gojoInfinityRawBytes: ArrayBuffer | null = null;
  private gojoInfinityFetchPromise: Promise<void> | null = null;
  private gojoInfinityMissing = false;
  private gojoInfinitySource: AudioBufferSourceNode | null = null;
  private gojoInfinityGain: GainNode | null = null;
  private gojoInfinityPlaying = false;
  private gojoInfinityToken = 0;

  // Dedicated Combat Audio Bus (Compressor/Limiter -> combatGain -> masterGain) + Attached Sword Slash Channel
  private combatCompressor: DynamicsCompressorNode | null = null;
  private combatGain: GainNode | null = null;
  private swordSlashBuffer: AudioBuffer | null = null;
  private swordSlashRawBytes: ArrayBuffer | null = null;
  private swordSlashFetchPromise: Promise<void> | null = null;
  private swordSlashMissing = false;
  private readonly activeSwordSlashVoices = new Set<{
    src: AudioBufferSourceNode;
    gain: GainNode;
    startedAtMs: number;
  }>();
  private static readonly MAX_SWORD_SLASH_VOICES = 3;
  private readonly combatCooldowns = new Map<string, number>();
  private swordSlashVariantIdx = 0;
  private swordClashVariantIdx = 0;
  private swordHitVariantIdx = 0;

  public init(): void {
    if (this.started || this.disposed) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.masterVolume;
      this.masterGain.connect(this.ctx.destination);

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = this.ambientVolume;
      this.ambientGain.connect(this.masterGain);

      this.militaryGain = this.ctx.createGain();
      this.militaryGain.gain.value = this.militarySfxMuted ? 0 : this.militarySfxVolume;
      this.militaryGain.connect(this.masterGain);

      // Dedicated dynamic compressor & sub-bus for combat SFX to prevent clipping or harsh stacking
      this.combatCompressor = this.ctx.createDynamicsCompressor();
      this.combatCompressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
      this.combatCompressor.knee.setValueAtTime(12, this.ctx.currentTime);
      this.combatCompressor.ratio.setValueAtTime(5.5, this.ctx.currentTime);
      this.combatCompressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
      this.combatCompressor.release.setValueAtTime(0.14, this.ctx.currentTime);

      this.combatGain = this.ctx.createGain();
      this.combatGain.gain.value = 0.96;
      this.combatCompressor.connect(this.combatGain);
      this.combatGain.connect(this.masterGain);

      // Create 3-second seamless pink/brown noise buffer
      const sampleRate = this.ctx.sampleRate;
      const length = sampleRate * 3;
      this.noiseBuffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
        b6 = white * 0.115926;
      }

      // Wind layer
      const windSource = this.ctx.createBufferSource();
      windSource.buffer = this.noiseBuffer;
      windSource.loop = true;

      const windFilter = this.ctx.createBiquadFilter();
      windFilter.type = 'lowpass';
      windFilter.frequency.value = 340;
      windFilter.Q.value = 0.7;

      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0.28;

      windSource.connect(windFilter);
      windFilter.connect(this.windGain);
      this.windGain.connect(this.ambientGain);
      windSource.start();

      // Water / Fountain & River layer
      const waterSource = this.ctx.createBufferSource();
      waterSource.buffer = this.noiseBuffer;
      waterSource.loop = true;

      const waterFilter = this.ctx.createBiquadFilter();
      waterFilter.type = 'bandpass';
      waterFilter.frequency.value = 950;
      waterFilter.Q.value = 0.8;

      this.waterGain = this.ctx.createGain();
      this.waterGain.gain.value = 0.05;

      waterSource.connect(waterFilter);
      waterFilter.connect(this.waterGain);
      this.waterGain.connect(this.ambientGain);
      waterSource.start();

      // Subtle Second Gate portal hum & isolated Second World dark abyssal ambience (gain=0 until near/inside)
      const portalDrone = this.ctx.createOscillator();
      portalDrone.type = 'triangle';
      portalDrone.frequency.value = 54;
      const portalFilter = this.ctx.createBiquadFilter();
      portalFilter.type = 'lowpass';
      portalFilter.frequency.value = 140;
      this.portalHumGain = this.ctx.createGain();
      this.portalHumGain.gain.value = 0;
      portalDrone.connect(portalFilter);
      portalFilter.connect(this.portalHumGain);
      this.portalHumGain.connect(this.masterGain);
      portalDrone.start();

      const voidNoise = this.ctx.createBufferSource();
      voidNoise.buffer = this.noiseBuffer;
      voidNoise.loop = true;
      voidNoise.playbackRate.value = 0.45;
      const voidFilter = this.ctx.createBiquadFilter();
      voidFilter.type = 'lowpass';
      voidFilter.frequency.value = 210;
      this.voidAmbienceGain = this.ctx.createGain();
      this.voidAmbienceGain.gain.value = 0;
      voidNoise.connect(voidFilter);
      voidFilter.connect(this.voidAmbienceGain);
      this.voidAmbienceGain.connect(this.masterGain);
      voidNoise.start();

      this.started = true;
      this.createDarknessReverbBus();
      this.preloadBossRoar();
      this.preloadBossTransformationAudio();
      this.preloadFoundingBattleMusic();
      this.preloadSecondBossMusic();
      this.preloadDarknessVoices();
      this.preloadDarknessLandingImpact();
      this.preloadIntroCinematicMusic();
      this.preloadGojoUnlimitedVoidAudio();
      this.preloadSwordSlashAudio();
    } catch {
      // Audio unavailable
    }
  }

  public preloadBossRoar(): void {
    if (this.disposed) return;
    if (!this.bossRoarElement && typeof Audio !== 'undefined') {
      try {
        const el = new Audio(BOSS_ROAR_AUDIO_PATH);
        el.preload = 'auto';
        el.loop = false;
        this.bossRoarElement = el;
      } catch {
        // Ignore
      }
    }
    if (this.ctx && !this.bossRoarBuffer && !this.bossRoarFetchPromise) {
      this.bossRoarFetchPromise = fetch(BOSS_ROAR_AUDIO_PATH)
        .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error('Roar fetch failed'))))
        .then((buf) => (this.ctx ? this.ctx.decodeAudioData(buf) : Promise.reject(new Error('No ctx'))))
        .then((decoded) => {
          if (!this.disposed) {
            this.bossRoarBuffer = decoded;
          }
        })
        .catch(() => {
          this.bossRoarFetchPromise = null;
        });
    }
  }

  public preloadBossTransformationAudio(): void {
    if (this.disposed) return;
    if (!this.bossTransformElement && typeof Audio !== 'undefined') {
      try {
        const el = new Audio(BOSS_TRANSFORM_AUDIO_PATH);
        el.preload = 'auto';
        el.loop = false;
        this.bossTransformElement = el;
      } catch {
        // Ignore audio element init failure
      }
    }
    if (!this.bossTransformBuffer && !this.bossTransformFetchPromise) {
      this.bossTransformFetchPromise = (async () => {
        try {
          if (!this.bossTransformRawBytes) {
            const res = await fetch(BOSS_TRANSFORM_AUDIO_PATH);
            if (!res.ok) throw new Error('Transform audio fetch failed');
            this.bossTransformRawBytes = await res.arrayBuffer();
          }
          if (this.ctx && this.bossTransformRawBytes && !this.disposed) {
            const decoded = await this.ctx.decodeAudioData(this.bossTransformRawBytes.slice(0));
            if (!this.disposed) {
              this.bossTransformBuffer = decoded;
            }
          }
        } catch {
          // Allow retry on next preload/resume if network/decode failed
        } finally {
          this.bossTransformFetchPromise = null;
        }
      })();
    }
  }

  public preloadFoundingBattleMusic(): void {
    if (this.disposed || this.foundingMusicMissing) return;
    if (!this.foundingMusicElement && typeof Audio !== 'undefined') {
      try {
        const el = new Audio(FOUNDING_BATTLE_MUSIC_PATH);
        el.preload = 'auto';
        el.loop = true;
        this.foundingMusicElement = el;
      } catch {
        // Ignore
      }
    }
    if (!this.foundingMusicBuffer && !this.foundingMusicFetchPromise) {
      this.foundingMusicFetchPromise = (async () => {
        try {
          if (!this.foundingMusicRawBytes) {
            const res = await fetch(FOUNDING_BATTLE_MUSIC_PATH);
            if (!res.ok) {
              this.foundingMusicMissing = true;
              this.foundingMusicElement = null;
              if (this.foundingMusicWantStart && !this.foundingMusicPaused && !this.foundingMusicSource) {
                this.foundingMusicPlaying = false;
                this.startProceduralBossMusic();
              }
              return;
            }
            const contentType = res.headers.get('content-type') || '';
            if (contentType.includes('text/html')) {
              this.foundingMusicMissing = true;
              this.foundingMusicElement = null;
              if (this.foundingMusicWantStart && !this.foundingMusicPaused && !this.foundingMusicSource) {
                this.foundingMusicPlaying = false;
                this.startProceduralBossMusic();
              }
              return;
            }
            this.foundingMusicRawBytes = await res.arrayBuffer();
          }
          if (this.ctx && this.foundingMusicRawBytes && !this.disposed) {
            try {
              const decoded = await this.ctx.decodeAudioData(this.foundingMusicRawBytes.slice(0));
              if (!this.disposed) {
                this.foundingMusicBuffer = decoded;
                if (this.foundingMusicWantStart && !this.foundingMusicPaused && !this.foundingMusicSource) {
                  if (
                    this.foundingMusicElement &&
                    !this.foundingMusicElement.paused &&
                    !this.foundingMusicElement.ended
                  ) {
                    if (this.foundingMusicElement.currentTime > 0) {
                      this.foundingMusicPauseOffset = this.foundingMusicElement.currentTime;
                    }
                    try {
                      this.foundingMusicElement.pause();
                    } catch {
                      // Ignore
                    }
                  }
                  this.stopProceduralBossMusic();
                  this.foundingMusicPlaying = false;
                  this.startFoundingBattleMusic(true);
                }
              }
            } catch {
              // Keep HTMLAudioElement playback available even if Web Audio decodeAudioData fails
            }
          }
        } catch {
          this.foundingMusicMissing = true;
          this.foundingMusicElement = null;
          if (this.foundingMusicWantStart && !this.foundingMusicPaused && !this.foundingMusicSource) {
            this.foundingMusicPlaying = false;
            this.startProceduralBossMusic();
          }
        } finally {
          this.foundingMusicFetchPromise = null;
        }
      })();
    }
  }

  public isFoundingBattleMusicMissing(): boolean {
    return this.foundingMusicMissing;
  }

  public resume(): void {
    if (!this.started) {
      this.init();
    }
    this.preloadBossRoar();
    this.preloadBossTransformationAudio();
    this.preloadFoundingBattleMusic();
    this.preloadSecondBossMusic();
    this.preloadIntroCinematicMusic();
    this.preloadSwordSlashAudio();
    this.preloadGojoUnlimitedVoidAudio();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx
        .resume()
        .then(() => {
          if (!this.disposed && this.foundingMusicWantStart && !this.foundingMusicPaused && !this.foundingMusicPlaying) {
            this.startFoundingBattleMusic(true);
          }
          if (!this.disposed && this.secondBossMusicWantStart && !this.secondBossMusicPaused && !this.secondBossMusicPlaying) {
            this.startSecondBossMusic(true);
          }
          if (!this.disposed && this.astralMusicWantStart && !this.astralMusicPaused && !this.astralMusicPlaying) {
            this.startAstralTitanMusic(true);
          }
          if (!this.disposed && this.introMusicWantStart && !this.introMusicPlaying) {
            this.startIntroCinematicAudio(this.introMusicOffsetSec, true);
          }
        })
        .catch(() => {});
    }
    if (this.foundingMusicWantStart && !this.foundingMusicPaused && !this.foundingMusicPlaying) {
      this.startFoundingBattleMusic(true);
    }
    if (this.secondBossMusicWantStart && !this.secondBossMusicPaused && !this.secondBossMusicPlaying) {
      this.startSecondBossMusic(true);
    }
    if (this.astralMusicWantStart && !this.astralMusicPaused && !this.astralMusicPlaying) {
      this.startAstralTitanMusic(true);
    }
    if (this.introMusicWantStart && !this.introMusicPlaying) {
      this.startIntroCinematicAudio(this.introMusicOffsetSec, true);
    }
  }

  public isContextSuspended(): boolean {
    if (this.disposed) return false;
    return !this.ctx || this.ctx.state !== 'running';
  }

  public setVolumes(master: number, ambient: number): void {
    this.masterVolume = master;
    this.ambientVolume = ambient;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(master, this.ctx.currentTime, 0.05);
    }
    this.syncAmbientGain();
    this.syncFoundingBattleMusicMix();
    this.syncSecondBossMusicMix();
    this.syncAstralTitanMusicMix();
    this.syncIntroCinematicMix();
    if (this.gojoVoidAudioEl) {
      this.gojoVoidAudioEl.volume = Math.max(0, Math.min(1, this.masterVolume * 0.95));
    }
    if (this.gojoInfinityGain && this.ctx) {
      this.gojoInfinityGain.gain.setTargetAtTime(
        this.masterVolume <= 0.01 ? 0 : 0.95,
        this.ctx.currentTime,
        0.02,
      );
    }
    if (master <= 0.01 && this.isGojoInfinityPlaying()) {
      this.stopGojoInfinityAudio();
    }
  }

  private syncAmbientGain(): void {
    if (!this.ambientGain || !this.ctx) return;
    const duckedFounding = this.foundingMusicWantStart && this.foundingMusicPlaying && !this.foundingMusicPaused;
    const inSecondWorld = this.secondBossMusicWantStart;
    const inAstralWorld = this.astralDimensionAmbienceMuted || this.astralMusicWantStart;
    const inIntro = this.introMusicWantStart;
    const target = inSecondWorld || inAstralWorld || inIntro
      ? 0.0
      : duckedFounding
        ? this.ambientVolume * 0.14
        : this.ambientVolume;
    this.ambientGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
  }

  public updateAmbience(delta: number, waterProximity: number, isOutdoor: boolean): void {
    if (!this.ctx || !this.started || this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    // Water volume rises near the Hama River & Sahat Al-Yasmin fountain
    if (this.waterGain) {
      const targetWater = 0.04 + Math.min(1, waterProximity) * 0.42;
      this.waterGain.gain.setTargetAtTime(targetWater, now, 0.25);
    }

    if (this.windGain) {
      const targetWind = isOutdoor ? 0.28 : 0.14;
      this.windGain.gain.setTargetAtTime(targetWind, now, 0.4);
    }

    // Occasional distant songbird chirp in gardens/courtyards
    this.birdTimer -= delta;
    if (this.birdTimer <= 0) {
      this.birdTimer = 3.5 + Math.random() * 6.5;
      if (this.ambientVolume > 0.05 && this.masterVolume > 0.05) {
        this.playBirdChirp();
      }
    }
  }

  private playBirdChirp(): void {
    if (!this.ctx || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    const notes = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < notes; i++) {
      const t = now + i * 0.11;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const baseFreq = 2400 + Math.random() * 900;
      osc.frequency.setValueAtTime(baseFreq, t);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.32, t + 0.045);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.92, t + 0.085);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.018, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);

      osc.connect(gain);
      gain.connect(this.ambientGain);
      osc.start(t);
      osc.stop(t + 0.1);
    }
  }

  public playFootstep(surface: SurfaceMaterial, running: boolean): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.value = 0.9 + Math.random() * 0.22;

    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    let volume = running ? 0.24 : 0.14;
    if (surface === 'stone' || surface === 'asphalt') {
      filter.type = 'bandpass';
      filter.frequency.value = surface === 'stone' ? 1150 + Math.random() * 250 : 880 + Math.random() * 180;
      filter.Q.value = 1.4;
    } else if (surface === 'wood') {
      filter.type = 'lowpass';
      filter.frequency.value = 480 + Math.random() * 120;
      volume *= 1.15;
    } else {
      // grass/earth
      filter.type = 'bandpass';
      filter.frequency.value = 540 + Math.random() * 150;
      filter.Q.value = 0.6;
      volume *= 0.85;
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    const offset = Math.random() * 1.8;
    src.start(now, offset, 0.13);
  }

  public playJump(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.12);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playLand(surface: SurfaceMaterial): void {
    this.playFootstep(surface, true);
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.15);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playChestOpen(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    // Iron latch clink
    const clink = this.ctx.createOscillator();
    const clinkGain = this.ctx.createGain();
    clink.type = 'triangle';
    clink.frequency.setValueAtTime(1450, now);
    clink.frequency.exponentialRampToValueAtTime(620, now + 0.08);
    clinkGain.gain.setValueAtTime(0.14, now);
    clinkGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    clink.connect(clinkGain);
    clinkGain.connect(this.masterGain);
    clink.start(now);
    clink.stop(now + 0.1);

    // Wooden hinge creak
    const creak = this.ctx.createOscillator();
    const creakGain = this.ctx.createGain();
    creak.type = 'sawtooth';
    creak.frequency.setValueAtTime(160, now + 0.06);
    creak.frequency.linearRampToValueAtTime(225, now + 0.25);
    creak.frequency.linearRampToValueAtTime(140, now + 0.45);
    const creakFilter = this.ctx.createBiquadFilter();
    creakFilter.type = 'bandpass';
    creakFilter.frequency.value = 420;
    creakFilter.Q.value = 3.5;
    creakGain.gain.setValueAtTime(0.001, now + 0.06);
    creakGain.gain.linearRampToValueAtTime(0.08, now + 0.14);
    creakGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    creak.connect(creakFilter);
    creakFilter.connect(creakGain);
    creakGain.connect(this.masterGain);
    creak.start(now + 0.06);
    creak.stop(now + 0.5);
  }

  public playItemClaim(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + idx * 0.065;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.09, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  private getCombatOut(): AudioNode | null {
    return this.combatCompressor ?? this.masterGain;
  }

  private allowCombatSfx(channel: string, minIntervalMs: number): boolean {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prev = this.combatCooldowns.get(channel) ?? -Infinity;
    if (nowMs - prev < minIntervalMs) {
      return false;
    }
    this.combatCooldowns.set(channel, nowMs);
    return true;
  }

  public preloadSwordSlashAudio(): void {
    if (this.disposed || this.swordSlashMissing || this.swordSlashBuffer || this.swordSlashFetchPromise) {
      return;
    }
    this.swordSlashFetchPromise = (async () => {
      try {
        if (!this.swordSlashRawBytes) {
          const res = await fetch(SWORD_SLASH_AUDIO_PATH, { cache: 'force-cache' });
          if (!res.ok) {
            this.swordSlashMissing = true;
            return;
          }
          const ct = (res.headers.get('content-type') || '').toLowerCase();
          if (ct.includes('text/html') || ct.includes('application/json')) {
            this.swordSlashMissing = true;
            return;
          }
          const bytes = await res.arrayBuffer();
          if (bytes.byteLength < 512) {
            this.swordSlashMissing = true;
            return;
          }
          this.swordSlashRawBytes = bytes;
        }
        if (this.ctx && this.swordSlashRawBytes && !this.disposed) {
          const decoded = await this.ctx.decodeAudioData(this.swordSlashRawBytes.slice(0));
          if (!this.disposed) {
            this.swordSlashBuffer = decoded;
          }
        }
      } catch {
        // Allow retry if transient decode error occurs before AudioContext unlock
      } finally {
        this.swordSlashFetchPromise = null;
      }
    })();
  }

  /**
   * Plays the exact attached Sword Slash file (/assets/aistudio/sfxmint-impact-sword-13.mp3, 0.44s)
   * on every actual sword swing/strike, scaled by sword/skill power with voice pooling & subtle pitch variation.
   */
  public playSwordSlash(opts?: {
    powerScale?: number;
    comboStep?: number;
    isFinisher?: boolean;
    isSpecial?: boolean;
  }): void {
    if (this.disposed || this.masterVolume <= 0.01 || this.swordSlashMissing) return;
    const isFinisher = Boolean(opts?.isFinisher);
    const isSpecial = Boolean(opts?.isSpecial);
    if (!this.allowCombatSfx('sword-slash', 32)) return;

    this.preloadSwordSlashAudio();

    const powerScale = Math.max(0.55, Math.min(1.55, opts?.powerScale ?? 1.0));
    const comboStep = Math.max(1, opts?.comboStep ?? 1);
    const volGain = Math.min(
      1.05,
      Math.max(
        0.52,
        0.58 + (powerScale - 0.55) * 0.28 + (isFinisher ? 0.14 : 0) + (isSpecial ? 0.07 : 0),
      ),
    );

    const out = this.getCombatOut();
    if (this.ctx && out && this.swordSlashBuffer && this.ctx.state === 'running') {
      const now = this.ctx.currentTime;

      // Enforce polyphony cap cleanly by fading out the oldest overlapping slash voice
      if (this.activeSwordSlashVoices.size >= AudioEngine.MAX_SWORD_SLASH_VOICES) {
        let oldest: { src: AudioBufferSourceNode; gain: GainNode; startedAtMs: number } | null = null;
        for (const v of this.activeSwordSlashVoices) {
          if (!oldest || v.startedAtMs < oldest.startedAtMs) {
            oldest = v;
          }
        }
        if (oldest) {
          try {
            oldest.gain.gain.cancelScheduledValues(now);
            oldest.gain.gain.setTargetAtTime(0.0001, now, 0.012);
            oldest.src.stop(now + 0.045);
          } catch {
            // Ignore already-stopped source
          }
          this.activeSwordSlashVoices.delete(oldest);
        }
      }

      const src = this.ctx.createBufferSource();
      src.buffer = this.swordSlashBuffer;

      this.swordSlashVariantIdx = (this.swordSlashVariantIdx + 1) % 6;
      const pitchOffsets = [0.96, 1.03, 0.99, 1.06, 0.94, 1.01];
      const baseRate = pitchOffsets[this.swordSlashVariantIdx];
      const stepOffset = ((comboStep - 1) % 4) * 0.015;
      const weightBias = isFinisher ? -0.07 : isSpecial ? -0.03 : 0;
      src.playbackRate.value = Math.max(0.86, Math.min(1.12, baseRate + stepOffset + weightBias));

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(volGain, now);

      src.connect(gain);
      gain.connect(out);

      const voice = {
        src,
        gain,
        startedAtMs: typeof performance !== 'undefined' ? performance.now() : Date.now(),
      };
      this.activeSwordSlashVoices.add(voice);
      src.onended = () => {
        this.activeSwordSlashVoices.delete(voice);
      };
      src.start(now);
      return;
    }

    // Immediate HTMLAudioElement fallback if Web Audio buffer is not decoded yet
    if (!this.swordSlashMissing && typeof Audio !== 'undefined') {
      try {
        const el = new Audio(SWORD_SLASH_AUDIO_PATH);
        el.volume = Math.min(1, Math.max(0, volGain * this.masterVolume));
        el.playbackRate = isFinisher ? 0.92 : 0.97 + Math.random() * 0.08;
        el.play().catch(() => {});
      } catch {
        // Ignore
      }
    }
  }

  public playSwordSwing(comboStep = 1): void {
    const out = this.getCombatOut();
    if (!this.ctx || !out || !this.noiseBuffer || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    if (!this.allowCombatSfx('sword-swing-air', 42)) return;
    const now = this.ctx.currentTime;
    const pitchJitter = 0.93 + Math.random() * 0.14;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.value = (comboStep === 2 ? 1.38 : comboStep >= 3 ? 1.12 : 1.2) * pitchJitter;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const startFreq = (comboStep === 2 ? 620 : comboStep >= 3 ? 440 : 510) * pitchJitter;
    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.exponentialRampToValueAtTime(1750 * pitchJitter, now + 0.085);
    filter.frequency.exponentialRampToValueAtTime(380, now + 0.21);
    filter.Q.value = 1.5;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(now, Math.random() * 1.4, 0.23);
  }

  public playSwordHit(
    strength: 'normal' | 'combo' | 'special' = 'normal',
    powerScale = 1.0,
  ): void {
    const out = this.getCombatOut();
    if (!this.ctx || !out || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    if (!this.allowCombatSfx('sword-hit', 48)) return;
    const now = this.ctx.currentTime;
    const weight = Math.max(0.65, Math.min(1.5, powerScale));
    const boost = (strength === 'special' ? 1.36 : strength === 'combo' ? 1.18 : 1.0) * weight;
    this.swordHitVariantIdx = (this.swordHitVariantIdx + 1) % 4;
    const pitchJit = [0.95, 1.04, 0.98, 1.08][this.swordHitVariantIdx];

    // Flesh/armor body impact thud
    const thud = this.ctx.createOscillator();
    const thudGain = this.ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime((strength === 'special' ? 230 : 185) * pitchJit, now);
    thud.frequency.exponentialRampToValueAtTime(46, now + 0.16);
    thudGain.gain.setValueAtTime(Math.min(0.42, 0.22 * boost), now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    thud.connect(thudGain);
    thudGain.connect(out);
    thud.start(now);
    thud.stop(now + 0.19);

    // Crisp edge slice transient
    if (this.noiseBuffer) {
      const slice = this.ctx.createBufferSource();
      slice.buffer = this.noiseBuffer;
      slice.playbackRate.value = (strength === 'special' ? 1.55 : 1.32) * pitchJit;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1750 * pitchJit, now);
      bp.frequency.exponentialRampToValueAtTime(640, now + 0.09);
      bp.Q.value = 1.3;
      const sg = this.ctx.createGain();
      sg.gain.setValueAtTime(0.001, now);
      sg.gain.linearRampToValueAtTime(Math.min(0.28, 0.14 * boost), now + 0.01);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      slice.connect(bp);
      bp.connect(sg);
      sg.connect(out);
      slice.start(now, Math.random() * 1.2, 0.12);
    }

    // Blade ring accent
    const ring = this.ctx.createOscillator();
    const ringGain = this.ctx.createGain();
    ring.type = 'sine';
    ring.frequency.setValueAtTime((strength === 'special' ? 1480 : 1180) * pitchJit, now);
    ring.frequency.exponentialRampToValueAtTime(840 * pitchJit, now + 0.19);
    ringGain.gain.setValueAtTime(Math.min(0.14, 0.065 * boost), now);
    ringGain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    ring.connect(ringGain);
    ringGain.connect(out);
    ring.start(now);
    ring.stop(now + 0.22);
  }

  public playSwordClash(intensity = 1.0): void {
    const out = this.getCombatOut();
    if (!this.ctx || !out || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    if (!this.allowCombatSfx('sword-clash', 55)) return;
    const now = this.ctx.currentTime;
    const scale = Math.max(0.6, Math.min(1.45, intensity));
    this.swordClashVariantIdx = (this.swordClashVariantIdx + 1) % 4;
    const jit = [0.94, 1.03, 0.98, 1.09][this.swordClashVariantIdx];

    // Inharmonic steel-on-steel partials
    const partials = [960, 1640, 2610, 3920];
    partials.forEach((freq, idx) => {
      if (!this.ctx || !out) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq * jit, now);
      osc.frequency.exponentialRampToValueAtTime(freq * jit * 0.91, now + 0.26);
      const amp = (idx === 0 ? 0.13 : idx === 1 ? 0.11 : 0.065) * scale;
      g.gain.setValueAtTime(Math.min(0.24, amp), now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + (0.28 - idx * 0.04));
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.3);
    });

    // Metallic spark burst
    if (this.noiseBuffer) {
      const spark = this.ctx.createBufferSource();
      spark.buffer = this.noiseBuffer;
      spark.playbackRate.value = 1.85 * jit;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2800, now);
      const sg = this.ctx.createGain();
      sg.gain.setValueAtTime(Math.min(0.28, 0.18 * scale), now);
      sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      spark.connect(hp);
      hp.connect(sg);
      sg.connect(out);
      spark.start(now, Math.random() * 1.1, 0.1);
    }
  }

  public playBlockImpact(isParry = false, intensity = 1.0): void {
    const out = this.getCombatOut();
    if (!this.ctx || !out || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    if (!this.allowCombatSfx('block-impact', 60)) return;
    const now = this.ctx.currentTime;
    const scale = Math.max(0.65, Math.min(1.4, intensity));

    if (isParry) {
      this.playSwordClash(scale * 1.12);
    }

    // Heavy shield/guard absorption thud
    const thud = this.ctx.createOscillator();
    const tg = this.ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(isParry ? 280 : 175, now);
    thud.frequency.exponentialRampToValueAtTime(58, now + 0.17);
    tg.gain.setValueAtTime(Math.min(0.32, (isParry ? 0.22 : 0.26) * scale), now);
    tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    thud.connect(tg);
    tg.connect(out);
    thud.start(now);
    thud.stop(now + 0.2);

    // Metallic shield/guard plate clank
    const plate = this.ctx.createOscillator();
    const pg = this.ctx.createGain();
    plate.type = 'square';
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.setValueAtTime(isParry ? 1520 : 880, now);
    lp.Q.value = 2.4;
    plate.frequency.setValueAtTime(isParry ? 1140 : 620, now);
    plate.frequency.exponentialRampToValueAtTime(isParry ? 1480 : 390, now + 0.14);
    pg.gain.setValueAtTime(Math.min(0.18, 0.12 * scale), now);
    pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    plate.connect(lp);
    lp.connect(pg);
    pg.connect(out);
    plate.start(now);
    plate.stop(now + 0.19);
  }

  public playSkillCharge(intensity = 1.0): void {
    const out = this.getCombatOut();
    if (!this.ctx || !out || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    if (!this.allowCombatSfx('skill-charge', 120)) return;
    const now = this.ctx.currentTime;
    const scale = Math.max(0.7, Math.min(1.4, intensity));

    const sweep = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sweep.type = 'sawtooth';
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(340, now);
    bp.frequency.exponentialRampToValueAtTime(2100, now + 0.34);
    bp.Q.value = 1.8;
    sweep.frequency.setValueAtTime(195, now);
    sweep.frequency.exponentialRampToValueAtTime(720, now + 0.34);
    sg.gain.setValueAtTime(0.001, now);
    sg.gain.linearRampToValueAtTime(Math.min(0.18, 0.11 * scale), now + 0.06);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
    sweep.connect(bp);
    bp.connect(sg);
    sg.connect(out);
    sweep.start(now);
    sweep.stop(now + 0.4);

    if (this.noiseBuffer) {
      const aura = this.ctx.createBufferSource();
      aura.buffer = this.noiseBuffer;
      aura.playbackRate.value = 1.15;
      const af = this.ctx.createBiquadFilter();
      af.type = 'bandpass';
      af.frequency.setValueAtTime(420, now);
      af.frequency.exponentialRampToValueAtTime(1850, now + 0.34);
      af.Q.value = 2.0;
      const ag = this.ctx.createGain();
      ag.gain.setValueAtTime(0.001, now);
      ag.gain.linearRampToValueAtTime(Math.min(0.18, 0.12 * scale), now + 0.08);
      ag.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
      aura.connect(af);
      af.connect(ag);
      ag.connect(out);
      aura.start(now, Math.random() * 0.9, 0.38);
    }
  }

  public playExplosionImpact(scale = 1.0): void {
    const out = this.getCombatOut();
    if (!this.ctx || !out || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    if (!this.allowCombatSfx('explosion-impact', 85)) return;
    const now = this.ctx.currentTime;
    const s = Math.max(0.6, Math.min(1.5, scale));
    const dur = 0.42 + s * 0.24;

    // Deep sub-bass boom
    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(118 + s * 12, now);
    sub.frequency.exponentialRampToValueAtTime(26, now + dur * 0.72);
    subG.gain.setValueAtTime(Math.min(0.46, 0.3 * s), now);
    subG.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.76);
    sub.connect(subG);
    subG.connect(out);
    sub.start(now);
    sub.stop(now + dur * 0.78);

    // Shockwave rumble & debris crackle
    if (this.noiseBuffer) {
      const blast = this.ctx.createBufferSource();
      blast.buffer = this.noiseBuffer;
      blast.playbackRate.value = 0.75;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1900, now);
      lp.frequency.exponentialRampToValueAtTime(95, now + dur);
      const bg = this.ctx.createGain();
      bg.gain.setValueAtTime(0.001, now);
      bg.gain.linearRampToValueAtTime(Math.min(0.42, 0.28 * s), now + 0.02);
      bg.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      blast.connect(lp);
      lp.connect(bg);
      bg.connect(out);
      blast.start(now, Math.random() * 0.7, dur + 0.04);

      const crack = this.ctx.createBufferSource();
      crack.buffer = this.noiseBuffer;
      crack.playbackRate.value = 1.65;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2400, now);
      bp.frequency.exponentialRampToValueAtTime(520, now + 0.22);
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(Math.min(0.24, 0.15 * s), now);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      crack.connect(bp);
      bp.connect(cg);
      cg.connect(out);
      crack.start(now, Math.random() * 1.1, 0.26);
    }
  }

  public playComboFinisher(powerScale = 1.0): void {
    const out = this.getCombatOut();
    if (!this.ctx || !out || !this.noiseBuffer || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    if (!this.allowCombatSfx('combo-finisher', 70)) return;
    const now = this.ctx.currentTime;
    const scale = Math.max(0.75, Math.min(1.45, powerScale));

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.value = 1.38;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(680, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.11);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.28);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(Math.min(0.28, 0.21 * scale), now + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(now, Math.random() * 1.2, 0.32);

    // Sub-cleave execution weight
    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(150, now);
    sub.frequency.exponentialRampToValueAtTime(38, now + 0.24);
    subG.gain.setValueAtTime(Math.min(0.32, 0.22 * scale), now);
    subG.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    sub.connect(subG);
    subG.connect(out);
    sub.start(now);
    sub.stop(now + 0.27);
  }

  public playSpecialAbility(
    kind:
      | 'jump-combo'
      | 'lunge'
      | 'crescent-wave'
      | 'whirlwind'
      | 'guardian-execution'
      | 'brooks-fire-combo'
      | 'seismic-lava-smash'
      | 'crimson-blood-slash'
      | 'abyssal-void-cleave'
      | 'darkness-king-combo'
      | 'odo-sovereign-slash'
      | 'void-destroyer-cataclysm'
      | 'katana-iaido-slash'
      | 'shadow-phantom-strike'
      | 'darkness-abyss-rend'
      | 'infinity-ten-slash'
      | 'iron-chain-tempest'
      | 'dimension-cutter-rift'
      | 'ragna-heaven-inversion'
      | 'sasuke-amaterasu-chidori'
      | 'toji-inverted-spear'
      | 'muzan-crimson-twin-storm'
      | 'elemental-lightning-thunder'
      | 'totsuka-sealing-slash'
      | 'gojo-limitless-slash'
      | 'citadel-sss-sovereign-slash',
  ): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    if (kind === 'guardian-execution') {
      this.playGuardianExecutionPrep();
      return;
    }
    if (kind === 'elemental-lightning-thunder') {
      this.playElementalThunderCombo(1);
      return;
    }
    if (
      kind === 'dimension-cutter-rift' ||
      kind === 'infinity-ten-slash' ||
      kind === 'gojo-limitless-slash'
    ) {
      this.playComboFinisher();
      const nowSpatial = this.ctx.currentTime;
      const freqs =
        kind === 'dimension-cutter-rift'
          ? [180, 360, 720, 1180, 1680]
          : [260, 440, 660, 880, 1100];
      freqs.forEach((freq, idx) => {
        if (!this.ctx || !this.masterGain) return;
        const t = nowSpatial + idx * 0.045;
        const osc = this.ctx.createOscillator();
        const f = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sawtooth' : 'sine';
        f.type = 'bandpass';
        f.frequency.setValueAtTime(2400, t);
        f.frequency.exponentialRampToValueAtTime(420, t + 0.36);
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.55, t + 0.36);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.12, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
        osc.connect(f);
        f.connect(g);
        g.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.42);
      });
      return;
    }
    if (kind === 'iron-chain-tempest') {
      this.playComboFinisher();
      const nowChain = this.ctx.currentTime;
      [120, 480, 165, 620].forEach((freq, idx) => {
        if (!this.ctx || !this.masterGain) return;
        const t = nowChain + idx * 0.075;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = idx % 2 === 0 ? 'triangle' : 'square';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.45, t + 0.24);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(idx % 2 === 0 ? 0.18 : 0.08, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.28);
      });
      return;
    }
    if (kind === 'void-destroyer-cataclysm') {
      this.playComboFinisher();
      const nowVoid = this.ctx.currentTime;
      [68, 102, 204, 580, 920].forEach((freq, idx) => {
        if (!this.ctx || !this.masterGain) return;
        const t = nowVoid + idx * 0.032;
        const osc = this.ctx.createOscillator();
        const f = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = idx >= 3 ? 'square' : 'sawtooth';
        f.type = idx >= 3 ? 'bandpass' : 'lowpass';
        f.frequency.setValueAtTime(idx >= 3 ? 2800 : 1400, t);
        f.frequency.exponentialRampToValueAtTime(idx >= 3 ? 520 : 180, t + 0.52);
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * (idx >= 3 ? 0.35 : 0.62), t + 0.52);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(idx >= 3 ? 0.09 : 0.16, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.56);
        osc.connect(f);
        f.connect(g);
        g.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.58);
      });
      return;
    }
    if (kind === 'odo-sovereign-slash' || kind === 'citadel-sss-sovereign-slash') {
      this.playComboFinisher();
      const nowOdo = this.ctx.currentTime;
      [146, 220, 330, 440].forEach((freq, idx) => {
        if (!this.ctx || !this.masterGain) return;
        const t = nowOdo + idx * 0.04;
        const osc = this.ctx.createOscillator();
        const f = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
        f.type = 'lowpass';
        f.frequency.setValueAtTime(2200, t);
        f.frequency.exponentialRampToValueAtTime(340, t + 0.46);
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.72, t + 0.46);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.15, t + 0.025);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        osc.connect(f);
        f.connect(g);
        g.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.52);
      });
      return;
    }
    if (
      kind === 'toji-inverted-spear' ||
      kind === 'muzan-crimson-twin-storm' ||
      kind === 'totsuka-sealing-slash'
    ) {
      this.playComboFinisher();
      const nowToji = this.ctx.currentTime;
      const freqs =
        kind === 'muzan-crimson-twin-storm'
          ? [135, 290, 560, 880, 1240]
          : [110, 310, 620, 980];
      freqs.forEach((freq, idx) => {
        if (!this.ctx || !this.masterGain) return;
        const t = nowToji + idx * 0.04;
        const osc = this.ctx.createOscillator();
        const f = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
        f.type = 'bandpass';
        f.frequency.setValueAtTime(2200, t);
        f.frequency.exponentialRampToValueAtTime(340, t + 0.34);
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.5, t + 0.34);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(idx === 0 ? 0.16 : 0.11, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
        osc.connect(f);
        f.connect(g);
        g.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.4);
      });
      return;
    }
    if (kind === 'darkness-king-combo' || kind === 'darkness-abyss-rend') {
      this.playComboFinisher();
      const nowDark = this.ctx.currentTime;
      [92, 138, 220].forEach((freq, idx) => {
        if (!this.ctx || !this.masterGain) return;
        const t = nowDark + idx * 0.055;
        const osc = this.ctx.createOscillator();
        const f = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = idx === 0 ? 'sawtooth' : 'triangle';
        f.type = 'lowpass';
        f.frequency.setValueAtTime(1400, t);
        f.frequency.exponentialRampToValueAtTime(220, t + 0.42);
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.58, t + 0.42);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.18, t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.46);
        osc.connect(f);
        f.connect(g);
        g.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.48);
      });
      return;
    }
    if (
      kind === 'brooks-fire-combo' ||
      kind === 'seismic-lava-smash' ||
      kind === 'crimson-blood-slash' ||
      kind === 'abyssal-void-cleave' ||
      kind === 'katana-iaido-slash' ||
      kind === 'shadow-phantom-strike'
    ) {
      const nowFire = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = kind === 'abyssal-void-cleave' || kind === 'shadow-phantom-strike' ? 'triangle' : 'sawtooth';
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(kind === 'seismic-lava-smash' ? 240 : 320, nowFire);
      f.frequency.exponentialRampToValueAtTime(1150, nowFire + 0.28);
      osc.frequency.setValueAtTime(kind === 'abyssal-void-cleave' ? 110 : 155, nowFire);
      osc.frequency.exponentialRampToValueAtTime(240, nowFire + 0.28);
      g.gain.setValueAtTime(0.001, nowFire);
      g.gain.linearRampToValueAtTime(0.15, nowFire + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, nowFire + 0.34);
      osc.connect(f);
      f.connect(g);
      g.connect(this.masterGain);
      osc.start(nowFire);
      osc.stop(nowFire + 0.36);
      return;
    }
    const now = this.ctx.currentTime;

    if (kind === 'jump-combo') {
      this.playComboFinisher();
      [330, 495, 660].forEach((freq, idx) => {
        if (!this.ctx || !this.masterGain) return;
        const t = now + idx * 0.09;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.35, t + 0.16);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.11, t + 0.025);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.26);
      });
    } else if (kind === 'lunge') {
      this.playSwordSwing(2);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(840, now + 0.14);
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.23);
    } else if (kind === 'crescent-wave') {
      this.playComboFinisher();
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(1240, now + 0.25);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.44);
    } else {
      // Whirlwind
      this.playComboFinisher();
      [220, 330, 440].forEach((freq, idx) => {
        if (!this.ctx || !this.masterGain) return;
        const t = now + idx * 0.08;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        const f = this.ctx.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = 950;
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.6, t + 0.2);
        g.gain.setValueAtTime(0.08, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        osc.connect(f);
        f.connect(g);
        g.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.3);
      });
    }
  }

  public playWaterComboSwing(step = 1): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const isFinisher = step >= 4;

    // Fluid surging hydro rush
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.value = isFinisher ? 0.92 : 1.15 + step * 0.08;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 2.4;
    filter.frequency.setValueAtTime(isFinisher ? 420 : 560, now);
    filter.frequency.exponentialRampToValueAtTime(isFinisher ? 2200 : 1650, now + 0.09);
    filter.frequency.exponentialRampToValueAtTime(260, now + (isFinisher ? 0.36 : 0.24));
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(isFinisher ? 0.34 : 0.24, now + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isFinisher ? 0.38 : 0.26));
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 1.1, 0.4);

    // Bubbling aquatic chime harmonic
    const drop = this.ctx.createOscillator();
    const dropG = this.ctx.createGain();
    drop.type = 'sine';
    const baseFreq = 460 + step * 85;
    drop.frequency.setValueAtTime(baseFreq, now);
    drop.frequency.exponentialRampToValueAtTime(baseFreq * 1.45, now + 0.12);
    dropG.gain.setValueAtTime(0.001, now);
    dropG.gain.linearRampToValueAtTime(isFinisher ? 0.14 : 0.09, now + 0.02);
    dropG.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    drop.connect(dropG);
    dropG.connect(this.masterGain);
    drop.start(now);
    drop.stop(now + 0.24);
  }

  public playWaterBurst(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.value = 0.78;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2100, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + 0.65);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.36, now + 0.04);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterGain);
    src.start(now, 0.05, 0.7);

    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(145, now);
    sub.frequency.exponentialRampToValueAtTime(48, now + 0.36);
    subG.gain.setValueAtTime(0.24, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    sub.connect(subG);
    subG.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.4);
  }

  public playElementalThunderCombo(strikeNum = 1): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const pitchBoost = 1 + (strikeNum - 1) * 0.12;

    // Electric plasma snap
    const snap = this.ctx.createOscillator();
    const snapG = this.ctx.createGain();
    snap.type = 'sawtooth';
    snap.frequency.setValueAtTime(2200 * pitchBoost, now);
    snap.frequency.exponentialRampToValueAtTime(175, now + 0.18);
    snapG.gain.setValueAtTime(0.22, now);
    snapG.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    snap.connect(snapG);
    snapG.connect(this.masterGain);
    snap.start(now);
    snap.stop(now + 0.24);

    // Thunderclap boom
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.value = 0.72;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1950, now);
    filter.frequency.exponentialRampToValueAtTime(135, now + 0.72);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.4, now + 0.02);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterGain);
    src.start(now, 0.08, 0.8);

    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(118, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.42);
    subG.gain.setValueAtTime(0.32, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    sub.connect(subG);
    subG.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.46);
  }

  public playAirVortex(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.value = 1.35;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 3.2;
    filter.frequency.setValueAtTime(340, now);
    filter.frequency.exponentialRampToValueAtTime(1950, now + 0.26);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.56);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, 0.15, 0.62);
  }

  public playEarthQuakeSlam(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(112, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.55);
    subG.gain.setValueAtTime(0.42, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    sub.connect(subG);
    subG.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.6);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.value = 0.52;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(860, now);
    filter.frequency.exponentialRampToValueAtTime(110, now + 0.55);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.35, now + 0.03);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterGain);
    src.start(now, 0.12, 0.62);
  }

  public playWarHorn(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    for (const freq of [110, 164.8]) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq * 0.92, now);
      osc.frequency.linearRampToValueAtTime(freq, now + 0.25);
      osc.frequency.linearRampToValueAtTime(freq * 0.95, now + 1.35);
      filter.type = 'lowpass';
      filter.frequency.value = 480;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.18);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 1.5);
    }
  }

  public playDistantWarArmyAmbience(): void {
    if (!this.ctx || !this.ambientGain || this.ctx.state !== 'running') return;
    if (this.ambientVolume <= 0.03) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(68, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.75);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 210;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.045, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
    osc.connect(f);
    f.connect(g);
    g.connect(this.ambientGain);
    osc.start(now);
    osc.stop(now + 0.85);
  }

  public playCommanderWarCry(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    [220, 330, 440].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + idx * 0.05;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.18, t + 0.3);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public playWarRebuild(): void {
    this.playItemClaim();
  }

  public playDodge(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.value = 1.05;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(680, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + 0.22);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now, Math.random() * 1.4, 0.26);
  }

  public playHeal(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    [587.33, 739.99, 880].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + idx * 0.07;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.08, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.34);
    });
  }

  public playEatFood(): void {
    this.playHeal();
  }

  public playDoorOpen(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(195, now);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.16);
    g.gain.setValueAtTime(0.07, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playUpgradeSuccess(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    // Anvil strike + upward chime
    [1320, 1760].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + idx * 0.09;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playPenaltyWarning(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    [293.66, 220].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + idx * 0.11;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 650;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(f);
      f.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playNpcGreet(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(554, now + 0.12);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playSoftBump(strength = 0.6): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const vol = Math.min(0.14, Math.max(0.04, 0.06 + strength * 0.06));
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.085);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playHurt(severity = 0.25): void {
    const out = this.getCombatOut();
    if (!this.ctx || !out || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    if (!this.allowCombatSfx('player-hurt', 75)) return;
    const now = this.ctx.currentTime;
    const s = Math.max(0.45, Math.min(1.45, 0.55 + severity * 2.4));

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(680, now);
    lp.frequency.exponentialRampToValueAtTime(160, now + 0.19);
    osc.frequency.setValueAtTime(135 + Math.random() * 20, now);
    osc.frequency.exponentialRampToValueAtTime(46, now + 0.19);
    g.gain.setValueAtTime(Math.min(0.28, 0.16 * s), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    osc.connect(lp);
    lp.connect(g);
    g.connect(out);
    osc.start(now);
    osc.stop(now + 0.22);

    if (this.noiseBuffer) {
      const thump = this.ctx.createBufferSource();
      thump.buffer = this.noiseBuffer;
      thump.playbackRate.value = 0.95;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(520, now);
      bp.Q.value = 1.1;
      const tg = this.ctx.createGain();
      tg.gain.setValueAtTime(Math.min(0.24, 0.14 * s), now);
      tg.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      thump.connect(bp);
      bp.connect(tg);
      tg.connect(out);
      thump.start(now, Math.random() * 1.1, 0.16);
    }
  }

  public playCoin(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    [1046.5, 1318.5].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + idx * 0.055;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  /**
   * Plays the exact uploaded Boss Roar MP3 (/assets/aistudio/eren-titan-roar_a6a37c1e.mp3)
   * strictly ONCE per entrance sequenceId, with zero overlapping or repeating.
   */
  public playBossRoarOnce(sequenceId: string): boolean {
    if (this.disposed || this.bossRoarPlaying || this.bossRoarSequenceId === sequenceId) {
      return false;
    }
    this.resume();
    this.bossRoarSequenceId = sequenceId;
    this.bossRoarPlaying = true;
    this.pushBossMusicDuck();

    if (this.ctx && this.masterGain && this.bossRoarBuffer) {
      try {
        const src = this.ctx.createBufferSource();
        src.buffer = this.bossRoarBuffer;
        const roarGain = this.ctx.createGain();
        roarGain.gain.value = 0.96;
        src.connect(roarGain);
        roarGain.connect(this.masterGain);
        src.onended = () => {
          if (this.bossRoarPlaying) {
            this.bossRoarPlaying = false;
            this.popBossMusicDuck();
          }
          this.bossRoarActiveSource = null;
        };
        this.bossRoarActiveSource = src;
        src.start(0);
        return true;
      } catch {
        this.bossRoarActiveSource = null;
      }
    }

    if (this.bossRoarElement) {
      try {
        this.bossRoarElement.pause();
        this.bossRoarElement.currentTime = 0;
        this.bossRoarElement.volume = Math.min(1, Math.max(0, this.masterVolume));
        this.bossRoarElement.onended = () => {
          if (this.bossRoarPlaying) {
            this.bossRoarPlaying = false;
            this.popBossMusicDuck();
          }
        };
        this.bossRoarElement.play().catch(() => {
          if (this.bossRoarPlaying) {
            this.bossRoarPlaying = false;
            this.popBossMusicDuck();
          }
        });
        return true;
      } catch {
        // Ignore
      }
    }

    this.bossRoarPlaying = false;
    this.popBossMusicDuck();
    return false;
  }

  public stopBossRoar(): void {
    if (this.bossRoarActiveSource) {
      try {
        this.bossRoarActiveSource.stop();
      } catch {
        // Ignore
      }
      this.bossRoarActiveSource = null;
    }
    if (this.bossRoarElement) {
      try {
        this.bossRoarElement.pause();
        this.bossRoarElement.currentTime = 0;
      } catch {
        // Ignore
      }
    }
    if (this.bossRoarPlaying) {
      this.bossRoarPlaying = false;
      this.popBossMusicDuck();
    }
  }

  public resetBossRoarSequence(): void {
    this.stopBossRoar();
    this.bossRoarSequenceId = null;
  }

  public isBossRoarPlaying(): boolean {
    return this.bossRoarPlaying;
  }

  public playGuardianComboActivate(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    [440, 659.25, 987.77, 1318.5].forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + i * 0.045;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.12, t + 0.14);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.25);
    });
  }

  public playGuardianDash(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.value = 1.6;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(380, now);
    filter.frequency.exponentialRampToValueAtTime(2400, now + 0.14);
    filter.Q.value = 1.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.26, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now, Math.random() * 1.1, 0.28);
  }

  public playGuardianSlash(step: number): void {
    this.playSwordSwing(step >= 3 ? 2 : 1);
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    const base = 520 + step * 140;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.45, now + 0.11);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playGuardianFinisherBurst(): void {
    this.playComboFinisher();
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(160, now);
    sub.frequency.exponentialRampToValueAtTime(38, now + 0.36);
    subGain.gain.setValueAtTime(0.32, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    sub.connect(subGain);
    subGain.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.42);

    const chime = this.ctx.createOscillator();
    const chimeGain = this.ctx.createGain();
    chime.type = 'triangle';
    chime.frequency.setValueAtTime(980, now);
    chime.frequency.exponentialRampToValueAtTime(1640, now + 0.2);
    chimeGain.gain.setValueAtTime(0.14, now);
    chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    chime.connect(chimeGain);
    chimeGain.connect(this.masterGain);
    chime.start(now);
    chime.stop(now + 0.36);
  }

  public playBossSlam(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.35);
    g.gain.setValueAtTime(0.34, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  public playBossParry(): void {
    const out = this.getCombatOut();
    if (!this.ctx || !out || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    if (!this.allowCombatSfx('boss-parry', 55)) return;
    this.playSwordClash(0.95);
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    const jit = 0.95 + Math.random() * 0.1;
    osc.frequency.setValueAtTime(1850 * jit, now);
    osc.frequency.exponentialRampToValueAtTime(920 * jit, now + 0.22);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    g.connect(out);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playVictoryFanfare(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + idx * 0.11;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.13, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  public playGuardianExecutionPrep(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.22);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.12, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playBrooksFireIgnite(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.playbackRate.value = 1.25;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.exponentialRampToValueAtTime(1950, now + 0.18);
      filter.frequency.exponentialRampToValueAtTime(620, now + 0.42);
      filter.Q.value = 0.9;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.32, now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      src.start(now, Math.random() * 1.1, 0.46);
    }

    [310, 465, 690].forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + i * 0.045;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.4, t + 0.16);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playBrooksFireImpact(): void {
    this.playComboFinisher();
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(145, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.42);
    subGain.gain.setValueAtTime(0.36, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    sub.connect(subGain);
    subGain.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.48);

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.playbackRate.value = 0.88;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2100, now);
      filter.frequency.exponentialRampToValueAtTime(240, now + 0.48);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.36, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      src.start(now, Math.random() * 1.1, 0.52);
    }
  }

  public playGuardianExecutionDash(): void {
    this.playGuardianDash();
  }

  public playGuardianExecutionThrust(): void {
    this.playSwordHit('special');
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    // Piercing high-energy blade lance
    const lance = this.ctx.createOscillator();
    const lGain = this.ctx.createGain();
    lance.type = 'sawtooth';
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(520, now + 0.28);
    filter.Q.value = 1.4;
    lance.frequency.setValueAtTime(860, now);
    lance.frequency.exponentialRampToValueAtTime(190, now + 0.28);
    lGain.gain.setValueAtTime(0.18, now);
    lGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    lance.connect(filter);
    filter.connect(lGain);
    lGain.connect(this.masterGain);
    lance.start(now);
    lance.stop(now + 0.34);

    // Deep kinetic punch
    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(145, now);
    sub.frequency.exponentialRampToValueAtTime(36, now + 0.34);
    subG.gain.setValueAtTime(0.32, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    sub.connect(subG);
    subG.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.38);
  }

  public playGuardianThunderCharge(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    // Rising electric hum
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(420, now);
    f.frequency.exponentialRampToValueAtTime(2200, now + 0.4);
    f.Q.value = 2.0;
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.4);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    osc.connect(f);
    f.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.46);

    // Rapid electric crackle ticks
    [0.06, 0.16, 0.27, 0.36].forEach((delay, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + delay;
      const tick = this.ctx.createOscillator();
      const tg = this.ctx.createGain();
      tick.type = 'square';
      tick.frequency.setValueAtTime(1550 + idx * 240, t);
      tg.gain.setValueAtTime(0.05, t);
      tg.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
      tick.connect(tg);
      tg.connect(this.masterGain);
      tick.start(t);
      tick.stop(t + 0.05);
    });
  }

  public playGuardianThunderStrike(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    // Sharp electric snap
    const snap = this.ctx.createOscillator();
    const snapG = this.ctx.createGain();
    snap.type = 'sawtooth';
    snap.frequency.setValueAtTime(2400, now);
    snap.frequency.exponentialRampToValueAtTime(160, now + 0.18);
    snapG.gain.setValueAtTime(0.24, now);
    snapG.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    snap.connect(snapG);
    snapG.connect(this.masterGain);
    snap.start(now);
    snap.stop(now + 0.24);

    // Rolling thunderclap noise burst
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.value = 0.72;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1850, now);
    filter.frequency.exponentialRampToValueAtTime(140, now + 0.85);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.45, now + 0.025);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterGain);
    src.start(now, 0.1, 0.95);

    // Deep sub-bass impact
    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(125, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.45);
    subG.gain.setValueAtTime(0.36, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    sub.connect(subG);
    subG.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.5);
  }

  public playBossDefeatOverload(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(900, now);
    f.frequency.exponentialRampToValueAtTime(160, now + 0.55);
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.55);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc.connect(f);
    f.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.62);
  }

  public playBossDefeatCollapse(): void {
    this.playBossSlam();
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const chime = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(740, now);
    chime.frequency.exponentialRampToValueAtTime(370, now + 0.65);
    g.gain.setValueAtTime(0.13, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
    chime.connect(g);
    g.connect(this.masterGain);
    chime.start(now);
    chime.stop(now + 0.7);
  }

  public playShadowRemnantAppear(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(62, now + 0.45);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    sub.connect(g);
    g.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.52);
  }

  public playShadowSummonCalm(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    const swell = this.ctx.createOscillator();
    const swellG = this.ctx.createGain();
    swell.type = 'sine';
    swell.frequency.setValueAtTime(110, now);
    swell.frequency.exponentialRampToValueAtTime(165, now + 0.28);
    swellG.gain.setValueAtTime(0.001, now);
    swellG.gain.linearRampToValueAtTime(0.08, now + 0.06);
    swellG.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    swell.connect(swellG);
    swellG.connect(this.masterGain);
    swell.start(now);
    swell.stop(now + 0.46);

    [329.63, 440].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + idx * 0.06;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.055, t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.5);
    });
  }

  public playShadowExtractSuccess(isBoss = false): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    // Deep commanding shadow rise sub + dark harmonic chord
    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(75, now);
    sub.frequency.exponentialRampToValueAtTime(148, now + 0.35);
    subG.gain.setValueAtTime(0.001, now);
    subG.gain.linearRampToValueAtTime(isBoss ? 0.3 : 0.22, now + 0.06);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    sub.connect(subG);
    subG.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.75);

    const chord = isBoss ? [220, 329.63, 440, 659.25] : [220, 293.66, 440];
    chord.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + idx * 0.07;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.12, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  public playShadowExtractFail(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    [240, 165].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + idx * 0.09;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 520;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.7, t + 0.22);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      osc.connect(f);
      f.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  }

  public playShadowAttack(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    if (!this.allowCombatSfx('shadow-attack', 85)) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.14);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playTitanFootstep(isFounding: boolean): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    const sub = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(isFounding ? 68 : 96, now);
    sub.frequency.exponentialRampToValueAtTime(isFounding ? 24 : 34, now + (isFounding ? 0.34 : 0.2));
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(isFounding ? 0.28 : 0.18, now + 0.018);
    g.gain.exponentialRampToValueAtTime(0.001, now + (isFounding ? 0.38 : 0.22));
    sub.connect(g);
    g.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.4);

    if (isFounding && this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.playbackRate.value = 0.52;
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(340, now);
      f.frequency.exponentialRampToValueAtTime(80, now + 0.28);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.14, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      src.connect(f);
      f.connect(ng);
      ng.connect(this.masterGain);
      src.start(now, Math.random() * 0.5, 0.32);
    }
  }

  public playAttackingTitanAttack(kind: 'light' | 'heavy' | 'charge' | 'combo'): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    // Muscular air-tear whoosh
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.playbackRate.value = kind === 'heavy' ? 0.85 : 1.25;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(kind === 'heavy' ? 320 : 540, now);
      f.frequency.exponentialRampToValueAtTime(140, now + (kind === 'heavy' ? 0.32 : 0.18));
      f.Q.value = 1.1;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(kind === 'heavy' ? 0.28 : 0.18, now + 0.025);
      ng.gain.exponentialRampToValueAtTime(0.001, now + (kind === 'heavy' ? 0.34 : 0.2));
      src.connect(f);
      f.connect(ng);
      ng.connect(this.masterGain);
      src.start(now, Math.random() * 0.8, 0.35);
    }

    // Feral low punch impact
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = kind === 'heavy' || kind === 'charge' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(kind === 'heavy' ? 128 : 155, now);
    osc.frequency.exponentialRampToValueAtTime(kind === 'heavy' ? 30 : 48, now + (kind === 'heavy' ? 0.36 : 0.18));
    g.gain.setValueAtTime(kind === 'heavy' ? 0.36 : 0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (kind === 'heavy' ? 0.38 : 0.2));
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  public playTitanTransformBuildup(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    // Rising subharmonic rumble + golden lightning crackles
    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'sawtooth';
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(160, now);
    lp.frequency.exponentialRampToValueAtTime(1250, now + 1.2);
    sub.frequency.setValueAtTime(52, now);
    sub.frequency.exponentialRampToValueAtTime(140, now + 1.2);
    subG.gain.setValueAtTime(0.001, now);
    subG.gain.linearRampToValueAtTime(0.24, now + 0.35);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 1.28);
    sub.connect(lp);
    lp.connect(subG);
    subG.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 1.3);

    [0.12, 0.38, 0.68, 0.96].forEach((offset, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + offset;
      const spark = this.ctx.createOscillator();
      const sg = this.ctx.createGain();
      spark.type = 'square';
      spark.frequency.setValueAtTime(1200 + i * 320, t);
      spark.frequency.exponentialRampToValueAtTime(280, t + 0.14);
      sg.gain.setValueAtTime(0.08, t);
      sg.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      spark.connect(sg);
      sg.connect(this.masterGain);
      spark.start(t);
      spark.stop(t + 0.17);
    });
  }

  public playTitanTransformBurst(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    // Keep swap impact crisp and balanced so the developer's 50% transformation MP3 remains clearly audible
    const accentScale = this.bossTransformPlaying ? 0.55 : 1.0;

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.playbackRate.value = 0.65;
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(1900, now);
      f.frequency.exponentialRampToValueAtTime(120, now + 0.75);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.28 * accentScale, now + 0.03);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
      src.connect(f);
      f.connect(ng);
      ng.connect(this.masterGain);
      src.start(now, 0.05, 0.85);
    }

    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(102, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + 0.68);
    subG.gain.setValueAtTime(0.32 * accentScale, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    sub.connect(subG);
    subG.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.75);

    if (!this.bossTransformPlaying) {
      this.playFoundingTitanRoar();
    }
  }

  public playFoundingTitanRoar(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    const bass = this.ctx.createOscillator();
    const bassF = this.ctx.createBiquadFilter();
    const bassG = this.ctx.createGain();
    bass.type = 'sawtooth';
    bassF.type = 'lowpass';
    bassF.frequency.setValueAtTime(340, now);
    bassF.frequency.linearRampToValueAtTime(520, now + 0.45);
    bassF.frequency.exponentialRampToValueAtTime(160, now + 1.65);
    bass.frequency.setValueAtTime(64, now);
    bass.frequency.linearRampToValueAtTime(82, now + 0.32);
    bass.frequency.exponentialRampToValueAtTime(42, now + 1.65);
    bassG.gain.setValueAtTime(0.001, now);
    bassG.gain.linearRampToValueAtTime(0.32, now + 0.14);
    bassG.gain.exponentialRampToValueAtTime(0.001, now + 1.72);
    bass.connect(bassF);
    bassF.connect(bassG);
    bassG.connect(this.masterGain);
    bass.start(now);
    bass.stop(now + 1.75);

    const shriek = this.ctx.createOscillator();
    const shriekF = this.ctx.createBiquadFilter();
    const shriekG = this.ctx.createGain();
    shriek.type = 'sawtooth';
    shriekF.type = 'bandpass';
    shriekF.frequency.setValueAtTime(680, now);
    shriekF.frequency.exponentialRampToValueAtTime(360, now + 1.45);
    shriekF.Q.value = 3.2;
    shriek.frequency.setValueAtTime(195, now);
    shriek.frequency.linearRampToValueAtTime(248, now + 0.28);
    shriek.frequency.exponentialRampToValueAtTime(132, now + 1.45);
    shriekG.gain.setValueAtTime(0.001, now);
    shriekG.gain.linearRampToValueAtTime(0.14, now + 0.16);
    shriekG.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
    shriek.connect(shriekF);
    shriekF.connect(shriekG);
    shriekG.connect(this.masterGain);
    shriek.start(now);
    shriek.stop(now + 1.55);
  }

  public playFoundingTitanAttack(
    kind:
      | 'sweep'
      | 'rib-quake'
      | 'spine-barrage'
      | 'colossal-slam'
      | 'lightning-strike'
      | 'ground-shockwave'
      | 'titan-rush'
      | 'electric-burst',
  ): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    if (kind === 'lightning-strike' || kind === 'electric-burst') {
      const zap = this.ctx.createOscillator();
      const zg = this.ctx.createGain();
      zap.type = 'sawtooth';
      zap.frequency.setValueAtTime(kind === 'lightning-strike' ? 2100 : 1450, now);
      zap.frequency.exponentialRampToValueAtTime(140, now + 0.24);
      zg.gain.setValueAtTime(0.24, now);
      zg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      zap.connect(zg);
      zg.connect(this.masterGain);
      zap.start(now);
      zap.stop(now + 0.3);

      const sub = this.ctx.createOscillator();
      const sg = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(105, now);
      sub.frequency.exponentialRampToValueAtTime(28, now + 0.48);
      sg.gain.setValueAtTime(0.36, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
      sub.connect(sg);
      sg.connect(this.masterGain);
      sub.start(now);
      sub.stop(now + 0.55);
      return;
    }

    if (kind === 'titan-rush') {
      if (this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        src.playbackRate.value = 1.2;
        const f = this.ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.setValueAtTime(320, now);
        f.frequency.exponentialRampToValueAtTime(980, now + 0.26);
        const ng = this.ctx.createGain();
        ng.gain.setValueAtTime(0.001, now);
        ng.gain.linearRampToValueAtTime(0.32, now + 0.04);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        src.connect(f);
        f.connect(ng);
        ng.connect(this.masterGain);
        src.start(now, 0.2, 0.4);
      }
      const chargeSub = this.ctx.createOscillator();
      const cg = this.ctx.createGain();
      chargeSub.type = 'triangle';
      chargeSub.frequency.setValueAtTime(92, now);
      chargeSub.frequency.exponentialRampToValueAtTime(36, now + 0.36);
      cg.gain.setValueAtTime(0.32, now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      chargeSub.connect(cg);
      cg.connect(this.masterGain);
      chargeSub.start(now);
      chargeSub.stop(now + 0.42);
      return;
    }

    const crack = this.ctx.createOscillator();
    const cg = this.ctx.createGain();
    crack.type = 'triangle';
    crack.frequency.setValueAtTime(kind === 'spine-barrage' ? 620 : 290, now);
    crack.frequency.exponentialRampToValueAtTime(52, now + (kind === 'colossal-slam' || kind === 'ground-shockwave' ? 0.55 : 0.34));
    cg.gain.setValueAtTime(0.28, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + (kind === 'colossal-slam' || kind === 'ground-shockwave' ? 0.58 : 0.36));
    crack.connect(cg);
    cg.connect(this.masterGain);
    crack.start(now);
    crack.stop(now + 0.6);

    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(84, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + (kind === 'colossal-slam' || kind === 'ground-shockwave' ? 0.68 : 0.45));
    sg.gain.setValueAtTime(kind === 'colossal-slam' || kind === 'ground-shockwave' ? 0.42 : 0.3, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + (kind === 'colossal-slam' || kind === 'ground-shockwave' ? 0.72 : 0.48));
    sub.connect(sg);
    sg.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.75);
  }

  /**
   * Isolated 50% Health Blue-White Electrical Surge audio event.
   * Separate from transformation MP3 and boss roar MP3.
   */
  public playFiftyPercentElectricEvent(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    [0, 0.09, 0.19, 0.31].forEach((offset, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + offset;
      const arc = this.ctx.createOscillator();
      const f = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      arc.type = 'sawtooth';
      f.type = 'bandpass';
      f.frequency.setValueAtTime(2600 - idx * 240, t);
      f.frequency.exponentialRampToValueAtTime(620, t + 0.14);
      f.Q.value = 2.6;
      arc.frequency.setValueAtTime(1750 + idx * 190, t);
      arc.frequency.exponentialRampToValueAtTime(240, t + 0.14);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.12 - idx * 0.018, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      arc.connect(f);
      f.connect(g);
      g.connect(this.masterGain);
      arc.start(t);
      arc.stop(t + 0.18);
    });

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.playbackRate.value = 1.45;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'highpass';
      bp.frequency.setValueAtTime(1100, now);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.18, now + 0.02);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(this.masterGain);
      src.start(now, 0.05, 0.45);
    }

    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(132, now);
    sub.frequency.exponentialRampToValueAtTime(32, now + 0.45);
    subG.gain.setValueAtTime(0.22, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    sub.connect(subG);
    subG.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.5);
  }

  /**
   * Plays the developer-supplied 50% Boss Health transformation MP3 (/assets/aistudio/attack-titan-transformation_15ecf048.mp3)
   * strictly ONCE per encounter sequenceId, never after defeat, and without overwriting other SFX.
   */
  public playBossTransformationOnce(sequenceId: string): boolean {
    if (this.disposed || this.bossTransformPlaying || this.bossTransformSequenceId === sequenceId) {
      return false;
    }
    this.resume();
    const attemptId = ++this.bossTransformAttemptId;

    const finishTransformPlayback = () => {
      if (this.bossTransformPlaying) {
        this.bossTransformPlaying = false;
        this.popBossMusicDuck();
      }
      this.bossTransformActiveSource = null;
    };

    const startDecodedBuffer = (): boolean => {
      if (this.disposed || !this.ctx || !this.masterGain || !this.bossTransformBuffer) {
        return false;
      }
      try {
        const src = this.ctx.createBufferSource();
        src.buffer = this.bossTransformBuffer;
        const g = this.ctx.createGain();
        g.gain.value = 1.0;
        src.connect(g);
        g.connect(this.masterGain);
        src.onended = finishTransformPlayback;
        this.bossTransformActiveSource = src;
        this.bossTransformSequenceId = sequenceId;
        this.bossTransformPlaying = true;
        this.pushBossMusicDuck();
        src.start(0);
        return true;
      } catch {
        this.bossTransformActiveSource = null;
        return false;
      }
    };

    if (startDecodedBuffer()) {
      return true;
    }

    // If decoded buffer isn't ready yet, wait briefly or use HTMLAudioElement cleanly without locking out on failure
    if (this.bossTransformElement) {
      try {
        this.bossTransformElement.pause();
        this.bossTransformElement.currentTime = 0;
        this.bossTransformElement.volume = Math.min(1, Math.max(0, this.masterVolume));
        this.bossTransformElement.onended = finishTransformPlayback;
        this.bossTransformSequenceId = sequenceId;
        this.bossTransformPlaying = true;
        this.pushBossMusicDuck();
        this.bossTransformElement.play().catch(() => {
          if (this.bossTransformAttemptId === attemptId && this.bossTransformSequenceId === sequenceId) {
            this.bossTransformPlaying = false;
            this.popBossMusicDuck();
            if (this.bossTransformFetchPromise) {
              this.bossTransformFetchPromise.then(() => {
                if (
                  !this.disposed &&
                  this.bossTransformAttemptId === attemptId &&
                  !this.bossTransformPlaying
                ) {
                  startDecodedBuffer();
                }
              });
            }
          }
        });
        return true;
      } catch {
        this.bossTransformPlaying = false;
        this.popBossMusicDuck();
      }
    }

    if (this.bossTransformFetchPromise) {
      this.bossTransformSequenceId = sequenceId;
      this.bossTransformFetchPromise.then(() => {
        if (!this.disposed && this.bossTransformAttemptId === attemptId && !this.bossTransformPlaying) {
          startDecodedBuffer();
        }
      });
      return true;
    }

    return false;
  }

  public hasBossTransformationPlayedFor(sequenceId: string): boolean {
    return this.bossTransformSequenceId === sequenceId;
  }

  public isBossTransformationPlaying(): boolean {
    return this.bossTransformPlaying;
  }

  public stopBossTransformationAudio(): void {
    this.bossTransformAttemptId++;
    if (this.bossTransformActiveSource) {
      try {
        this.bossTransformActiveSource.stop();
      } catch {
        // Ignore
      }
      this.bossTransformActiveSource = null;
    }
    if (this.bossTransformElement) {
      try {
        this.bossTransformElement.pause();
        this.bossTransformElement.currentTime = 0;
      } catch {
        // Ignore
      }
    }
    if (this.bossTransformPlaying) {
      this.bossTransformPlaying = false;
      this.popBossMusicDuck();
    }
  }

  public resetBossTransformationSequence(): void {
    this.stopBossTransformationAudio();
    this.bossTransformSequenceId = null;
  }

  private pushBossMusicDuck(): void {
    this.bossMusicDuckCount++;
    this.syncFoundingBattleMusicMix();
  }

  private popBossMusicDuck(): void {
    this.bossMusicDuckCount = Math.max(0, this.bossMusicDuckCount - 1);
    this.syncFoundingBattleMusicMix();
  }

  private getFoundingBattleMusicGainValue(): number {
    const base = Math.max(0.1, this.ambientVolume * 0.56 + 0.14);
    const enragedMult = this.foundingMusicEnraged ? 1.2 : 1.0;
    const duckMult = this.bossMusicDuckCount > 0 ? 0.34 : 1.0;
    return Math.min(0.82, Math.max(0, base * enragedMult * duckMult));
  }

  private syncFoundingBattleMusicMix(): void {
    const targetGain = this.getFoundingBattleMusicGainValue();
    if (this.foundingMusicGain && this.ctx) {
      this.foundingMusicGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.16);
    }
    if (this.procMusicBus && this.ctx) {
      this.procMusicBus.gain.setTargetAtTime(targetGain * 0.85, this.ctx.currentTime, 0.16);
    }
    if (this.foundingMusicFilter && this.ctx) {
      this.foundingMusicFilter.frequency.setTargetAtTime(
        this.foundingMusicEnraged ? 18000 : 8800,
        this.ctx.currentTime,
        0.25,
      );
    }
    if (this.foundingMusicElement) {
      try {
        this.foundingMusicElement.volume = Math.min(1, Math.max(0, targetGain * this.masterVolume));
      } catch {
        // Ignore
      }
    }
  }

  public isBossMusicPlaying(): boolean {
    return this.foundingMusicPlaying && !this.foundingMusicPaused;
  }

  public startBossBattleMusic(): void {
    this.bossArenaMusicActive = true;
    this.startFoundingBattleMusic();
  }

  public stopBossBattleMusic(): void {
    this.bossArenaMusicActive = false;
    if (!this.foundingSummonMusicActive) {
      this.stopFoundingBattleMusic();
    }
  }

  public startFoundingSummonMusic(): void {
    this.foundingSummonMusicActive = true;
    this.startFoundingBattleMusic();
  }

  public stopFoundingSummonMusic(): void {
    this.foundingSummonMusicActive = false;
    if (!this.bossArenaMusicActive) {
      this.stopFoundingBattleMusic();
    }
  }

  public isFoundingSummonMusicActive(): boolean {
    return this.foundingSummonMusicActive;
  }

  public startFoundingBattleMusic(fromResume = false): void {
    if (this.disposed) return;
    this.foundingMusicWantStart = true;
    this.foundingMusicPaused = false;
    if (this.foundingMusicPlaying) return;
    if (!fromResume) {
      this.resume();
      if (this.foundingMusicPlaying) return;
    }

    if (this.ctx && this.masterGain && this.foundingMusicBuffer) {
      try {
        this.stopProceduralBossMusic();
        if (this.foundingMusicElement) {
          try {
            if (this.foundingMusicPauseOffset === 0 && this.foundingMusicElement.currentTime > 0) {
              this.foundingMusicPauseOffset = this.foundingMusicElement.currentTime;
            }
            this.foundingMusicElement.pause();
          } catch {
            // Ignore
          }
        }
        const src = this.ctx.createBufferSource();
        src.buffer = this.foundingMusicBuffer;
        src.loop = true;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = this.foundingMusicEnraged ? 18000 : 8800;

        const gain = this.ctx.createGain();
        const targetGain = this.getFoundingBattleMusicGainValue();
        gain.gain.setValueAtTime(0.001, this.ctx.currentTime);
        gain.gain.linearRampToValueAtTime(targetGain, this.ctx.currentTime + 0.65);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        const offset = this.foundingMusicPauseOffset % Math.max(0.1, this.foundingMusicBuffer.duration);
        src.start(0, offset);

        this.foundingMusicSource = src;
        this.foundingMusicFilter = filter;
        this.foundingMusicGain = gain;
        this.foundingMusicStartTime = this.ctx.currentTime - offset;
        this.foundingMusicPlaying = true;
        this.syncAmbientGain();
        return;
      } catch {
        this.foundingMusicSource = null;
      }
    }

    if (!this.foundingMusicMissing && !this.foundingMusicElement && typeof Audio !== 'undefined') {
      try {
        const el = new Audio(FOUNDING_BATTLE_MUSIC_PATH);
        el.preload = 'auto';
        el.loop = true;
        this.foundingMusicElement = el;
      } catch {
        // Ignore
      }
    }

    if (this.foundingMusicElement && !this.foundingMusicMissing) {
      try {
        this.stopProceduralBossMusic();
        const el = this.foundingMusicElement;
        el.loop = true;
        el.volume = Math.min(
          1,
          Math.max(0, this.getFoundingBattleMusicGainValue() * this.masterVolume),
        );
        if (this.foundingMusicPauseOffset > 0 && Math.abs(el.currentTime - this.foundingMusicPauseOffset) > 0.25) {
          try {
            el.currentTime = this.foundingMusicPauseOffset;
          } catch {
            // Ignore seek before metadata ready
          }
        }
        el.play().catch(() => {
          if (this.foundingMusicElement === el && !this.foundingMusicSource) {
            this.foundingMusicPlaying = false;
            this.syncAmbientGain();
            if (this.foundingMusicMissing && this.foundingMusicWantStart && !this.foundingMusicPaused) {
              this.startProceduralBossMusic();
              this.syncAmbientGain();
            }
          }
        });
        this.foundingMusicPlaying = true;
        this.syncAmbientGain();
        return;
      } catch {
        this.foundingMusicPlaying = false;
      }
    }

    if (!this.foundingMusicMissing && typeof Audio !== 'undefined') {
      return;
    }

    // Dedicated procedural Web Audio boss battle score fallback when external MP3 file is absent
    this.startProceduralBossMusic();
    this.syncAmbientGain();
  }

  private startProceduralBossMusic(): void {
    if (this.disposed || !this.ctx || !this.masterGain) return;
    if (this.procMusicTimer !== null) return;

    const bus = this.ctx.createGain();
    bus.gain.setValueAtTime(0.001, this.ctx.currentTime);
    bus.gain.linearRampToValueAtTime(this.getFoundingBattleMusicGainValue() * 0.85, this.ctx.currentTime + 0.6);
    bus.connect(this.masterGain);
    this.procMusicBus = bus;
    this.foundingMusicPlaying = true;
    this.procMusicStep = 0;

    // Dark D-minor orchestral war-drum & low brass ostinato (120 BPM eighth-notes = 250ms)
    const bassMotif = [73.42, 73.42, 87.31, 73.42, 98.0, 87.31, 65.41, 73.42];
    const upperMotif = [293.66, 349.23, 329.63, 293.66, 440.0, 392.0, 349.23, 329.63];

    const scheduleStep = () => {
      if (
        this.disposed ||
        !this.ctx ||
        !this.procMusicBus ||
        !this.foundingMusicWantStart ||
        this.foundingMusicPaused ||
        this.ctx.state !== 'running'
      ) {
        return;
      }
      const now = this.ctx.currentTime;
      const step = this.procMusicStep % 8;
      this.procMusicStep++;

      // War drum kick on strong beats
      if (step % 2 === 0 || (this.foundingMusicEnraged && step % 4 === 3)) {
        const drum = this.ctx.createOscillator();
        const dg = this.ctx.createGain();
        drum.type = 'sine';
        drum.frequency.setValueAtTime(step === 0 ? 112 : 94, now);
        drum.frequency.exponentialRampToValueAtTime(34, now + 0.19);
        dg.gain.setValueAtTime(step === 0 ? 0.34 : 0.22, now);
        dg.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
        drum.connect(dg);
        dg.connect(this.procMusicBus);
        drum.start(now);
        drum.stop(now + 0.22);
      }

      // Low brass/cello rhythmic pulse
      const bass = this.ctx.createOscillator();
      const bf = this.ctx.createBiquadFilter();
      const bg = this.ctx.createGain();
      bass.type = 'sawtooth';
      bf.type = 'lowpass';
      bf.frequency.value = this.foundingMusicEnraged ? 540 : 340;
      const freq = bassMotif[step];
      bass.frequency.setValueAtTime(freq, now);
      bg.gain.setValueAtTime(0.001, now);
      bg.gain.linearRampToValueAtTime(0.14, now + 0.03);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
      bass.connect(bf);
      bf.connect(bg);
      bg.connect(this.procMusicBus);
      bass.start(now);
      bass.stop(now + 0.24);

      // Tense string/horn accent every 2nd beat
      if (step % 2 === 0) {
        const lead = this.ctx.createOscillator();
        const lf = this.ctx.createBiquadFilter();
        const lg = this.ctx.createGain();
        lead.type = 'triangle';
        lf.type = 'lowpass';
        lf.frequency.value = this.foundingMusicEnraged ? 1850 : 1200;
        lead.frequency.setValueAtTime(upperMotif[step], now);
        lg.gain.setValueAtTime(0.001, now);
        lg.gain.linearRampToValueAtTime(this.foundingMusicEnraged ? 0.095 : 0.065, now + 0.04);
        lg.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
        lead.connect(lf);
        lf.connect(lg);
        lg.connect(this.procMusicBus);
        lead.start(now);
        lead.stop(now + 0.46);
      }
    };

    scheduleStep();
    this.procMusicTimer = window.setInterval(scheduleStep, 250);
  }

  private stopProceduralBossMusic(): void {
    if (this.procMusicTimer !== null) {
      window.clearInterval(this.procMusicTimer);
      this.procMusicTimer = null;
    }
    if (this.procMusicBus) {
      try {
        this.procMusicBus.disconnect();
      } catch {
        // Ignore
      }
      this.procMusicBus = null;
    }
  }

  public setFoundingBattleMusicEnraged(enraged: boolean): void {
    if (this.foundingMusicEnraged === enraged) return;
    this.foundingMusicEnraged = enraged;
    this.syncFoundingBattleMusicMix();
  }

  public setFoundingBattleMusicPaused(paused: boolean): void {
    if (!this.foundingMusicWantStart) return;
    if (paused === this.foundingMusicPaused) return;
    this.foundingMusicPaused = paused;

    if (paused) {
      if (this.foundingMusicSource && this.ctx && this.foundingMusicBuffer) {
        this.foundingMusicPauseOffset =
          (this.ctx.currentTime - this.foundingMusicStartTime) %
          Math.max(0.1, this.foundingMusicBuffer.duration);
        try {
          this.foundingMusicSource.stop();
        } catch {
          // Ignore
        }
        this.foundingMusicSource = null;
      } else if (this.foundingMusicElement && this.foundingMusicElement.currentTime > 0) {
        this.foundingMusicPauseOffset = this.foundingMusicElement.currentTime;
      }
      if (this.foundingMusicElement) {
        try {
          this.foundingMusicElement.pause();
        } catch {
          // Ignore
        }
      }
      this.stopProceduralBossMusic();
      this.foundingMusicPlaying = false;
      this.syncAmbientGain();
    } else if (!this.foundingMusicPlaying) {
      this.startFoundingBattleMusic();
    }
  }

  public stopFoundingBattleMusic(): void {
    this.bossArenaMusicActive = false;
    this.foundingSummonMusicActive = false;
    this.foundingMusicWantStart = false;
    this.foundingMusicPlaying = false;
    this.foundingMusicPaused = false;
    this.foundingMusicEnraged = false;
    this.foundingMusicPauseOffset = 0;
    if (!this.bossRoarPlaying && !this.bossTransformPlaying) {
      this.bossMusicDuckCount = 0;
    }

    if (this.foundingMusicSource) {
      try {
        this.foundingMusicSource.stop();
      } catch {
        // Ignore
      }
      this.foundingMusicSource = null;
    }
    if (this.foundingMusicElement) {
      try {
        this.foundingMusicElement.pause();
        this.foundingMusicElement.currentTime = 0;
      } catch {
        // Ignore
      }
    }
    this.stopProceduralBossMusic();
    this.syncAmbientGain();
  }

  // -------------------------------------------------------------------------
  // POST-BOSS GIANT WALL-BREACH INVASION SFX
  // -------------------------------------------------------------------------
  public playWallShakeRumble(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(48, now);
    sub.frequency.linearRampToValueAtTime(34, now + 1.15);
    sg.gain.setValueAtTime(0.001, now);
    sg.gain.linearRampToValueAtTime(0.36, now + 0.2);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
    sub.connect(sg);
    sg.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 1.24);

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.playbackRate.value = 0.48;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(220, now);
      lp.frequency.linearRampToValueAtTime(340, now + 0.8);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.24, now + 0.18);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
      src.connect(lp);
      lp.connect(ng);
      ng.connect(this.masterGain);
      src.start(now, 0.1, 1.25);
    }
  }

  public playWallCrackShatter(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    // Sharp masonry fracture snaps + falling rock rumble
    [0, 0.14, 0.34, 0.56].forEach((offset, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + offset;
      const crack = this.ctx.createOscillator();
      const cg = this.ctx.createGain();
      crack.type = 'sawtooth';
      crack.frequency.setValueAtTime(320 - idx * 35, t);
      crack.frequency.exponentialRampToValueAtTime(52, t + 0.18);
      cg.gain.setValueAtTime(0.26, t);
      cg.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      crack.connect(cg);
      cg.connect(this.masterGain);
      crack.start(t);
      crack.stop(t + 0.22);
    });

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.playbackRate.value = 0.78;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'lowpass';
      bp.frequency.setValueAtTime(1600, now);
      bp.frequency.exponentialRampToValueAtTime(180, now + 1.0);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.38, now + 0.04);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(this.masterGain);
      src.start(now, 0.2, 1.1);
    }
  }

  public playMainGiantEmergeRoar(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    const chest = this.ctx.createOscillator();
    const cf = this.ctx.createBiquadFilter();
    const cg = this.ctx.createGain();
    chest.type = 'sawtooth';
    cf.type = 'lowpass';
    cf.frequency.setValueAtTime(280, now);
    cf.frequency.linearRampToValueAtTime(620, now + 0.35);
    cf.frequency.exponentialRampToValueAtTime(170, now + 1.55);
    chest.frequency.setValueAtTime(72, now);
    chest.frequency.linearRampToValueAtTime(98, now + 0.28);
    chest.frequency.exponentialRampToValueAtTime(48, now + 1.55);
    cg.gain.setValueAtTime(0.001, now);
    cg.gain.linearRampToValueAtTime(0.36, now + 0.12);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 1.6);
    chest.connect(cf);
    cf.connect(cg);
    cg.connect(this.masterGain);
    chest.start(now);
    chest.stop(now + 1.64);

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.playbackRate.value = 0.68;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(420, now);
      bp.Q.value = 1.6;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.24, now + 0.15);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 1.35);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(this.masterGain);
      src.start(now, 0.3, 1.4);
    }
  }

  public playSmallGiantEmergeGrowl(index = 0): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    f.type = 'lowpass';
    f.frequency.setValueAtTime(520, now);
    f.frequency.exponentialRampToValueAtTime(190, now + 0.65);
    const pitch = 104 + index * 14;
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.linearRampToValueAtTime(pitch * 1.24, now + 0.15);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.62, now + 0.65);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.22, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
    osc.connect(f);
    f.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.72);
  }

  public playGiantFootstep(isMain: boolean): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(isMain ? 76 : 98, now);
    sub.frequency.exponentialRampToValueAtTime(isMain ? 26 : 38, now + (isMain ? 0.24 : 0.15));
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(isMain ? 0.22 : 0.12, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + (isMain ? 0.26 : 0.16));
    sub.connect(g);
    g.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.28);
  }

  public playGiantAttack(isMain: boolean, kind: 'cleave' | 'smash' | 'rush' | 'swipe'): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.playbackRate.value = isMain ? 0.8 : 1.15;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(kind === 'smash' ? 280 : 460, now);
      f.frequency.exponentialRampToValueAtTime(120, now + 0.26);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(isMain ? 0.28 : 0.16, now + 0.025);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      src.connect(f);
      f.connect(ng);
      ng.connect(this.masterGain);
      src.start(now, Math.random() * 0.7, 0.3);
    }

    const thump = this.ctx.createOscillator();
    const tg = this.ctx.createGain();
    thump.type = kind === 'smash' ? 'triangle' : 'sine';
    thump.frequency.setValueAtTime(isMain ? 112 : 148, now);
    thump.frequency.exponentialRampToValueAtTime(isMain ? 30 : 48, now + (kind === 'smash' ? 0.38 : 0.22));
    tg.gain.setValueAtTime(isMain ? 0.34 : 0.2, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + (kind === 'smash' ? 0.4 : 0.24));
    thump.connect(tg);
    tg.connect(this.masterGain);
    thump.start(now);
    thump.stop(now + 0.42);
  }

  public playGiantHit(isMain: boolean): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isMain ? 160 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(64, now + 0.12);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playGiantDefeat(isMain: boolean): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(isMain ? 420 : 520, now);
    f.frequency.exponentialRampToValueAtTime(90, now + (isMain ? 0.72 : 0.45));
    osc.frequency.setValueAtTime(isMain ? 110 : 140, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + (isMain ? 0.72 : 0.45));
    g.gain.setValueAtTime(isMain ? 0.3 : 0.2, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (isMain ? 0.76 : 0.48));
    osc.connect(f);
    f.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.78);
  }

  public playGiantCeilingImpact(isMain: boolean): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    const slam = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    slam.type = 'sine';
    slam.frequency.setValueAtTime(isMain ? 128 : 156, now);
    slam.frequency.exponentialRampToValueAtTime(isMain ? 24 : 34, now + (isMain ? 0.56 : 0.36));
    sg.gain.setValueAtTime(0.001, now);
    sg.gain.linearRampToValueAtTime(isMain ? 0.44 : 0.28, now + 0.015);
    sg.gain.exponentialRampToValueAtTime(0.001, now + (isMain ? 0.58 : 0.38));
    slam.connect(sg);
    sg.connect(this.masterGain);
    slam.start(now);
    slam.stop(now + 0.6);

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.playbackRate.value = isMain ? 0.62 : 0.88;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1400, now);
      lp.frequency.exponentialRampToValueAtTime(140, now + (isMain ? 0.72 : 0.48));
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(isMain ? 0.36 : 0.22, now + 0.02);
      ng.gain.exponentialRampToValueAtTime(0.001, now + (isMain ? 0.74 : 0.5));
      src.connect(lp);
      lp.connect(ng);
      ng.connect(this.masterGain);
      src.start(now, 0.15, 0.8);
    }
  }

  // -------------------------------------------------------------------------
  // FOUNDING TITAN SUMMONING AUDIO (SUPPLIED SCREAM MP3 + SUMMON ACCENTS)
  // -------------------------------------------------------------------------
  public playFoundingSummonCommand(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    const chime = this.ctx.createOscillator();
    const cg = this.ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(220, now);
    chime.frequency.exponentialRampToValueAtTime(440, now + 0.18);
    chime.frequency.exponentialRampToValueAtTime(146.8, now + 0.65);
    cg.gain.setValueAtTime(0.001, now);
    cg.gain.linearRampToValueAtTime(0.22, now + 0.04);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
    chime.connect(cg);
    cg.connect(this.masterGain);
    chime.start(now);
    chime.stop(now + 0.7);

    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(86, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.55);
    sg.gain.setValueAtTime(0.001, now);
    sg.gain.linearRampToValueAtTime(0.28, now + 0.03);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    sub.connect(sg);
    sg.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.6);
  }

  public playFoundingSummonVortex(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    // Swirling low-end dimensional surge + electric crackle
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.playbackRate.value = 0.72;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(280, now);
      bp.frequency.exponentialRampToValueAtTime(1450, now + 0.65);
      bp.frequency.exponentialRampToValueAtTime(420, now + 1.25);
      bp.Q.value = 2.0;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.32, now + 0.22);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 1.3);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(this.masterGain);
      src.start(now, 0.1, 1.35);
    }

    [0, 0.14, 0.3].forEach((offset, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + offset;
      const arc = this.ctx.createOscillator();
      const f = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      arc.type = 'sawtooth';
      f.type = 'bandpass';
      f.frequency.setValueAtTime(1650 - idx * 180, t);
      f.Q.value = 2.8;
      arc.frequency.setValueAtTime(920 + idx * 180, t);
      arc.frequency.exponentialRampToValueAtTime(180, t + 0.24);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      arc.connect(f);
      f.connect(g);
      g.connect(this.masterGain);
      arc.start(t);
      arc.stop(t + 0.28);
    });
  }

  public playFoundingSummonGroundRise(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    const thud = this.ctx.createOscillator();
    const tg = this.ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(98, now);
    thud.frequency.exponentialRampToValueAtTime(24, now + 0.72);
    tg.gain.setValueAtTime(0.001, now);
    tg.gain.linearRampToValueAtTime(0.42, now + 0.025);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.76);
    thud.connect(tg);
    tg.connect(this.masterGain);
    thud.start(now);
    thud.stop(now + 0.8);
  }

  /**
   * Plays the developer-supplied original Founding Titan scream MP3
   * (/assets/aistudio/eren-titan-roar_a6a37c1e.mp3) synchronized with the
   * summoning peak, strictly once per sequenceId with zero overlap.
   */
  public playFoundingSummonScreamOnce(sequenceId: string): boolean {
    if (this.disposed || this.summonScreamSeqId === sequenceId) {
      return false;
    }
    this.resume();
    this.preloadBossRoar();
    const attemptId = ++this.summonScreamAttemptId;
    this.summonScreamSeqId = sequenceId;

    // Stop any previous roar instance so no overlapping scream can occur
    this.stopBossRoar();

    const finishRoar = () => {
      if (this.bossRoarPlaying) {
        this.bossRoarPlaying = false;
        this.popBossMusicDuck();
      }
      this.bossRoarActiveSource = null;
    };

    if (this.ctx && this.masterGain && this.bossRoarBuffer) {
      try {
        const src = this.ctx.createBufferSource();
        src.buffer = this.bossRoarBuffer;
        const g = this.ctx.createGain();
        g.gain.value = 1.0;
        src.connect(g);
        g.connect(this.masterGain);
        src.onended = finishRoar;
        this.bossRoarActiveSource = src;
        this.bossRoarPlaying = true;
        this.pushBossMusicDuck();
        src.start(0);
        return true;
      } catch {
        this.bossRoarActiveSource = null;
      }
    }

    if (this.bossRoarElement) {
      try {
        this.bossRoarElement.pause();
        this.bossRoarElement.currentTime = 0;
        this.bossRoarElement.volume = Math.min(1, Math.max(0, this.masterVolume));
        this.bossRoarElement.onended = finishRoar;
        this.bossRoarPlaying = true;
        this.pushBossMusicDuck();
        this.bossRoarElement.play().catch(() => {
          if (this.summonScreamAttemptId === attemptId) {
            finishRoar();
          }
        });
        return true;
      } catch {
        finishRoar();
      }
    }

    return false;
  }

  public hasFoundingSummonScreamPlayedFor(sequenceId: string): boolean {
    return this.summonScreamSeqId === sequenceId;
  }

  public stopFoundingSummonAudio(): void {
    this.summonScreamAttemptId++;
    this.stopBossRoar();
  }

  public playSRankShadowSlash(_comboStep = 1): void {
    // Shadows never emit sword-slash or sword-clash sounds; use dark shadow skill pulse instead
    this.playShadowAttack();
  }

  public playSRankShadowDodge(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running' || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(640, now);
      bp.frequency.exponentialRampToValueAtTime(1600, now + 0.12);
      bp.Q.value = 2.2;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      src.start(now, 0.1, 0.16);
    }
  }

  public playSRankShadowRoar(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running' || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(148, now);
    sub.frequency.exponentialRampToValueAtTime(52, now + 0.52);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(620, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
    sub.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.58);
  }

  public playRescueTransformCry(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running' || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    const cry = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    cry.type = 'triangle';
    cry.frequency.setValueAtTime(220, now);
    cry.frequency.exponentialRampToValueAtTime(520, now + 0.22);
    cry.frequency.exponentialRampToValueAtTime(175, now + 0.72);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
    cry.connect(g);
    g.connect(this.masterGain);
    cry.start(now);
    cry.stop(now + 0.8);

    const low = this.ctx.createOscillator();
    const lg = this.ctx.createGain();
    low.type = 'sine';
    low.frequency.setValueAtTime(110, now);
    low.frequency.exponentialRampToValueAtTime(44, now + 0.65);
    lg.gain.setValueAtTime(0.001, now);
    lg.gain.linearRampToValueAtTime(0.26, now + 0.04);
    lg.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
    low.connect(lg);
    lg.connect(this.masterGain);
    low.start(now);
    low.stop(now + 0.7);
  }

  public playRescueWingFlap(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running' || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'bandpass';
      lp.frequency.setValueAtTime(260, now);
      lp.frequency.exponentialRampToValueAtTime(110, now + 0.24);
      lp.Q.value = 1.4;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.22, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      src.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      src.start(now, 0.05, 0.3);
    }
  }

  public playShadowHealAura(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running' || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const notes = [293.66, 369.99, 440, 587.33];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + idx * 0.08;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.12, t + 0.55);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.62);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.65);
    });
  }

  public playBossCounterSlam(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running' || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.42);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.48);
  }

  public playBossAdaptiveFlare(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running' || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.34);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  // -------------------------------------------------------------------------
  // SECOND BOSS GATE & SECOND BOSS WORLD — ISOLATED MUSIC & PORTAL SFX
  // Attached Music: /assets/aistudio/universfield-abyssal-fear-246919_d14e5649.mp3
  // Plays ONLY inside the Second Boss World with seamless loop, smooth fades,
  // cinematic ducking, intensity boost support, and strict duplicate guards.
  // -------------------------------------------------------------------------
  public preloadSecondBossMusic(): void {
    if (this.disposed || this.secondBossMusicMissing) return;
    if (!this.secondBossMusicElement && typeof Audio !== 'undefined') {
      try {
        const el = new Audio(SECOND_BOSS_MUSIC_PATH);
        el.preload = 'auto';
        el.loop = true;
        this.secondBossMusicElement = el;
      } catch {
        // Ignore audio element init errors
      }
    }
    if (!this.secondBossMusicBuffer && !this.secondBossMusicFetchPromise) {
      this.secondBossMusicFetchPromise = (async () => {
        try {
          if (!this.secondBossMusicRawBytes) {
            const res = await fetch(SECOND_BOSS_MUSIC_PATH);
            if (!res.ok) {
              this.secondBossMusicMissing = true;
              this.secondBossMusicElement = null;
              return;
            }
            const ct = res.headers.get('content-type') || '';
            if (ct.includes('text/html')) {
              this.secondBossMusicMissing = true;
              this.secondBossMusicElement = null;
              return;
            }
            this.secondBossMusicRawBytes = await res.arrayBuffer();
          }
          if (this.ctx && this.secondBossMusicRawBytes && !this.disposed) {
            try {
              const decoded = await this.ctx.decodeAudioData(this.secondBossMusicRawBytes.slice(0));
              if (!this.disposed) {
                this.secondBossMusicBuffer = decoded;
                if (
                  this.secondBossMusicWantStart &&
                  !this.secondBossMusicPaused &&
                  !this.secondBossMusicSource
                ) {
                  if (
                    this.secondBossMusicElement &&
                    !this.secondBossMusicElement.paused &&
                    !this.secondBossMusicElement.ended
                  ) {
                    if (this.secondBossMusicElement.currentTime > 0) {
                      this.secondBossMusicPauseOffset = this.secondBossMusicElement.currentTime;
                    }
                    try {
                      this.secondBossMusicElement.pause();
                    } catch {
                      // Ignore
                    }
                  }
                  this.clearSecondBossFadeTimer();
                  this.secondBossMusicPlaying = false;
                  this.startSecondBossMusic(true);
                }
              }
            } catch {
              // Keep HTMLAudioElement fallback operational if decodeAudioData fails
            }
          }
        } catch {
          this.secondBossMusicMissing = true;
          this.secondBossMusicElement = null;
        } finally {
          this.secondBossMusicFetchPromise = null;
        }
      })();
    }
  }

  private clearSecondBossFadeTimer(): void {
    if (this.secondBossFadeTimer !== null) {
      window.clearInterval(this.secondBossFadeTimer);
      this.secondBossFadeTimer = null;
    }
    if (this.secondBossStopTimeout !== null) {
      window.clearTimeout(this.secondBossStopTimeout);
      this.secondBossStopTimeout = null;
    }
  }

  private getSecondBossMusicGainValue(): number {
    const base = Math.max(0.16, this.ambientVolume * 0.62 + 0.14);
    const intensityMult =
      this.secondBossMusicIntensity === 'enraged'
        ? 1.24
        : this.secondBossMusicIntensity === 'battle'
          ? 1.1
          : 0.92;
    const duckMult = this.secondBossMusicCinematicDuck ? 0.32 : 1.0;
    return Math.min(0.88, Math.max(0, base * intensityMult * duckMult));
  }

  private syncSecondBossMusicMix(): void {
    if (!this.secondBossMusicWantStart && !this.secondBossMusicPlaying) return;
    const targetGain = this.getSecondBossMusicGainValue();
    if (this.secondBossMusicGain && this.ctx) {
      this.secondBossMusicGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.18);
    }
    if (this.secondBossMusicFilter && this.ctx) {
      const cutoff =
        this.secondBossMusicIntensity === 'enraged'
          ? 18500
          : this.secondBossMusicIntensity === 'battle'
            ? 14000
            : 10500;
      this.secondBossMusicFilter.frequency.setTargetAtTime(cutoff, this.ctx.currentTime, 0.25);
    }
    if (this.secondBossMusicElement && this.secondBossFadeTimer === null) {
      try {
        this.secondBossMusicElement.volume = Math.min(
          1,
          Math.max(0, targetGain * this.masterVolume),
        );
      } catch {
        // Ignore
      }
    }
  }

  public startSecondBossMusic(fromResume = false): void {
    if (this.disposed) return;
    this.clearSecondBossFadeTimer();
    this.secondBossMusicWantStart = true;
    this.secondBossMusicPaused = false;
    if (this.secondBossMusicPlaying) return;

    if (!fromResume) {
      this.resume();
      if (this.secondBossMusicPlaying) return;
    }

    if (this.ctx && this.masterGain && this.secondBossMusicBuffer) {
      try {
        if (this.secondBossMusicElement) {
          try {
            if (this.secondBossMusicPauseOffset === 0 && this.secondBossMusicElement.currentTime > 0) {
              this.secondBossMusicPauseOffset = this.secondBossMusicElement.currentTime;
            }
            this.secondBossMusicElement.pause();
          } catch {
            // Ignore
          }
        }
        const src = this.ctx.createBufferSource();
        src.buffer = this.secondBossMusicBuffer;
        src.loop = true;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value =
          this.secondBossMusicIntensity === 'enraged'
            ? 18500
            : this.secondBossMusicIntensity === 'battle'
              ? 14000
              : 10500;

        const gain = this.ctx.createGain();
        const targetGain = this.getSecondBossMusicGainValue();
        gain.gain.setValueAtTime(0.001, this.ctx.currentTime);
        gain.gain.linearRampToValueAtTime(targetGain, this.ctx.currentTime + 1.1);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        const offset =
          this.secondBossMusicPauseOffset % Math.max(0.1, this.secondBossMusicBuffer.duration);
        src.start(0, offset);

        this.secondBossMusicSource = src;
        this.secondBossMusicFilter = filter;
        this.secondBossMusicGain = gain;
        this.secondBossMusicStartTime = this.ctx.currentTime - offset;
        this.secondBossMusicPlaying = true;
        this.syncAmbientGain();
        return;
      } catch {
        this.secondBossMusicSource = null;
      }
    }

    if (!this.secondBossMusicMissing && !this.secondBossMusicElement && typeof Audio !== 'undefined') {
      try {
        const el = new Audio(SECOND_BOSS_MUSIC_PATH);
        el.preload = 'auto';
        el.loop = true;
        this.secondBossMusicElement = el;
      } catch {
        // Ignore
      }
    }

    if (this.secondBossMusicElement && !this.secondBossMusicMissing) {
      try {
        const el = this.secondBossMusicElement;
        el.loop = true;
        const targetVol = Math.min(1, Math.max(0, this.getSecondBossMusicGainValue() * this.masterVolume));
        el.volume = 0.01;
        if (
          this.secondBossMusicPauseOffset > 0 &&
          Math.abs(el.currentTime - this.secondBossMusicPauseOffset) > 0.25
        ) {
          try {
            el.currentTime = this.secondBossMusicPauseOffset;
          } catch {
            // Ignore seek before metadata ready
          }
        }
        el.play()
          .then(() => {
            if (!this.secondBossMusicWantStart || this.secondBossMusicPaused) return;
            this.clearSecondBossFadeTimer();
            const steps = 18;
            let step = 0;
            this.secondBossFadeTimer = window.setInterval(() => {
              step++;
              if (!this.secondBossMusicWantStart || this.secondBossMusicPaused || !this.secondBossMusicElement) {
                this.clearSecondBossFadeTimer();
                return;
              }
              const p = Math.min(1, step / steps);
              try {
                this.secondBossMusicElement.volume = Math.min(1, Math.max(0, targetVol * p));
              } catch {
                // Ignore
              }
              if (p >= 1) {
                this.clearSecondBossFadeTimer();
              }
            }, 55);
          })
          .catch(() => {
            if (this.secondBossMusicElement === el && !this.secondBossMusicSource) {
              this.secondBossMusicPlaying = false;
              this.syncAmbientGain();
            }
          });
        this.secondBossMusicPlaying = true;
        this.syncAmbientGain();
      } catch {
        this.secondBossMusicPlaying = false;
      }
    }
  }

  public setSecondBossMusicPaused(paused: boolean): void {
    if (!this.secondBossMusicWantStart) return;
    if (paused === this.secondBossMusicPaused) return;
    this.secondBossMusicPaused = paused;
    this.clearSecondBossFadeTimer();

    if (paused) {
      if (this.secondBossMusicSource && this.ctx && this.secondBossMusicBuffer) {
        this.secondBossMusicPauseOffset =
          (this.ctx.currentTime - this.secondBossMusicStartTime) %
          Math.max(0.1, this.secondBossMusicBuffer.duration);
        try {
          this.secondBossMusicSource.stop();
        } catch {
          // Ignore
        }
        this.secondBossMusicSource = null;
      } else if (this.secondBossMusicElement && this.secondBossMusicElement.currentTime > 0) {
        this.secondBossMusicPauseOffset = this.secondBossMusicElement.currentTime;
      }
      if (this.secondBossMusicElement) {
        try {
          this.secondBossMusicElement.pause();
        } catch {
          // Ignore
        }
      }
      this.secondBossMusicPlaying = false;
      this.syncAmbientGain();
    } else if (!this.secondBossMusicPlaying) {
      this.startSecondBossMusic();
    }
  }

  public setSecondBossMusicCinematicDuck(ducked: boolean): void {
    if (this.secondBossMusicCinematicDuck === ducked) return;
    this.secondBossMusicCinematicDuck = ducked;
    this.syncSecondBossMusicMix();
  }

  public setSecondBossMusicIntensity(intensity: SecondBossMusicIntensity): void {
    if (this.secondBossMusicIntensity === intensity) return;
    this.secondBossMusicIntensity = intensity;
    this.syncSecondBossMusicMix();
  }

  public isSecondBossMusicPlaying(): boolean {
    return this.secondBossMusicPlaying && !this.secondBossMusicPaused;
  }

  public stopSecondBossMusic(immediate = false): void {
    this.clearSecondBossFadeTimer();
    this.secondBossMusicWantStart = false;
    this.secondBossMusicPaused = false;
    this.secondBossMusicCinematicDuck = false;
    this.secondBossMusicIntensity = 'ambient';
    this.secondBossMusicPauseOffset = 0;

    if (immediate) {
      this.secondBossMusicPlaying = false;
      if (this.secondBossMusicSource) {
        try {
          this.secondBossMusicSource.stop();
        } catch {
          // Ignore
        }
        this.secondBossMusicSource = null;
      }
      if (this.secondBossMusicElement) {
        try {
          this.secondBossMusicElement.pause();
          this.secondBossMusicElement.currentTime = 0;
        } catch {
          // Ignore
        }
      }
      this.syncAmbientGain();
      return;
    }

    // Smooth fade-out on exit before stopping playback
    this.secondBossMusicPlaying = false;
    if (this.secondBossMusicSource && this.secondBossMusicGain && this.ctx) {
      const srcToStop = this.secondBossMusicSource;
      const gainToFade = this.secondBossMusicGain;
      this.secondBossMusicSource = null;
      try {
        const now = this.ctx.currentTime;
        gainToFade.gain.setValueAtTime(Math.max(0.001, gainToFade.gain.value), now);
        gainToFade.gain.linearRampToValueAtTime(0.0001, now + 0.65);
        this.secondBossStopTimeout = window.setTimeout(() => {
          try {
            srcToStop.stop();
          } catch {
            // Ignore
          }
          this.secondBossStopTimeout = null;
        }, 700);
      } catch {
        try {
          srcToStop.stop();
        } catch {
          // Ignore
        }
      }
    }

    if (this.secondBossMusicElement) {
      const el = this.secondBossMusicElement;
      const startVol = el.volume;
      if (startVol <= 0.02 || el.paused) {
        try {
          el.pause();
          el.currentTime = 0;
        } catch {
          // Ignore
        }
      } else {
        let step = 0;
        const steps = 12;
        this.secondBossFadeTimer = window.setInterval(() => {
          step++;
          const p = Math.min(1, step / steps);
          try {
            el.volume = Math.max(0, startVol * (1 - p));
          } catch {
            // Ignore
          }
          if (p >= 1) {
            this.clearSecondBossFadeTimer();
            try {
              el.pause();
              el.currentTime = 0;
            } catch {
              // Ignore
            }
          }
        }, 48);
      }
    }
    this.syncAmbientGain();
  }

  public updateSecondWorldAmbience(inSecondWorld: boolean, gateProximity: number): void {
    if (!this.ctx || !this.started || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (this.portalHumGain) {
      const prox = inSecondWorld ? 0.35 : Math.max(0, Math.min(1, gateProximity));
      const targetHum = prox * 0.085 * this.ambientVolume;
      this.portalHumGain.gain.setTargetAtTime(targetHum, now, 0.22);
    }
    if (this.voidAmbienceGain) {
      const targetVoid = inSecondWorld ? 0.24 * this.ambientVolume : 0.0;
      this.voidAmbienceGain.gain.setTargetAtTime(targetVoid, now, 0.3);
    }
  }

  public playSecondGateActivate(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running' || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(52, now);
    sub.frequency.exponentialRampToValueAtTime(118, now + 0.72);
    const sf = this.ctx.createBiquadFilter();
    sf.type = 'lowpass';
    sf.frequency.setValueAtTime(220, now);
    sf.frequency.exponentialRampToValueAtTime(980, now + 0.72);
    sg.gain.setValueAtTime(0.001, now);
    sg.gain.linearRampToValueAtTime(0.28, now + 0.14);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.86);
    sub.connect(sf);
    sf.connect(sg);
    sg.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.9);

    [196, 293.66, 392].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + idx * 0.09;
      const chime = this.ctx.createOscillator();
      const cg = this.ctx.createGain();
      chime.type = 'triangle';
      chime.frequency.setValueAtTime(freq, t);
      chime.frequency.exponentialRampToValueAtTime(freq * 1.45, t + 0.52);
      cg.gain.setValueAtTime(0.001, t);
      cg.gain.linearRampToValueAtTime(0.11, t + 0.05);
      cg.gain.exponentialRampToValueAtTime(0.001, t + 0.58);
      chime.connect(cg);
      cg.connect(this.masterGain);
      chime.start(t);
      chime.stop(t + 0.6);
    });
  }

  public playSecondPortalOpen(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running' || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.playbackRate.value = 1.15;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(280, now);
      bp.frequency.exponentialRampToValueAtTime(2200, now + 0.42);
      bp.Q.value = 1.8;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.32, now + 0.06);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(this.masterGain);
      src.start(now, 0.08, 0.88);
    }

    const rift = this.ctx.createOscillator();
    const rg = this.ctx.createGain();
    rift.type = 'sine';
    rift.frequency.setValueAtTime(90, now);
    rift.frequency.exponentialRampToValueAtTime(34, now + 0.78);
    rg.gain.setValueAtTime(0.001, now);
    rg.gain.linearRampToValueAtTime(0.38, now + 0.03);
    rg.gain.exponentialRampToValueAtTime(0.001, now + 0.82);
    rift.connect(rg);
    rg.connect(this.masterGain);
    rift.start(now);
    rift.stop(now + 0.85);

    this.playSecondPortalElectricArc();
  }

  public playSecondPortalClose(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running' || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    const seal = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    seal.type = 'triangle';
    seal.frequency.setValueAtTime(320, now);
    seal.frequency.exponentialRampToValueAtTime(42, now + 0.55);
    sg.gain.setValueAtTime(0.001, now);
    sg.gain.linearRampToValueAtTime(0.28, now + 0.03);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    seal.connect(sg);
    sg.connect(this.masterGain);
    seal.start(now);
    seal.stop(now + 0.6);
  }

  public playSecondPortalElectricArc(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running' || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const arc = this.ctx.createOscillator();
    const bp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    arc.type = 'sawtooth';
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2150, now);
    bp.frequency.exponentialRampToValueAtTime(680, now + 0.16);
    bp.Q.value = 3.0;
    arc.frequency.setValueAtTime(1480, now);
    arc.frequency.exponentialRampToValueAtTime(280, now + 0.16);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.095, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    arc.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    arc.start(now);
    arc.stop(now + 0.2);
  }

  private createDarknessReverbBus(): void {
    if (!this.ctx || !this.masterGain || this.darknessReverbNode) return;
    try {
      const sampleRate = this.ctx.sampleRate;
      const dur = 1.45;
      const length = Math.floor(sampleRate * dur);
      const ir = this.ctx.createBuffer(2, length, sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = ir.getChannelData(ch);
        for (let i = 0; i < length; i++) {
          const decay = Math.pow(1 - i / length, 2.6);
          data[i] = (Math.random() * 2 - 1) * decay * 0.45;
        }
      }
      const convolver = this.ctx.createConvolver();
      convolver.buffer = ir;
      const wetGain = this.ctx.createGain();
      wetGain.gain.value = 0.24;
      convolver.connect(wetGain);
      wetGain.connect(this.masterGain);
      this.darknessReverbNode = convolver;
      this.darknessReverbGain = wetGain;
    } catch {
      this.darknessReverbNode = null;
      this.darknessReverbGain = null;
    }
  }

  public preloadDarknessVoices(): void {
    if (this.disposed) return;
    this.preloadDarknessLandingImpact();
    if (!this.darknessVoiceBuffer && !this.darknessVoiceFetchPromise) {
      this.darknessVoiceFetchPromise = (async () => {
        try {
          if (!this.darknessVoiceRawBytes) {
            const res = await fetch(DARKNESS_VOICE_AUDIO_PATH);
            if (!res.ok) throw new Error('Darkness voice fetch failed');
            this.darknessVoiceRawBytes = await res.arrayBuffer();
          }
          if (this.ctx && this.darknessVoiceRawBytes && !this.disposed) {
            const decoded = await this.ctx.decodeAudioData(this.darknessVoiceRawBytes.slice(0));
            if (!this.disposed) {
              this.darknessVoiceBuffer = decoded;
            }
          }
        } catch {
          // Retry on next resume/preload if needed
        } finally {
          this.darknessVoiceFetchPromise = null;
        }
      })();
    }
  }

  public preloadDarknessLandingImpact(): void {
    if (this.disposed) return;
    if (!this.darknessLandingElement && typeof Audio !== 'undefined') {
      try {
        const el = new Audio(DARKNESS_LANDING_IMPACT_AUDIO_PATH);
        el.preload = 'auto';
        el.loop = false;
        this.darknessLandingElement = el;
      } catch {
        // Ignore HTMLAudio fallback init failure
      }
    }
    if (!this.darknessLandingBuffer && !this.darknessLandingFetchPromise) {
      this.darknessLandingFetchPromise = (async () => {
        try {
          if (!this.darknessLandingRawBytes) {
            const res = await fetch(DARKNESS_LANDING_IMPACT_AUDIO_PATH);
            if (!res.ok) throw new Error('Darkness landing impact fetch failed');
            this.darknessLandingRawBytes = await res.arrayBuffer();
          }
          if (this.ctx && this.darknessLandingRawBytes && !this.disposed) {
            const decoded = await this.ctx.decodeAudioData(this.darknessLandingRawBytes.slice(0));
            if (!this.disposed) {
              this.darknessLandingBuffer = decoded;
            }
          }
        } catch {
          // Retry on next resume/preload if needed
        } finally {
          this.darknessLandingFetchPromise = null;
        }
      })();
    }
  }

  public updateSpatialListener(
    pos: { x: number; y: number; z: number },
    fwd: { x: number; y: number; z: number },
    up: { x: number; y: number; z: number },
  ): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const listener = this.ctx.listener;
    if (!listener) return;
    const now = this.ctx.currentTime;
    try {
      if (listener.positionX) {
        listener.positionX.setValueAtTime(pos.x, now);
        listener.positionY.setValueAtTime(pos.y, now);
        listener.positionZ.setValueAtTime(pos.z, now);
        listener.forwardX.setValueAtTime(fwd.x, now);
        listener.forwardY.setValueAtTime(fwd.y, now);
        listener.forwardZ.setValueAtTime(fwd.z, now);
        listener.upX.setValueAtTime(up.x, now);
        listener.upY.setValueAtTime(up.y, now);
        listener.upZ.setValueAtTime(up.z, now);
      } else if (typeof listener.setPosition === 'function') {
        listener.setPosition(pos.x, pos.y, pos.z);
        listener.setOrientation(fwd.x, fwd.y, fwd.z, up.x, up.y, up.z);
      }
    } catch {
      // Ignore spatial listener updates on restricted browsers
    }
  }

  private playSpatialDarknessSlice(
    slice: AudioSliceSpec,
    worldPos: { x: number; y: number; z: number },
    opts: {
      gainValue: number;
      playbackRate: number;
      refDistance: number;
      maxDistance: number;
      rolloff: number;
      reverbMix: number;
      priority: number;
    },
  ): boolean {
    if (!this.ctx || !this.masterGain || this.disposed || this.masterVolume <= 0.01) return false;
    if (this.ctx.state !== 'running') return false;
    if (!this.darknessVoiceBuffer) {
      this.preloadDarknessVoices();
      return false;
    }

    // Enforce global concurrency cap (evict lowest-priority active clip if full)
    if (this.darknessActiveVoices.size >= AudioEngine.MAX_DARKNESS_CONCURRENT_VOICES) {
      let lowest: {
        src: AudioBufferSourceNode;
        gain: GainNode;
        panner?: PannerNode;
        priority: number;
      } | null = null;
      for (const entry of this.darknessActiveVoices) {
        if (!lowest || entry.priority < lowest.priority) {
          lowest = entry;
        }
      }
      if (!lowest || lowest.priority > opts.priority) {
        return false;
      }
      this.fadeOutAndStopVoiceEntry(lowest, 0.08);
    }

    const dur = Math.max(0.1, slice.end - slice.start);
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.darknessVoiceBuffer;
    src.playbackRate.value = opts.playbackRate;

    const gain = this.ctx.createGain();
    const fadeIn = Math.min(0.035, dur * 0.15);
    const fadeOut = Math.min(0.09, dur * 0.24);
    const scaledDuration = dur / Math.max(0.5, opts.playbackRate);
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(opts.gainValue, now + fadeIn);
    gain.gain.setValueAtTime(opts.gainValue, Math.max(now + fadeIn, now + scaledDuration - fadeOut));
    gain.gain.exponentialRampToValueAtTime(0.0005, now + scaledDuration);

    let panner: PannerNode | undefined;
    try {
      panner = this.ctx.createPanner();
      panner.panningModel = 'HRTF';
      panner.distanceModel = 'inverse';
      panner.refDistance = opts.refDistance;
      panner.maxDistance = opts.maxDistance;
      panner.rolloffFactor = opts.rolloff;
      if (panner.positionX) {
        panner.positionX.setValueAtTime(worldPos.x, now);
        panner.positionY.setValueAtTime(worldPos.y, now);
        panner.positionZ.setValueAtTime(worldPos.z, now);
      } else if (typeof panner.setPosition === 'function') {
        panner.setPosition(worldPos.x, worldPos.y, worldPos.z);
      }
      src.connect(gain);
      gain.connect(panner);
      panner.connect(this.masterGain);
      if (this.darknessReverbNode && opts.reverbMix > 0) {
        const wet = this.ctx.createGain();
        wet.gain.value = opts.reverbMix;
        panner.connect(wet);
        wet.connect(this.darknessReverbNode);
      }
    } catch {
      src.connect(gain);
      gain.connect(this.masterGain);
    }

    const entry = { src, gain, panner, priority: opts.priority };
    this.darknessActiveVoices.add(entry);
    src.onended = () => {
      this.darknessActiveVoices.delete(entry);
    };
    src.start(now, slice.start, dur + 0.02);
    return true;
  }

  private fadeOutAndStopVoiceEntry(
    entry: {
      src: AudioBufferSourceNode;
      gain: GainNode;
      panner?: PannerNode;
      priority: number;
    },
    fadeSec: number,
  ): void {
    this.darknessActiveVoices.delete(entry);
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    try {
      entry.gain.gain.cancelScheduledValues(now);
      entry.gain.gain.setValueAtTime(Math.max(0.001, entry.gain.gain.value), now);
      entry.gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.03, fadeSec));
      entry.src.stop(now + Math.max(0.04, fadeSec) + 0.02);
    } catch {
      try {
        entry.src.stop();
      } catch {
        // Ignore
      }
    }
  }

  public playDarknessEntranceScreamOnce(
    sequenceId: string,
    worldPos: { x: number; y: number; z: number },
  ): void {
    if (this.disposed || this.darknessEntranceSeqId === sequenceId) return;
    this.darknessEntranceSeqId = sequenceId;
    this.resume();
    this.preloadDarknessVoices();
    const played = this.playSpatialDarknessSlice(DARKNESS_ENTRANCE_SCREAM_SLICE, worldPos, {
      gainValue: 1.05,
      playbackRate: 0.9,
      refDistance: 12,
      maxDistance: 95,
      rolloff: 1.0,
      reverbMix: 0.42,
      priority: 10,
    });
    if (!played) {
      // Allow delayed retry within the same intro if buffer hadn't finished decoding yet
      window.setTimeout(() => {
        if (this.disposed || this.darknessEntranceSeqId !== sequenceId) return;
        this.playSpatialDarknessSlice(DARKNESS_ENTRANCE_SCREAM_SLICE, worldPos, {
          gainValue: 1.05,
          playbackRate: 0.9,
          refDistance: 12,
          maxDistance: 95,
          rolloff: 1.0,
          reverbMix: 0.42,
          priority: 10,
        });
      }, 220);
    }
  }

  public resetDarknessEntranceSequence(): void {
    this.darknessEntranceSeqId = null;
    this.darknessLandingSeqId = null;
  }

  public stopDarknessLandingImpact(fadeSec = 0.2): void {
    if (this.darknessLandingElement) {
      try {
        this.darknessLandingElement.pause();
        this.darknessLandingElement.currentTime = 0;
      } catch {
        // Ignore
      }
    }
    const src = this.darknessLandingActiveSource;
    const g = this.darknessLandingActiveGain;
    this.darknessLandingActiveSource = null;
    this.darknessLandingActiveGain = null;
    if (src && g && this.ctx) {
      const now = this.ctx.currentTime;
      try {
        g.gain.cancelScheduledValues(now);
        g.gain.setValueAtTime(Math.max(0.001, g.gain.value), now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.04, fadeSec));
        src.stop(now + Math.max(0.05, fadeSec) + 0.02);
      } catch {
        try {
          src.stop();
        } catch {
          // Ignore
        }
      }
    }
  }

  public playDarknessLandingImpactOnce(
    sequenceId: string,
    worldPos: { x: number; y: number; z: number },
  ): void {
    if (this.disposed || this.darknessLandingSeqId === sequenceId) return;
    this.darknessLandingSeqId = sequenceId;
    this.resume();
    this.preloadDarknessLandingImpact();
    if (this.masterVolume <= 0.01) return;

    // Prevent audio overlap with any previous landing impact instance
    this.stopDarknessLandingImpact(0.05);

    const triggerPlayback = (): boolean => {
      if (this.disposed || !this.ctx || !this.masterGain || this.ctx.state !== 'running') {
        return false;
      }
      if (!this.darknessLandingBuffer) return false;

      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.darknessLandingBuffer;
      src.playbackRate.value = 0.96;

      // Deep sub-bass warmth without muddying highs
      const lowShelf = this.ctx.createBiquadFilter();
      lowShelf.type = 'lowshelf';
      lowShelf.frequency.value = 78;
      lowShelf.gain.value = 4.2;

      const dryGain = this.ctx.createGain();
      dryGain.gain.setValueAtTime(0.95, now);

      // Gentle master limiter so bass + reverb/echo remain punchy and distortion-free
      const limiter = this.ctx.createDynamicsCompressor();
      limiter.threshold.value = -3.5;
      limiter.knee.value = 6.0;
      limiter.ratio.value = 6.0;
      limiter.attack.value = 0.002;
      limiter.release.value = 0.18;

      src.connect(lowShelf);
      lowShelf.connect(dryGain);

      // Controlled spatial attenuation centered at landing crater
      let outNode: AudioNode = limiter;
      try {
        const panner = this.ctx.createPanner();
        panner.panningModel = 'HRTF';
        panner.distanceModel = 'inverse';
        panner.refDistance = 18;
        panner.maxDistance = 120;
        panner.rolloffFactor = 0.55;
        if (panner.positionX) {
          panner.positionX.setValueAtTime(worldPos.x, now);
          panner.positionY.setValueAtTime(worldPos.y, now);
          panner.positionZ.setValueAtTime(worldPos.z, now);
        } else if (typeof panner.setPosition === 'function') {
          panner.setPosition(worldPos.x, worldPos.y, worldPos.z);
        }
        limiter.connect(panner);
        panner.connect(this.masterGain);
        outNode = limiter;
      } catch {
        limiter.connect(this.masterGain);
      }

      dryGain.connect(outNode);

      // Controlled echo / cavern reverb tail layer
      if (this.darknessReverbNode) {
        const reverbSend = this.ctx.createGain();
        reverbSend.gain.value = 0.28;
        lowShelf.connect(reverbSend);
        reverbSend.connect(this.darknessReverbNode);
      }

      try {
        const echoDelay = this.ctx.createDelay(1.0);
        echoDelay.delayTime.value = 0.21;
        const echoTone = this.ctx.createBiquadFilter();
        echoTone.type = 'lowpass';
        echoTone.frequency.value = 780;
        const echoFb = this.ctx.createGain();
        echoFb.gain.value = 0.18;
        const echoOut = this.ctx.createGain();
        echoOut.gain.value = 0.16;

        lowShelf.connect(echoDelay);
        echoDelay.connect(echoTone);
        echoTone.connect(echoOut);
        echoOut.connect(outNode);
        echoTone.connect(echoFb);
        echoFb.connect(echoDelay);
      } catch {
        // Ignore optional echo node failures
      }

      this.darknessLandingActiveSource = src;
      this.darknessLandingActiveGain = dryGain;
      src.onended = () => {
        if (this.darknessLandingActiveSource === src) {
          this.darknessLandingActiveSource = null;
          this.darknessLandingActiveGain = null;
        }
      };
      src.start(now, 0);
      return true;
    };

    if (triggerPlayback()) return;

    // Fallback to preloaded HTMLAudioElement if Web Audio decode isn't finished yet
    if (this.darknessLandingElement) {
      try {
        this.darknessLandingElement.volume = Math.min(1, this.masterVolume * 0.88);
        this.darknessLandingElement.currentTime = 0;
        const playPromise = this.darknessLandingElement.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            window.setTimeout(() => {
              if (!this.disposed && this.darknessLandingSeqId === sequenceId) {
                triggerPlayback();
              }
            }, 140);
          });
        }
        return;
      } catch {
        // Retry Web Audio shortly
      }
    }

    window.setTimeout(() => {
      if (!this.disposed && this.darknessLandingSeqId === sequenceId) {
        triggerPlayback();
      }
    }, 150);
  }

  public playDarknessFireSfx(
    kind: 'breath' | 'launch' | 'burst' | 'dash',
    worldPos?: { x: number; y: number; z: number },
  ): void {
    if (this.disposed || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;

    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const minCd = kind === 'burst' ? 140 : kind === 'launch' ? 120 : 280;
    const prev = this.darknessFireLastAtMs.get(kind) ?? 0;
    if (nowMs - prev < minCd) return;
    this.darknessFireLastAtMs.set(kind, nowMs);

    const now = this.ctx.currentTime;
    const dur = kind === 'breath' ? 0.95 : kind === 'dash' ? 0.42 : kind === 'burst' ? 0.52 : 0.28;

    let dest: AudioNode = this.masterGain;
    if (worldPos) {
      try {
        const panner = this.ctx.createPanner();
        panner.panningModel = 'HRTF';
        panner.distanceModel = 'inverse';
        panner.refDistance = 9;
        panner.maxDistance = 85;
        panner.rolloffFactor = 1.05;
        if (panner.positionX) {
          panner.positionX.setValueAtTime(worldPos.x, now);
          panner.positionY.setValueAtTime(worldPos.y, now);
          panner.positionZ.setValueAtTime(worldPos.z, now);
        } else if (typeof panner.setPosition === 'function') {
          panner.setPosition(worldPos.x, worldPos.y, worldPos.z);
        }
        panner.connect(this.masterGain);
        dest = panner;
      } catch {
        dest = this.masterGain;
      }
    }

    if (this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      noise.loop = true;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = kind === 'breath' ? 1.15 : 0.95;
      bp.frequency.setValueAtTime(kind === 'burst' ? 520 : kind === 'breath' ? 420 : 680, now);
      bp.frequency.exponentialRampToValueAtTime(
        kind === 'burst' ? 160 : kind === 'breath' ? 760 : 240,
        now + dur,
      );
      const ng = this.ctx.createGain();
      const peak = kind === 'breath' ? 0.42 : kind === 'burst' ? 0.46 : 0.34;
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(peak, now + 0.045);
      ng.gain.exponentialRampToValueAtTime(0.0005, now + dur);
      noise.connect(bp);
      bp.connect(ng);
      ng.connect(dest);
      noise.start(now, Math.random() * 1.2, dur + 0.04);
    }

    // Sub punch for fire burst / dash
    if (kind === 'burst' || kind === 'dash') {
      const osc = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(kind === 'burst' ? 135 : 175, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + dur * 0.85);
      og.gain.setValueAtTime(0.001, now);
      og.gain.linearRampToValueAtTime(0.24, now + 0.02);
      og.gain.exponentialRampToValueAtTime(0.0005, now + dur * 0.9);
      osc.connect(og);
      og.connect(dest);
      osc.start(now);
      osc.stop(now + dur);
    }
  }

  public playDarknessEvadeSfx(worldPos: { x: number; y: number; z: number }): void {
    if (this.disposed || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    if (this.masterVolume <= 0.01) return;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prev = this.darknessFireLastAtMs.get('evade') ?? 0;
    if (nowMs - prev < 260) return;
    this.darknessFireLastAtMs.set('evade', nowMs);

    const now = this.ctx.currentTime;
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(980, now);
      hp.frequency.exponentialRampToValueAtTime(320, now + 0.24);
      hp.Q.value = 1.6;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.28, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.25);
      src.connect(hp);
      hp.connect(g);
      try {
        const panner = this.ctx.createPanner();
        panner.panningModel = 'HRTF';
        panner.refDistance = 9;
        panner.maxDistance = 80;
        if (panner.positionX) {
          panner.positionX.setValueAtTime(worldPos.x, now);
          panner.positionY.setValueAtTime(worldPos.y, now);
          panner.positionZ.setValueAtTime(worldPos.z, now);
        }
        g.connect(panner);
        panner.connect(this.masterGain);
      } catch {
        g.connect(this.masterGain);
      }
      src.start(now, Math.random() * 1.5, 0.27);
    }
  }

  public playDarknessVoice(
    category: DarknessVoiceCategory,
    worldPos: { x: number; y: number; z: number },
    force = false,
  ): void {
    if (this.disposed || this.masterVolume <= 0.01) return;
    this.preloadDarknessVoices();
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const cooldownMs = DARKNESS_CATEGORY_COOLDOWN_MS[category] ?? 1400;
    const lastMs = this.darknessLastPlayedAtMs.get(category) ?? 0;
    if (!force && nowMs - lastMs < cooldownMs) return;

    const list = DARKNESS_VOICE_SLICES[category];
    if (!list || list.length === 0) return;

    const prevIdx = this.darknessLastSliceIdx.get(category) ?? -1;
    let pick = Math.floor(Math.random() * list.length);
    if (list.length > 1 && pick === prevIdx) {
      pick = (pick + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length;
    }
    this.darknessLastSliceIdx.set(category, pick);
    this.darknessLastPlayedAtMs.set(category, nowMs);

    const isHeavy = category === 'heavy-roar' || category === 'phase-roar';
    const isMinion = category === 'minion-grunt';
    const baseRate = isMinion ? 1.04 : isHeavy ? 0.9 : 0.97;
    const playbackRate = baseRate + (Math.random() - 0.5) * 0.12;
    const baseGain = isMinion ? 0.62 : category === 'low-growl' ? 0.72 : isHeavy ? 0.98 : 0.86;
    const gainValue = baseGain * (0.92 + Math.random() * 0.16);
    const priority =
      category === 'phase-roar'
        ? 9
        : category === 'heavy-roar' || category === 'summon-sound'
          ? 7
          : category === 'ability-vocalization' || category === 'short-scream'
            ? 5
            : isMinion
              ? 2
              : 3;

    this.playSpatialDarknessSlice(list[pick], worldPos, {
      gainValue,
      playbackRate,
      refDistance: isMinion ? 5 : 11,
      maxDistance: isMinion ? 48 : 88,
      rolloff: isMinion ? 1.35 : 1.05,
      reverbMix: isMinion ? 0.16 : 0.34,
      priority,
    });
  }

  public stopAllDarknessVoices(fadeSec = 0.25): void {
    const entries = Array.from(this.darknessActiveVoices);
    for (const entry of entries) {
      this.fadeOutAndStopVoiceEntry(entry, fadeSec);
    }
    this.stopDarknessLandingImpact(fadeSec);
  }

  public preloadIntroCinematicMusic(): void {
    if (this.disposed) return;
    if (!this.introMusicElement && typeof Audio !== 'undefined') {
      try {
        const el = new Audio(INTRO_CINEMATIC_MUSIC_PATH);
        el.preload = 'auto';
        el.loop = false;
        this.introMusicElement = el;
      } catch {
        // Ignore HTMLAudioElement creation failure
      }
    }
    if (!this.introMusicBuffer && !this.introMusicFetchPromise) {
      this.introMusicFetchPromise = (async () => {
        try {
          if (!this.introMusicRawBytes) {
            const res = await fetch(INTRO_CINEMATIC_MUSIC_PATH);
            if (!res.ok) return;
            const contentType = res.headers.get('content-type') || '';
            if (contentType.includes('text/html')) return;
            this.introMusicRawBytes = await res.arrayBuffer();
          }
          if (this.ctx && this.introMusicRawBytes && !this.disposed) {
            const decoded = await this.ctx.decodeAudioData(this.introMusicRawBytes.slice(0));
            if (!this.disposed) {
              this.introMusicBuffer = decoded;
              if (this.introMusicWantStart && !this.introMusicPlaying && this.ctx.state === 'running') {
                this.startIntroCinematicAudio(this.introMusicOffsetSec, true);
              }
            }
          }
        } catch {
          // Keep HTMLAudioElement playback available
        } finally {
          this.introMusicFetchPromise = null;
        }
      })();
    }
  }

  private getIntroMusicTargetGain(): number {
    if (this.masterVolume <= 0.01) return 0;
    return 0.72;
  }

  private syncIntroCinematicMix(): void {
    if (this.introMusicGain && this.ctx) {
      this.introMusicGain.gain.setTargetAtTime(
        this.getIntroMusicTargetGain(),
        this.ctx.currentTime,
        0.08,
      );
    }
    if (this.introMusicElement) {
      this.introMusicElement.volume = Math.min(
        1,
        Math.max(0, this.getIntroMusicTargetGain() * this.masterVolume),
      );
    }
  }

  public startIntroCinematicAudio(offsetSec = 0, fromResume = false): void {
    if (this.disposed) return;
    this.introMusicWantStart = true;
    this.introMusicOffsetSec = Math.max(0, offsetSec);
    this.preloadIntroCinematicMusic();

    if (!fromResume) {
      this.resume();
    }
    if (this.introMusicPlaying) return;

    // 1. Prefer Web Audio buffer playback when AudioContext is running and decoded
    if (this.ctx && this.masterGain && this.ctx.state === 'running' && this.introMusicBuffer) {
      try {
        if (this.introMusicElement && !this.introMusicElement.paused) {
          this.introMusicElement.pause();
        }
        const src = this.ctx.createBufferSource();
        src.buffer = this.introMusicBuffer;
        src.loop = false;

        const gain = this.ctx.createGain();
        const targetGain = this.getIntroMusicTargetGain();
        gain.gain.setValueAtTime(0.001, this.ctx.currentTime);
        gain.gain.linearRampToValueAtTime(
          Math.max(0.001, targetGain),
          this.ctx.currentTime + 0.12,
        );

        src.connect(gain);
        gain.connect(this.masterGain);

        const maxOffset = Math.max(0, this.introMusicBuffer.duration - 0.05);
        const startOffset = Math.min(Math.max(0, this.introMusicOffsetSec), maxOffset);
        src.start(0, startOffset);

        this.introMusicStartCtxTime = this.ctx.currentTime;
        this.introMusicStartOffsetSec = startOffset;
        this.introMusicSource = src;
        this.introMusicGain = gain;
        this.introMusicPlaying = true;
        src.onended = () => {
          if (this.introMusicSource === src) {
            this.introMusicSource = null;
          }
        };
        this.syncAmbientGain();
        return;
      } catch {
        this.introMusicSource = null;
      }
    }

    // 2. HTMLAudioElement direct playback (works immediately while buffer decodes or if ctx suspended)
    if (typeof Audio !== 'undefined') {
      try {
        if (!this.introMusicElement) {
          const el = new Audio(INTRO_CINEMATIC_MUSIC_PATH);
          el.preload = 'auto';
          el.loop = false;
          this.introMusicElement = el;
        }
        const el = this.introMusicElement;
        el.loop = false;
        el.volume = Math.min(
          1,
          Math.max(0, this.getIntroMusicTargetGain() * this.masterVolume),
        );
        const seekTarget = Math.max(0, this.introMusicOffsetSec);
        if (seekTarget > 0.05) {
          try {
            if (el.readyState >= 1) {
              el.currentTime = seekTarget;
            } else {
              const onMeta = () => {
                el.removeEventListener('loadedmetadata', onMeta);
                try {
                  el.currentTime = Math.max(0, this.introMusicOffsetSec);
                } catch {
                  // Ignore
                }
              };
              el.addEventListener('loadedmetadata', onMeta);
            }
          } catch {
            // Ignore seek before metadata
          }
        } else {
          try {
            el.currentTime = 0;
          } catch {
            // Ignore
          }
        }
        el.play()
          .then(() => {
            if (this.introMusicWantStart) {
              this.introMusicPlaying = true;
              this.syncAmbientGain();
            }
          })
          .catch(() => {
            this.introMusicPlaying = false;
          });
      } catch {
        // Autoplay blocked until user taps screen
      }
    }
  }

  public isIntroAudioSuspended(): boolean {
    if (this.disposed || !this.introMusicWantStart) return false;
    return !this.introMusicPlaying;
  }

  public getIntroMusicPlaybackSec(): number | null {
    if (!this.introMusicPlaying) return null;
    if (this.introMusicSource && this.ctx) {
      return Math.max(
        0,
        this.introMusicStartOffsetSec + (this.ctx.currentTime - this.introMusicStartCtxTime),
      );
    }
    if (this.introMusicElement && !this.introMusicElement.paused && !this.introMusicElement.ended) {
      return Math.max(0, this.introMusicElement.currentTime);
    }
    return null;
  }

  public setIntroCinematicIntensity(_intensity: 'night' | 'gate' | 'climax'): void {
    // Maintained for API compatibility; trailer uses full-spectrum attached score.
  }

  public setIntroNarrationDucked(_ducked: boolean): void {
    // No narrator voiceover or ducking during the trailer.
  }

  public updateIntroPlaybackElapsed(elapsedSec: number): void {
    this.introMusicOffsetSec = Math.max(0, elapsedSec);
  }

  public playIntroNarrationPromptTone(): void {
    // No narration prompt tone during the trailer.
  }

  public triggerIntroCue(_cue: IntroCueEventId): void {
    // No extra music, fanfare, or human/monster voices during the 60s trailer.
  }

  public stopIntroCinematicAudio(): void {
    this.introMusicWantStart = false;
    this.introMusicPlaying = false;
    this.introMusicOffsetSec = 0;
    this.introMusicStartCtxTime = 0;
    this.introMusicStartOffsetSec = 0;

    if (this.introMusicSource) {
      try {
        this.introMusicSource.onended = null;
        this.introMusicSource.stop();
      } catch {
        // Ignore
      }
      this.introMusicSource = null;
    }
    if (this.introMusicGain) {
      try {
        this.introMusicGain.disconnect();
      } catch {
        // Ignore
      }
      this.introMusicGain = null;
    }
    if (this.introMusicElement) {
      try {
        this.introMusicElement.pause();
        this.introMusicElement.currentTime = 0;
      } catch {
        // Ignore
      }
    }
    this.stopDarknessLandingImpact(0.15);
    this.stopAllDarknessVoices(0.15);
    this.syncAmbientGain();
  }

  // ============================================================================
  // ASTRAL TITAN PORTAL BATTLE MUSIC (dedicated Pixabay MP3, seamless loop)
  // Zero procedural fallback music and zero human voice lines.
  // Fails silently with no console noise if /public/assets/aistudio/astral-titan-battle.mp3
  // has not been placed yet.
  // ============================================================================
  public setAstralDimensionAmbienceMuted(muted: boolean): void {
    if (this.astralDimensionAmbienceMuted === muted) return;
    this.astralDimensionAmbienceMuted = muted;
    this.syncAmbientGain();
  }

  public isAstralTitanMusicMissing(): boolean {
    return this.astralMusicMissing;
  }

  public preloadAstralTitanMusic(): void {
    if (this.disposed || this.astralMusicMissing) return;
    if (this.astralMusicBuffer || this.astralMusicFetchPromise) return;

    this.astralMusicFetchPromise = (async () => {
      try {
        if (!this.astralMusicRawBytes) {
          const res = await fetch(ASTRAL_TITAN_MUSIC_PATH, { cache: 'force-cache' });
          if (!res.ok) {
            this.astralMusicMissing = true;
            this.astralMusicElement = null;
            return;
          }
          const ct = (res.headers.get('content-type') || '').toLowerCase();
          // Guard against Vite SPA fallback returning index.html for a missing file
          if (ct.includes('text/html') || ct.includes('application/json')) {
            this.astralMusicMissing = true;
            this.astralMusicElement = null;
            return;
          }
          const bytes = await res.arrayBuffer();
          if (bytes.byteLength < 1024) {
            this.astralMusicMissing = true;
            this.astralMusicElement = null;
            return;
          }
          this.astralMusicRawBytes = bytes;
        }

        if (this.ctx && this.astralMusicRawBytes && !this.disposed) {
          const decoded = await this.ctx.decodeAudioData(this.astralMusicRawBytes.slice(0));
          if (!this.disposed) {
            this.astralMusicBuffer = decoded;
            if (this.astralMusicWantStart && !this.astralMusicPaused && !this.astralMusicSource) {
              if (this.astralMusicElement && !this.astralMusicElement.paused) {
                if (this.astralMusicElement.currentTime > 0) {
                  this.astralMusicPauseOffset = this.astralMusicElement.currentTime;
                }
                try {
                  this.astralMusicElement.pause();
                } catch {
                  // Ignore
                }
              }
              this.astralMusicPlaying = false;
              this.startAstralTitanMusic(true);
            }
          }
        }
      } catch {
        this.astralMusicMissing = true;
        this.astralMusicElement = null;
      } finally {
        this.astralMusicFetchPromise = null;
      }
    })();
  }

  private clearAstralFadeTimers(): void {
    if (this.astralFadeTimer !== null) {
      window.clearInterval(this.astralFadeTimer);
      this.astralFadeTimer = null;
    }
    if (this.astralStopTimeout !== null) {
      window.clearTimeout(this.astralStopTimeout);
      this.astralStopTimeout = null;
    }
  }

  private syncAstralTitanMusicMix(): void {
    if (!this.astralMusicWantStart && !this.astralMusicPlaying) return;
    const baseGain = 0.62;
    if (this.astralMusicGain && this.ctx) {
      this.astralMusicGain.gain.setTargetAtTime(baseGain, this.ctx.currentTime, 0.16);
    }
    if (this.astralMusicElement && this.astralFadeTimer === null) {
      try {
        this.astralMusicElement.volume = Math.min(1, Math.max(0, baseGain * this.masterVolume));
      } catch {
        // Ignore
      }
    }
  }

  public startAstralTitanMusic(resumeFromPause = false): void {
    if (this.disposed) return;
    this.clearAstralFadeTimers();
    this.astralMusicWantStart = true;
    this.astralMusicPaused = false;
    this.astralDimensionAmbienceMuted = true;
    if (!resumeFromPause) {
      this.astralMusicPauseOffset = 0;
    }
    this.syncAmbientGain();

    if (this.astralMusicMissing || this.astralMusicPlaying) return;

    // Trigger preload/decode if needed (only uses the dedicated Pixabay MP3)
    if (!this.astralMusicBuffer && !this.astralMusicFetchPromise) {
      this.preloadAstralTitanMusic();
    }

    // Prefer gapless Web Audio API loop when decoded buffer is ready
    if (this.ctx && this.masterGain && this.astralMusicBuffer && this.ctx.state === 'running') {
      try {
        if (this.astralMusicElement) {
          try {
            this.astralMusicElement.pause();
          } catch {
            // Ignore
          }
        }
        const src = this.ctx.createBufferSource();
        src.buffer = this.astralMusicBuffer;
        src.loop = true;

        const gain = this.ctx.createGain();
        const now = this.ctx.currentTime;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.62, now + 0.7);

        src.connect(gain);
        gain.connect(this.masterGain);

        const offset =
          this.astralMusicPauseOffset % Math.max(0.1, this.astralMusicBuffer.duration);
        src.start(now, offset);

        this.astralMusicSource = src;
        this.astralMusicGain = gain;
        this.astralMusicStartTime = now - offset;
        this.astralMusicPlaying = true;
        return;
      } catch {
        this.astralMusicSource = null;
      }
    }

    // HTMLAudioElement fallback only when raw bytes already verified to exist (never triggers 404 errors)
    if (this.astralMusicRawBytes && !this.astralMusicMissing && typeof Audio !== 'undefined') {
      try {
        if (!this.astralMusicElement) {
          const el = new Audio(ASTRAL_TITAN_MUSIC_PATH);
          el.loop = true;
          el.preload = 'auto';
          this.astralMusicElement = el;
        }
        const el = this.astralMusicElement;
        el.loop = true;
        if (this.astralMusicPauseOffset > 0 && Math.abs(el.currentTime - this.astralMusicPauseOffset) > 0.25) {
          try {
            el.currentTime = this.astralMusicPauseOffset;
          } catch {
            // Ignore
          }
        }
        el.volume = Math.min(1, Math.max(0, 0.62 * this.masterVolume));
        el.play()
          .then(() => {
            if (!this.astralMusicWantStart || this.astralMusicPaused) {
              try {
                el.pause();
              } catch {
                // Ignore
              }
            }
          })
          .catch(() => {
            this.astralMusicPlaying = false;
          });
        this.astralMusicPlaying = true;
      } catch {
        this.astralMusicPlaying = false;
      }
    }
  }

  public setAstralTitanMusicPaused(paused: boolean): void {
    if (!this.astralMusicWantStart) return;
    if (paused === this.astralMusicPaused) return;
    this.astralMusicPaused = paused;
    if (paused) {
      if (this.astralMusicSource && this.ctx && this.astralMusicBuffer) {
        this.astralMusicPauseOffset =
          (this.ctx.currentTime - this.astralMusicStartTime) %
          Math.max(0.1, this.astralMusicBuffer.duration);
        try {
          this.astralMusicSource.stop();
        } catch {
          // Ignore
        }
        this.astralMusicSource = null;
      } else if (this.astralMusicElement && this.astralMusicElement.currentTime > 0) {
        this.astralMusicPauseOffset = this.astralMusicElement.currentTime;
      }
      if (this.astralMusicElement) {
        try {
          this.astralMusicElement.pause();
        } catch {
          // Ignore
        }
      }
      this.astralMusicPlaying = false;
    } else if (!this.astralMusicPlaying) {
      this.startAstralTitanMusic(true);
    }
  }

  public stopAstralTitanMusic(immediate = false, keepAmbienceMuted = false): void {
    this.clearAstralFadeTimers();
    this.astralMusicWantStart = false;
    this.astralMusicPaused = false;
    this.astralMusicPauseOffset = 0;
    this.astralMusicPlaying = false;
    if (!keepAmbienceMuted) {
      this.astralDimensionAmbienceMuted = false;
    }

    if (immediate) {
      if (this.astralMusicSource) {
        try {
          this.astralMusicSource.stop();
        } catch {
          // Ignore
        }
        this.astralMusicSource = null;
      }
      this.astralMusicGain = null;
      if (this.astralMusicElement) {
        try {
          this.astralMusicElement.pause();
          this.astralMusicElement.currentTime = 0;
        } catch {
          // Ignore
        }
      }
      this.syncAmbientGain();
      return;
    }

    if (this.astralMusicSource && this.astralMusicGain && this.ctx) {
      const srcToStop = this.astralMusicSource;
      const gainToFade = this.astralMusicGain;
      this.astralMusicSource = null;
      this.astralMusicGain = null;
      try {
        const now = this.ctx.currentTime;
        gainToFade.gain.cancelScheduledValues(now);
        gainToFade.gain.setValueAtTime(Math.max(0.0001, gainToFade.gain.value), now);
        gainToFade.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
      } catch {
        // Ignore
      }
      this.astralStopTimeout = window.setTimeout(() => {
        try {
          srcToStop.stop();
        } catch {
          // Ignore
        }
        this.astralStopTimeout = null;
      }, 600);
    }

    if (this.astralMusicElement) {
      const el = this.astralMusicElement;
      const startVol = el.volume;
      let step = 0;
      this.astralFadeTimer = window.setInterval(() => {
        step++;
        const ratio = Math.max(0, 1 - step / 10);
        try {
          el.volume = startVol * ratio;
        } catch {
          // Ignore
        }
        if (step >= 10) {
          this.clearAstralFadeTimers();
          try {
            el.pause();
            el.currentTime = 0;
          } catch {
            // Ignore
          }
        }
      }, 50);
    }

    this.syncAmbientGain();
  }

  public setMilitaryAudioSettings(volume: number, muted: boolean): void {
    this.militarySfxVolume = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0.85));
    this.militarySfxMuted = Boolean(muted);
    if (this.militaryGain && this.ctx) {
      const target = this.militarySfxMuted ? 0 : this.militarySfxVolume;
      this.militaryGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.03);
    }
  }

  private getMilitaryOut(): AudioNode | null {
    return this.militaryGain ?? this.masterGain;
  }

  public playArmoryDrawer(open: boolean): void {
    const out = this.getMilitaryOut();
    if (!this.ctx || !out || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 3.2;
    filter.frequency.setValueAtTime(open ? 620 : 940, now);
    filter.frequency.exponentialRampToValueAtTime(open ? 1280 : 420, now + 0.16);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(now);
    src.stop(now + 0.21);

    const clack = this.ctx.createOscillator();
    const cGain = this.ctx.createGain();
    clack.type = 'triangle';
    clack.frequency.setValueAtTime(open ? 320 : 210, now + 0.08);
    clack.frequency.exponentialRampToValueAtTime(open ? 520 : 120, now + 0.16);
    cGain.gain.setValueAtTime(0.09, now + 0.08);
    cGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    clack.connect(cGain);
    cGain.connect(out);
    clack.start(now + 0.08);
    clack.stop(now + 0.2);
  }

  public playCommandTerminalBeep(): void {
    const out = this.getMilitaryOut();
    if (!this.ctx || !out) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(740, now);
    osc.frequency.exponentialRampToValueAtTime(1120, now + 0.08);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playMilitarySiren(): void {
    const out = this.getMilitaryOut();
    if (!this.ctx || !out) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const t0 = now + i * 0.95;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(420, t0);
      osc.frequency.linearRampToValueAtTime(860, t0 + 0.45);
      osc.frequency.linearRampToValueAtTime(410, t0 + 0.9);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.14, t0 + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.92);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 950;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.94);
    }
  }

  public playMissileLaunch(orbital = false): void {
    const out = this.getMilitaryOut();
    if (!this.ctx || !out || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const dur = orbital ? 1.55 : 1.05;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(orbital ? 2200 : 1750, now);
    filter.frequency.exponentialRampToValueAtTime(200, now + dur);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(orbital ? 0.42 : 0.3, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(now);
    src.stop(now + dur + 0.04);

    const osc = this.ctx.createOscillator();
    const oGain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(orbital ? 310 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.78);
    oGain.gain.setValueAtTime(0.24, now);
    oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);
    osc.connect(oGain);
    oGain.connect(out);
    osc.start(now);
    osc.stop(now + 0.82);
  }

  public playMissileExplosion(heavy = false): void {
    const out = this.getMilitaryOut();
    if (!this.ctx || !out || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const dur = heavy ? 1.8 : 1.15;

    // Deep explosion rumble noise
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(heavy ? 1200 : 1450, now);
    filter.frequency.exponentialRampToValueAtTime(65, now + dur);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(heavy ? 0.56 : 0.38, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(now);
    src.stop(now + dur + 0.05);

    // High-energy shockwave crackle layer
    const crackle = this.ctx.createBufferSource();
    crackle.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(2400, now);
    hp.frequency.exponentialRampToValueAtTime(520, now + 0.45);
    const cGain = this.ctx.createGain();
    cGain.gain.setValueAtTime(heavy ? 0.28 : 0.18, now);
    cGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);
    crackle.connect(hp);
    hp.connect(cGain);
    cGain.connect(out);
    crackle.start(now);
    crackle.stop(now + 0.48);

    // Cinematic sub-bass punch
    const sub = this.ctx.createOscillator();
    const sGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(heavy ? 108 : 132, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + 0.72);
    sGain.gain.setValueAtTime(heavy ? 0.48 : 0.32, now);
    sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.76);
    sub.connect(sGain);
    sGain.connect(out);
    sub.start(now);
    sub.stop(now + 0.78);
  }

  public playBuildingCollapse(fullCollapse = false): void {
    const out = this.getMilitaryOut();
    if (!this.ctx || !out || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    // 1. Sharp concrete/stone fracture cracks (3 staggered bursts)
    const crackOffsets = fullCollapse ? [0, 0.14, 0.31, 0.49] : [0, 0.16];
    for (let i = 0; i < crackOffsets.length; i++) {
      const t0 = now + crackOffsets[i];
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1650 - i * 240, t0);
      bp.Q.value = 1.6;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(fullCollapse ? 0.32 : 0.2, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.19);
      src.connect(bp);
      bp.connect(g);
      g.connect(out);
      src.start(t0);
      src.stop(t0 + 0.21);
    }

    // 2. Heavy structural crumbling & masonry collapse thud
    const dur = fullCollapse ? 1.45 : 0.72;
    const rumble = this.ctx.createBufferSource();
    rumble.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(fullCollapse ? 680 : 520, now + 0.05);
    lp.frequency.exponentialRampToValueAtTime(55, now + dur);
    const rg = this.ctx.createGain();
    rg.gain.setValueAtTime(0.001, now);
    rg.gain.linearRampToValueAtTime(fullCollapse ? 0.44 : 0.26, now + 0.08);
    rg.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    rumble.connect(lp);
    lp.connect(rg);
    rg.connect(out);
    rumble.start(now);
    rumble.stop(now + dur + 0.04);

    if (fullCollapse) {
      const thud = this.ctx.createOscillator();
      const tg = this.ctx.createGain();
      thud.type = 'triangle';
      thud.frequency.setValueAtTime(92, now + 0.12);
      thud.frequency.exponentialRampToValueAtTime(28, now + 0.85);
      tg.gain.setValueAtTime(0.32, now + 0.12);
      tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.88);
      thud.connect(tg);
      tg.connect(out);
      thud.start(now + 0.12);
      thud.stop(now + 0.9);
    }
  }

  public preloadGojoUnlimitedVoidAudio(): void {
    if (this.disposed || this.gojoInfinityMissing) return;
    if (!this.gojoVoidAudioEl && typeof Audio !== 'undefined') {
      try {
        const el = new Audio(GOJO_UNLIMITED_VOID_AUDIO_PATH);
        el.preload = 'auto';
        el.loop = false;
        el.volume = Math.max(0, Math.min(1, this.masterVolume * 0.95));
        this.gojoVoidAudioEl = el;
      } catch {
        // Ignore audio element setup errors
      }
    }
    if (this.gojoInfinityBuffer || this.gojoInfinityFetchPromise) return;
    this.gojoInfinityFetchPromise = (async () => {
      try {
        if (!this.gojoInfinityRawBytes) {
          const res = await fetch(GOJO_UNLIMITED_VOID_AUDIO_PATH, { cache: 'force-cache' });
          if (!res.ok) {
            this.gojoInfinityMissing = true;
            return;
          }
          const ct = (res.headers.get('content-type') || '').toLowerCase();
          if (ct.includes('text/html') || ct.includes('application/json')) {
            this.gojoInfinityMissing = true;
            return;
          }
          const bytes = await res.arrayBuffer();
          if (bytes.byteLength < 512) {
            this.gojoInfinityMissing = true;
            return;
          }
          this.gojoInfinityRawBytes = bytes;
        }
        if (this.ctx && this.gojoInfinityRawBytes && !this.disposed) {
          const decoded = await this.ctx.decodeAudioData(this.gojoInfinityRawBytes.slice(0));
          if (!this.disposed) {
            this.gojoInfinityBuffer = decoded;
          }
        }
      } catch {
        // Allow retry after AudioContext unlock
      } finally {
        this.gojoInfinityFetchPromise = null;
      }
    })();
  }

  public isGojoInfinityPlaying(): boolean {
    if (this.gojoInfinityPlaying) return true;
    return Boolean(
      this.gojoVoidAudioEl &&
        !this.gojoVoidAudioEl.paused &&
        !this.gojoVoidAudioEl.ended,
    );
  }

  public playGojoInfinityAudio(opts?: { restart?: boolean }): boolean {
    if (this.disposed || this.masterVolume <= 0.01 || this.gojoInfinityMissing) {
      return false;
    }
    const restart = Boolean(opts?.restart);
    if (!restart && this.isGojoInfinityPlaying()) {
      return false;
    }
    if (!this.allowCombatSfx('gojo-infinity-activate', restart ? 150 : 1200)) {
      return false;
    }

    this.preloadGojoUnlimitedVoidAudio();
    this.stopGojoInfinityAudio();

    const token = ++this.gojoInfinityToken;

    if (this.ctx && this.masterGain && this.gojoInfinityBuffer && this.ctx.state === 'running') {
      try {
        const src = this.ctx.createBufferSource();
        src.buffer = this.gojoInfinityBuffer;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.95, this.ctx.currentTime);
        src.connect(gain);
        gain.connect(this.masterGain);
        src.onended = () => {
          if (this.gojoInfinityToken === token && this.gojoInfinitySource === src) {
            this.gojoInfinitySource = null;
            this.gojoInfinityGain = null;
            this.gojoInfinityPlaying = false;
          }
        };
        this.gojoInfinitySource = src;
        this.gojoInfinityGain = gain;
        this.gojoInfinityPlaying = true;
        src.start(0);
        return true;
      } catch {
        this.gojoInfinitySource = null;
        this.gojoInfinityGain = null;
        this.gojoInfinityPlaying = false;
      }
    }

    if (this.gojoVoidAudioEl) {
      try {
        const el = this.gojoVoidAudioEl;
        el.currentTime = 0;
        el.volume = Math.max(0, Math.min(1, this.masterVolume * 0.95));
        el.onended = () => {
          if (this.gojoInfinityToken === token) {
            this.gojoInfinityPlaying = false;
          }
        };
        this.gojoInfinityPlaying = true;
        const p = el.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            if (this.gojoInfinityToken === token) {
              this.gojoInfinityPlaying = false;
            }
          });
        }
        return true;
      } catch {
        if (this.gojoInfinityToken === token) {
          this.gojoInfinityPlaying = false;
        }
      }
    }

    return false;
  }

  public stopGojoInfinityAudio(): void {
    this.gojoInfinityToken += 1;
    this.gojoInfinityPlaying = false;
    if (this.gojoInfinitySource) {
      const src = this.gojoInfinitySource;
      this.gojoInfinitySource = null;
      try {
        src.onended = null;
        src.stop(0);
      } catch {
        // Ignore already-stopped source
      }
      try {
        src.disconnect();
      } catch {
        // Ignore
      }
    }
    if (this.gojoInfinityGain) {
      const gain = this.gojoInfinityGain;
      this.gojoInfinityGain = null;
      try {
        if (this.ctx) {
          gain.gain.cancelScheduledValues(this.ctx.currentTime);
          gain.gain.setValueAtTime(0, this.ctx.currentTime);
        }
        gain.disconnect();
      } catch {
        // Ignore
      }
    }
    if (this.gojoVoidAudioEl) {
      try {
        this.gojoVoidAudioEl.onended = null;
        this.gojoVoidAudioEl.pause();
        this.gojoVoidAudioEl.currentTime = 0;
      } catch {
        // Ignore
      }
    }
  }

  public playGojoUnlimitedVoidSound(): void {
    this.playGojoInfinityAudio();
  }

  public stopGojoUnlimitedVoidSound(): void {
    this.stopGojoInfinityAudio();
  }

  public playGojoBlue(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running' || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(125, now + 0.55);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.65);
  }

  public playGojoRed(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running' || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.48);
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(64, now + 0.45);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.55);
  }

  public playGojoHollowPurple(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running' || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    [98, 196, 392, 784].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + idx * 0.04;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.42, t + 0.72);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.24 : 0.14, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.78);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.8);
    });
  }

  public playGojoInfinityActivate(): void {
    this.playGojoInfinityAudio();
  }

  public playGojoInfinityEnd(): void {
    this.stopGojoInfinityAudio();
  }

  public playCitadelBoss50Entry(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running' || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(110, now);
    sub.frequency.exponentialRampToValueAtTime(38, now + 1.05);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.28, now + 0.08);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    sub.connect(filter);
    filter.connect(subGain);
    subGain.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 1.18);

    const chime = this.ctx.createOscillator();
    const chimeGain = this.ctx.createGain();
    chime.type = 'triangle';
    chime.frequency.setValueAtTime(294, now + 0.12);
    chime.frequency.exponentialRampToValueAtTime(587, now + 0.72);
    chimeGain.gain.setValueAtTime(0.001, now + 0.12);
    chimeGain.gain.linearRampToValueAtTime(0.14, now + 0.25);
    chimeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
    chime.connect(chimeGain);
    chimeGain.connect(this.masterGain);
    chime.start(now + 0.12);
    chime.stop(now + 0.98);
  }

  public playCitadelTelegraphWarning(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running' || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.22);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playCitadelBoss50HeavySlam(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running' || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.45);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.52);
  }

  public playCitadelBoss50SkillBurst(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running' || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    [196, 294, 440].forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + idx * 0.035;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.48, t + 0.42);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.15, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.46);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  public playCitadelBoss50Death(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running' || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(95, now + 1.25);
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 1.25);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.38);
  }

  public dispose(): void {
    this.disposed = true;
    for (const voice of this.activeSwordSlashVoices) {
      try {
        voice.src.stop();
      } catch {
        // Ignore
      }
    }
    this.activeSwordSlashVoices.clear();
    this.stopIntroCinematicAudio();
    this.stopGojoUnlimitedVoidSound();
    this.stopBossRoar();
    this.stopBossTransformationAudio();
    this.stopFoundingBattleMusic();
    this.stopSecondBossMusic(true);
    this.stopAstralTitanMusic(true);
    this.stopAllDarknessVoices(0.04);
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
