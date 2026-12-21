'use strict';
/**
 * Forms for the editor's world, quests, badges and skill names pages (Phase 6.7d): which fields
 * each page edits, the form values for a document, and the document a posted form makes. Only text
 * and numbers change: IDs, goal and rule types, paths and map spots stay as they are, so what a
 * child has earned stays earned and phones accept the download (app/src/content/logic.js).
 */

const DOCUMENT_KEY = /^(world|quests):[a-z][a-z0-9-]*$|^(achievements|skills)$/;

/** True for a key the editor has a page for (never avatars). */
const isEditableKey = (key) => typeof key === 'string' && DOCUMENT_KEY.test(key);

const kindOfKey = (key) => key.split(':')[0];

const first = (v) => (Array.isArray(v) ? v[0] : v);
const clean = (v) =>
  String(first(v) ?? '')
    .replace(/\s+/g, ' ')
    .trim();

const get = (obj, path) =>
  path.reduce((o, k) => (o === null || o === undefined ? undefined : o[k]), obj);
function set(obj, path, value) {
  let o = obj;
  for (const k of path.slice(0, -1)) o = o[k];
  o[path[path.length - 1]] = value;
}

const text = (label, max, { optional = false } = {}) => ({ kind: 'text', label, max, optional });
const number = (label, min, max) => ({ kind: 'number', label, min, max });
const color = (label) => ({ kind: 'color', label });

/** The fields of a world (paths after the first are added per world). */
const WORLD_FIELDS = [
  ['name', ['name'], text('World name', 30)],
  ['description', ['description'], text('Description', 200)],
  ['guide_name', ['guide', 'name'], text('Guide name', 30)],
  ['guide_description', ['guide', 'description'], text('Guide description', 200)],
  ['primary', ['theme', 'primaryColor'], color('Main color')],
  ['secondary', ['theme', 'secondaryColor'], color('Second color')],
];

const QUEST_FIELDS = [
  ['title', ['title'], text('Title', 40)],
  ['story', ['story'], text('Story', 200)],
  ['done', ['completeText'], text('When it is done', 200)],
  ['count', ['goal', 'count'], number('Goal', 1, 100)],
  ['xp', ['rewards', 'xp'], number('XP reward', 0, 1000)],
];

const BADGE_FIELDS = [
  ['name', ['name'], text('Name', 30)],
  ['description', ['description'], text('Description', 200)],
  ['hint', ['hint'], text('How to earn it', 200)],
  ['emoji', ['emoji'], text('Emoji', 16)],
  ['count', ['rule', 'count'], number('Number', 1, 1000)],
];

/** How many empty rows the skill names page has for new skills. */
const NEW_SKILL_ROWS = 3;
const SKILL_TAG = /^[a-z]+\.[a-z0-9-]+$/;

/** Fields of one object that it actually has (a quest without a goal count has no count box). */
const fieldsOf = (fields, obj) => fields.filter(([, path]) => get(obj, path) !== undefined);

/** A world's own fields, with one per extra path ("Grades 3–4"…). */
const worldFields = (world) => [
  ...fieldsOf(WORLD_FIELDS, world),
  ...(world.paths ?? []).map((p, i) => [
    `path_${i}`,
    ['paths', i, 'name'],
    text(`Path ${i + 2} name`, 20),
  ]),
];

/** Reads one field from a form; adds a plain message to `problems` if it's not usable. */
function readField(body, name, field, problems, prefix = '') {
  const raw = clean(body[name]);
  const label = `${prefix}${field.label}`;
  if (field.kind === 'text') {
    if (!raw) {
      if (!field.optional) problems.push(`${label} can't be empty.`);
      return raw;
    }
    if (raw.length > field.max) {
      problems.push(`${label} is longer than ${field.max} characters.`);
      return raw.slice(0, field.max);
    }
    return raw;
  }
  if (field.kind === 'number') {
    const n = Number(raw);
    if (raw === '' || !Number.isInteger(n) || n < field.min || n > field.max) {
      problems.push(`${label} must be a whole number from ${field.min} to ${field.max}.`);
      return raw;
    }
    return n;
  }
  if (!/^#[0-9a-fA-F]{6}$/.test(raw)) {
    problems.push(`${label} must be a color like #2BB3A3.`);
    return raw;
  }
  return raw.toUpperCase();
}

/** Form values (name → string) for a document as it is now. */
function valuesFromDocument(key, data) {
  const v = {};
  const kind = kindOfKey(key);
  if (kind === 'world') {
    for (const [name, path] of worldFields(data)) v[name] = String(get(data, path) ?? '');
  } else if (kind === 'quests' || kind === 'achievements') {
    const fields = kind === 'quests' ? QUEST_FIELDS : BADGE_FIELDS;
    data.forEach((item, i) => {
      v[`${i}_id`] = item.id;
      for (const [name, path] of fieldsOf(fields, item))
        v[`${i}_${name}`] = String(get(item, path));
    });
  } else if (kind === 'skills') {
    data.forEach((s, i) => {
      v[`s${i}_tag`] = s.tag;
      v[`s${i}_name`] = s.name;
    });
  }
  return v;
}

/** The form values as posted (for showing the form again after a problem). */
function valuesFromBody(body) {
  const v = {};
  for (const [name, value] of Object.entries(body ?? {})) {
    if (name !== '_t') v[name] = String(first(value) ?? '');
  }
  return v;
}

/**
 * The document a posted form makes from `data` (the draft or what is published). Returns
 * `{ data, problems }`; problems are plain sentences, and a page opened before the content
 * changed (different quests or badges) is refused.
 */
function documentFromBody(key, data, body) {
  const problems = [];
  const next = structuredClone(data);
  const kind = kindOfKey(key);
  if (kind === 'world') {
    for (const [name, path, field] of worldFields(data)) {
      set(next, path, readField(body, name, field, problems));
    }
  } else if (kind === 'quests' || kind === 'achievements') {
    const fields = kind === 'quests' ? QUEST_FIELDS : BADGE_FIELDS;
    data.forEach((item, i) => {
      if (clean(body[`${i}_id`]) !== item.id) {
        if (!problems.includes(STALE)) problems.push(STALE);
        return;
      }
      for (const [name, path, field] of fieldsOf(fields, item)) {
        set(next[i], path, readField(body, `${i}_${name}`, field, problems, `${item.id}: `));
      }
    });
  } else if (kind === 'skills') {
    data.forEach((s, i) => {
      if (clean(body[`s${i}_tag`]) !== s.tag) {
        if (!problems.includes(STALE)) problems.push(STALE);
        return;
      }
      next[i].name = readField(body, `s${i}_name`, text('Name', 40), problems, `${s.tag}: `);
    });
    const tags = new Set(data.map((s) => s.tag));
    for (let j = 0; j < NEW_SKILL_ROWS; j += 1) {
      const tag = clean(body[`new${j}_tag`]).toLowerCase();
      const name = clean(body[`new${j}_name`]);
      if (!tag && !name) continue;
      if (!SKILL_TAG.test(tag)) {
        problems.push(
          `New skill ${j + 1}: the tag must look like math.counting-20 (a subject, a dot, then words with dashes).`,
        );
      } else if (tags.has(tag)) {
        problems.push(
          `New skill ${j + 1}: ${tag} already exists; change its name in the list above.`,
        );
      } else {
        tags.add(tag);
        next.push({
          tag,
          name: readField(body, `new${j}_name`, text('Name', 40), problems, `New skill ${tag}: `),
        });
      }
    }
  }
  return { data: next, problems };
}

const STALE =
  'The content changed after you opened this page. Open it again and redo your changes.';

/** What a draft changes compared with what is published, for the review page. */
function describeDocumentChange(key, data, before) {
  const kind = kindOfKey(key);
  const changed = (fields, a, b) =>
    fields.filter(([, path]) => JSON.stringify(get(a, path)) !== JSON.stringify(get(b, path)));
  const labels = (list) => list.map(([, , f]) => f.label.toLowerCase()).join(', ');
  if (!before) return 'new';
  if (kind === 'world') return labels(changed(worldFields(data), data, before)) || 'no change';
  if (kind === 'quests' || kind === 'achievements') {
    const fields = kind === 'quests' ? QUEST_FIELDS : BADGE_FIELDS;
    const parts = data
      .map((item, i) => {
        const list = changed(fields, item, before[i]);
        return list.length ? `${item.id}: ${labels(list)}` : null;
      })
      .filter(Boolean);
    return parts.join('; ') || 'no change';
  }
  if (kind === 'skills') {
    const old = new Map(before.map((s) => [s.tag, s.name]));
    const renamed = data
      .filter((s) => old.has(s.tag) && old.get(s.tag) !== s.name)
      .map((s) => s.tag);
    const added = data.filter((s) => !old.has(s.tag)).map((s) => s.tag);
    return (
      [renamed.length && `renamed ${renamed.join(', ')}`, added.length && `new ${added.join(', ')}`]
        .filter(Boolean)
        .join('; ') || 'no change'
    );
  }
  return 'changed';
}

module.exports = {
  isEditableKey,
  kindOfKey,
  WORLD_FIELDS,
  QUEST_FIELDS,
  BADGE_FIELDS,
  NEW_SKILL_ROWS,
  worldFields,
  fieldsOf,
  valuesFromDocument,
  valuesFromBody,
  documentFromBody,
  describeDocumentChange,
};
