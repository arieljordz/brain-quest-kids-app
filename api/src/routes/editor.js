'use strict';
/**
 * The content editor under /dashboard/questions (Phases 6.7b, 6.7d), behind the dashboard's
 * password: lessons and questions, and the pages for worlds, quests, badges and skill names.
 * The browser sends that password with every request, even one started by another site, so every
 * form post must also come from this site (Origin / Sec-Fetch-Site) and carry the form token, a
 * value derived from the password that other sites cannot read.
 */
const { createHmac, createHash, timingSafeEqual } = require('node:crypto');
const express = require('express');
const dashboardAuth = require('../middleware/dashboardAuth');
const { createRateLimiter } = require('../middleware/rateLimit');
const editor = require('../services/editorService');
const forms = require('../services/editorForms');
const docs = require('../services/editorDocuments');
const views = require('../views/editor');

const formToken = (password) =>
  createHmac('sha256', createHash('sha256').update(password, 'utf8').digest())
    .update('bq-question-editor-v1')
    .digest('hex');

/** True if the request comes from a page of this site (or is typed by the owner). */
function fromThisSite(req) {
  const site = req.get('sec-fetch-site');
  if (site && site !== 'same-origin' && site !== 'none') return false;
  const origin = req.get('origin');
  if (origin === undefined) return true;
  try {
    return new URL(origin).host === req.get('host');
  } catch {
    return false;
  }
}

const sameText = (a, b) => {
  const x = Buffer.from(String(a ?? ''));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
};

const first = (v) => (Array.isArray(v) ? v[0] : v);

function createEditorRouter({ config }) {
  const router = express.Router();
  const token = formToken(config.dashboardPassword);

  router.use(
    createRateLimiter({ max: config.dashboardRateLimitMax, skipSuccessfulRequests: true }),
    dashboardAuth(config.dashboardPassword),
    (req, res, next) => {
      // same-origin (not helmet's no-referrer), or browsers send "Origin: null" with form posts.
      res
        .set({
          'Cache-Control': 'no-store',
          'X-Robots-Tag': 'noindex',
          'Referrer-Policy': 'same-origin',
        })
        .type('html');
      next();
    },
    // The skill names page sends two fields per skill (about 340 for 166 skills).
    express.urlencoded({ extended: false, limit: '64kb', parameterLimit: 1000 }),
    (req, res, next) => {
      if (req.method !== 'POST') return next();
      if (!fromThisSite(req) || !sameText(first(req.body?._t), token)) {
        return res
          .status(403)
          .send(
            views.errorPage(
              'Not sent',
              'This form did not come from your dashboard, or the page is too old. Open the page again and retry.',
            ),
          );
      }
      return next();
    },
  );

  const html = (res, body, status = 200) => res.status(status).send(body);
  const notFound = (res, what = 'That lesson or question does not exist.') =>
    html(res, views.errorPage('Not found', what), 404);

  // Every route with :lessonId only knows lessons on a world map.
  router.param('lessonId', (req, res, next, id) =>
    editor.knownLesson(id) ? next() : notFound(res),
  );

  router.get('/', async (req, res) => {
    html(res, views.overviewPage(await editor.overview()));
  });

  async function showLesson(req, res, flash) {
    const { lessonId } = req.params;
    const view = await editor.lessonView(lessonId);
    const checks = view.draft ? await editor.checkWith(lessonId, view.lesson) : {};
    html(res, views.lessonPage(view, { lessonId, token, flash, ...checks }));
  }

  router.get('/lesson/:lessonId', async (req, res) => {
    const saved = String(first(req.query.saved) ?? '');
    const flash = {
      question: 'Saved as a draft.',
      lesson: 'Saved as a draft.',
      discarded: 'Draft discarded.',
    }[saved];
    await showLesson(req, res, flash);
  });

  // The lesson's title and goal.
  router.post('/lesson/:lessonId', async (req, res) => {
    const { lessonId } = req.params;
    const title = String(first(req.body.title) ?? '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 40);
    const goal = String(first(req.body.goal) ?? '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 200);
    const result = await editor.saveDraft(lessonId, (lesson) => ({ ...lesson, title, goal }));
    if (!result.saved) {
      const view = await editor.lessonView(lessonId);
      view.lesson = result.lesson;
      return html(res, views.lessonPage(view, { lessonId, token, ...result }), 422);
    }
    return res.redirect(303, `${views.lessonUrl(lessonId)}?saved=lesson`);
  });

  router.post('/lesson/:lessonId/discard', async (req, res) => {
    await editor.discardDraft(req.params.lessonId);
    if (first(req.body.back) === 'review') return res.redirect(303, '/dashboard/questions/review');
    return res.redirect(303, `${views.lessonUrl(req.params.lessonId)}?saved=discarded`);
  });

  /** The question being edited, or null. `as` (a kind) means Replace. */
  async function questionContext(req) {
    const { lessonId, activityId } = req.params;
    const view = await editor.lessonView(lessonId);
    const position = view.lesson.activities.findIndex((a) => a.id === activityId);
    if (position === -1) return null;
    const as = String(first(req.method === 'POST' ? req.body.as : req.query.as) ?? '');
    if (as && !forms.KINDS[as]) return null;
    const old = view.lesson.activities[position];
    return {
      lessonId,
      activityId,
      lesson: view.lesson,
      old,
      position: position + 1,
      replacing: !!as,
      kind: as || forms.kindOf(old),
      token,
    };
  }

  router.get('/lesson/:lessonId/q/:activityId', async (req, res) => {
    const ctx = await questionContext(req);
    if (!ctx) return notFound(res);
    const values = ctx.replacing
      ? forms.blankValues(ctx.kind, ctx.old)
      : forms.valuesFromActivity(ctx.old);
    return html(res, views.questionPage({ ...ctx, values }));
  });

  router.post('/lesson/:lessonId/q/:activityId', async (req, res) => {
    const ctx = await questionContext(req);
    if (!ctx) return notFound(res);
    const values = forms.valuesFromBody(req.body, ctx.kind);
    const preview = first(req.body.action) === 'preview';
    let problems = [];
    const result = await editor.saveDraft(
      ctx.lessonId,
      (lesson, { newActivityId }) => {
        const id = ctx.replacing ? newActivityId(ctx.activityId) : ctx.activityId;
        const made = forms.activityFromValues(values, { id, kind: ctx.kind });
        problems = made.problems;
        const activities = lesson.activities.map((a) =>
          a.id === ctx.activityId ? made.activity : a,
        );
        return { ...lesson, activities };
      },
      { dryRun: preview, refuse: () => problems.length > 0 },
    );
    const activity = result.lesson.activities[ctx.position - 1];
    if (result.saved) {
      return res.redirect(
        303,
        `${views.lessonUrl(ctx.lessonId)}?saved=question#q-${activity.id.split('.').pop()}`,
      );
    }
    return html(
      res,
      views.questionPage({
        ...ctx,
        values,
        problems,
        errors: problems.length ? [] : result.errors,
        warnings: result.warnings,
        preview: activity,
      }),
      preview ? 200 : 422,
    );
  });

  // ---------- worlds, quest lists, badges and skill names (Phase 6.7d) ----------

  /** GET shows the page, POST saves a draft; `keyOf(req)` names the document. */
  function documentRoutes(route, keyOf) {
    router.get(route, async (req, res) => {
      const key = keyOf(req);
      if (!editor.knownDocument(key)) return notFound(res, 'That page does not exist.');
      const view = await editor.documentView(key);
      const checks = view.draft ? await editor.checkDocumentWith(key, view.data) : {};
      const flash = {
        saved: 'Saved as a draft.',
        discarded: 'Draft discarded.',
      }[String(first(req.query.saved) ?? '')];
      const values = docs.valuesFromDocument(key, view.data);
      return html(res, views.documentPage(view, { token, values, flash, ...checks }));
    });

    router.post(route, async (req, res) => {
      const key = keyOf(req);
      if (!editor.knownDocument(key)) return notFound(res, 'That page does not exist.');
      let problems = [];
      const result = await editor.saveDocumentDraft(
        key,
        (data) => {
          const made = docs.documentFromBody(key, data, req.body);
          problems = made.problems;
          return made.data;
        },
        { refuse: () => problems.length > 0 },
      );
      if (result.saved) return res.redirect(303, `${views.documentUrl(key)}?saved=saved`);
      const view = await editor.documentView(key);
      return html(
        res,
        views.documentPage(view, {
          token,
          values: docs.valuesFromBody(req.body),
          problems,
          errors: problems.length ? [] : result.errors,
          warnings: result.warnings,
        }),
        422,
      );
    });
  }

  documentRoutes('/world/:worldId', (req) => `world:${req.params.worldId}`);
  documentRoutes('/quests/:worldId', (req) => `quests:${req.params.worldId}`);
  documentRoutes('/badges', () => 'achievements');
  documentRoutes('/skills', () => 'skills');

  router.post('/discard-page', async (req, res) => {
    const key = String(first(req.body.key) ?? '');
    if (!editor.knownDocument(key)) return notFound(res, 'That page does not exist.');
    await editor.discardDocumentDraft(key);
    if (first(req.body.back) === 'review') return res.redirect(303, '/dashboard/questions/review');
    return res.redirect(303, `${views.documentUrl(key)}?saved=discarded`);
  });

  router.get('/review', async (req, res) => {
    html(res, views.reviewPage(await editor.review(), { token }));
  });

  router.post('/publish', async (req, res) => {
    const note = String(first(req.body.note) ?? '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 200);
    const result = await editor.publishDrafts(note);
    if (result.errors) {
      return html(res, views.reviewPage(await editor.review(), { token }), 422);
    }
    return res.redirect(303, `/dashboard/questions/history?published=${result.version}`);
  });

  router.get('/history', async (req, res) => {
    const history = await editor.history();
    const n = Number(first(req.query.confirm));
    const confirm =
      Number.isInteger(n) && n !== history.release && history.releases.some((r) => r.version === n)
        ? n
        : null;
    // After a publish or roll back (redirected here, so a refresh doesn't send it again).
    const done = history.releases.find(
      (r) => r.version === Number(first(req.query.published) ?? first(req.query.rolledback)),
    );
    let flash;
    if (done && req.query.published) {
      flash = `Release ${done.version} published (${done.lessons.join(', ')}). Phones get it the next time the game opens.`;
    } else if (done && req.query.rolledback) {
      flash = `Release ${done.version} published: ${done.note}. Phones get it the next time the game opens.`;
    }
    html(res, views.historyPage(history, { token, confirm, flash }));
  });

  router.post('/rollback', async (req, res) => {
    const target = Number(first(req.body.release));
    let result;
    try {
      result = await editor.rollback(target);
    } catch (err) {
      return html(res, views.errorPage('Not rolled back', err.message), 422);
    }
    if (!result.version) {
      const flash = `Nothing to roll back: everything already matches release ${target}.`;
      return html(res, views.historyPage(await editor.history(), { token, flash }));
    }
    return res.redirect(303, `/dashboard/questions/history?rolledback=${result.version}`);
  });

  return router;
}

module.exports = { createEditorRouter, formToken };
