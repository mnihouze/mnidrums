import { routes } from './app.routes';
import { en } from './i18n/en';
import { MetronomePageComponent } from './pages/metronome/metronome-page.component';

describe('app routes', () => {
  it('redirects the empty path to the metronome', () => {
    const root = routes.find((r) => r.path === '');
    expect(root).toMatchObject({ redirectTo: 'metronome', pathMatch: 'full' });
  });

  it('redirects unknown paths to the metronome', () => {
    expect(routes.find((r) => r.path === '**')?.redirectTo).toBe('metronome');
  });

  it('maps /metronome to MetronomePageComponent', () => {
    expect(routes.find((r) => r.path === 'metronome')?.component).toBe(MetronomePageComponent);
  });

  it.each([
    ['metronome', 'metronome'],
    ['metronome-plus', 'metronomePlus'],
    ['sheets', 'sheets'],
    ['musics', 'musics'],
    ['lessons', 'lessons'],
    ['books', 'books'],
    ['terms-and-conditions', 'terms'],
  ])('route %s has a component and the "%s" menu label as its title', (path, key) => {
    const route = routes.find((r) => r.path === path);
    expect(route?.component).toBeDefined();
    expect(route?.title).toBe(key);
    expect(Object.keys(en.nav)).toContain(key);
  });
});
