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

  it('loads MetronomePageComponent on demand for /metronome', async () => {
    const route = routes.find((r) => r.path === 'metronome');
    expect(route?.component).toBeUndefined();
    expect(await route?.loadComponent?.()).toBe(MetronomePageComponent);
  });

  it.each([
    ['metronome', 'metronome'],
    ['metronome-plus', 'metronomePlus'],
    ['sheets', 'sheets'],
    ['musics', 'musics'],
    ['lessons', 'lessons'],
    ['books', 'books'],
    ['terms-and-conditions', 'terms'],
  ])('route %s loads a component and has the "%s" menu label as its title', async (path, key) => {
    const route = routes.find((r) => r.path === path);
    expect(await route?.loadComponent?.()).toBeDefined();
    expect(route?.title).toBe(key);
    expect(Object.keys(en.nav)).toContain(key);
  });
});
