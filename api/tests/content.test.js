'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadPacks } = require('../src/config/content');

/** Writes a one-world pack with a second path (Phase 6.3a) to a temp folder. */
function writePack(dir) {
  const pack = path.join(dir, 'w');
  fs.mkdirSync(path.join(pack, 'lessons'), { recursive: true });
  const lesson = (id) => ({
    id,
    title: `Lesson ${id}`,
    activities: [{ id: `${id}.a01`, prompt: { text: 'Q?' } }],
  });
  const world = {
    id: 'w',
    name: 'W',
    version: '0.1.0',
    lessons: [{ id: 'w.l01', x: 0.5, y: 0.5 }],
    paths: [
      {
        id: 'grades-3-4',
        name: 'Grades 3–4',
        grades: [3, 4],
        lessons: [{ id: 'w.l11', x: 0.5, y: 0.5 }],
      },
    ],
  };
  fs.writeFileSync(path.join(pack, 'world.json'), JSON.stringify(world));
  for (const id of ['w.l01', 'w.l11']) {
    fs.writeFileSync(path.join(pack, 'lessons', `${id}.json`), JSON.stringify(lesson(id)));
  }
}

describe('loadPacks', () => {
  it('loads the lessons of every path in a world', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bq-packs-'));
    try {
      writePack(dir);
      const { worlds, lessons, prompts } = loadPacks(dir);
      expect(worlds.get('w').lessonIds).toEqual(['w.l01', 'w.l11']);
      expect(lessons.get('w.l11')).toMatchObject({ worldId: 'w', activityIds: ['w.l11.a01'] });
      expect(prompts.get('w.l11.a01')).toBe('Q?');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
