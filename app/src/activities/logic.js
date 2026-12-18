// Pure activity rules: no React Native imports, so they run in plain Node tests (app/tests).
// The screen side of each type lives in registry.js.

// GDD §5.3: 1st wrong → "try again", 2nd wrong → Pip's hint, 3rd wrong → show the answer.
export const HINT_AFTER_WRONG = 2;
export const REVEAL_AFTER_WRONG = 3;

// What an answer did: finished the activity, was wrong, or was a right step with more to do
// (one matched pair, one letter in the right basket).
export const CORRECT = 'correct';
export const WRONG = 'wrong';
export const PROGRESS = 'progress';

/** Fisher–Yates shuffle into a new array. `random` is injectable for tests. */
export function shuffle(list, random = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Shuffle that avoids handing back the original order (which is the answer for `order` items and
 * would line every matching pair up). Gives up after a few tries, e.g. if `random` is fixed.
 */
export function shuffleAway(list, random = Math.random) {
  let out = shuffle(list, random);
  for (let i = 0; i < 10 && list.length > 1 && sameOrder(out, list); i += 1)
    out = shuffle(list, random);
  return out;
}

function sameOrder(a, b) {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

/** What read-aloud says for a prompt or tile: its `speech`, otherwise its `text`. */
export function speechOf(tile) {
  return tile?.speech ?? tile?.text ?? '';
}

/**
 * What the reveal message says for the answer tile. While answering, reading choices can all say
 * the same placeholder ("this word") so read-aloud doesn't give the answer away; once the answer
 * is shown, the placeholder makes no sense, so it says what is on the tile.
 */
export function revealSpeech(activity, tile) {
  if (!tile) return '';
  const choices = activity.type === 'multiple_choice' ? activity.choices : [];
  const hidden = choices.length > 1 && new Set(choices.map(speechOf)).size === 1;
  return hidden ? (tile.text ?? '') : speechOf(tile);
}

/** Stimulus text size: big for a picture or a few words, reading size for a story (4.1). */
export const STORY_LENGTH = 40;
export function stimulusVariant(tile) {
  return (tile?.text ?? '').length > STORY_LENGTH ? 'heading' : 'display';
}

/** "4", "5" and "6" → "4, 5, or 6" */
export function joinChoices(words) {
  if (words.length <= 1) return words.join('');
  return `${words.slice(0, -1).join(', ')}, or ${words[words.length - 1]}`;
}

/** Typing answers: always ignore spaces around the answer; ignore case unless caseSensitive. */
export function normalizeTyped(text, caseSensitive = false) {
  const trimmed = String(text ?? '')
    .trim()
    .replace(/\s+/g, ' ');
  return caseSensitive ? trimmed : trimmed.toLowerCase();
}

export function isTypedAnswerRight(activity, text) {
  const cs = activity.caseSensitive === true;
  const given = normalizeTyped(text, cs);
  if (!given) return false;
  return [activity.answer, ...(activity.accept ?? [])].some((a) => normalizeTyped(a, cs) === given);
}

const outcome = (right) => (right ? CORRECT : WRONG);

// Per-type rules:
//   prepare(activity, random)    → what the screen shows (e.g. choices in shuffled order), made once
//   evaluate(activity, response) → CORRECT, WRONG or PROGRESS
//   answerTile(activity)         → the answer as a tile for the reveal message, or null when the
//                                  screen shows the solution itself (matching, drag and drop)
//   speech(activity, view)       → extra words read aloud after the prompt and stimulus
const DRAG_MODES = {
  // Response: { itemId, targetId, placed } where `placed` is how many items were already in the
  // right basket before this drop.
  sort: {
    prepare: (activity, random) => ({ items: shuffle(activity.items, random) }),
    evaluate: (activity, { itemId, targetId, placed }) => {
      const item = activity.items.find((i) => i.id === itemId);
      if (!item || item.target !== targetId) return WRONG;
      return placed + 1 >= activity.items.length ? CORRECT : PROGRESS;
    },
    answerTile: () => null,
    speech: () => [],
  },
  // Response: the item IDs in the order the child put them.
  order: {
    prepare: (activity, random) => ({ items: shuffleAway(activity.items, random) }),
    evaluate: (activity, ids) =>
      outcome(
        sameOrder(
          ids,
          activity.items.map((i) => i.id),
        ),
      ),
    answerTile: () => null,
    speech: () => [],
  },
  // Response: how many copies are in the target.
  count: {
    prepare: () => ({}),
    evaluate: (activity, n) => outcome(n === activity.answer),
    answerTile: (activity) => ({ text: String(activity.answer) }),
    speech: () => [],
  },
};

export const TYPES = {
  multiple_choice: {
    prepare: (activity, random) => ({ choices: shuffle(activity.choices, random) }),
    evaluate: (activity, choiceId) => outcome(choiceId === activity.answer),
    answerTile: (activity) => activity.choices.find((c) => c.id === activity.answer) ?? null,
    // Choices are read in the order shown. If they would all sound the same (e.g. "this letter",
    // used so read-aloud doesn't give the answer away), reading them adds nothing, so skip them.
    speech: (activity, view) => {
      const words = view.choices.map(speechOf);
      return new Set(words).size === words.length ? [joinChoices(words)] : [];
    },
  },

  // Response: the text typed (numbers too, as digits).
  typing: {
    prepare: () => ({}),
    evaluate: (activity, text) => outcome(isTypedAnswerRight(activity, text)),
    answerTile: (activity) => ({ text: activity.answer }),
    speech: () => [],
  },

  // Response: { leftId, rightId, matched } where `matched` is how many pairs were already matched.
  matching: {
    prepare: (activity, random) => ({ rights: shuffleAway(activity.pairs, random) }),
    evaluate: (activity, { leftId, rightId, matched }) => {
      if (leftId !== rightId) return WRONG;
      return matched + 1 >= activity.pairs.length ? CORRECT : PROGRESS;
    },
    answerTile: () => null,
    speech: () => [],
  },

  // One type, three modes; the mode's rules are used.
  drag_drop: {
    prepare: (activity, random) => DRAG_MODES[activity.mode].prepare(activity, random),
    evaluate: (activity, response) => DRAG_MODES[activity.mode].evaluate(activity, response),
    answerTile: (activity) => DRAG_MODES[activity.mode].answerTile(activity),
    speech: (activity, view) => DRAG_MODES[activity.mode].speech(activity, view),
  },
};

const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

/** True if the app can play this activity (type, and for drag_drop the mode). */
export function isSupported(activity) {
  if (!activity || !own(TYPES, activity.type)) return false;
  return activity.type !== 'drag_drop' || own(DRAG_MODES, activity.mode);
}

export function isSupportedType(type) {
  return own(TYPES, type);
}

/** Everything read aloud for an activity, in order. */
export function activitySpeech(activity, view) {
  const parts = [speechOf(activity.prompt), speechOf(activity.stimulus)];
  if (isSupported(activity) && view) parts.push(...TYPES[activity.type].speech(activity, view));
  return parts.filter(Boolean);
}

// ── Tries and feedback ────────────────────────────────────────────────────────────────────

export const initialAttempt = { status: 'answering', wrongTries: 0, wrongResponses: [] };

/**
 * Next state after an answer with the given outcome.
 * status: 'answering' (keep going), 'correct', or 'revealed' (out of tries; answer shown).
 * A PROGRESS step changes nothing here; the screen keeps track of what's done.
 */
export function answer(state, response, result) {
  if (state.status !== 'answering' || result === PROGRESS) return state;
  if (result === CORRECT) return { ...state, status: 'correct' };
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

/** True for text that is one picture symbol, like a clock 🕝 or a shape 🔺 or ▬. */
export function isLoneSymbol(text) {
  return /^[\p{Extended_Pictographic}\p{So}]\uFE0F?$/u.test(text ?? '');
}
