import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EditTVReview from '../../../pages/reviews/tv/edit/[id]';
import EditMovieReview from '../../../pages/reviews/movies/edit/[id]';

let mockId;
const mockReplace = jest.fn();
jest.mock('next/router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: mockReplace, query: { id: mockId } }),
}));

const s2 = { id: 's2', tmdbId: 7, title: 'The Gentlemen', rating: 3, review_text: 'Drags on', date: '23-12-2026', watchedUpTo: 2 };
const s1 = { id: 's1', tmdbId: 7, title: 'The Gentlemen', rating: 4, review_text: 'Pretty great', date: '25-04-2024' };
const other = { id: 'o', tmdbId: 8, title: 'Shogun', rating: 4, review_text: 'Crafty lords', date: '19-05-2024' };

beforeEach(() => {
  mockReplace.mockReset();
  global.fetch = jest.fn(async () => ({ ok: true, json: async () => [s1, other, s2] }));
});

const review = () => screen.getByPlaceholderText(/Share your thoughts/);

it('switches to the picked review and keeps the typed password', async () => {
  const user = userEvent.setup();
  mockId = 's2';
  const { rerender } = render(<EditTVReview />);
  await waitFor(() => expect(review()).toHaveValue('Drags on'));
  await user.type(screen.getByLabelText('Password'), 'pw');

  await user.click(screen.getByRole('button', { name: '25 April 2024' }));
  expect(mockReplace).toHaveBeenCalledWith('/reviews/tv/edit/s1');

  mockId = 's1';
  rerender(<EditTVReview />);
  await waitFor(() => expect(review()).toHaveValue('Pretty great'));
  expect(screen.getByLabelText('Password')).toHaveValue('pw');
});

it('asks before throwing away unsaved text', async () => {
  const user = userEvent.setup();
  window.confirm = jest.fn(() => false);
  mockId = 's2';
  render(<EditTVReview />);
  await waitFor(() => expect(review()).toHaveValue('Drags on'));
  await user.type(review(), '!');
  await user.click(screen.getByRole('button', { name: '25 April 2024' }));
  expect(window.confirm).toHaveBeenCalled();
  expect(mockReplace).not.toHaveBeenCalled();
});

it('fixes a saved season but lets a blank one be filled in', async () => {
  mockId = 's2';
  const { unmount } = render(<EditTVReview />);
  await waitFor(() => expect(screen.getByLabelText(/Watched up to season/)).toHaveValue(2));
  expect(screen.getByLabelText(/Watched up to season/)).toBeDisabled();
  unmount();

  mockId = 's1';
  render(<EditTVReview />);
  await waitFor(() => expect(review()).toHaveValue('Pretty great'));
  expect(screen.getByLabelText(/Watched up to season/)).toBeEnabled();
});

it('gives LastPass a hidden username field, so it leaves the season box alone', async () => {
  mockId = 's2';
  render(<EditTVReview />);
  await waitFor(() => expect(review()).toHaveValue('Drags on'));
  const decoy = screen.getByLabelText('Password').previousElementSibling;
  expect(decoy).toHaveAttribute('autocomplete', 'username');
  expect(decoy).not.toBeVisible();
});

it('shows no picker for a title with one review', async () => {
  mockId = 'o';
  render(<EditTVReview />);
  await waitFor(() => expect(review()).toHaveValue('Crafty lords'));
  expect(screen.queryByText('Which review are you editing?')).toBeNull();
});

it('works the same way for films, by date', async () => {
  mockId = 'm2';
  global.fetch = jest.fn(async () => ({ ok: true, json: async () => [{ ...s2, id: 'm2', watchedUpTo: undefined }, { ...s1, id: 'm1' }] }));
  render(<EditMovieReview />);
  await userEvent.click(await screen.findByRole('button', { name: '25 April 2024' }));
  expect(mockReplace).toHaveBeenCalledWith('/reviews/movies/edit/m1');
});
