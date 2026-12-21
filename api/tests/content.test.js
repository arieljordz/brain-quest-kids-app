'use strict';
const { buildCatalog } = require('../src/config/content');

/** A one-world content set with a second path (Phase 6.3a), as contentSet.js reads it. */
function contentSet() {
  const lesson = (id) => ({
    id,
    title: `Lesson ${id}`,
    activities: [{ id: `${id}.a01`, prompt: { text: 'Q?' } }],
  });
  const world = (id) => ({
    id,
    name: id.toUpperCase(),
    version: '0.1.0',
    lessons: [{ id: `${id}.l01`, x: 0.5, y: 0.5 }],
    paths: [
      {
        id: 'grades-3-4',
        name: 'Grades 3–4',
        grades: [3, 4],
        lessons: [{ id: `${id}.l11`, x: 0.5, y: 0.5 }],
      },
    ],
  });
  return {
    manifest: { worlds: ['w', 'v'] },
    lessons: new Map(['w.l01', 'w.l11', 'v.l01'].map((id) => [id, lesson(id)])),
    documents: new Map([
      ['world:v', world('v')],
      ['world:w', world('w')],
      ['quests:w', [{ id: 'w.q1' }]],
      ['achievements', [{ id: 'ach.a', name: 'A', rule: {} }]],
      ['skills', [{ tag: 'math.x', name: 'Math X' }]],
    ]),
  };
}

describe('buildCatalog', () => {
  it('loads the lessons of every path in a world', () => {
    const { worlds, lessons, prompts } = buildCatalog(contentSet());
    expect(worlds.get('w').lessonIds).toEqual(['w.l01', 'w.l11']);
    expect(lessons.get('w.l11')).toMatchObject({ worldId: 'w', activityIds: ['w.l11.a01'] });
    expect(prompts.get('w.l11.a01')).toBe('Q?');
  });

  it('lists worlds in the manifest order and skips lessons it does not have', () => {
    const c = buildCatalog(contentSet());
    expect(c.worldOrder).toEqual(['w', 'v']);
    expect(c.worlds.get('v').lessonIds).toEqual(['v.l01', 'v.l11']);
    expect(c.lessons.has('v.l11')).toBe(false);
    expect(c.worlds.get('v').quests).toEqual([]);
  });

  it('knows the quests, badges and skill names', () => {
    const c = buildCatalog(contentSet());
    expect(c.questWorlds.get('w.q1')).toBe('w');
    expect(c.achievements).toEqual([{ id: 'ach.a', name: 'A' }]);
    expect(c.achievementIds.has('ach.a')).toBe(true);
    expect(c.skillNames.get('math.x')).toBe('Math X');
  });
});
