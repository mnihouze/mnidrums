import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SyncStatusComponent } from './sync-status.component';
import { FIREBASE_CLIENT_LOADER } from '../../account/account.service';
import { FakeFirebaseClient, provideFakeFirebase } from '../../../testing/fake-firebase-client';

describe('SyncStatusComponent', () => {
  let fixture: ComponentFixture<SyncStatusComponent>;
  let el: HTMLElement;
  let client: FakeFirebaseClient;

  const text = () => el.textContent?.replace(/\s+/g, ' ').trim();

  async function create(enabled = true): Promise<void> {
    client = new FakeFirebaseClient();
    await TestBed.configureTestingModule({
      imports: [SyncStatusComponent],
      providers: [
        enabled
          ? provideFakeFirebase(client)
          : { provide: FIREBASE_CLIENT_LOADER, useValue: { enabled: false, load: () => Promise.resolve(client) } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(SyncStatusComponent);
    el = fixture.nativeElement;
    fixture.detectChanges();
  }

  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('shows nothing while sign-in is off', async () => {
    await create(false);
    expect(text()).toBe('');
  });

  it('says the data is only in this browser and offers to sign in', async () => {
    await create();
    expect(text()).toBe('Saved in this browser only · Sign in to keep them in your account');

    el.querySelector<HTMLButtonElement>('.link-btn')!.click();
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(text()).toBe('Saved to your account');
  });
});
