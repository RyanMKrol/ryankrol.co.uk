import { randomUUID } from 'crypto';
import { PutCommand } from '@aws-sdk/lib-dynamodb';
import { docClient } from '../../../../lib/dynamo';
import { DYNAMO_TABLES } from '../../../../lib/constants';
import { clearApiCache } from '../../../../lib/apiCache';
import { parseWatchedUpTo } from '../../../../lib/reviewGroups';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const { title, rating, gist, password, tmdbId, mediaType, posterPath, tmdbOverview, tmdbDate, watchedUpTo } = req.body;

  // Verify password
  if (password !== process.env.RYANKROL_SITE_KEY) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  // Validate required fields
  if (!title || rating === undefined || !gist || !tmdbId) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  // Validate rating is between 0-5
  if (rating < 0 || rating > 5) {
    return res.status(400).json({ message: 'Rating must be between 0 and 5' });
  }

  const season = parseWatchedUpTo(watchedUpTo);
  if (season.error) {
    return res.status(400).json({ message: season.error });
  }

  try {
    const now = new Date();
    const dateString = now.toLocaleDateString('en-GB').replace(/\//g, '-');

    const reviewData = {
      id: randomUUID(),
      title,
      rating,
      review_text: gist,
      date: dateString,
      ...(tmdbId !== undefined && { tmdbId }),
      ...(mediaType !== undefined && { mediaType }),
      ...(posterPath !== undefined && { posterPath }),
      ...(tmdbOverview !== undefined && { tmdbOverview }),
      ...(tmdbDate !== undefined && { tmdbDate }),
      ...(season.value && { watchedUpTo: season.value }),
    };

    const params = {
      TableName: DYNAMO_TABLES.TV_RATINGS_TABLE,
      Item: reviewData
    };

    await docClient.send(new PutCommand(params));

    // Clear the cache so new reviews show up immediately
    clearApiCache('api-tv');

    res.status(201).json({ message: 'Review added successfully', review: reviewData });
  } catch (error) {
    console.error('Error adding TV review:', error);
    res.status(500).json({ message: 'Error adding review' });
  }
}
