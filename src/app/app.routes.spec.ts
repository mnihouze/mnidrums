import { routes } from './app.routes';
import { en } from './i18n/en';
import { MetronomePlusComponent } from './pages/metronome-plus/metronome-plus.component';

describe('app routes', () => {
  it('redirects the empty path to the metronome', () => {
    const root = routes.find((r) => r.path === '');
    expect(root).toMatchObject({ redirectTo: 'metronome', pathMatch: 'full' });
  });

  it('redirects unknown paths to the metronome', () => {
    expect(routes.find((r) => r.path === '**')?.redirectTo).toBe('metronome');
  });

  it('loads the metronome (with blocks and chains) on demand for /metronome', async () => {
    const route = routes.find((r) => r.path === 'metronome');
    expect(route?.component).toBeUndefined();
    expect(await route?.loadComponent?.()).toBe(MetronomePlusComponent);
  });

  it('sends the old /metronome-plus link to /metronome', () => {
    expect(routes.find((r) => r.path === 'metronome-plus')?.redirectTo).toBe('metronome');
  });

  it.each([
    ['metronome', 'metronome'],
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
