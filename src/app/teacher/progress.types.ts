import { LocalizedText } from '../i18n/i18n.service';

/*
 * Student progress, kept in Firestore and only readable by teachers.
 *
 * grades/{id}            one graduation, typed by hand in the Firebase console
 *   order         number   position (Grade 1 first)
 *   name          map      { pt: "Graduação 1", en: "Grade 1" }  (or one string)
 *   achievements  array    of maps { pt, en }: what the student must reach to move up
 *
 * students/{id}          created by the teacher on the site ("+ Add")
 *   name      string
 *   grade     string   id of the current graduation
 *   since     string   date the student started, "YYYY-MM-DD"
 *   achieved  array    numbers: positions of the achievements already reached
 *   history   array    lessons: { date: "YYYY-MM-DD", items: [ { lesson, title, bpm, done, note } ] }
 */

export interface Grade {
  id: string;
  order: number;
  name: LocalizedText;
  achievements: LocalizedText[];
}

/** One exercise played in a lesson. */
export interface LoggedExercise {
  /** Id of the lesson in the library. */
  lessonId: string;
  /** Title when it was logged, so the history stays readable if the lesson goes away. */
  title: LocalizedText;
  bpm: number;
  done: boolean;
  note: string;
}

export interface LoggedLesson {
  /** "YYYY-MM-DD". */
  date: string;
  items: LoggedExercise[];
}

export interface Student {
  id: string;
  name: string;
  gradeId: string;
  /** "YYYY-MM-DD". */
  since: string;
  /** Positions of the achievements of the current graduation already reached. */
  achieved: number[];
  history: LoggedLesson[];
}
