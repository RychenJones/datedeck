import { useState } from 'react';
import { useAskAi, useAskAiAccess } from '../../hooks/useAskAi.js';
import { useSwipes } from '../../hooks/useSwipes.js';
import IdeaCard from '../IdeaCard/IdeaCard.jsx';
import IdeaDetails from '../IdeaDetails/IdeaDetails.jsx';

import './AskAi.css';

const MAX_QUESTION_LENGTH = 300;

/**
 * A box where you describe the date you want and get ideas from DateDeck, with reasons (DD-19).
 * Shows only for signed-in accounts the server allows, so everyone else sees nothing.
 */
export default function AskAi() {
  const allowed = useAskAiAccess();
  const { results, status, error, ask } = useAskAi();
  const { saved, save, unsave } = useSwipes();
  const [question, setQuestion] = useState('');
  const [isEmpty, setIsEmpty] = useState(false);
  const [selectedIdea, setSelectedIdea] = useState(null);

  function handleSubmit(event) {
    event.preventDefault();
    const trimmed = question.trim();
    setIsEmpty(!trimmed);
    if (trimmed) ask(trimmed);
  }

  if (!allowed) return null;

  return (
    <section className="ask-ai" aria-label="Ask the AI">
      <form className="ask-ai__form" onSubmit={handleSubmit} noValidate>
        <label htmlFor="ask-ai-question">Ask the AI for a date idea</label>
        <div className="ask-ai__row">
          <input
            id="ask-ai-question"
            type="text"
            value={question}
            maxLength={MAX_QUESTION_LENGTH}
            placeholder="Cheap outdoor date for Friday night"
            aria-invalid={isEmpty ? 'true' : undefined}
            aria-describedby={isEmpty ? 'ask-ai-error' : undefined}
            onChange={(event) => {
              setQuestion(event.target.value);
              setIsEmpty(false);
            }}
          />
          <button className="ask-ai__button" type="submit" disabled={status === 'loading'}>
            {status === 'loading' ? 'Asking…' : 'Ask'}
          </button>
        </div>
        {isEmpty && (
          <p className="ask-ai__error" id="ask-ai-error">
            Tell us what you are in the mood for.
          </p>
        )}
      </form>

      {status === 'loading' && (
        <p className="ask-ai__hint" role="status">
          Finding ideas that fit. This can take a few seconds…
        </p>
      )}
      {status === 'error' && (
        <p className="ask-ai__error" role="alert">
          {error}
        </p>
      )}
      {status === 'ready' && results.length === 0 && (
        <p className="ask-ai__hint" role="status">
          No DateDeck ideas fit that. Try describing your date another way.
        </p>
      )}

      {status === 'ready' && results.length > 0 && (
        <ul className="ask-ai__results" aria-label="Ideas from the AI">
          {results.map(({ idea, reason }) => {
            const isSaved = saved.includes(idea.id);
            return (
              <li className="ask-ai__result" key={idea.id}>
                <IdeaCard idea={idea} onOpenDetails={setSelectedIdea} />
                <p className="ask-ai__reason">{reason}</p>
                <button
                  className="ask-ai__save"
                  type="button"
                  aria-pressed={isSaved}
                  aria-label={`Save ${idea.title}`}
                  onClick={() => (isSaved ? unsave(idea.id) : save(idea.id))}
                >
                  {isSaved ? 'Saved' : 'Save'}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {selectedIdea && <IdeaDetails idea={selectedIdea} onClose={() => setSelectedIdea(null)} />}
    </section>
  );
}
