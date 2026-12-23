import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AddTvReview from '../../../../pages/reviews/tv/add';

jest.mock('next/router', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('../../../../components/Header', () => function Header() { return null; });

describe('AddTvReview', () => {
  it('renders the MarkdownEditor toolbar for the review field', () => {
    render(<AddTvReview />);
    expect(screen.getByLabelText('Bold')).toBeInTheDocument();
    expect(screen.getByLabelText('Italic')).toBeInTheDocument();
    expect(screen.getByLabelText('Bullet list')).toBeInTheDocument();
    expect(screen.getByLabelText('Link')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Share your thoughts about this TV show...')).toBeInTheDocument();
  });

  describe('when the show has been reviewed before', () => {
    const saved = { id: 'g1', tmdbId: 7, title: 'The Gentlemen', rating: 4, date: '25-04-2024', watchedUpTo: 1 };
    let posted;

    beforeEach(() => {
      posted = null;
      global.fetch = jest.fn(async (url, options) => {
        if (options?.method === 'POST') posted = JSON.parse(options.body);
        const body = url.startsWith('/api/tmdb/search') ? [{ tmdbId: 7, mediaType: 'tv', title: 'The Gentlemen' }] : [saved];
        return { ok: true, json: async () => body };
      });
    });

    async function pickMatch(user, title) {
      render(<AddTvReview />);
      await user.type(screen.getByLabelText('Title'), title);
      await user.click(screen.getByRole('button', { name: 'Search TMDB' }));
      await user.click(await screen.findByRole('button', { name: 'Select' }));
    }

    it('shows the earlier review and saves the suggested next season', async () => {
      const user = userEvent.setup();
      await pickMatch(user, 'The Gentlemen');

      expect(await screen.findByText('Up to season 1 · 4/5 · 25 April 2024')).toBeInTheDocument();
      expect(screen.getByLabelText(/Watched up to season/)).toHaveValue(2);

      await user.click(screen.getAllByRole('button', { name: '★' })[2]);
      await user.type(screen.getByPlaceholderText(/Share your thoughts/), 'Dragging');
      await user.type(screen.getByLabelText('Password'), 'pw');
      await user.click(screen.getByRole('button', { name: 'Add Review' }));
      await waitFor(() => expect(posted).toMatchObject({ title: 'The Gentlemen', watchedUpTo: 2, tmdbId: 7 }));
    });

    it('lets the suggested season be cleared', async () => {
      const user = userEvent.setup();
      await pickMatch(user, 'The Gentlemen');
      const field = screen.getByLabelText(/Watched up to season/);
      await waitFor(() => expect(field).toHaveValue(2));
      await user.clear(field);
      expect(field).toHaveValue(null);
    });

    it('offers the saved title when the typed one differs', async () => {
      const user = userEvent.setup();
      await pickMatch(user, 'Gentlemen');
      await user.click(await screen.findByRole('button', { name: 'Use that title' }));
      expect(screen.getByLabelText('Title')).toHaveValue('The Gentlemen');
      expect(screen.getByText("You've reviewed this before")).toBeInTheDocument();
    });
  });
});
