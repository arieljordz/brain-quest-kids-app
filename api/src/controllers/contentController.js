'use strict';
const { getUpdate } = require('../services/contentService');

module.exports = {
  /** `{ release, lessons }`: the lessons changed after the phone's release (SRS §7.6). */
  async update(req, res) {
    const { since, format } = req.query;
    res.set('Cache-Control', 'no-cache').json(await getUpdate({ since, format }));
  },
};
