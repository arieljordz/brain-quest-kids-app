'use strict';
const progress = require('../services/progressService');

module.exports = {
  async addLessonResult(req, res) {
    const result = await progress.addLessonResult(req.params.installId, req.body);
    res.status(result.saved ? 201 : 200).json(result);
  },
};
