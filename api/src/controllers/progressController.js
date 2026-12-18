'use strict';
const progress = require('../services/progressService');

module.exports = {
  async get(req, res) {
    res.json(await progress.getProgress(req.parentId, req.params.id));
  },
  async addLessonResult(req, res) {
    res.json(await progress.addLessonResult(req.parentId, req.params.id, req.body));
  },
};
