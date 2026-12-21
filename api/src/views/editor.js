'use strict';
/**
 * The question editor's pages (Phase 6.7b): plain HTML forms, no JavaScript, no outside files,
 * like the dashboard. Every value is escaped. Every form posts to the same site and carries the
 * form token (`_t`).
 */
const fs = require('node:fs');
const path = require('node:path');
const { esc, STYLE } = require('./dashboard');
const { KINDS, ROWS, kindOf } = require('../services/editorForms');
const { CONTENT_DIR } = require('../config/content');

const SKILL_NAMES = new Map(
  JSON.parse(fs.readFileSync(path.join(CONTENT_DIR, 'global', 'skills.json'), 'utf8')).map((s) => [
    s.tag,
    s.name,
  ]),
);

const BASE = '/dashboard/questions';
const lessonUrl = (lessonId) => `${BASE}/lesson/${encodeURIComponent(lessonId)}`;
const questionUrl = (lessonId, activityId) =>
  `${lessonUrl(lessonId)}/q/${encodeURIComponent(activityId)}`;
const shortId = (id) => String(id).split('.').pop();
const when = (date) =>
  date ? new Date(date).toISOString().slice(0, 16).replace('T', ' ') + ' UTC' : '';

const EDITOR_STYLE = `
nav.top { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 14px; margin-bottom: 16px; }
a { color: var(--series-1); }
.badge { display: inline-block; font-size: 12px; padding: 1px 8px; border-radius: 999px;
  background: #fff1c2; color: #5c4400; margin-left: 6px; vertical-align: 1px; }
.ok { background: #dcf5e3; color: #0d4d22; }
.msg { border-radius: 10px; padding: 12px 16px; margin: 12px 0; border: 1px solid var(--line); background: var(--surface); }
.msg.bad { border-color: #d64545; }
.msg.good { border-color: #2f9e57; }
.msg ul { margin: 6px 0 0; padding-left: 20px; }
ul.lessons { list-style: none; padding: 0; margin: 0; }
ul.lessons li { padding: 6px 0; border-bottom: 1px solid var(--line); }
ul.lessons li:last-child { border-bottom: 0; }
.muted { color: var(--text-secondary); font-size: 13px; }
label { display: block; font-size: 13px; color: var(--text-secondary); margin: 10px 0 4px; }
input[type=text], input[type=number], textarea, select {
  width: 100%; font: inherit; padding: 8px 10px; border: 1px solid var(--line); border-radius: 8px;
  background: var(--page); color: var(--text-primary); }
input[type=number] { max-width: 110px; }
textarea { min-height: 64px; resize: vertical; }
fieldset { border: 1px solid var(--line); border-radius: 10px; padding: 8px 12px 12px; margin: 16px 0; }
legend { font-weight: 600; padding: 0 6px; }
.rows { display: grid; gap: 8px; }
.row { display: grid; grid-template-columns: 28px 1fr 1fr; gap: 8px; align-items: center; }
.row.three { grid-template-columns: 28px 1fr 1fr 140px; }
.row.pair { grid-template-columns: 28px 1fr 1fr 1fr 1fr; }
.row .n { color: var(--text-secondary); font-size: 13px; text-align: center; }
.head { font-size: 12px; color: var(--text-secondary); }
.check { display: inline-flex; gap: 6px; align-items: center; margin: 4px 14px 4px 0; font-size: 14px; color: var(--text-primary); }
.check input { width: 18px; height: 18px; }
button, .button { font: inherit; font-weight: 600; padding: 9px 16px; border-radius: 8px; border: 1px solid var(--line);
  background: var(--surface); color: var(--text-primary); cursor: pointer; text-decoration: none; display: inline-block; }
button.primary { background: var(--series-1); border-color: var(--series-1); color: #fff; }
button.danger { color: #c23434; }
button[disabled] { opacity: 0.5; cursor: not-allowed; }
.actions { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-top: 16px; }
.inline { display: inline; }
.q { margin: 12px 0; }
.q h3 { margin: 0 0 6px; display: flex; flex-wrap: wrap; gap: 8px; align-items: baseline; }
.card { border: 1px dashed var(--line); border-radius: 10px; padding: 12px 14px; margin: 8px 0; }
.card .prompt { font-weight: 650; font-size: 16px; }
.card .stim { white-space: pre-wrap; font-size: 20px; margin: 8px 0; }
.pills { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
.pill { border: 1px solid var(--line); border-radius: 8px; padding: 4px 10px; }
.pill.right { border-color: #2f9e57; background: #dcf5e3; color: #0d4d22; }
.small { font-size: 13px; color: var(--text-secondary); margin: 4px 0 0; }
.replace { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.replace select { width: auto; }
@media (max-width: 640px) {
  .row, .row.three, .row.pair { grid-template-columns: 1fr; }
  .row .n { text-align: left; }
}
`;

function page(title, body) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${esc(title)} · BrainQuest questions</title>
<style>${STYLE}${EDITOR_STYLE}</style>
</head>
<body>
<main>
<nav class="top"><a href="/dashboard">← Dashboard</a><a href="${BASE}">Questions</a><a href="${BASE}/review">Review and publish</a><a href="${BASE}/history">History</a></nav>
${body}
</main>
</body>
</html>`;
}

const tokenField = (token) => `<input type="hidden" name="_t" value="${esc(token)}">`;

function problemsBox(title, list, kind = 'bad') {
  if (!list?.length) return '';
  const items = list
    .map((p) => (typeof p === 'string' ? p : `${p.where ? `${p.where}: ` : ''}${p.message}`))
    .map((t) => `<li>${esc(t)}</li>`)
    .join('');
  return `<div class="msg ${kind}"><strong>${esc(title)}</strong><ul>${items}</ul></div>`;
}

const message = (text, kind = 'good') => `<div class="msg ${kind}">${esc(text)}</div>`;

// ---------- a question as the child sees it ----------

const tileText = (t) => (t ? esc(t.text ?? '') : '');
const speechNote = (t) =>
  t?.speech ? `<span class="muted"> (read aloud: “${esc(t.speech)}”)</span>` : '';

function previewCard(a) {
  const kind = kindOf(a);
  let body = '';
  if (kind === 'multiple_choice') {
    body = `<div class="pills">${(a.choices ?? [])
      .map(
        (c) =>
          `<span class="pill${c.id === a.answer ? ' right' : ''}">${c.id === a.answer ? '✓ ' : ''}${tileText(c)}</span>`,
      )
      .join('')}</div>`;
  } else if (kind === 'sort') {
    body = (a.targets ?? [])
      .map(
        (t) =>
          `<div><strong>${tileText(t)}</strong>: ${(a.items ?? [])
            .filter((i) => i.target === t.id)
            .map((i) => `<span class="pill">${tileText(i)}</span>`)
            .join(' ')}</div>`,
      )
      .join('');
  } else if (kind === 'order') {
    body = `<div class="pills">${(a.items ?? [])
      .map((i, n) => `<span class="pill">${n + 1}. ${tileText(i)}</span>`)
      .join('')}</div><p class="small">In the right order; the game shuffles them.</p>`;
  } else if (kind === 'count') {
    body = `<p>Drag <strong>${esc(a.answer)}</strong> × ${tileText(a.item)} into ${tileText(a.target)} <span class="muted">(${esc(a.max)} to choose from)</span></p>`;
  } else if (kind === 'matching') {
    body = `<div>${(a.pairs ?? [])
      .map(
        (p) =>
          `<div class="pills"><span class="pill">${tileText(p.left)}</span> ↔ <span class="pill">${tileText(p.right)}</span></div>`,
      )
      .join('')}</div>`;
  } else if (kind === 'typing') {
    const also = a.accept?.length ? `; also right: ${esc(a.accept.join(', '))}` : '';
    body = `<p>Answer: <strong>${esc(a.answer)}</strong>${also}</p><p class="small">${a.input === 'number' ? 'Number pad' : 'Keyboard'}${a.caseSensitive ? ', capitals must match' : ''}${a.maxLength ? `, at most ${esc(a.maxLength)} characters` : ''}</p>`;
  }
  const skills = (a.skillTags ?? []).map((t) => SKILL_NAMES.get(t) ?? t).join(', ');
  return `<div class="card">
<div class="prompt">${esc(a.prompt?.text ?? '')}${speechNote(a.prompt)}</div>
${a.stimulus ? `<div class="stim">${tileText(a.stimulus)}</div>${a.stimulus.speech ? `<p class="small">Read aloud: “${esc(a.stimulus.speech)}”</p>` : ''}` : ''}
${body}
<p class="small">Hint: ${esc(a.hint ?? '')}</p>
${a.explanation ? `<p class="small">Explanation: ${esc(a.explanation)}</p>` : ''}
<p class="small">${esc(KINDS[kind] ?? kind)} · difficulty ${esc(a.difficulty)} · ${esc(skills)}</p>
</div>`;
}

// ---------- pages ----------

function overviewPage({ release, worlds, drafts }) {
  const list = worlds
    .map((w) => {
      const hasDraft = w.paths.some((p) => p.lessons.some((l) => l.draft));
      const paths = w.paths
        .map(
          (p) =>
            `<h3>${esc(p.name)}</h3><ul class="lessons">${p.lessons
              .map(
                (l) =>
                  `<li><a href="${lessonUrl(l.id)}">${esc(l.title)}</a> <span class="muted">${esc(l.id)}</span>${l.draft ? '<span class="badge">draft</span>' : ''}</li>`,
              )
              .join('')}</ul>`,
        )
        .join('');
      return `<details class="panel"${hasDraft ? ' open' : ''}><summary><strong>${esc(w.name)}</strong></summary>${paths}</details>`;
    })
    .join('');
  return page(
    'Questions',
    `<h1>Questions</h1>
<p class="note">Phones have release ${esc(release)}. Changes are drafts until you publish them; phones never see drafts.</p>
${drafts ? `<div class="msg">${esc(`${drafts} lesson${drafts === 1 ? ' has' : 's have'} drafts.`)} <a href="${BASE}/review">Review and publish</a></div>` : ''}
${list}`,
  );
}

function lessonPage(view, { lessonId, token, errors, warnings, flash }) {
  const { lesson } = view;
  const kindOptions = Object.entries(KINDS)
    .map(([k, label]) => `<option value="${k}">${esc(label)}</option>`)
    .join('');
  const questions = lesson.activities
    .map(
      (a, i) => `<div class="panel q" id="q-${esc(shortId(a.id))}">
<h3>${i + 1}. <span class="muted">${esc(shortId(a.id))} · ${esc(KINDS[kindOf(a)] ?? '')}</span></h3>
${previewCard(a)}
<div class="actions">
<a class="button" href="${questionUrl(lessonId, a.id)}">Edit (a fix)</a>
<form class="replace" method="get" action="${questionUrl(lessonId, a.id)}">
<select name="as" aria-label="Type of the new question">${kindOptions}</select>
<button type="submit">Replace with a new question</button>
</form>
</div>
</div>`,
    )
    .join('');
  return page(
    lesson.title,
    `<p class="muted">${esc(view.worldName)} · ${esc(lessonId)}</p>
<h1>${esc(lesson.title)}${view.draft ? '<span class="badge">draft</span>' : ''}</h1>
${flash ? message(flash) : ''}
${view.stale ? message('This lesson was published again after you started this draft. Publishing the draft replaces that version; check it first.', 'bad') : ''}
${problemsBox('Fix before publishing', errors)}
${problemsBox('Worth a look (does not block publishing)', warnings, '')}
<form class="panel" method="post" action="${lessonUrl(lessonId)}">
${tokenField(token)}
<label for="title">Title (on the map, up to 40 characters)</label>
<input type="text" id="title" name="title" maxlength="40" required value="${esc(lesson.title)}">
<label for="goal">Goal (Pip says it before the lesson, up to 200 characters)</label>
<textarea id="goal" name="goal" maxlength="200" required>${esc(lesson.goal)}</textarea>
<div class="actions"><button type="submit" class="primary">Save draft</button></div>
</form>
${view.draft ? `<form method="post" action="${lessonUrl(lessonId)}/discard" class="actions">${tokenField(token)}<button type="submit" class="danger">Discard this lesson's draft</button><span class="muted">Puts back what phones have now.</span></form>` : ''}
<h2>Questions</h2>
<p class="note"><strong>Edit</strong> for a fix (a typo, clearer words, a better hint): the question keeps its number. <strong>Replace</strong> for a really different question: it gets a new number, so the dashboard counts it apart.</p>
${questions}`,
  );
}

const input = (name, value, attrs = '') =>
  `<input type="text" name="${name}" value="${esc(value ?? '')}" ${attrs}>`;
const hidden = (name, value) =>
  value ? `<input type="hidden" name="${name}" value="${esc(value)}">` : '';

function tileRows(v, prefix, n, label, { extra } = {}) {
  let out = `<div class="row${extra ? ' three' : ''} head"><span></span><span>${esc(label)}</span><span>Read aloud instead (optional)</span>${extra ? `<span>${esc(extra.label)}</span>` : ''}</div>`;
  for (let i = 0; i < n; i += 1) {
    const p = `${prefix}${i}_`;
    out += `<div class="row${extra ? ' three' : ''}"><span class="n">${i + 1}</span>${hidden(`${p}id`, v[`${p}id`])}${input(`${p}text`, v[`${p}text`], `maxlength="200" aria-label="${esc(label)} ${i + 1}"`)}${input(`${p}speech`, v[`${p}speech`], `maxlength="300" aria-label="${esc(label)} ${i + 1}, read aloud"`)}${extra ? extra.render(i) : ''}</div>`;
  }
  return `<div class="rows">${out}</div>`;
}

function kindFields(kind, v) {
  if (kind === 'multiple_choice') {
    let rows = `<div class="row three head"><span></span><span>Choice</span><span>Read aloud instead (optional)</span><span>Right answer</span></div>`;
    for (let i = 0; i < ROWS.choices; i += 1) {
      const p = `c${i}_`;
      rows += `<div class="row three"><span class="n">${i + 1}</span>${hidden(`${p}id`, v[`${p}id`])}${input(`${p}text`, v[`${p}text`], `maxlength="200" aria-label="Choice ${i + 1}"`)}${input(`${p}speech`, v[`${p}speech`], `maxlength="300" aria-label="Choice ${i + 1}, read aloud"`)}<label class="check"><input type="radio" name="answer" value="${i}"${v.answer === String(i) ? ' checked' : ''}> right</label></div>`;
    }
    return `<fieldset><legend>Choices (2–4; empty rows are left out)</legend><div class="rows">${rows}</div></fieldset>`;
  }
  if (kind === 'sort') {
    const groupSelect = (i) => {
      const name = `i${i}_target`;
      const opts = ['<option value="">—</option>']
        .concat(
          [0, 1, 2].map(
            (g) =>
              `<option value="${g}"${v[name] === String(g) ? ' selected' : ''}>Group ${g + 1}</option>`,
          ),
        )
        .join('');
      return `<select name="${name}" aria-label="Group of item ${i + 1}">${opts}</select>`;
    };
    return `<fieldset><legend>Groups (2–3)</legend>${tileRows(v, 't', ROWS.targets, 'Group')}</fieldset>
<fieldset><legend>Items to sort (2–8)</legend>${tileRows(v, 'i', ROWS.sortItems, 'Item', { extra: { label: 'Goes in', render: groupSelect } })}</fieldset>`;
  }
  if (kind === 'order') {
    return `<fieldset><legend>Items in the RIGHT order (2–6; the game shuffles them)</legend>${tileRows(v, 'i', ROWS.orderItems, 'Item')}</fieldset>`;
  }
  if (kind === 'count') {
    return `<fieldset><legend>Drag to count</legend>
<div class="row"><span class="n"></span><span>Thing to drag (e.g. ⭐)</span><span>Read aloud instead (e.g. star)</span></div>
<div class="row"><span class="n"></span>${input('item_text', v.item_text, 'maxlength="200" aria-label="Thing to drag"')}${input('item_speech', v.item_speech, 'maxlength="300" aria-label="Thing to drag, read aloud"')}</div>
<div class="row"><span class="n"></span><span>Place to drop it (e.g. 🧺)</span><span>Read aloud instead (e.g. basket)</span></div>
<div class="row"><span class="n"></span>${input('target_text', v.target_text, 'maxlength="200" aria-label="Place to drop it"')}${input('target_speech', v.target_speech, 'maxlength="300" aria-label="Place to drop it, read aloud"')}</div>
<label for="count_answer">How many to drag (1–20)</label><input type="number" id="count_answer" name="count_answer" min="1" max="20" value="${esc(v.count_answer ?? '')}">
<label for="count_max">How many there are to choose from (1–20)</label><input type="number" id="count_max" name="count_max" min="1" max="20" value="${esc(v.count_max ?? '')}">
</fieldset>`;
  }
  if (kind === 'matching') {
    let rows = `<div class="row pair head"><span></span><span>Left</span><span>Read aloud (optional)</span><span>Matches</span><span>Read aloud (optional)</span></div>`;
    for (let i = 0; i < ROWS.pairs; i += 1) {
      const p = `p${i}_`;
      rows += `<div class="row pair"><span class="n">${i + 1}</span>${hidden(`${p}id`, v[`${p}id`])}${input(`${p}l_text`, v[`${p}l_text`], `maxlength="200" aria-label="Pair ${i + 1} left"`)}${input(`${p}l_speech`, v[`${p}l_speech`], `maxlength="300" aria-label="Pair ${i + 1} left, read aloud"`)}${input(`${p}r_text`, v[`${p}r_text`], `maxlength="200" aria-label="Pair ${i + 1} right"`)}${input(`${p}r_speech`, v[`${p}r_speech`], `maxlength="300" aria-label="Pair ${i + 1} right, read aloud"`)}</div>`;
    }
    return `<fieldset><legend>Pairs (2–5; the game shuffles the right side)</legend><div class="rows">${rows}</div></fieldset>`;
  }
  if (kind === 'typing') {
    return `<fieldset><legend>Typed answer</legend>
<label for="input">Keyboard</label>
<select id="input" name="input"><option value="text"${v.input !== 'number' ? ' selected' : ''}>Letters (keyboard)</option><option value="number"${v.input === 'number' ? ' selected' : ''}>Numbers (number pad)</option></select>
<label for="typed_answer">Right answer (up to 30 characters)</label>${input('typed_answer', v.typed_answer, 'id="typed_answer" maxlength="30"')}
<label for="accept">Other answers that also count (one per line, optional)</label><textarea id="accept" name="accept">${esc(v.accept ?? '')}</textarea>
<label class="check"><input type="checkbox" name="case"${v.case === 'on' ? ' checked' : ''}> Capitals must match (usually off)</label>
<label for="max_length">Longest answer the box takes (optional, 1–30)</label><input type="number" id="max_length" name="max_length" min="1" max="30" value="${esc(v.max_length ?? '')}">
</fieldset>`;
  }
  return '';
}

function questionPage(d) {
  const { lessonId, lesson, kind, values: v, token } = d;
  const lessonSkills = lesson.skillTags ?? [];
  const skillList = [...new Set([...(v.skills ?? []), ...lessonSkills])];
  const skills = skillList
    .map(
      (t) =>
        `<label class="check"><input type="checkbox" name="skills" value="${esc(t)}"${(v.skills ?? []).includes(t) ? ' checked' : ''}> ${esc(SKILL_NAMES.get(t) ?? t)}</label>`,
    )
    .join('');
  const heading = d.replacing
    ? `Replace question ${d.position} with a new one: ${KINDS[kind]}`
    : `Edit question ${d.position} (${shortId(d.activityId)})`;
  return page(
    heading,
    `<p class="muted"><a href="${lessonUrl(lessonId)}">← ${esc(lesson.title)}</a></p>
<h1>${esc(heading)}</h1>
${d.replacing ? `<p class="note">The new question takes the place of ${esc(shortId(d.activityId))} and gets a new number when you save.</p>` : '<p class="note">A fix keeps the question\'s number. For a really different question, use Replace on the lesson page.</p>'}
${problemsBox('Fix these first', d.problems)}
${problemsBox('Fix before saving', d.errors)}
${problemsBox('Worth a look (does not block saving)', d.warnings, '')}
${d.preview ? `<h2>Preview</h2>${previewCard(d.preview)}` : ''}
<form method="post" action="${questionUrl(lessonId, d.activityId)}" class="panel">
${tokenField(token)}
${d.replacing ? `<input type="hidden" name="as" value="${esc(kind)}">` : ''}
<label for="prompt_text">Question (shown and read aloud)</label>${input('prompt_text', v.prompt_text, 'id="prompt_text" maxlength="200"')}
<label for="prompt_speech">Read aloud instead (optional, e.g. to say “3 times 4” for “3 × 4”)</label>${input('prompt_speech', v.prompt_speech, 'id="prompt_speech" maxlength="300"')}
<label for="stim_text">Something to look at (optional, e.g. 🍎 🍎 🍎; new lines are kept)</label><textarea id="stim_text" name="stim_text" maxlength="200">${esc(v.stim_text ?? '')}</textarea>
<label for="stim_speech">Read aloud for it (optional)</label>${input('stim_speech', v.stim_speech, 'id="stim_speech" maxlength="300"')}
${kindFields(kind, v)}
<label for="hint">Hint (Pip shows it after the second wrong try)</label>${input('hint', v.hint, 'id="hint" maxlength="200"')}
<label for="explanation">Explanation (shown with the answer after the third wrong try)</label>${input('explanation', v.explanation, 'id="explanation" maxlength="200"')}
<label for="difficulty">Difficulty</label>
<select id="difficulty" name="difficulty">${[1, 2, 3].map((n) => `<option value="${n}"${v.difficulty === String(n) ? ' selected' : ''}>${['', '1 · easy', '2 · medium', '3 · hard'][n]}</option>`).join('')}</select>
<label>Skills (for the parent report)</label><div>${skills}</div>
<label for="skills_other">Other skill tags (optional, e.g. math.counting-20)</label>${input('skills_other', v.skills_other, 'id="skills_other" maxlength="200"')}
<div class="actions">
<button type="submit" name="action" value="preview">Preview</button>
<button type="submit" name="action" value="save" class="primary">Save draft</button>
<a href="${lessonUrl(lessonId)}">Cancel</a>
</div>
</form>`,
  );
}

function reviewPage({ release, drafts, errors, warnings }, { token, flash }) {
  const rows = drafts
    .map(
      (
        d,
      ) => `<tr><td><a href="${lessonUrl(d.lessonId)}">${esc(d.title)}</a>${d.stale ? '<span class="badge">published again since</span>' : ''}</td><td>${esc(d.change)}</td><td class="muted">${esc(when(d.updatedAt))}</td>
<td><form method="post" action="${lessonUrl(d.lessonId)}/discard" class="inline">${tokenField(token)}<input type="hidden" name="back" value="review"><button type="submit" class="danger">Discard</button></form></td></tr>`,
    )
    .join('');
  const blocked = !drafts.length || errors.length > 0;
  return page(
    'Review and publish',
    `<h1>Review and publish</h1>
<p class="note">Phones have release ${esc(release)}. Publishing sends every draft below as release ${esc(release + 1)}; phones get it the next time the game opens.</p>
${flash ? message(flash) : ''}
${drafts.length ? `<div class="panel"><table><thead><tr><th>Lesson</th><th>Changes</th><th>Saved</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p>No drafts. Change a lesson from <a href="' + BASE + '">Questions</a> first.</p>'}
${
  errors.length
    ? problemsBox(
        'Fix these before publishing',
        errors.map((e) => ({
          where: [e.lessonId, e.where].filter(Boolean).join(' '),
          message: e.message,
        })),
      )
    : drafts.length
      ? message('All checks pass.')
      : ''
}
${problemsBox(
  'Worth a look (does not block publishing)',
  warnings.map((e) => ({
    where: [e.lessonId, e.where].filter(Boolean).join(' '),
    message: e.message,
  })),
  '',
)}
<form method="post" action="${BASE}/publish" class="panel">
${tokenField(token)}
<label for="note">Note for the history (optional)</label>
<input type="text" id="note" name="note" maxlength="200" placeholder="e.g. Clearer hints in Numeria">
<div class="actions"><button type="submit" class="primary"${blocked ? ' disabled' : ''}>Publish to phones</button></div>
</form>`,
  );
}

function historyPage({ release, releases }, { token, confirm, flash }) {
  const rows = releases
    .map((r) => {
      const lessons = r.lessons.length > 6 ? `${r.lessons.length} lessons` : r.lessons.join(', ');
      const action =
        r.version === release
          ? '<span class="badge ok">on phones</span>'
          : `<a class="button" href="${BASE}/history?confirm=${r.version}">Roll back to this</a>`;
      return `<tr><td class="n">${esc(r.version)}</td><td>${esc(when(r.createdAt))}</td><td>${esc(r.source)}</td><td>${esc(r.note ?? '')}</td><td>${esc(lessons)}</td><td>${action}</td></tr>`;
    })
    .join('');
  const confirmBox = confirm
    ? `<div class="msg bad"><strong>${esc(`Roll back to release ${confirm}?`)}</strong>
<p>Every lesson goes back to how it was in release ${esc(confirm)}, as a new release ${esc(release + 1)}. Phones get it the next time the game opens. Nothing is deleted: you can roll forward again from this list. Drafts stay as they are.</p>
<form method="post" action="${BASE}/rollback" class="actions">${tokenField(token)}<input type="hidden" name="release" value="${esc(confirm)}"><button type="submit" class="primary">Yes, roll back</button><a href="${BASE}/history">Cancel</a></form></div>`
    : '';
  return page(
    'History',
    `<h1>History</h1>
<p class="note">Every release ever published, newest first. Rolling back adds a new release; it never deletes one.</p>
${flash ? message(flash) : ''}
${confirmBox}
<div class="panel"><table><thead><tr><th class="n">Release</th><th>When</th><th>How</th><th>Note</th><th>Lessons changed</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan="6">No releases yet.</td></tr>'}</tbody></table></div>`,
  );
}

function errorPage(title, text) {
  return page(
    title,
    `<h1>${esc(title)}</h1>${message(text, 'bad')}<p><a href="${BASE}">Back to Questions</a></p>`,
  );
}

module.exports = {
  overviewPage,
  lessonPage,
  questionPage,
  reviewPage,
  historyPage,
  errorPage,
  previewCard,
  lessonUrl,
};
