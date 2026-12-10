import { TestBed } from '@angular/core/testing';

import { ACCOUNT_FLAG_KEY, AccountService, FIREBASE_CLIENT_LOADER } from './account.service';
import { FakeFirebaseClient, TEST_USER, provideFakeFirebase } from '../../testing/fake-firebase-client';

describe('AccountService', () => {
  let client: FakeFirebaseClient;

  const create = (provider = provideFakeFirebase(client)) => {
    TestBed.configureTestingModule({ providers: [provider] });
    return TestBed.inject(AccountService);
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
    client = new FakeFirebaseClient();
  });

  afterEach(() => vi.restoreAllMocks());

  it('does not load Firebase for someone who never signed in', () => {
    const load = vi.fn(() => Promise.resolve(client));
    const account = create({ provide: FIREBASE_CLIENT_LOADER, useValue: { enabled: true, load } });

    expect(load).not.toHaveBeenCalled();
    expect(account.status()).toBe('signed-out');
    expect(account.user()).toBeNull();
  });

  it('signs in with Google and remembers the account in this browser', async () => {
    const account = create();
    await account.signIn();

    expect(account.status()).toBe('signed-in');
    expect(account.user()).toEqual(TEST_USER);
    expect(localStorage.getItem(ACCOUNT_FLAG_KEY)).toBe(TEST_USER.uid);
  });

  it('restores the session on the next visit', async () => {
    localStorage.setItem(ACCOUNT_FLAG_KEY, TEST_USER.uid);
    client.restoredUser = TEST_USER;

    const account = create();
    expect(account.status()).toBe('loading');
    await account.connect();

    expect(account.status()).toBe('signed-in');
    expect(account.user()).toEqual(TEST_USER);
  });

  it('forgets the account when the saved session has expired', async () => {
    localStorage.setItem(ACCOUNT_FLAG_KEY, TEST_USER.uid);

    const account = create();
    await account.connect();

    expect(account.status()).toBe('signed-out');
    expect(localStorage.getItem(ACCOUNT_FLAG_KEY)).toBeNull();
  });

  it('goes back to signed out when the popup is closed, without an error', async () => {
    client.signInResult = 'cancelled';
    const account = create();
    await account.signIn();

    expect(account.status()).toBe('signed-out');
    expect(account.error()).toBe(false);
  });

  it('flags a failed sign-in', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    client.signInResult = 'error';
    const account = create();
    await account.signIn();

    expect(account.status()).toBe('signed-out');
    expect(account.error()).toBe(true);
  });

  it('runs the before-sign-out work, then signs out and forgets the account', async () => {
    const account = create();
    await account.signIn();
    const listener = vi.fn();
    const hook = vi.fn(() => Promise.resolve());
    account.onUserChange(listener);
    account.beforeSignOut(hook);

    await account.signOut();

    expect(hook).toHaveBeenCalled();
    expect(listener).toHaveBeenCalledWith(null, false);
    expect(account.status()).toBe('signed-out');
    expect(localStorage.getItem(ACCOUNT_FLAG_KEY)).toBeNull();
  });

  it('tells listeners whether this browser was already synced with the account', async () => {
    const account = create();
    const listener = vi.fn();
    account.onUserChange(listener);

    await account.signIn();
    expect(listener).toHaveBeenLastCalledWith(TEST_USER, false);

    await account.signIn();
    expect(listener).toHaveBeenLastCalledWith(TEST_USER, true);
  });

  it('offers no login while Firebase is not configured', async () => {
    const load = vi.fn(() => Promise.resolve(client));
    const account = create({ provide: FIREBASE_CLIENT_LOADER, useValue: { enabled: false, load } });
    await account.signIn();

    expect(account.enabled).toBe(false);
    expect(load).not.toHaveBeenCalled();
  });

  describe('teacher profile', () => {
    it('is off for visitors and for signed-in people not in the teachers list', async () => {
      const account = create();
      expect(account.isTeacher()).toBe(false);

      await account.signIn();
      await vi.waitFor(() => expect(account.settling()).toBe(false));
      expect(account.isTeacher()).toBe(false);
    });

    it('is on for an e-mail in the teachers list, and off again after sign-out', async () => {
      client.teachers.add(TEST_USER.email);
      const account = create();

      await account.signIn();
      await vi.waitFor(() => expect(account.isTeacher()).toBe(true));
      expect(account.settling()).toBe(false);

      await account.signOut();
      expect(account.isTeacher()).toBe(false);
    });

    it('counts as not a teacher when the check fails', async () => {
      vi.spyOn(client, 'isTeacher').mockRejectedValue(new Error('permission-denied'));
      const account = create();

      await account.signIn();
      await vi.waitFor(() => expect(account.settling()).toBe(false));
      expect(account.isTeacher()).toBe(false);
    });
  });
});
