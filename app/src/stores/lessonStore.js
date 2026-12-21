import { create } from 'zustand';
import { getPlayedLesson, pinLesson } from '../content';
import { recordAttempt } from '../lesson/logic';
import { notePlay } from '../lesson/breakNudge';

const EMPTY = {
  lessonId: null,
  startedAt: 0, // when the run began, for the saved result
  index: 0, // the activity being played
  attempts: [], // one per finished activity, see lesson/logic.js attemptOf
  activityStartedAt: 0,
  finished: false,
  outcome: null, // what the finished run gave (lesson/progress.js applyLessonRun)
};

/**
 * The lesson being played (memory only). A finished run gives its rewards once (progressStore)
 * and is queued to be saved on the server (sync/index.js); leaving mid-lesson throws the attempt
 * away.
 */
export const useLessonStore = create((set) => ({
  ...EMPTY,

  start: (lessonId) => {
    const now = Date.now();
    notePlay(now);
    pinLesson(lessonId); // a lesson update can't change the run (Phase 6.7a)
    set({ ...EMPTY, lessonId, startedAt: now, activityStartedAt: now });
  },

  // The activity player's result for the current activity.
  record: (result) =>
    set((s) => {
      const lesson = getPlayedLesson(s.lessonId);
      return lesson ? recordAttempt(s, lesson, result, Date.now()) : s;
    }),

  setOutcome: (outcome) => set({ outcome }),

  discard: () => {
    pinLesson(null);
    set(EMPTY);
  },
}));
