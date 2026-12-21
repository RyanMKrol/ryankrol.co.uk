import handler from './update';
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

describe('albums update API', () => {
  const body = {
    originalId: 'abc',
    title: 'OK Computer',
    artist: 'Radiohead',
    rating: 5,
    highlights: 'Paranoid Android',
    password
  };

  const sentUpdate = () => docClient.send.mock.calls[0][0].input;

  it('leaves the stored cover and lastfm data alone when no thumbnail is sent', async () => {
    const res = mockRes();

    await handler({ method: 'POST', body }, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(sentUpdate().Key).toEqual({ id: 'abc' });
    expect(sentUpdate().UpdateExpression).not.toMatch(/thumbnail|lastfm/);
    expect(clearApiCache).toHaveBeenCalledWith('api-albums');
  });

  it.each([
    ['https://example.com/new.jpg', 'https://example.com/new.jpg'],
    ['', ''],
  ])('sets the cover to %p without touching lastfm', async (thumbnail, expected) => {
    const res = mockRes();

    await handler({ method: 'POST', body: { ...body, thumbnail } }, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(sentUpdate().UpdateExpression).toMatch(/thumbnail = :thumbnail/);
    expect(sentUpdate().UpdateExpression).not.toMatch(/lastfm/);
    expect(sentUpdate().ExpressionAttributeValues[':thumbnail']).toBe(expected);
  });
});
