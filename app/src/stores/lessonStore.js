import { create } from 'zustand';
import { getLesson } from '../content';
import { recordAttempt } from '../lesson/logic';

const EMPTY = {
  lessonId: null,
  index: 0, // the activity being played
  attempts: [], // one per finished activity, see lesson/logic.js attemptOf
  activityStartedAt: 0,
  finished: false,
  outcome: null, // what the finished run gave (lesson/progress.js applyLessonRun)
};

/**
 * The lesson being played (memory only). A finished run gives its rewards once (progressStore)
 * and is saved to the server in 3.4; leaving mid-lesson throws the attempt away.
 */
export const useLessonStore = create((set) => ({
  ...EMPTY,

  start: (lessonId) => set({ ...EMPTY, lessonId, activityStartedAt: Date.now() }),

  // The activity player's result for the current activity.
  record: (result) =>
    set((s) => {
      const lesson = getLesson(s.lessonId);
      return lesson ? recordAttempt(s, lesson, result, Date.now()) : s;
    }),

  setOutcome: (outcome) => set({ outcome }),

  discard: () => set(EMPTY),
}));
