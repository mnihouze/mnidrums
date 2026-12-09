import { TestBed } from '@angular/core/testing';

import { ACCOUNT_FLAG_KEY, AccountService } from './account.service';
import { CloudSyncService, SYNC_DELAY_MS } from './cloud-sync.service';
import { FakeFirebaseClient, TEST_USER, provideFakeFirebase } from '../../testing/fake-firebase-client';
import { MetronomeBlocksService } from '../services/metronome-blocks.service';
import { MetronomeChainsService } from '../services/metronome-chains.service';
import { LastSettingsService } from '../services/last-settings.service';
import { I18nService, LANGUAGE_STORAGE_KEY } from '../i18n/i18n.service';
import { MetronomeBlock, MetronomeSettings } from '../models/metronome-settings';

const settings = (bpm: number): MetronomeSettings => ({ bpm, beatsPerBar: 4, subdivision: 1, accents: [0], bars: 0 });
const block = (id: string, bpm: number, name = id): MetronomeBlock => ({ id, name, settings: settings(bpm) });

describe('CloudSyncService', () => {
  let client: FakeFirebaseClient;
  const uid = TEST_USER.uid;

  /** Lets pending promises and timers run. */
  const settle = (ms = 0) => vi.advanceTimersByTimeAsync(ms);

  const setUp = () => {
    TestBed.configureTestingModule({ providers: [provideFakeFirebase(client)] });
    return {
      account: TestBed.inject(AccountService),
      sync: TestBed.inject(CloudSyncService),
      blocks: TestBed.inject(MetronomeBlocksService),
      i18n: TestBed.inject(I18nService),
    };
  };

  const signIn = async (account: AccountService) => {
    await account.signIn();
    await settle();
  };

  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en');
    TestBed.resetTestingModule();
    client = new FakeFirebaseClient();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('writes nothing while signed out', async () => {
    const { blocks } = setUp();
    blocks.add('Warm-up', settings(90));
    await settle(SYNC_DELAY_MS * 2);

    expect(client.writes).toEqual([]);
  });

  it('uploads the local data on the first sign-in to a new account', async () => {
    const { account, blocks } = setUp();
    const saved = blocks.add('Warm-up', settings(90));

    await signIn(account);
    expect(client.writes).toEqual([]); // Grouped, sent after the delay.
    await settle(SYNC_DELAY_MS);

    expect(client.writes).toHaveLength(1);
    expect(client.docs.get(uid)).toMatchObject({ blocks: [saved], language: 'en' });
    expect(client.docs.get(uid)?.updatedAt).toEqual(expect.any(Number));
  });

  it("loads the account's data into an empty browser", async () => {
    client.docs.set(uid, { blocks: [block('a', 100)], chains: [{ id: 'c', name: 'Daily', blockIds: ['a'] }], language: 'pt-BR' });
    const { account, blocks, i18n } = setUp();
    const chains = TestBed.inject(MetronomeChainsService);

    await signIn(account);

    expect(blocks.blocks).toEqual([block('a', 100)]);
    expect(chains.chains).toEqual([{ id: 'c', name: 'Daily', blockIds: ['a'] }]);
    expect(i18n.lang()).toBe('pt-BR');
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('pt-BR');

    await settle(SYNC_DELAY_MS);
    expect(client.writes).toEqual([]); // Nothing new to send back.
  });

  it('joins local and account blocks on the first sign-in on this browser', async () => {
    client.docs.set(uid, { blocks: [block('a', 100, 'account')] });
    localStorage.setItem(
      'mnidrums.metronomePlus.blocks',
      JSON.stringify([block('local-only', 70), block('a', 60, 'stale')]),
    );
    const { account, blocks } = setUp();

    await signIn(account);
    await settle(SYNC_DELAY_MS);

    const expected = [block('a', 100, 'account'), block('local-only', 70)];
    expect(blocks.blocks).toEqual(expected);
    expect(client.docs.get(uid)?.blocks).toEqual(expected);
  });

  it("takes the account's list on a browser already synced with it, so deletions stick", async () => {
    client.docs.set(uid, { blocks: [block('a', 100)], language: 'en' });
    localStorage.setItem(ACCOUNT_FLAG_KEY, uid);
    localStorage.setItem('mnidrums.metronomePlus.blocks', JSON.stringify([block('a', 100), block('deleted-elsewhere', 80)]));
    client.restoredUser = TEST_USER;

    const { blocks } = setUp();
    await settle(SYNC_DELAY_MS);

    expect(blocks.blocks).toEqual([block('a', 100)]);
    expect(client.writes).toEqual([]);
  });

  it('groups changes made close together into one write', async () => {
    const { account, blocks, i18n } = setUp();
    await signIn(account);
    await settle(SYNC_DELAY_MS);
    client.writes.length = 0;

    const first = blocks.add('One', settings(80));
    await settle(SYNC_DELAY_MS / 2);
    const second = blocks.add('Two', settings(90));
    i18n.setLanguage('pt-BR');
    await settle(SYNC_DELAY_MS);

    expect(client.writes).toHaveLength(1);
    expect(client.writes[0].data).toMatchObject({ blocks: [first, second], language: 'pt-BR' });
  });

  it('sends pending changes before signing out, then stops syncing', async () => {
    const { account, blocks } = setUp();
    await signIn(account);
    await settle(SYNC_DELAY_MS);
    client.writes.length = 0;

    blocks.add('Last one', settings(80));
    await account.signOut();
    expect(client.writes).toHaveLength(1);

    blocks.add('Signed out', settings(90));
    await settle(SYNC_DELAY_MS * 2);
    expect(client.writes).toHaveLength(1);
    expect(blocks.blocks.map((b) => b.name)).toEqual(['Last one', 'Signed out']); // Local copy kept.
  });

  it('sends pending changes when the tab is hidden', async () => {
    const { account, blocks } = setUp();
    await signIn(account);
    await settle(SYNC_DELAY_MS);
    client.writes.length = 0;

    blocks.add('Quick', settings(80));
    window.dispatchEvent(new Event('pagehide'));
    await settle();

    expect(client.writes).toHaveLength(1);
  });

  it('combines data registered after sign-in (a page opened later)', async () => {
    client.docs.set(uid, { lastSettings: settings(144) });
    TestBed.configureTestingModule({ providers: [provideFakeFirebase(client)] });
    const account = TestBed.inject(AccountService);
    TestBed.inject(CloudSyncService);
    await signIn(account);

    const last = TestBed.inject(LastSettingsService);
    expect(last.settings).toEqual(settings(144));
  });

  it('ignores invalid data in the account', async () => {
    client.docs.set(uid, { blocks: 'oops', language: 'fr', lastSettings: { bpm: 'fast' } });
    const { account, blocks, i18n } = setUp();
    blocks.add('Kept', settings(80));
    const last = TestBed.inject(LastSettingsService);

    await signIn(account);

    expect(blocks.blocks.map((b) => b.name)).toEqual(['Kept']);
    expect(i18n.lang()).toBe('en');
    expect(last.settings).toBeNull();
  });
});
