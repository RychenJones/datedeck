import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { pb } from '../../lib/pocketbase.js';
import SwipesProvider from '../SwipesProvider/SwipesProvider.jsx';
import AskAi from './AskAi.jsx';

vi.mock('../../lib/pocketbase.js', () => ({
  pb: { send: vi.fn(), files: { getURL: vi.fn(() => 'https://example.com/photo.jpg') } },
}));

const hike = {
  id: 'idea-1',
  collectionId: 'dates',
  title: 'Sunset hike',
  description: 'Walk the R Mountain trail.',
  place_name: 'R Mountain',
  address: '1 Trail Rd',
  location: 'Outside Rexburg',
  price: 0,
  duration: 90,
  category: 'Outdoors',
  photo: '',
};

// Answers like the server does: this account may use the AI, and questions get `answer`.
function serve(answer, { allowed = true } = {}) {
  pb.send.mockImplementation(async (path) => {
    if (path === '/api/datedeck/ask/access') return { allowed };
    return answer();
  });
}

function renderAskAi() {
  return render(
    <SwipesProvider>
      <AskAi />
    </SwipesProvider>,
  );
}

async function askAbout(user, question = 'cheap outdoor date') {
  await user.type(await screen.findByLabelText('Ask the AI for a date idea'), question);
  await user.click(screen.getByRole('button', { name: 'Ask' }));
}

describe('AskAi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  it('shows nothing for an account that is not allowed', async () => {
    serve(() => ({ results: [] }), { allowed: false });
    const { container } = renderAskAi();

    await waitFor(() => expect(pb.send).toHaveBeenCalledOnce());
    await act(async () => {});

    expect(container).toBeEmptyDOMElement();
  });

  it('shows nothing when the access check fails', async () => {
    pb.send.mockRejectedValue(new Error('Failed'));
    const { container } = renderAskAi();

    await waitFor(() => expect(pb.send).toHaveBeenCalledOnce());
    await act(async () => {});

    expect(container).toBeEmptyDOMElement();
  });

  it('shows matching ideas with their reasons', async () => {
    const user = userEvent.setup();
    serve(() => ({ results: [{ idea: hike, reason: 'Free and outside.' }] }));
    renderAskAi();

    await askAbout(user);

    const results = await screen.findByRole('list', { name: 'Ideas from the AI' });
    expect(within(results).getByRole('heading', { name: 'Sunset hike' })).toBeInTheDocument();
    expect(within(results).getByText('Free and outside.')).toBeInTheDocument();
    expect(pb.send).toHaveBeenCalledWith('/api/datedeck/ask', {
      method: 'POST',
      body: { question: 'cheap outdoor date' },
      requestKey: null,
    });
  });

  it('saves an idea from the results and lets you take it back', async () => {
    const user = userEvent.setup();
    serve(() => ({ results: [{ idea: hike, reason: 'Free and outside.' }] }));
    renderAskAi();
    await askAbout(user);

    const save = await screen.findByRole('button', { name: 'Save Sunset hike' });
    await user.click(save);

    expect(save).toHaveAttribute('aria-pressed', 'true');
    expect(save).toHaveTextContent('Saved');
    expect(JSON.parse(window.localStorage.getItem('datedeck.swipes')).saved).toEqual(['idea-1']);

    await user.click(save);
    expect(save).toHaveAttribute('aria-pressed', 'false');
  });

  it('shows a message while the AI is thinking', async () => {
    const user = userEvent.setup();
    serve(() => new Promise(() => {}));
    renderAskAi();

    await askAbout(user);

    expect(screen.getByRole('status')).toHaveTextContent('Finding ideas that fit');
    expect(screen.getByRole('button', { name: 'Asking…' })).toBeDisabled();
  });

  it('says so when no idea fits', async () => {
    const user = userEvent.setup();
    serve(() => ({ results: [] }));
    renderAskAi();

    await askAbout(user);

    expect(await screen.findByRole('status')).toHaveTextContent('No DateDeck ideas fit that');
  });

  it('shows a clear message when the AI fails', async () => {
    const user = userEvent.setup();
    serve(() => {
      throw Object.assign(new Error('Failed'), { status: 502 });
    });
    renderAskAi();

    await askAbout(user);

    expect(await screen.findByRole('alert')).toHaveTextContent('could not answer right now');
    expect(screen.getByRole('button', { name: 'Ask' })).toBeEnabled();
  });

  it('tells you when you have asked too many times', async () => {
    const user = userEvent.setup();
    serve(() => {
      throw Object.assign(new Error('Failed'), {
        status: 429,
        response: { message: 'You have asked a lot. Try again later.' },
      });
    });
    renderAskAi();

    await askAbout(user);

    expect(await screen.findByRole('alert')).toHaveTextContent('You have asked a lot');
  });

  it('asks for a question instead of sending an empty one', async () => {
    const user = userEvent.setup();
    serve(() => ({ results: [] }));
    renderAskAi();

    await user.click(await screen.findByRole('button', { name: 'Ask' }));

    expect(screen.getByText('Tell us what you are in the mood for.')).toBeInTheDocument();
    expect(pb.send).toHaveBeenCalledOnce();
  });

  it('opens the details of an idea from the results', async () => {
    const user = userEvent.setup();
    serve(() => ({ results: [{ idea: hike, reason: 'Free and outside.' }] }));
    renderAskAi();
    await askAbout(user);

    await user.click(await screen.findByRole('button', { name: 'View details for Sunset hike' }));

    expect(screen.getByRole('dialog')).toHaveTextContent('Sunset hike');
  });
});
