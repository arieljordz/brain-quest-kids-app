import { create } from 'zustand';
import { getLesson } from '../content';
import { recordAttempt } from '../lesson/logic';

const EMPTY = {
  lessonId: null,
  index: 0, // the activity being played
  attempts: [], // one per finished activity, see lesson/logic.js attemptOf
  activityStartedAt: 0,
  finished: false,
};

/**
 * The lesson being played (memory only). Finished lessons are handed to rewards in 2.4 and saved
 * in 3.4 / 5.1; leaving mid-lesson throws the attempt away.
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

  discard: () => set(EMPTY),
}));
