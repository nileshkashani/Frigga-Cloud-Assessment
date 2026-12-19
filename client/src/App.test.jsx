import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import App from './App.jsx';
import api from './services/api';

vi.mock('./services/api', () => ({
  default: { get: vi.fn().mockRejectedValue(new Error('offline')), post: vi.fn() },
  messageFor: () => 'API unavailable',
}));

afterEach(() => {
  cleanup();
  window.history.replaceState({}, '', '/');
  api.get.mockReset().mockRejectedValue(new Error('offline'));
});

describe('CloudCost sign in', () => {
  it('shows required and invalid email feedback before submitting', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: 'Welcome back' });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Email is required')).toBeTruthy();
    expect(await screen.findByText('Password is required')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'not-an-email' } });
    expect(await screen.findByText('Enter a valid email address')).toBeTruthy();
  });

  it('requires a ten character password at registration', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: 'Welcome back' });
    fireEvent.click(screen.getByRole('button', { name: 'New to CloudCost? Create an account' }));
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Taylor' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'taylor@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'short' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Use at least 10 characters')).toBeTruthy();
  });

  it('shows an empty expense table and validates a new expense form', async () => {
    window.history.replaceState({}, '', '/expenses');
    api.get.mockImplementation(async (url) =>
      url === '/auth/me'
        ? {
            data: {
              user: {
                id: 'user-1',
                name: 'Taylor',
                email: 'taylor@example.com',
                defaultCurrency: 'USD',
              },
            },
          }
        : { data: { items: [], total: 0, page: 1, pages: 0 } },
    );
    render(<App />);
    expect(await screen.findByText('No expense records match these filters.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add expense' }));
    const submit = screen.getAllByRole('button', { name: 'Add expense' }).at(-1);
    fireEvent.click(submit);
    expect(await screen.findByText('Service is required')).toBeTruthy();
    expect(await screen.findByText('Amount is required')).toBeTruthy();
  });
});
