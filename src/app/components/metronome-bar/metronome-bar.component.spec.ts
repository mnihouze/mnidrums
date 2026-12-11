import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MetronomeBarComponent } from './metronome-bar.component';
import { I18nService } from '../../i18n/i18n.service';

describe('MetronomeBarComponent', () => {
  let fixture: ComponentFixture<MetronomeBarComponent>;
  let el: HTMLElement;
  const dots = () => Array.from(el.querySelectorAll<HTMLButtonElement>('.dot'));

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [MetronomeBarComponent] });
    TestBed.inject(I18nService).setLanguage('en');
    fixture = TestBed.createComponent(MetronomeBarComponent);
    el = fixture.nativeElement;
    fixture.detectChanges();
  });

  it('accents a beat when its dot is tapped, and removes it on a second tap', () => {
    expect(dots().map((d) => d.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'false', 'false']);
    expect(dots()[2].title).toBe('Accent beat 3');

    dots()[2].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.accents).toEqual([0, 2]);
    expect(dots()[2].classList).toContain('accent');
    expect(dots()[2].title).toBe('Remove accent from beat 3');

    dots()[2].click();
    fixture.detectChanges();
    expect(dots()[2].getAttribute('aria-pressed')).toBe('false');
  });

  it('shows one dot per beat of the bar', () => {
    el.querySelectorAll<HTMLButtonElement>('.beats .step')[1].click();
    fixture.detectChanges();
    expect(dots().length).toBe(5);
    expect(el.querySelector('.dots')?.getAttribute('title')).toBe('Tap a dot to accent that beat');
  });
  it('has a compact phone bar: label, tempo, -/+ and play, with one beat segment per beat', () => {
    const compact = el.querySelector<HTMLElement>('.compact')!;
    expect(compact.querySelector('.compact-label')?.textContent).toBe('Metronome · 4/4');
    expect(compact.querySelector('.compact-bpm')?.textContent).toBe('100 BPM');
    expect(compact.querySelectorAll('.seg').length).toBe(4);
    expect(compact.querySelector('.slider, .tap, .beats')).toBeNull();

    compact.querySelector<HTMLButtonElement>('[aria-label="Increase BPM"]')!.click();
    fixture.detectChanges();
    expect(compact.querySelector('.compact-bpm')?.textContent).toBe('101 BPM');
    expect(compact.querySelector('.compact-play')?.getAttribute('aria-label')).toBe('Start');
  });
});
