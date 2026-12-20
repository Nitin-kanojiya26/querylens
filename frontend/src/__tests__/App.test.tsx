import { render, screen } from '@testing-library/react';
import App from '../App';

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('redirects unauthenticated users to the Sign In page', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /sign in to querylens/i })).toBeInTheDocument();
  });
});
