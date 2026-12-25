import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';

vi.mock('../../../frontend/src/api');

import { mockedApi, renderWithRouter } from '../helpers';
import ExamPage from '../../../frontend/src/pages/ExamPage';
import { makeExamPublic } from '../fixtures';

const token = 'test-token';
const roll = '1001';

type WindowWithFlag = Window & { __storyXss?: unknown };

// XSS প্রমাণের জন্য global flag। কোনো script চললে এটা true হয়ে যাবে।
const xssFlag = () => (window as WindowWithFlag).__storyXss;

// Story সহ exam দিয়ে question screen পর্যন্ত যায়।
// stopAtStart: true দিলে Roll number লেখার আগেই থামে।
async function renderExam(story: string | null, { stopAtStart = false } = {}) {
  mockedApi.getExamPublic.mockResolvedValue(makeExamPublic({ story }));
  mockedApi.startExam.mockResolvedValue({ remaining_seconds: null });

  const view = renderWithRouter(<ExamPage />, {
    route: `/exam/${token}`,
    path: '/exam/:token',
  });

  await screen.findByRole('button', { name: 'Start' });
  if (stopAtStart) return view;

  await view.user.type(screen.getByPlaceholderText('Roll number'), roll);
  await view.user.click(screen.getByRole('button', { name: 'Start' }));
  await screen.findByRole('timer');

  return view;
}

beforeEach(() => {
  vi.resetAllMocks();
  delete (window as WindowWithFlag).__storyXss;
});

describe('ExamPage story panel', () => {
  // 1. Markdown rendering
  it('renders heading, bold text and list inside the Story region', async () => {
    await renderExam('# Case\n\nA **bold** claim.\n\n- one\n- two');

    const story = screen.getByRole('complementary', { name: 'Story' });
    expect(within(story).getByRole('heading', { name: 'Case' })).toBeInTheDocument();
    expect(within(story).getByText('bold').tagName).toBe('STRONG');
    expect(within(story).getAllByRole('listitem')).toHaveLength(2);
  });

  // 2. No story
  it('has no Story region when there is no story', async () => {
    await renderExam(null);

    expect(screen.queryByRole('complementary', { name: 'Story' })).toBeNull();
  });

  // 3. Start screen
  it('does not show the story on the start screen', async () => {
    await renderExam('# Case', { stopAtStart: true });

    expect(screen.queryByRole('complementary', { name: 'Story' })).toBeNull();
    expect(screen.queryByText('Case')).toBeNull();
  });

  // 4. Script and raw HTML
  it('creates no script or b element from raw HTML', async () => {
    await renderExam('<script>window.__storyXss = true</script> <b>raw</b>');

    const story = screen.getByRole('complementary', { name: 'Story' });
    expect(story.querySelector('script')).toBeNull();
    expect(story.querySelector('b')).toBeNull();
    expect(xssFlag()).toBeUndefined();
  });

  // 5. onerror
  it('creates no img element from raw HTML with onerror', async () => {
    await renderExam('<img src=x onerror="window.__storyXss = true">');

    const story = screen.getByRole('complementary', { name: 'Story' });
    expect(story.querySelector('img')).toBeNull();
    expect(xssFlag()).toBeUndefined();
  });

  // 6. javascript: link
  it('does not keep a javascript: value in any href', async () => {
    await renderExam('[click](javascript:window.__storyXss=true)');

    const story = screen.getByRole('complementary', { name: 'Story' });
    // Link আছে কিনা আগে নিশ্চিত হই, নাহলে খালি forEach ফাঁকা pass করবে।
    expect(story.querySelector('a')).not.toBeNull();
    story.querySelectorAll('a').forEach((a) => {
      expect(a.getAttribute('href') ?? '').not.toMatch(/^javascript:/i);
    });
    expect(xssFlag()).toBeUndefined();
  });

  // 7. Normal link
  it('keeps the href of a normal link', async () => {
    await renderExam('[docs](https://example.com)');

    const story = screen.getByRole('complementary', { name: 'Story' });
    expect(within(story).getByRole('link', { name: 'docs' })).toHaveAttribute(
      'href',
      'https://example.com',
    );
  });
});