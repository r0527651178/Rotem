import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { imageSrcset } from '../image-set';

/** Duration of the wipe transition between slides (keep in sync with hero.scss). */
const TRANSITION_MS = 1400;

@Component({
  selector: 'app-hero',
  templateUrl: './hero.html',
  styleUrl: './hero.scss',
  host: { '[style.--interval.ms]': 'intervalMs()', '[style.--transition.ms]': 'transitionMs' },
})
export class Hero {
  readonly images = input<string[]>([]);
  /** When set, a looping muted video replaces the image slideshow. */
  readonly video = input<string | null>(null);
  protected readonly srcset = imageSrcset;
  readonly intervalMs = input(6000);
  readonly tagline = input('');

  protected readonly transitionMs = TRANSITION_MS;
  /** True once the intro video ended (or failed), when images follow it. */
  protected readonly videoDone = signal(false);
  protected readonly showVideo = computed(() => !!this.video() && !this.videoDone());
  /** With no images the video loops; with images it plays once and the slideshow follows. */
  protected readonly loopVideo = computed(() => this.images().length === 0);
  /** Video + images: the video gets its own progress bar and the cycle repeats. */
  protected readonly cycle = computed(() => !!this.video() && !this.loopVideo());
  protected readonly videoPlaying = signal(false);
  protected readonly videoSec = signal(10);
  protected readonly index = signal(-1);
  protected readonly prev = signal(-1);
  protected readonly failed = signal<ReadonlySet<string>>(new Set());
  protected readonly words = computed(() => this.tagline().split(/\s+/).filter(Boolean));
  protected readonly visibleImages = computed(() =>
    this.images().filter((src) => !this.failed().has(src)),
  );

  private timer?: ReturnType<typeof setInterval>;
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    effect(() => {
      const count = this.slideCount();
      const ms = this.intervalMs();
      untracked(() => {
        if (this.index() >= count) this.index.set(count ? 0 : -1);
        this.restart(count, ms);
      });
    });

    afterNextRender(() => {
      // Start the first wipe on the next frame so its transition runs.
      requestAnimationFrame(() => this.index() < 0 && !this.showVideo() && this.visibleImages().length && this.index.set(0));

      const onScroll = () => {
        const y = Math.min(window.scrollY, window.innerHeight);
        this.host.nativeElement.style.setProperty('--scroll', String(y));
      };
      const onVisibility = () =>
        document.hidden ? this.stop() : this.restart(this.slideCount(), this.intervalMs());

      window.addEventListener('scroll', onScroll, { passive: true });
      document.addEventListener('visibilitychange', onVisibility);
      this.destroyRef.onDestroy(() => {
        window.removeEventListener('scroll', onScroll);
        document.removeEventListener('visibilitychange', onVisibility);
        this.stop();
      });
    });
  }

  protected onVideoMeta(seconds: number): void {
    if (seconds > 0 && isFinite(seconds)) this.videoSec.set(seconds);
  }
  protected goToVideo(): void {
    if (this.showVideo()) return;
    this.prev.set(-1);
    this.videoDone.set(false);
  }
  protected onVideoEnded(): void {
    this.videoPlaying.set(false);
    if (this.loopVideo() || this.videoDone()) return;
    this.videoDone.set(true);
    requestAnimationFrame(() => this.index() < 0 && this.visibleImages().length && this.index.set(0));
  }
  private slideCount(): number {
    return this.showVideo() ? 0 : this.visibleImages().length;
  }
  protected goTo(i: number): void {
    if (i === this.index() && !this.showVideo()) return;
    this.videoDone.set(true);
    this.videoPlaying.set(false);
    this.prev.set(this.index());
    this.index.set(i);
    this.restart(this.slideCount(), this.intervalMs());
  }

  protected onImageError(src: string): void {
    const next = new Set(this.failed());
    next.add(src);
    this.failed.set(next);
  }

  protected scrollDown(): void {
    document.getElementById('capabilities')?.scrollIntoView({ behavior: 'smooth' });
  }

  private next(): void {
    const count = this.visibleImages().length;
    // Video + images: after the last image, go back to the video and repeat the whole cycle.
    if (this.video() && !this.loopVideo() && this.index() >= count - 1) {
      this.prev.set(-1);
      this.videoDone.set(false);
      return;
    }
    if (count < 2) return;
    this.prev.set(this.index());
    this.index.set((this.index() + 1) % count);
  }

  private restart(count: number, ms: number): void {
    this.stop();
    if (count > 1 || (count === 1 && this.video() && !this.loopVideo())) this.timer = setInterval(() => this.next(), ms);
  }

  private stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
  }
}
