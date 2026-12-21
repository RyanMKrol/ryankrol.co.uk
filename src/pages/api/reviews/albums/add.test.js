import handler from './add';
import { docClient } from '../../../../lib/dynamo';
import { clearApiCache } from '../../../../lib/apiCache';

jest.mock('../../../../lib/dynamo', () => ({
  docClient: { send: jest.fn() }
}));

jest.mock('../../../../lib/apiCache', () => ({
  clearApiCache: jest.fn()
}));

function mockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

const password = 'test-password';

beforeEach(() => {
  jest.clearAllMocks();
  process.env.RYANKROL_SITE_KEY = password;
  docClient.send.mockResolvedValue({});
});

describe('albums add API', () => {
  const body = {
    title: 'OK Computer',
    artist: 'Radiohead',
    rating: 5,
    highlights: 'Paranoid Android',
    password
  };

  const savedItem = () => docClient.send.mock.calls[0][0].input.Item;

  it('saves hand-typed details with a blank cover when no URL is given', async () => {
    const res = mockRes();

    await handler({ method: 'POST', body }, res);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(savedItem()).toMatchObject({ title: 'OK Computer', artist: 'Radiohead', thumbnail: '' });
    expect(savedItem()).not.toHaveProperty('lastfm');
    expect(savedItem().id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
    );
    expect(clearApiCache).toHaveBeenCalledWith('api-albums');
  });

  it('saves the cover image URL as the thumbnail', async () => {
    const res = mockRes();

    await handler({ method: 'POST', body: { ...body, thumbnail: ' https://example.com/cover.jpg ' } }, res);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(savedItem().thumbnail).toBe('https://example.com/cover.jpg');
  });

  it('rejects a request with no artist', async () => {
    const res = mockRes();

    await handler({ method: 'POST', body: { ...body, artist: '' } }, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(docClient.send).not.toHaveBeenCalled();
  });
});
