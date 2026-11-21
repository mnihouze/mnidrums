import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CymbalComponent } from './cymbal.component';
import { CymbalKind, CymbalSoundService } from '../../services/cymbal-sound.service';

@Component({
  imports: [CymbalComponent],
  template: `
    <app-cymbal />
    <app-cymbal kind="ride" size="200" volume="0.4" label="Ride on the header" (hit)="hits.push($event)" />
  `,
})
class HostComponent {
  hits: CymbalKind[] = [];
}

describe('CymbalComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let el: HTMLElement;
  let play: ReturnType<typeof vi.fn>;

  const buttons = () => Array.from(el.querySelectorAll<HTMLButtonElement>('button.cymbal'));
  const pointerDown = (target: Element, button = 0) =>
    target.dispatchEvent(new PointerEvent('pointerdown', { button, bubbles: true }));
  const click = (target: Element, detail: number) =>
    target.dispatchEvent(new MouseEvent('click', { detail, bubbles: true }));

  beforeEach(() => {
    play = vi.fn();
    TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [{ provide: CymbalSoundService, useValue: { play } }],
    });
    fixture = TestBed.createComponent(HostComponent);
    el = fixture.nativeElement;
    fixture.detectChanges();
  });

  it('renders an accessible button with a decorative image', () => {
    const [crash, ride] = buttons();

    expect(crash.type).toBe('button');
    expect(crash.getAttribute('aria-label')).toBe('Play crash cymbal');
    expect(ride.getAttribute('aria-label')).toBe('Ride on the header');
    expect(crash.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('sizes the cymbal from the size input, or leaves it to CSS', () => {
    const [crash, ride] = buttons();

    expect(crash.style.width).toBe(''); // --cymbal-size, 120px by default
    expect(ride.style.width).toBe('200px');
  });

  it('plays its kind and volume on pointer down and emits the hit', () => {
    const ride = buttons()[1];

    pointerDown(ride);

    expect(play).toHaveBeenCalledWith('ride', 0.4);
    expect(fixture.componentInstance.hits).toEqual(['ride']);
  });

  it('uses the defaults when no inputs are given', () => {
    pointerDown(buttons()[0]);

    expect(play).toHaveBeenCalledWith('crash', 0.8);
  });

  it('ignores the right mouse button', () => {
    pointerDown(buttons()[0], 2);

    expect(play).not.toHaveBeenCalled();
  });

  it('does not play twice when the mouse click follows the pointer down', () => {
    const crash = buttons()[0];

    pointerDown(crash);
    click(crash, 1);

    expect(play).toHaveBeenCalledTimes(1);
  });

  it('plays from the keyboard (a click with detail 0)', () => {
    click(buttons()[0], 0);

    expect(play).toHaveBeenCalledTimes(1);
  });

  it('swings the cymbal when the browser supports animations', () => {
    const svg = buttons()[0].querySelector('svg')!;
    const animate = vi.fn();
    Object.assign(svg, { animate, getAnimations: () => [] });

    pointerDown(buttons()[0]);

    expect(animate).toHaveBeenCalledWith(expect.any(Array), expect.objectContaining({ duration: 900 }));
  });

  it('gives each instance its own gradient ids', () => {
    const ids = Array.from(el.querySelectorAll('radialGradient')).map((g) => g.id);

    expect(ids.length).toBe(4);
    expect(new Set(ids).size).toBe(4);
    const firstDisc = buttons()[0].querySelector('.disc')!;
    expect(firstDisc.getAttribute('fill')).toBe(`url(#${ids[0]})`);
  });
});
