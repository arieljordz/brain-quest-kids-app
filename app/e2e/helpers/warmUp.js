/**
 * Asks Metro for the app's JavaScript once before the tests. The first bundle can take a minute;
 * without this, the first tests would spend their time limit waiting for it.
 */
export default async function warmUp(config) {
  const { baseURL } = config.projects[0].use;
  const html = await (await fetch(baseURL)).text();
  const scripts = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) =>
    m[1].replaceAll('&amp;', '&'),
  );
  for (const src of scripts) {
    const res = await fetch(new URL(src, baseURL));
    const body = await res.text();
    if (!res.ok) throw new Error(`The app doesn't bundle:\n${body.slice(0, 2000)}`);
  }
}
