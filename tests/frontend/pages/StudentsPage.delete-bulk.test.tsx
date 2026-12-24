import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { SECTIONS } from 'portal-shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import StudentsPage from '../../../frontend/src/pages/StudentsPage';
import * as f from '../fixtures';
import { mockedApi, renderWithRouter, stubDialog } from '../helpers';

vi.mock('../../../frontend/src/api');

const student = f.makeStudent({
  id: 7,
  roll_number: '1001',
  name: 'Test Student 1',
  email: 'student1@example.com',
  section: SECTIONS[0],
});

const otherStudent = f.makeStudent({
  id: 8,
  roll_number: '1002',
  name: 'Test Student 2',
  section: SECTIONS[0],
});

let spies: ReturnType<typeof stubDialog>;

// Each dialog is found by its h2 title so the three dialogs stay separate.
const deleteDialog = () =>
  screen.getByText('Delete student', { selector: 'h2' }).closest('dialog')!;
const bulkDialog = () =>
  screen.getByText('Bulk import', { selector: 'h2' }).closest('dialog')!;

const bulkText = () => within(bulkDialog()).getByPlaceholderText(/21,A1/);

const rowFor = (name: string) => screen.getByText(name).closest('tr')!;

async function renderPage(students = [student, otherStudent]) {
  mockedApi.getStudents.mockResolvedValue(students);
  const view = renderWithRouter(<StudentsPage />);
  await screen.findByRole('heading', { name: `Roster (${SECTIONS[0]})` });
  await waitFor(() => expect(mockedApi.getStudents).toHaveBeenCalled());
  return view;
}

describe('StudentsPage delete and bulk import', () => {
  beforeEach(() => {
    spies = stubDialog();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it('opens the delete confirmation with the roll and name of the clicked row', async () => {
    const { user } = await renderPage();
    await screen.findByText('Test Student 2');

    await user.click(within(rowFor('Test Student 2')).getByRole('button', { name: 'Delete' }));

    expect(spies.showModal).toHaveBeenCalled();
    expect(deleteDialog().open).toBe(true);
    expect(
      within(deleteDialog()).getByText(
        'Delete 1002 Test Student 2? Their attendance and exam submissions are deleted too. This cannot be undone.',
      ),
    ).toBeInTheDocument();
  });

  it('confirming delete calls deleteStudent with the id, closes the dialog and reloads the roster', async () => {
    mockedApi.deleteStudent.mockResolvedValue({ deleted: true });
    const { user } = await renderPage();
    const loadsBefore = mockedApi.getStudents.mock.calls.length;
    await screen.findByText('Test Student 1');

    await user.click(within(rowFor('Test Student 1')).getByRole('button', { name: 'Delete' }));
    await user.click(within(deleteDialog()).getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(mockedApi.deleteStudent).toHaveBeenCalledWith(7));
    expect(mockedApi.deleteStudent).toHaveBeenCalledOnce();
    expect(spies.close).toHaveBeenCalledOnce();
    expect(deleteDialog().open).toBe(false);
    await waitFor(() => expect(mockedApi.getStudents).toHaveBeenCalledTimes(loadsBefore + 1));
  });

  it('closes on Cancel without calling any API method', async () => {
    const { user } = await renderPage();
    const loadsBefore = mockedApi.getStudents.mock.calls.length;
    await screen.findByText('Test Student 1');

    await user.click(within(rowFor('Test Student 1')).getByRole('button', { name: 'Delete' }));
    await user.click(within(deleteDialog()).getByRole('button', { name: 'Cancel' }));

    expect(spies.close).toHaveBeenCalledOnce();
    expect(deleteDialog().open).toBe(false);
    expect(mockedApi.deleteStudent).not.toHaveBeenCalled();
    expect(mockedApi.getStudents).toHaveBeenCalledTimes(loadsBefore);
  });

  it('shows a rejected delete inside the dialog, keeps it open, and clears the error on reopen', async () => {
    mockedApi.deleteStudent.mockRejectedValue(new Error('Failed to delete student'));
    const { user } = await renderPage();
    await screen.findByText('Test Student 1');

    await user.click(within(rowFor('Test Student 1')).getByRole('button', { name: 'Delete' }));
    await user.click(within(deleteDialog()).getByRole('button', { name: 'Delete' }));

    const error = await within(deleteDialog()).findByText('Failed to delete student');
    expect(error).toBeInTheDocument();
    expect(error).toHaveClass('error');
    expect(deleteDialog().open).toBe(true);
    expect(spies.close).not.toHaveBeenCalled();

    await user.click(within(deleteDialog()).getByRole('button', { name: 'Cancel' }));
    await user.click(within(rowFor('Test Student 1')).getByRole('button', { name: 'Delete' }));

    expect(screen.queryByText('Failed to delete student')).not.toBeInTheDocument();
  });
});
