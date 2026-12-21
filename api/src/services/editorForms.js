'use strict';
/**
 * The question editor's forms (Phase 6.7b): a question as flat form values and back. Plain HTML
 * forms with a fixed number of rows per list; empty rows are left out. Pure functions, no I/O.
 *
 * A question's "kind" is its type, or for drag and drop its mode: multiple_choice, sort, order,
 * count, matching, typing.
 */

const KINDS = {
  multiple_choice: 'Multiple choice',
  sort: 'Drag into groups',
  order: 'Put in order',
  count: 'Drag to count',
  matching: 'Matching pairs',
  typing: 'Type the answer',
};

/** How many rows each list gets on the form (the schema's maximum). */
const ROWS = { choices: 4, targets: 3, sortItems: 8, orderItems: 6, pairs: 5 };

const TEXT_MAX = 200;
const SPEECH_MAX = 300;
const LOCAL_ID = /^[a-z0-9-]+$/;
const SKILL_TAG = /^[a-z]+\.[a-z0-9-]+$/;

const kindOf = (activity) => (activity.type === 'drag_drop' ? activity.mode : activity.type);

const first = (v) => (Array.isArray(v) ? v[0] : v);
const str = (v, max = 400) =>
  String(first(v) ?? '')
    .replace(/\r\n?/g, '\n')
    .trim()
    .slice(0, max);
const line = (v, max) => str(v, max).replace(/\s*\n\s*/g, ' ');

/** The names of every field a kind's form has (anything else in a request is ignored). */
function fieldNames(kind) {
  const names = [
    'prompt_text',
    'prompt_speech',
    'stim_text',
    'stim_speech',
    'hint',
    'explanation',
    'difficulty',
    'skills_other',
  ];
  const rows = (prefix, n, parts) => {
    for (let i = 0; i < n; i += 1) for (const p of parts) names.push(`${prefix}${i}_${p}`);
  };
  if (kind === 'multiple_choice') {
    rows('c', ROWS.choices, ['id', 'text', 'speech']);
    names.push('answer');
  } else if (kind === 'sort') {
    rows('t', ROWS.targets, ['id', 'text', 'speech']);
    rows('i', ROWS.sortItems, ['id', 'text', 'speech', 'target']);
  } else if (kind === 'order') {
    rows('i', ROWS.orderItems, ['id', 'text', 'speech']);
  } else if (kind === 'count') {
    names.push('item_text', 'item_speech', 'target_text', 'target_speech', 'count_answer');
    names.push('count_max');
  } else if (kind === 'matching') {
    rows('p', ROWS.pairs, ['id', 'l_text', 'l_speech', 'r_text', 'r_speech']);
  } else if (kind === 'typing') {
    names.push('input', 'typed_answer', 'accept', 'case', 'max_length');
  }
  return names;
}

/** Form values from a submitted form: known fields only, as trimmed strings; `skills` a list. */
function valuesFromBody(body, kind) {
  const values = {};
  for (const name of fieldNames(kind))
    values[name] = str(body?.[name], name === 'accept' ? 1000 : 400);
  const skills = body?.skills;
  values.skills = (Array.isArray(skills) ? skills : skills ? [skills] : [])
    .map((s) => String(s).trim())
    .filter((s) => SKILL_TAG.test(s))
    .slice(0, 10);
  return values;
}

const tileValues = (values, prefix, tile) => {
  values[`${prefix}text`] = tile?.text ?? '';
  values[`${prefix}speech`] = tile?.speech ?? '';
};

/** Form values for an existing question. */
function valuesFromActivity(a) {
  const kind = kindOf(a);
  const v = { skills: [...(a.skillTags ?? [])], skills_other: '' };
  tileValues(v, 'prompt_', a.prompt);
  tileValues(v, 'stim_', a.stimulus);
  v.hint = a.hint ?? '';
  v.explanation = a.explanation ?? '';
  v.difficulty = String(a.difficulty ?? 1);
  if (kind === 'multiple_choice') {
    (a.choices ?? []).forEach((c, i) => {
      v[`c${i}_id`] = c.id;
      tileValues(v, `c${i}_`, c);
      if (c.id === a.answer) v.answer = String(i);
    });
  } else if (kind === 'sort') {
    const targets = a.targets ?? [];
    targets.forEach((t, i) => {
      v[`t${i}_id`] = t.id;
      tileValues(v, `t${i}_`, t);
    });
    (a.items ?? []).forEach((item, i) => {
      v[`i${i}_id`] = item.id;
      tileValues(v, `i${i}_`, item);
      const at = targets.findIndex((t) => t.id === item.target);
      v[`i${i}_target`] = at === -1 ? '' : String(at);
    });
  } else if (kind === 'order') {
    (a.items ?? []).forEach((item, i) => {
      v[`i${i}_id`] = item.id;
      tileValues(v, `i${i}_`, item);
    });
  } else if (kind === 'count') {
    tileValues(v, 'item_', a.item);
    tileValues(v, 'target_', a.target);
    v.count_answer = String(a.answer ?? '');
    v.count_max = String(a.max ?? '');
  } else if (kind === 'matching') {
    (a.pairs ?? []).forEach((p, i) => {
      v[`p${i}_id`] = p.id;
      tileValues(v, `p${i}_l_`, p.left);
      tileValues(v, `p${i}_r_`, p.right);
    });
  } else if (kind === 'typing') {
    v.input = a.input ?? 'text';
    v.typed_answer = a.answer ?? '';
    v.accept = (a.accept ?? []).join('\n');
    v.case = a.caseSensitive ? 'on' : '';
    v.max_length = a.maxLength === undefined ? '' : String(a.maxLength);
  }
  return v;
}

/** Blank form values for a new question of `kind`, keeping the old one's skills and difficulty. */
function blankValues(kind, old) {
  return {
    skills: [...(old?.skillTags ?? [])],
    skills_other: '',
    difficulty: String(old?.difficulty ?? 1),
    input: kind === 'typing' ? 'text' : '',
  };
}

/**
 * A tile from form values, or undefined if its text is empty. Only the thing to look at keeps line
 * breaks (rows of emoji); everything else is one line.
 */
function tileFrom(values, prefix, problems, label) {
  const raw = values[`${prefix}text`];
  const text =
    prefix === 'stim_'
      ? str(raw, TEXT_MAX)
          .split('\n')
          .map((l) => l.trim())
          .join('\n')
      : line(raw, TEXT_MAX);
  const speech = line(values[`${prefix}speech`], SPEECH_MAX);
  if (!text) {
    if (speech) problems.push(`${label} has words to read aloud but no text.`);
    return undefined;
  }
  return speech ? { text, speech } : { text };
}

/** Keeps each row's ID if it is valid and unused, else gives it a new one (prefix + number). */
function withIds(rows, prefix) {
  const used = new Set();
  const kept = rows.map((r) => {
    const id = r.id && LOCAL_ID.test(r.id) && !used.has(r.id) ? r.id : null;
    if (id) used.add(id);
    return id;
  });
  let n = 1;
  return rows.map((r, i) => {
    if (kept[i]) return { ...r, id: kept[i] };
    while (used.has(`${prefix}${n}`)) n += 1;
    used.add(`${prefix}${n}`);
    return { ...r, id: `${prefix}${n}` };
  });
}

/** Filled rows of a list, in form order, each `{ row, id, tile }`. */
function rowsOf(values, prefix, n, problems, label) {
  const rows = [];
  for (let i = 0; i < n; i += 1) {
    const tile = tileFrom(values, `${prefix}${i}_`, problems, `${label} ${i + 1}`);
    if (tile) rows.push({ row: i, id: str(values[`${prefix}${i}_id`], 80), tile });
  }
  return withIds(rows, prefix === 'i' ? 'i' : prefix);
}

const intIn = (value, min, max) => {
  const s = str(value, 4);
  if (!/^\d+$/.test(s)) return NaN;
  const n = Number(s);
  return n >= min && n <= max ? n : NaN;
};

/**
 * A question from form values. Returns `{ activity, problems }`: problems are plain sentences
 * about what to fill in; the full content checks run afterwards on the whole lesson.
 */
function activityFromValues(values, { id, kind }) {
  const problems = [];
  const a = { id };
  if (kind === 'sort' || kind === 'order' || kind === 'count') {
    a.type = 'drag_drop';
    a.mode = kind;
  } else a.type = kind;

  const promptText = line(values.prompt_text, TEXT_MAX);
  const promptSpeech = line(values.prompt_speech, SPEECH_MAX);
  if (!promptText) problems.push('Write the question.');
  a.prompt = promptSpeech ? { text: promptText, speech: promptSpeech } : { text: promptText };
  const stimulus = tileFrom(values, 'stim_', problems, 'The thing to look at');
  if (stimulus) a.stimulus = stimulus;

  if (kind === 'multiple_choice') {
    const choices = rowsOf(values, 'c', ROWS.choices, problems, 'Choice');
    if (choices.length < 2) problems.push('Fill in at least 2 choices.');
    a.choices = choices.map((c) => ({ id: c.id, ...c.tile }));
    const answer = choices.find((c) => String(c.row) === str(values.answer, 2));
    if (!answer) problems.push('Pick the right answer (the round button next to a filled choice).');
    a.answer = answer?.id ?? '';
  } else if (kind === 'sort') {
    const targets = rowsOf(values, 't', ROWS.targets, problems, 'Group');
    if (targets.length < 2) problems.push('Fill in at least 2 groups.');
    a.targets = targets.map((t) => ({ id: t.id, ...t.tile }));
    const items = rowsOf(values, 'i', ROWS.sortItems, problems, 'Item');
    if (items.length < 2) problems.push('Fill in at least 2 items.');
    a.items = items.map((item) => {
      const target = targets.find((t) => String(t.row) === str(values[`i${item.row}_target`], 2));
      if (!target) problems.push(`Pick a group for item ${item.row + 1}.`);
      return { id: item.id, ...item.tile, target: target?.id ?? '' };
    });
  } else if (kind === 'order') {
    const items = rowsOf(values, 'i', ROWS.orderItems, problems, 'Item');
    if (items.length < 2) problems.push('Fill in at least 2 items.');
    a.items = items.map((item) => ({ id: item.id, ...item.tile }));
  } else if (kind === 'count') {
    const item = tileFrom(values, 'item_', problems, 'The thing to drag');
    const target = tileFrom(values, 'target_', problems, 'The place to drop it');
    if (!item) problems.push('Write the thing to drag (for example ⭐).');
    if (!target) problems.push('Write the place to drop it (for example 🧺).');
    a.item = item ?? { text: '' };
    a.target = target ?? { text: '' };
    a.answer = intIn(values.count_answer, 1, 20);
    a.max = intIn(values.count_max, 1, 20);
    if (Number.isNaN(a.answer) || Number.isNaN(a.max) || a.answer > a.max) {
      problems.push(
        'The number to drag and how many there are must be 1–20, and the first no more than the second.',
      );
    }
  } else if (kind === 'matching') {
    const pairs = [];
    for (let i = 0; i < ROWS.pairs; i += 1) {
      const left = tileFrom(values, `p${i}_l_`, problems, `Pair ${i + 1} (left)`);
      const right = tileFrom(values, `p${i}_r_`, problems, `Pair ${i + 1} (right)`);
      if (left && right)
        pairs.push({ row: i, id: str(values[`p${i}_id`], 80), tile: { left, right } });
      else if (left || right) problems.push(`Fill in both sides of pair ${i + 1}.`);
    }
    if (pairs.length < 2) problems.push('Fill in at least 2 pairs.');
    a.pairs = withIds(pairs, 'p').map((p) => ({ id: p.id, ...p.tile }));
  } else if (kind === 'typing') {
    a.input = str(values.input, 10) === 'number' ? 'number' : 'text';
    a.answer = line(values.typed_answer, 30);
    if (!a.answer) problems.push('Write the right answer.');
    const accept = [];
    for (const s of String(values.accept ?? '').split('\n')) {
      const t = s.trim().slice(0, 30);
      if (t && t !== a.answer && !accept.includes(t)) accept.push(t);
    }
    if (accept.length) a.accept = accept.slice(0, 30);
    if (values.case === 'on') a.caseSensitive = true;
    if (str(values.max_length, 4)) {
      a.maxLength = intIn(values.max_length, 1, 30);
      if (Number.isNaN(a.maxLength))
        problems.push('The longest answer must be 1–30 letters or digits.');
      else if ([a.answer, ...accept].some((t) => t.length > a.maxLength)) {
        problems.push('An answer is longer than the longest answer allowed.');
      }
    }
  }

  const hint = line(values.hint, TEXT_MAX);
  if (!hint) problems.push('Write a hint (Pip shows it after the second wrong try).');
  a.hint = hint;
  const explanation = line(values.explanation, TEXT_MAX);
  if (explanation) a.explanation = explanation;

  const skills = [...(values.skills ?? [])];
  for (const s of String(values.skills_other ?? '').split(/[\s,]+/)) {
    if (!s) continue;
    if (SKILL_TAG.test(s)) skills.push(s);
    else problems.push(`"${s.slice(0, 40)}" is not a skill tag (like math.counting-20).`);
  }
  a.skillTags = [...new Set(skills)];
  if (!a.skillTags.length) problems.push('Pick at least one skill.');
  a.difficulty = intIn(values.difficulty, 1, 3);
  if (Number.isNaN(a.difficulty)) {
    a.difficulty = 1;
    problems.push('Pick a difficulty.');
  }
  return { activity: a, problems: [...new Set(problems)] };
}

module.exports = {
  KINDS,
  ROWS,
  kindOf,
  fieldNames,
  valuesFromBody,
  valuesFromActivity,
  blankValues,
  activityFromValues,
};
