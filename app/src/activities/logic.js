// Pure activity rules: no React Native imports, so they run in plain Node tests (app/tests).
// The screen side of each type lives in registry.js.

// GDD §5.3: 1st wrong → "try again", 2nd wrong → Pip's hint, 3rd wrong → show the answer.
export const HINT_AFTER_WRONG = 2;
export const REVEAL_AFTER_WRONG = 3;

/** Fisher–Yates shuffle into a new array. `random` is injectable for tests. */
export function shuffle(list, random = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** What read-aloud says for a prompt or tile: its `speech`, otherwise its `text`. */
export function speechOf(tile) {
  return tile?.speech ?? tile?.text ?? '';
}

/** "4", "5" and "6" → "4, 5, or 6" */
export function joinChoices(words) {
  if (words.length <= 1) return words.join('');
  return `${words.slice(0, -1).join(', ')}, or ${words[words.length - 1]}`;
}

// Per-type rules:
//   prepare(activity, random) → what the screen shows (e.g. choices in shuffled order), made once
//   check(activity, response) → true if the response is right
//   answerTile(activity)      → the right answer as a tile, shown after the 3rd wrong try
//   speech(activity, view)    → extra words read aloud after the prompt and stimulus
export const TYPES = {
  multiple_choice: {
    prepare: (activity, random) => ({ choices: shuffle(activity.choices, random) }),
    check: (activity, choiceId) => choiceId === activity.answer,
    answerTile: (activity) => activity.choices.find((c) => c.id === activity.answer) ?? null,
    // Choices are read in the order shown. If they would all sound the same (e.g. "this letter",
    // used so read-aloud doesn't give the answer away), reading them adds nothing, so skip them.
    speech: (activity, view) => {
      const words = view.choices.map(speechOf);
      return new Set(words).size === words.length ? [joinChoices(words)] : [];
    },
  },
};

export function isSupportedType(type) {
  return Object.prototype.hasOwnProperty.call(TYPES, type);
}

/** Everything read aloud for an activity, in order. */
export function activitySpeech(activity, view) {
  const parts = [speechOf(activity.prompt), speechOf(activity.stimulus)];
  if (isSupportedType(activity.type) && view)
    parts.push(...TYPES[activity.type].speech(activity, view));
  return parts.filter(Boolean);
}

// ── Tries and feedback ────────────────────────────────────────────────────────────────────

export const initialAttempt = { status: 'answering', wrongTries: 0, wrongResponses: [] };

/**
 * Next state after an answer.
 * status: 'answering' (keep trying), 'correct', or 'revealed' (out of tries; answer shown).
 */
export function answer(state, response, isCorrect) {
  if (state.status !== 'answering') return state;
  if (isCorrect) return { ...state, status: 'correct' };
  const wrongTries = state.wrongTries + 1;
  return {
    status: wrongTries >= REVEAL_AFTER_WRONG ? 'revealed' : 'answering',
    wrongTries,
    wrongResponses: [...state.wrongResponses, response],
  };
}

/** Which message to show: null, 'tryAgain', 'hint', 'correct' or 'revealed'. */
export function feedbackFor(state) {
  if (state.status === 'correct') return 'correct';
  if (state.status === 'revealed') return 'revealed';
  if (state.wrongTries >= HINT_AFTER_WRONG) return 'hint';
  if (state.wrongTries >= 1) return 'tryAgain';
  return null;
}

/** The result handed to the lesson flow (2.3) when the child moves on. */
export function resultOf(activity, state) {
  return {
    activityId: activity.id,
    correct: state.status === 'correct',
    tries: state.wrongTries + (state.status === 'correct' ? 1 : 0),
    hintShown: state.wrongTries >= HINT_AFTER_WRONG,
    revealed: state.status === 'revealed',
  };
}
