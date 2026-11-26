import { expect, fn, waitFor } from '@storybook/test';

import { defaultFetchLabelSets, fetchJSON, postJSON } from '@/helpers/json.js';
import { formatDate, localDate, pad, shownName } from '@/helpers/pages.js';
import ProjectService from '@/services/project';
import useUserSearch from '@/store/userSearch';

// The helpers of the apps' admin and user pages (3.5.0): no component, the play functions call
// them. Their results are listed on the canvas.
export default {
  title: 'Library/Helpers'
};

// Replace window.fetch with one answering `response()` while `run` executes, and return the mock.
const withFetch = async (response, run) => {
  const originalFetch = window.fetch;
  const mock = fn(() => Promise.resolve(response()));
  window.fetch = mock;
  try {
    await run();
  } finally {
    window.fetch = originalFetch;
  }

  return mock;
};
const json = (body, init) => () => new Response(JSON.stringify(body), init);
const errorOf = async (promise) => {
  try {
    await promise;
  } catch (err) {
    return err.message;
  }

  return null;
};

const show = (lines) => () => ({
  setup: () => ({ lines }),
  template: '<ul class="helpers"><li v-for="line in lines" :key="line">{{ line }}</li></ul>'
});

export const FetchJSON = show([
  'fetchJSON(url, options): JSON headers merged with the caller\'s; throws body.error, body.msg or "<status> <statusText>"',
  'postJSON(url, data): POST, the data as JSON',
  'defaultFetchLabelSets(): /api/getLabelsets'
]).bind({});
// eslint-disable-next-line max-statements
FetchJSON.play = async () => {
  // ok: the body, with the JSON headers merged with the caller's
  let body;
  const mock = await withFetch(json({ success: true, value: 1 }), async () => {
    body = await fetchJSON('/a', { method: 'PUT', headers: { 'X-Test': '1' } });
  });
  await expect(body).toEqual({ success: true, value: 1 });
  await expect(mock.mock.calls[0]).toEqual(['/a', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Test': '1' } }]);
  // the caller's headers win
  const own = await withFetch(json({}), () => fetchJSON('/a', { headers: { 'Content-Type': 'text/plain' } }));
  await expect(own.mock.calls[0][1].headers).toEqual({ 'Content-Type': 'text/plain' });
  // success: false, with error, msg or neither
  await withFetch(json({ success: false, error: 'no access', msg: 'other' }), async () => {
    await expect(await errorOf(fetchJSON('/a'))).toBe('no access');
  });
  await withFetch(json({ success: false, msg: 'a message' }), async () => {
    await expect(await errorOf(fetchJSON('/a'))).toBe('a message');
  });
  await withFetch(json({ success: false }, { status: 200, statusText: 'OK' }), async () => {
    await expect(await errorOf(fetchJSON('/a'))).toBe('200 OK');
  });
  // a body that isn't JSON
  await withFetch(() => new Response('<html>', { status: 502, statusText: 'Bad Gateway' }), async () => {
    await expect(await errorOf(fetchJSON('/a'))).toBe('502 Bad Gateway');
  });
  await withFetch(() => new Response('<html>', { status: 200, statusText: 'OK' }), async () => {
    await expect(await errorOf(fetchJSON('/a'))).toBe('200 OK');
  });
  // a 500, with a JSON body and without
  await withFetch(json({ error: 'database down' }, { status: 500, statusText: 'Internal Server Error' }), async () => {
    await expect(await errorOf(fetchJSON('/a'))).toBe('database down');
  });
  await withFetch(json({}, { status: 500, statusText: 'Internal Server Error' }), async () => {
    await expect(await errorOf(fetchJSON('/a'))).toBe('500 Internal Server Error');
  });

  // postJSON
  const post = await withFetch(json({ success: true }), () => postJSON('/b', { a: [1, 2] }));
  await expect(post.mock.calls[0]).toEqual(['/b', { method: 'POST', body: '{"a":[1,2]}', headers: { 'Content-Type': 'application/json' } }]);

  // defaultFetchLabelSets
  let sets;
  const labels = await withFetch(json([{ name: 'A', source: 'a.json' }]), async () => { sets = await defaultFetchLabelSets(); });
  await expect(labels.mock.calls[0][0]).toBe('/api/getLabelsets');
  await expect(sets).toEqual([{ name: 'A', source: 'a.json' }]);
};

export const DatesAndNames = show([
  'formatDate(date, { time = false }): YYYY-MM-DD, or YYYY-MM-DD HH:MM as stored; \'\' when missing',
  'pad(n), localDate(iso, dateTime = false): local YYYY-MM-DD (HH:MM:SS); \'\' when missing or not a date',
  'shownName(row, { nameKey = \'name\', shortnameKey = \'shortname\' }): the name, or the shortname when blank'
]).bind({});
// eslint-disable-next-line max-statements
DatesAndNames.play = async () => {
  await expect(formatDate('2026-11-19T13:21:55.123Z')).toBe('2026-11-19');
  await expect(formatDate('2026-11-19T13:21:55.123Z', { time: true })).toBe('2026-11-19 13:21');
  await expect(formatDate('')).toBe('');
  await expect(formatDate(null, { time: true })).toBe('');
  await expect(formatDate()).toBe('');

  await expect([pad(3), pad(12), pad(0)]).toEqual(['03', '12', '00']);
  // a local date and time, whatever the time zone
  const iso = new Date(2026, 0, 2, 3, 4, 5).toISOString();
  await expect(localDate(iso)).toBe('2026-01-02');
  await expect(localDate(iso, true)).toBe('2026-01-02 03:04:05');
  await expect([localDate(''), localDate(), localDate(null, true), localDate('not a date'), localDate('not a date', true)])
    .toEqual(['', '', '', '', '']);

  // microdraw's keys (the defaults), and BrainBox's
  await expect(shownName({ name: 'My project', shortname: 'mine' })).toBe('My project');
  await expect(shownName({ name: ' Spaced ', shortname: 'mine' })).toBe(' Spaced ');
  await expect(shownName({ name: '  ', shortname: 'mine' })).toBe('mine');
  await expect(shownName({ shortname: 'mine' })).toBe('mine');
  const brainbox = { nameKey: 'projectName', shortnameKey: 'project' };
  await expect(shownName({ projectName: 'Atlas', project: 'atlas' }, brainbox)).toBe('Atlas');
  await expect(shownName({ projectName: '', project: 'atlas' }, brainbox)).toBe('atlas');
  await expect(shownName({ projectName: 12, project: 'atlas' }, brainbox)).toBe('atlas');
};

// D12 (3.7.2): defaultFetchLabelSets and ProjectService.fetch answer an error as fetchJSON does
// (they read a 404's or a 500's body as data before)
export const FetchErrors = show(['defaultFetchLabelSets() and ProjectService.fetch(id): throw on a 404, a 500 or a body that isn\'t JSON, as fetchJSON does']).bind({});
// eslint-disable-next-line max-statements
FetchErrors.play = async () => {
  const service = new ProjectService('http://host');
  const answers = [
    [json({ error: 'not found' }, { status: 404, statusText: 'Not Found' }), 'not found'],
    [json({}, { status: 404, statusText: 'Not Found' }), '404 Not Found'],
    [json({ error: 'database down' }, { status: 500, statusText: 'Internal Server Error' }), 'database down'],
    [() => new Response('<html>', { status: 500, statusText: 'Internal Server Error' }), '500 Internal Server Error'],
    [() => new Response('<html>', { status: 200, statusText: 'OK' }), '200 OK']
  ];
  for (const [answer, message] of answers) {
    // eslint-disable-next-line no-await-in-loop
    await withFetch(answer, async () => {
      await expect(await errorOf(defaultFetchLabelSets())).toBe(message);
      await expect(await errorOf(service.fetch('demo'))).toBe(message);
    });
  }
  // ok: the project, its files as {source, name}
  let project;
  const mock = await withFetch(json({ shortname: 'demo', files: { list: ['http://a/b.nii'] } }), async () => {
    project = await service.fetch('demo');
  });
  await expect(mock.mock.calls[0][0]).toBe('http://host/project/json/demo');
  await expect(project.files.list).toEqual([{ source: 'http://a/b.nii', name: 'b.nii' }]);
};

// D12 (3.7.2): the collaborators' user search sends `q` encoded
let searchUsers;
export const UserSearch = () => ({
  setup: () => {
    const { usersFound, fetchUsers } = useUserSearch();
    searchUsers = fetchUsers;

    return { usersFound };
  },
  template: '<ul class="helpers"><li v-for="u in usersFound" :key="u.nickname">{{ u.nickname }}</li></ul>'
});
UserSearch.play = async ({ canvasElement }) => {
  const mock = await withFetch(json([{ nickname: 'ab', name: 'A B' }]), () => searchUsers('a&b c'));
  // the preview's config: userSearchURL '/api/userNameQuery?q='
  await expect(mock.mock.calls[0][0]).toBe('/api/userNameQuery?q=a%26b%20c');
  await expect(new URL(mock.mock.calls[0][0], 'http://host').searchParams.get('q')).toBe('a&b c');
  await waitFor(() => expect(canvasElement.querySelector('.helpers').textContent).toBe('ab'));
  // an error answer: no user shown, the error thrown
  await withFetch(json({ error: 'q must be a string' }, { status: 400, statusText: 'Bad Request' }), async () => {
    await expect(await errorOf(searchUsers('x'))).toBe('q must be a string');
  });
};
