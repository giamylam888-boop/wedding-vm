// Bộ điều khiển nhạc nền: một <audio> duy nhất tồn tại suốt phiên → không phát lại từ đầu khi cuộn.
import type { MusicConfig } from '../config/types';

type Listener = (s: MusicState) => void;
export interface MusicState {
  ready: boolean;
  playing: boolean;
  blocked: boolean; // trình duyệt chặn phát → cần người dùng bấm
  muted: boolean; // người dùng tắt nhạc (ghi nhớ trong phiên)
  error: string | null;
}

const SESSION_KEY = 'wi_music_muted';

class MusicController {
  private audio: HTMLAudioElement | null = null;
  private cfg: MusicConfig | null = null;
  private fadeRaf = 0;
  private listeners = new Set<Listener>();
  state: MusicState = { ready: false, playing: false, blocked: false, muted: readMuted(), error: null };

  subscribe(l: Listener) {
    this.listeners.add(l);
    l(this.state);
    return () => {
      this.listeners.delete(l);
    };
  }
  private set(p: Partial<MusicState>) {
    this.state = { ...this.state, ...p };
    this.listeners.forEach((l) => l(this.state));
  }

  configure(cfg: MusicConfig) {
    this.cfg = cfg;
    if (!cfg.url || !cfg.enabled) {
      this.audio?.pause();
      this.set({ ready: false, playing: false });
      return;
    }
    if (!this.audio) {
      this.audio = new Audio();
      this.audio.preload = 'auto';
      this.audio.setAttribute('playsinline', '');
      this.audio.addEventListener('play', () => this.set({ playing: true, blocked: false }));
      this.audio.addEventListener('pause', () => this.set({ playing: false }));
      this.audio.addEventListener('error', () => this.set({ error: 'Không thể phát file nhạc này.', playing: false }));
      document.addEventListener('visibilitychange', () => {
        if (!this.audio) return;
        if (document.hidden && !this.audio.paused) {
          this.audio.pause();
          this.resumeOnVisible = true;
        } else if (!document.hidden && this.resumeOnVisible) {
          this.resumeOnVisible = false;
          void this.play();
        }
      });
    }
    if (this.audio.src !== cfg.url) {
      this.audio.src = cfg.url;
      this.audio.load();
    }
    this.audio.loop = cfg.loop;
    this.set({ ready: true, error: null });
  }
  private resumeOnVisible = false;

  /** Gọi trực tiếp trong handler thao tác của khách (chạm mở thư) để thỏa chính sách autoplay. */
  async play(force = false): Promise<boolean> {
    if (!this.audio || !this.cfg?.url) return false;
    if (this.state.muted && !force) return false;
    const target = Math.max(0, Math.min(1, this.cfg.volume ?? 0.6));
    this.audio.volume = 0;
    try {
      await this.audio.play();
      if (force) {
        writeMuted(false);
        this.set({ muted: false });
      }
      this.fade(target, this.cfg.fadeMs || 1500);
      return true;
    } catch {
      this.set({ blocked: true, playing: false });
      return false;
    }
  }

  async pause(byUser = true) {
    if (!this.audio) return;
    if (byUser) {
      writeMuted(true);
      this.set({ muted: true });
    }
    await this.fade(0, Math.min(800, this.cfg?.fadeMs || 800));
    this.audio.pause();
  }

  toggle() {
    if (this.state.playing) void this.pause(true);
    else void this.play(true);
  }

  private fade(to: number, ms: number): Promise<void> {
    cancelAnimationFrame(this.fadeRaf);
    const a = this.audio;
    if (!a) return Promise.resolve();
    // iOS Safari không cho chỉnh volume bằng JS → bỏ qua fade, vẫn phát bình thường
    const from = a.volume;
    const start = performance.now();
    return new Promise((res) => {
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / Math.max(1, ms));
        try {
          a.volume = from + (to - from) * t;
        } catch {
          /* ignore */
        }
        if (t < 1) this.fadeRaf = requestAnimationFrame(step);
        else res();
      };
      this.fadeRaf = requestAnimationFrame(step);
    });
  }

  stopForEditor() {
    this.audio?.pause();
  }
}

function readMuted() {
  try {
    return sessionStorage.getItem(SESSION_KEY) === '1';
  } catch {
    return false;
  }
}
function writeMuted(v: boolean) {
  try {
    sessionStorage.setItem(SESSION_KEY, v ? '1' : '0');
  } catch {
    /* ignore */
  }
}

export const music = new MusicController();

/** Kiểm tra trình duyệt hiện tại có phát được codec của file không. */
export function audioSupport(url: string): { type: string; level: '' | 'maybe' | 'probably' } {
  const ext = (/\.([a-z0-9]+)(?:\?|$)/i.exec(url)?.[1] || '').toLowerCase();
  const types: Record<string, string> = {
    m4a: 'audio/mp4; codecs="mp4a.40.2"',
    mp4: 'audio/mp4; codecs="mp4a.40.2"',
    aac: 'audio/aac',
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
  };
  const type = types[ext] || 'audio/mpeg';
  const a = document.createElement('audio');
  return { type, level: a.canPlayType(type) as '' | 'maybe' | 'probably' };
}

/** Thử giải mã thật file nhạc (phát hiện M4A dùng codec ALAC/HE-AAC lỗi trên một số trình duyệt). */
export async function probeAudioFile(file: File): Promise<{ ok: boolean; duration?: number; message: string }> {
  const url = URL.createObjectURL(file);
  try {
    const a = new Audio();
    a.preload = 'metadata';
    const res = await new Promise<{ ok: boolean; duration?: number; message: string }>((resolve) => {
      const t = setTimeout(() => resolve({ ok: false, message: 'Không đọc được thông tin file (hết thời gian).' }), 8000);
      a.onloadedmetadata = () => {
        clearTimeout(t);
        resolve({ ok: true, duration: a.duration, message: 'Trình duyệt này đọc được file.' });
      };
      a.onerror = () => {
        clearTimeout(t);
        resolve({
          ok: false,
          message:
            'Trình duyệt không giải mã được file (thường do M4A dùng codec ALAC). Hãy chuyển sang M4A/AAC-LC hoặc MP3 – xem hướng dẫn bên dưới.',
        });
      };
      a.src = url;
    });
    return res;
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
