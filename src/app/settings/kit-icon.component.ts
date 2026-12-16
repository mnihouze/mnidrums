import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { KitTheme } from './themes';

let nextId = 0;

/**
 * A drum kit theme drawn as an icon: `head` is one drum seen from above (the
 * swatch in the account menu), `top` the whole kit from above and `front`
 * the kit from the audience (the cards on the Settings page).
 */
@Component({
  selector: 'app-kit-icon',
  changeDetection: ChangeDetectionStrategy.Eager,
  host: { 'aria-hidden': 'true' },
  styles: `:host { display: inline-flex; line-height: 0; } svg { display: block; }`,
  template: `
    @let x = theme();
    @let g = 'url(#' + uid + 'g)';
    @let z = 'url(#' + uid + 'z)';
    @let zop = x.zebra ? 1 : 0;
    <svg [attr.viewBox]="view() === 'head' ? '0 0 48 48' : '0 0 120 80'" [attr.width]="width()" [attr.height]="view() === 'head' ? 28 : 70">
      <defs>
        <linearGradient [attr.id]="uid + 'g'" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" [attr.stop-color]="x.shell" />
          <stop offset="1" [attr.stop-color]="x.shell2 || x.shell" />
        </linearGradient>
        <pattern [attr.id]="uid + 'z'" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-28)">
          <rect width="9" height="9" fill="#232325" />
          <rect x="0" y="0" width="1.1" height="9" fill="#f1f1ee" />
          <rect x="2.6" y="0" width="2.2" height="9" fill="#8e8f92" />
          <rect x="5.6" y="0" width="0.7" height="9" fill="#f1f1ee" />
          <rect x="7" y="0" width="1" height="9" fill="#6b6c70" />
        </pattern>
      </defs>
      @switch (view()) {
        @case ('head') {
          <circle cx="24" cy="24" r="21" [attr.fill]="g" [attr.stroke]="x.hw" stroke-width="3" />
          <circle cx="24" cy="24" r="19.5" [attr.fill]="z" [attr.opacity]="zop" />
          <circle cx="24" cy="24" r="14" [attr.fill]="x.head" />
          <g [attr.fill]="x.hw">
            <circle cx="24" cy="5" r="1.6" /><circle cx="43" cy="24" r="1.6" />
            <circle cx="24" cy="43" r="1.6" /><circle cx="5" cy="24" r="1.6" />
          </g>
        }
        @case ('top') {
          <g [attr.stroke]="x.hw" stroke-width="1.4"><path d="M20 14V46M100 14V46" /></g>
          <ellipse cx="20" cy="13" rx="15" ry="3.2" [attr.fill]="x.hw" />
          <ellipse cx="100" cy="13" rx="15" ry="3.2" [attr.fill]="x.hw" />
          @for (d of topDrums; track $index) {
            <circle [attr.cx]="d.cx" [attr.cy]="d.cy" [attr.r]="d.r" [attr.fill]="g" [attr.stroke]="x.hw" [attr.stroke-width]="d.sw" />
            <circle [attr.cx]="d.cx" [attr.cy]="d.cy" [attr.r]="d.r - d.sw / 2" [attr.fill]="z" [attr.opacity]="zop" />
            <circle [attr.cx]="d.cx" [attr.cy]="d.cy" [attr.r]="d.head" [attr.fill]="x.head" />
          }
        }
        @case ('front') {
          <g [attr.stroke]="x.hw" stroke-width="1.5" stroke-linecap="round">
            <path d="M60 24v6M16 54v18M8 72h16M98 58v14M110 58v14M94 72h20M42 70l-8 6M78 70l8 6" />
          </g>
          @for (d of frontDrums; track $index) {
            <rect [attr.x]="d.x" [attr.y]="d.y" [attr.width]="d.w" [attr.height]="d.h" [attr.fill]="g" [attr.stroke]="x.hw" stroke-width="1.4" />
            <rect [attr.x]="d.x" [attr.y]="d.y" [attr.width]="d.w" [attr.height]="d.h" [attr.fill]="z" [attr.opacity]="zop" />
            <rect [attr.x]="d.x - 1.5" [attr.y]="d.y - 2" [attr.width]="d.w + 3" height="3.4" rx="1.4" [attr.fill]="x.hw" />
            <rect [attr.x]="d.x - 1.5" [attr.y]="d.y + d.h - 1.4" [attr.width]="d.w + 3" height="3.4" rx="1.4" [attr.fill]="x.hw" />
          }
          <circle cx="60" cy="48" r="26" [attr.fill]="g" [attr.stroke]="x.hw" stroke-width="3" />
          <circle cx="60" cy="48" r="24.5" [attr.fill]="z" [attr.opacity]="zop" />
          <circle cx="60" cy="48" r="19.5" [attr.fill]="x.head" [attr.stroke]="x.hw" stroke-width="1.4" />
          <circle cx="66" cy="55" r="3.2" fill="#2a1a12" opacity=".75" />
        }
      }
    </svg>
  `,
})
export class KitIconComponent {
  readonly theme = input.required<KitTheme>();
  readonly view = input<'head' | 'top' | 'front'>('head');

  /** Each icon needs its own gradient and pattern ids. */
  protected readonly uid = `kit${nextId++}-`;
  protected readonly width = computed(() => (this.view() === 'head' ? 28 : 105));

  /** Kick, toms, snare and floor tom seen from above. */
  protected readonly topDrums = [
    { cx: 60, cy: 50, r: 25, sw: 3, head: 17 },
    { cx: 42, cy: 26, r: 10, sw: 2.5, head: 6.5 },
    { cx: 78, cy: 26, r: 10, sw: 2.5, head: 6.5 },
    { cx: 20, cy: 58, r: 12, sw: 2.5, head: 8 },
    { cx: 100, cy: 60, r: 13, sw: 2.5, head: 9 },
  ];

  /** Toms, snare and floor tom seen from the front (the kick is drawn on top). */
  protected readonly frontDrums = [
    { x: 30, y: 8, w: 26, h: 15 },
    { x: 64, y: 8, w: 26, h: 15 },
    { x: 4, y: 42, w: 24, h: 10 },
    { x: 88, y: 36, w: 24, h: 22 },
  ];
}
