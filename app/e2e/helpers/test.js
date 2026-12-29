import { test as base, expect } from '@playwright/test';

/**
 * Playwright's `test`, with the outside world blocked. Every request that leaves the app's own
 * server fails, as if the phone were offline, so tests never add play results to the real
 * statistics and always play the built-in content.
 *
 * `api.requests` lists the requests that were tried; `api.acceptResults()` makes the uploads work.
 */
export const test = base.extend({
  api: [
    async ({ context, baseURL }, provide) => {
      const { host } = new URL(baseURL);
      let online = false;
      const requests = [];
      await context.route(
        (url) => /^https?:$/.test(url.protocol) && url.host !== host,
        (route) => {
          const request = route.request();
          requests.push({
            method: request.method(),
            url: request.url(),
            body: request.postData(),
          });
          return online && request.url().endsWith('/lesson-results')
            ? route.fulfill({ status: 201, json: {} })
            : route.abort();
        },
      );
      await provide({
        requests,
        acceptResults: () => {
          online = true;
        },
        results: () => requests.filter((r) => r.url.endsWith('/lesson-results')),
      });
    },
    { auto: true },
  ],
});

export { expect };
