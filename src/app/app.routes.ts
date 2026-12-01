import { Routes } from '@angular/router';
import { MetronomePageComponent } from './pages/metronome/metronome-page.component';
import { MetronomePlusComponent } from './pages/metronome-plus/metronome-plus.component';
import { SheetsComponent } from './pages/sheets/sheets.component';
import { MusicsComponent } from './pages/musics/musics.component';
import { LessonsComponent } from './pages/lessons/lessons.component';
import { BooksComponent } from './pages/books/books.component';
import { TermsAndConditionsComponent } from './pages/terms-and-conditions/terms-and-conditions.component';
import { PageKey } from './i18n/translated-title.strategy';

// `title` is a menu key; TranslatedTitleStrategy turns it into
// "<label in the current language> · MniDrums".
const page = (key: PageKey) => key;

export const routes: Routes = [
  { path: '', redirectTo: 'metronome', pathMatch: 'full' },
  { path: 'metronome', component: MetronomePageComponent, title: page('metronome') },
  { path: 'metronome-plus', component: MetronomePlusComponent, title: page('metronomePlus') },
  { path: 'sheets', component: SheetsComponent, title: page('sheets') },
  { path: 'musics', component: MusicsComponent, title: page('musics') },
  { path: 'lessons', component: LessonsComponent, title: page('lessons') },
  { path: 'books', component: BooksComponent, title: page('books') },
  { path: 'terms-and-conditions', component: TermsAndConditionsComponent, title: page('terms') },
  { path: '**', redirectTo: 'metronome' },
];
