import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { ApiError, ErrorNotice, FieldError, usePreferences } from './lib';

it('explains a trade state conflict instead of the generic message', () => {
  usePreferences.setState({ locale: 'en' });
  render(<ErrorNotice error={new ApiError('STATE_CONFLICT')} context="trade" />);
  expect(screen.getByRole('alert')).toHaveTextContent('This trade has already changed state');
});

it('keeps the generic conflict message outside a trade action', () => {
  usePreferences.setState({ locale: 'en' });
  render(<ErrorNotice error={new ApiError('STATE_CONFLICT')} />);
  expect(screen.getByRole('alert')).toHaveTextContent('The state changed.');
});

it('shows a field error under its own input', () => {
  usePreferences.setState({ locale: 'en' });
  const error = new ApiError('VALIDATION_ERROR', { reason: 'TOO_LONG', comment: 'REQUIRED' });
  render(<FieldError field="reason" error={error} />);
  expect(screen.getAllByText(/Reason: This value is too long\./)).toHaveLength(1);
  expect(screen.queryByText(/Review:/)).not.toBeInTheDocument();
});

it('lists only the fields the current form owns', () => {
  usePreferences.setState({ locale: 'en' });
  const error = new ApiError('VALIDATION_ERROR', { reason: 'TOO_LONG', comment: 'REQUIRED' });
  render(<ErrorNotice error={error} fields={['reason']} />);
  expect(screen.getByRole('alert')).toHaveTextContent('Reason: This value is too long.');
  expect(screen.queryByText(/Review:/)).not.toBeInTheDocument();
});
