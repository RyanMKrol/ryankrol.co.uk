import { act, fireEvent, render, screen } from '@testing-library/react';
import StretchTimer from './StretchTimer';

beforeEach(() => localStorage.clear());

test('shows the saved length and changes it with the plus and minus buttons', () => {
  localStorage.setItem('stretch-timer', '{"secs":60}');
  render(<StretchTimer />);
  expect(screen.getByRole('timer')).toHaveTextContent('1:00');
  fireEvent.click(screen.getByLabelText('5 seconds more'));
  expect(screen.getByRole('timer')).toHaveTextContent('1:05');
  expect(screen.getByText('Repeats every 1 minute 5 seconds')).toBeInTheDocument();
  fireEvent.click(screen.getByLabelText('5 seconds less'));
  expect(screen.getByRole('timer')).toHaveTextContent('1:00');
});

test('starts and stops from the button and the space bar', async () => {
  render(<StretchTimer />);
  await act(async () => { fireEvent.click(screen.getByText('Start')); });
  expect(screen.getByText('Round 1')).toBeInTheDocument();
  await act(async () => { fireEvent.keyDown(document.body, { code: 'Space' }); });
  expect(screen.getByText('Start')).toBeInTheDocument();
});

test('selecting a sound marks it and remembers it', () => {
  render(<StretchTimer />);
  fireEvent.click(screen.getByLabelText('Triple tap'));
  expect(screen.getByLabelText('Triple tap')).toBeChecked();
  expect(JSON.parse(localStorage.getItem('stretch-timer')).sound).toBe('tap');
});

test('holding plus keeps stepping without an extra step on release', () => {
  jest.useFakeTimers();
  render(<StretchTimer />);
  const plus = screen.getByLabelText('5 seconds more');
  fireEvent.pointerDown(plus);
  act(() => { jest.advanceTimersByTime(450 + 130 * 3 + 10); });
  fireEvent.pointerUp(window);
  fireEvent.click(plus, { detail: 1 });
  act(() => { jest.advanceTimersByTime(1000); });
  expect(screen.getByRole('timer')).toHaveTextContent('45');
  jest.useRealTimers();
});
