import { useEffect, useRef, useState } from 'react';
import { pb } from '../lib/pocketbase.js';

function errorMessage(error) {
  if (error?.status === 400 || error?.status === 429) return error.response?.message;
  if (error?.status === 401) return 'Sign in again to ask the AI.';
  if (error?.status === 403) return 'The AI search is not available for this account.';
  if (error?.status === 503) return 'The AI search is not available right now.';
  return 'The AI could not answer right now. Check your connection and try again.';
}

/** Whether the signed-in person may use the AI search. Stays false unless the server says yes. */
export function useAskAiAccess() {
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function check() {
      try {
        const response = await pb.send('/api/datedeck/ask/access', { requestKey: null });
        if (!cancelled) setAllowed(response.allowed === true);
      } catch {
        if (!cancelled) setAllowed(false);
      }
    }
    check();
    return () => {
      cancelled = true;
    };
  }, []);

  return allowed;
}

/** Asks the server-side AI hook (DD-19) for date ideas that fit a question. */
export function useAskAi() {
  const [results, setResults] = useState([]);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState(null);
  const latestRequest = useRef(0);

  // A closed page or a newer question makes any answer still on its way out of date.
  useEffect(
    () => () => {
      latestRequest.current += 1;
    },
    [],
  );

  async function ask(question) {
    latestRequest.current += 1;
    const request = latestRequest.current;
    setStatus('loading');
    setError(null);

    try {
      const response = await pb.send('/api/datedeck/ask', {
        method: 'POST',
        body: { question },
        requestKey: null,
      });
      if (request !== latestRequest.current) return;
      setResults(
        response.results.map(({ idea, reason }) => ({
          reason,
          idea: idea.photo ? { ...idea, photo: pb.files.getURL(idea, idea.photo) } : idea,
        })),
      );
      setStatus('ready');
    } catch (requestError) {
      if (request !== latestRequest.current) return;
      setResults([]);
      setError(errorMessage(requestError));
      setStatus('error');
    }
  }

  return { results, status, error, ask };
}
