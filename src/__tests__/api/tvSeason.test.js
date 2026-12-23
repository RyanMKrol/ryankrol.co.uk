import add from '../../pages/api/reviews/tv/add';
import update from '../../pages/api/reviews/tv/update';
import { docClient } from '../../lib/dynamo';

jest.mock('../../lib/dynamo', () => ({ docClient: { send: jest.fn() } }));
jest.mock('@aws-sdk/lib-dynamodb', () => ({
  GetCommand: class { constructor(input) { this.get = input; } },
  PutCommand: class { constructor(input) { this.put = input; } },
}));

const stored = { id: 'r1', title: 'Shogun', rating: 4, review_text: 'Good', date: '19-05-2024', tmdbId: 9 };

async function call(handler, body) {
  const res = { status: jest.fn(() => res), json: jest.fn(() => res) };
  await handler({ method: 'POST', body: { password: 'pw', title: 'Shogun', rating: 4, gist: 'Good', tmdbId: 9, ...body } }, res);
  const put = docClient.send.mock.calls.map(([command]) => command.put).find(Boolean);
  return { status: res.status.mock.calls[0][0], item: put?.Item };
}

function mockStored(item) {
  docClient.send.mockImplementation(async (command) => (command.get ? { Item: item } : {}));
}

beforeEach(() => {
  process.env.RYANKROL_SITE_KEY = 'pw';
  docClient.send.mockReset();
  mockStored(stored);
});

describe('adding a TV review', () => {
  it('stores the season as a number', async () => {
    expect((await call(add, { watchedUpTo: '2' })).item.watchedUpTo).toBe(2);
  });

  it('leaves the field off when blank', async () => {
    const { status, item } = await call(add, { watchedUpTo: '' });
    expect(status).toBe(201);
    expect(item).not.toHaveProperty('watchedUpTo');
  });

  it('rejects a bad season without writing', async () => {
    expect(await call(add, { watchedUpTo: 0 })).toEqual({ status: 400, item: undefined });
  });
});

describe('updating a TV review', () => {
  const edit = (body) => call(update, { originalId: 'r1', ...body });

  it('does not count adding a season as an edit to the review', async () => {
    const { item } = await edit({ watchedUpTo: '1' });
    expect(item).toMatchObject({ watchedUpTo: 1, date: '19-05-2024' });
    expect(item).not.toHaveProperty('editedDate');
  });

  it('still records an edit when the text changes too', async () => {
    expect((await edit({ watchedUpTo: '1', gist: 'Better' })).item.editedDate).toBeTruthy();
  });

  it('still records an edit when no season is involved', async () => {
    expect((await edit({ gist: 'Better' })).item.editedDate).toBeTruthy();
  });

  it('keeps the stored season when the caller does not send one', async () => {
    mockStored({ ...stored, watchedUpTo: 3 });
    expect((await edit({ skipEditedDate: true })).item.watchedUpTo).toBe(3);
  });

  it('removes the season when it is cleared', async () => {
    mockStored({ ...stored, watchedUpTo: 3 });
    expect((await edit({ watchedUpTo: '' })).item).not.toHaveProperty('watchedUpTo');
  });
});
