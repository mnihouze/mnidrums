import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AdminComponent } from './admin.component';
import { I18nService } from '../../i18n/i18n.service';
import { AccountService } from '../../account/account.service';
import { SEED } from '../../content/content.seed';
import { FakeFirebaseClient, TEST_USER, provideFakeFirebase } from '../../../testing/fake-firebase-client';

describe('AdminComponent', () => {
  let fixture: ComponentFixture<AdminComponent>;
  let el: HTMLElement;
  let client: FakeFirebaseClient;

  const settle = async () => {
    for (let i = 0; i < 3; i++) {
      await fixture.whenStable();
      fixture.detectChanges();
    }
  };
  const signIn = async () => {
    await TestBed.inject(AccountService).signIn();
    await settle();
  };

  beforeEach(async () => {
    localStorage.clear();
    client = new FakeFirebaseClient();
    TestBed.configureTestingModule({
      imports: [AdminComponent],
      providers: [provideRouter([]), provideFakeFirebase(client)],
    });
    TestBed.inject(I18nService).setLanguage('en');
    fixture = TestBed.createComponent(AdminComponent);
    el = fixture.nativeElement;
    await settle();
  });

  afterEach(() => localStorage.clear());

  it('asks visitors to sign in, and tells non-admins they are not admins', async () => {
    expect(el.textContent).toContain('Sign in with an admin account');
    await signIn();
    expect(el.textContent).toContain('isn’t an admin');
    expect(el.querySelector('.panel')).toBeNull();
  });

  it('imports the original content once, leaving existing documents as they are', async () => {
    client.admins.add(TEST_USER.email);
    client.content.lessons.set('paradiddles', { order: 1, access: 'everyone', title: 'Edited in the console' });
    await signIn();

    el.querySelector<HTMLButtonElement>('.panel .primary-btn')!.click();
    await settle();

    const total = SEED.lessons.length + SEED.books.length + SEED.teacherNotes.length;
    expect(el.querySelector('[role="status"]')?.textContent).toContain(`Done: ${total - 1} added, 1 already there.`);
    expect(client.content.lessons.get('paradiddles')!['title']).toBe('Edited in the console');
    expect(client.content.books.has('stick-control')).toBe(true);
    expect(client.content.teacherNotes.has('paradiddles')).toBe(true);
  });
});
