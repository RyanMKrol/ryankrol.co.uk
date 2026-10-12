import { render, screen, fireEvent } from '@testing-library/react';
import AddPerfumeReview from '../../../../pages/reviews/perfumes/add';

jest.mock('next/router', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('../../../../components/Header', () => function Header() { return null; });

describe('AddPerfumeReview', () => {
  it('renders the MarkdownEditor toolbar for the description field', () => {
    render(<AddPerfumeReview />);
    expect(screen.getByLabelText('Bold')).toBeInTheDocument();
    expect(screen.getByLabelText('Italic')).toBeInTheDocument();
    expect(screen.getByLabelText('Bullet list')).toBeInTheDocument();
    expect(screen.getByLabelText('Link')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Share your thoughts about this perfume...')).toBeInTheDocument();
  });

  it('shows Day and Night on their own row, separate from the seasons', () => {
    render(<AddPerfumeReview />);
    expect(screen.getByText('Seasons')).toBeInTheDocument();
    expect(screen.getByText('Day or night (pick at least one)')).toBeInTheDocument();
    expect(screen.getByLabelText('Day')).toBeInTheDocument();
    expect(screen.getByLabelText('Night')).toBeInTheDocument();
  });

  it('blocks submit until day or night is picked', () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => [] });
    const { container } = render(<AddPerfumeReview />);
    fetch.mockClear();

    fireEvent.click(screen.getByLabelText('Winter'));
    fireEvent.submit(container.querySelector('form'));

    expect(fetch).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Pick day, night, or both.');

    fireEvent.click(screen.getByLabelText('Night'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
