import { screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Nav from '../../../frontend/src/components/Nav';
import { mockedApi, renderWithRouter, stubLocation } from '../helpers';

vi.mock('../../../frontend/src/api');

const links = [
  ['Dashboard', '/dashboard'],
  ['Sessions', '/sessions'],
  ['Students', '/students'],
  ['Exams', '/exams'],
  ['Semesters', '/semesters'],
  ['Assignments', '/assignments'],
];

afterEach(() => {
  delete document.documentElement.dataset.theme;
  localStorage.clear();
});

describe('Nav', () => {
  it('shows the brand and every link', () => {
    renderWithRouter(<Nav />);

    expect(screen.getByText('CSE 3100')).toBeInTheDocument();
    for (const [name, href] of links) {
      expect(screen.getByRole('link', { name })).toHaveAttribute('href', href);
    }
  });

  it.each([
    ['/students', 'Students'],
    ['/exams', 'Exams'],
  ])('marks only the link for %s as active', (route, activeName) => {
    renderWithRouter(<Nav />, { route });

    for (const [name] of links) {
      const link = screen.getByRole('link', { name });
      if (name === activeName) expect(link).toHaveClass('active');
      else expect(link).not.toHaveClass('active');
    }
  });

  it('switches from dark to light and back', async () => {
    document.documentElement.dataset.theme = 'dark';
    const { user } = renderWithRouter(<Nav />);

    await user.click(screen.getByRole('button', { name: 'Light mode' }));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.theme).toBe('light');

    await user.click(screen.getByRole('button', { name: 'Dark mode' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.theme).toBe('dark');
    expect(screen.getByRole('button', { name: 'Light mode' })).toBeInTheDocument();
  });

  it('switches from light to dark', async () => {
    document.documentElement.dataset.theme = 'light';
    const { user } = renderWithRouter(<Nav />);

    await user.click(screen.getByRole('button', { name: 'Dark mode' }));

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.theme).toBe('dark');
    expect(screen.getByRole('button', { name: 'Light mode' })).toBeInTheDocument();
  });

  it('logs out, then goes to /login only after the request finishes', async () => {
    let finishLogout!: () => void;
    mockedApi.logout.mockReturnValue(
      new Promise((resolve) => {
        finishLogout = () => resolve(undefined as never);
      }),
    );
    const location = stubLocation();
    const startHref = location.href;
    const { user } = renderWithRouter(<Nav />);

    await user.click(screen.getByRole('button', { name: 'Logout' }));
    expect(mockedApi.logout).toHaveBeenCalledTimes(1);
    expect(location.href).toBe(startHref);

    finishLogout();
    await waitFor(() => expect(location.href).toBe('/login'));
  });
});