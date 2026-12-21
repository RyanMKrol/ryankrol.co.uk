import { render, screen } from '@testing-library/react';
import CoverImageField from './CoverImageField';

test('is optional and shows no preview while blank', () => {
  render(<CoverImageField value="" onChange={() => {}} alt="OK Computer" />);
  expect(screen.getByLabelText(/cover image url/i)).not.toBeRequired();
  expect(screen.queryByRole('img')).toBeNull();
});

test('previews the current cover', () => {
  render(<CoverImageField value="https://example.com/cover.jpg" onChange={() => {}} alt="OK Computer" />);
  expect(screen.getByLabelText(/cover image url/i)).toHaveValue('https://example.com/cover.jpg');
  expect(screen.getByRole('img', { name: 'OK Computer' })).toHaveAttribute('src', 'https://example.com/cover.jpg');
});
