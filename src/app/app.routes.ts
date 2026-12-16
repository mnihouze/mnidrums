import { Routes } from '@angular/router';
import { PageKey } from './i18n/translated-title.strategy';

// `title` is a menu key; TranslatedTitleStrategy turns it into
// "<label in the current language> · MniDrums".
const page = (key: PageKey) => key;

// Every page is loaded on demand, so the first download only carries the
// app shell (header, footer, router) and the page being opened.
export const routes: Routes = [
  { path: '', redirectTo: 'metronome', pathMatch: 'full' },
  {
    path: 'metronome',
    loadComponent: () => import('./pages/metronome-plus/metronome-plus.component').then((m) => m.MetronomePlusComponent),
    title: page('metronome'),
  },
  // Metronome Plus became the metronome page; old links keep working.
  { path: 'metronome-plus', redirectTo: 'metronome' },
  // Sheets and Musics are out of the menu for now, but stay reachable by link.
  {
    path: 'sheets',
    loadComponent: () => import('./pages/sheets/sheets.component').then((m) => m.SheetsComponent),
    title: page('sheets'),
  },
  {
    path: 'musics',
    loadComponent: () => import('./pages/musics/musics.component').then((m) => m.MusicsComponent),
    title: page('musics'),
  },
  {
    path: 'lessons',
    loadComponent: () => import('./pages/lessons/lessons.component').then((m) => m.LessonsComponent),
    title: page('lessons'),
  },
  {
    path: 'lessons/:id',
    loadComponent: () => import('./pages/lesson/lesson.component').then((m) => m.LessonComponent),
    title: page('lessons'),
  },
  {
    path: 'books',
    loadComponent: () => import('./pages/books/books.component').then((m) => m.BooksComponent),
    title: page('books'),
  },
  {
    path: 'teacher',
    loadComponent: () => import('./pages/teacher/teacher-library.component').then((m) => m.TeacherLibraryComponent),
    title: page('teacher'),
  },
  {
    path: 'teacher/books',
    loadComponent: () => import('./pages/books/books.component').then((m) => m.BooksComponent),
    data: { teacher: true },
    title: page('teacher'),
  },
  {
    path: 'teacher/progress',
    loadComponent: () => import('./pages/teacher/student-progress.component').then((m) => m.StudentProgressComponent),
    title: page('teacher'),
  },
  {
    path: 'terms-and-conditions',
    loadComponent: () =>
      import('./pages/terms-and-conditions/terms-and-conditions.component').then((m) => m.TermsAndConditionsComponent),
    title: page('terms'),
  },
  {
    path: 'settings',
    loadComponent: () => import('./pages/settings/settings.component').then((m) => m.SettingsComponent),
    title: page('settings'),
  },
  { path: '**', redirectTo: 'metronome' },
];
