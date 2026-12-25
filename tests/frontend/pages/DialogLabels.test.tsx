import { screen, waitFor, within } from '@testing-library/react';
import type { Exam } from 'portal-shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ExamsPage from '../../../frontend/src/pages/ExamsPage';
import StudentsPage from '../../../frontend/src/pages/StudentsPage';
import * as f from '../fixtures';
import { mockedApi, renderWithRouter, stubDialog } from '../helpers';

vi.mock('../../../frontend/src/api');

beforeEach(() => {
  vi.clearAllMocks();
  stubDialog();
});

afterEach(() => {
  vi.restoreAllMocks();
});

async function renderStudents() {
  mockedApi.getStudents.mockResolvedValue([f.makeStudent()]);
  const view = renderWithRouter(<StudentsPage />);
  const row = await screen.findByRole('row', { name: /Test Student 1/ });
  return { ...view, row };
}

describe('dialog names and focus', () => {
  it('names the Add student dialog and focuses the roll number', async () => {
    const { user } = await renderStudents();

    await user.click(screen.getByRole('button', { name: 'Add student' }));

    const dialog = screen.getByRole('dialog', { name: 'Add student' });
    expect(within(dialog).getByPlaceholderText('Roll number')).toHaveFocus();
  });

  it('names the Edit student dialog and focuses the roll number', async () => {
    const { user, row } = await renderStudents();

    await user.click(within(row).getByRole('button', { name: 'Edit' }));

    const dialog = screen.getByRole('dialog', { name: 'Edit student' });
    expect(within(dialog).getByPlaceholderText('Roll number')).toHaveFocus();
  });

  it('names the Delete student dialog and focuses Cancel', async () => {
    const { user, row } = await renderStudents();

    await user.click(within(row).getByRole('button', { name: 'Delete' }));

    const dialog = screen.getByRole('dialog', { name: 'Delete student' });
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus();
  });

  it('names the Bulk import dialog and focuses the text box', async () => {
    const { user } = await renderStudents();

    await user.click(screen.getByRole('button', { name: 'Bulk import' }));

    const dialog = screen.getByRole('dialog', { name: 'Bulk import' });
    expect(within(dialog).getByRole('textbox')).toHaveFocus();
  });

  it('names the regrade dialog and focuses Cancel', async () => {
    const exam = {
      id: 1,
      title: 'Test Exam',
      questions: [{ type: 'single', question: 'Test question?', options: ['Yes', 'No'], answer: 0, marks: 1 }],
      starts_at: '2030-01-15T09:00:00.000Z',
      ends_at: '2030-01-15T10:00:00.000Z',
      story: null,
    } as unknown as Exam;
    mockedApi.getExams.mockResolvedValue([f.makeExamListItem({ submission_count: 2 })]);
    mockedApi.getExam.mockResolvedValue(exam);
    const { user } = renderWithRouter(<ExamsPage />);

    await user.click(await screen.findByRole('button', { name: 'Edit' }));
    const marks = screen.getByLabelText('Question 1 marks');
    await waitFor(() => expect(marks).toBeEnabled());
    await user.clear(marks);
    await user.type(marks, '2');
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));

    const dialog = screen.getByRole('dialog', { name: 'Confirm regrading' });
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus();
  });
});