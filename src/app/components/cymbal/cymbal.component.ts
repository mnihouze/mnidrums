import { Component, ElementRef, computed, inject, input, numberAttribute, output, viewChild } from '@angular/core';

import { CymbalKind, CymbalSoundService } from '../../services/cymbal-sound.service';

/** Swing after a hit: big tilt first, then smaller and smaller. */
const SWING_KEYFRAMES: Keyframe[] = [
  { transform: 'rotate(0deg)' },
  { transform: 'rotate(-9deg)' },
  { transform: 'rotate(6deg)' },
  { transform: 'rotate(-3.5deg)' },
  { transform: 'rotate(1.5deg)' },
  { transform: 'rotate(0deg)' },
];
const SWING_MS = 900;

let nextId = 0;

function optionalNumber(value: unknown): number | undefined {
  return value == null || value === '' ? undefined : numberAttribute(value);
}

/**
 * A clickable cymbal for decorating pages: it plays a cymbal hit and swings.
 *
 * Usage: `<app-cymbal />`, `<app-cymbal kind="ride" size="160" />`.
 * The sound starts on pointer down (feels immediate) and also on Enter/Space.
 */
@Component({
  selector: 'app-cymbal',
  templateUrl: './cymbal.component.html',
  styleUrl: './cymbal.component.scss',
})
export class CymbalComponent {
  /** Which cymbal sound to play. */
  readonly kind = input<CymbalKind>('crash');
  /**
   * Width in pixels (the height follows). When not set, the width comes from
   * the `--cymbal-size` CSS variable (default 120px), so a page can resize the
   * cymbal per breakpoint in its own stylesheet.
   */
  readonly size = input(undefined, { transform: optionalNumber });
  /** Hit volume, 0–1. */
  readonly volume = input(0.8, { transform: numberAttribute });
  /** Accessible name; defaults to "Play crash cymbal" etc. */
  readonly label = input<string>();

  /** Emitted on every hit. */
  readonly hit = output<CymbalKind>();

  protected readonly ariaLabel = computed(() => this.label() ?? `Play ${this.kind()} cymbal`);
  /** Unique per instance, so gradients don't clash when a page has several cymbals. */
  protected readonly gradientId = `cymbal-${nextId++}`;

  private readonly sound = inject(CymbalSoundService);
  private readonly disc = viewChild.required<ElementRef<SVGSVGElement>>('disc');

  /** Plays the sound and swings the cymbal. */
  strike(): void {
    const kind = this.kind();
    this.sound.play(kind, this.volume());
    this.swing();
    this.hit.emit(kind);
  }

  protected onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) return; // only the main button / a touch
    this.strike();
  }

  /**
   * Pointer hits are already handled on pointer down; a click with
   * `detail === 0` comes from the keyboard (Enter/Space on the button).
   */
  protected onClick(event: MouseEvent): void {
    if (event.detail === 0) this.strike();
  }

  private swing(): void {
    const svg = this.disc().nativeElement;
    if (typeof svg.animate !== 'function') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    // Starting a new animation replaces the running one, so fast hits restart the swing.
    svg.getAnimations().forEach((animation) => animation.cancel());
    svg.animate(SWING_KEYFRAMES, { duration: SWING_MS, easing: 'ease-out' });
  }
}
