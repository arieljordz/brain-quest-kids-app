'use strict';
const { getDashboard } = require('../services/dashboardService');
const { getGroupNumbers } = require('../services/statsService');
const { renderDashboard } = require('../views/dashboard');

module.exports = {
  async dashboard(req, res) {
    const html = renderDashboard(await getDashboard());
    res.set({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }).type('html').send(html);
  },

  async groupNumbers(req, res) {
    res.set('Cache-Control', 'public, max-age=600').json(await getGroupNumbers());
  },
};
