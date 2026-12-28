'use client';

import { useState } from 'react';

const CONTRIBUTE_EMAIL = 'roshansahani535@gmail.com';
const GITHUB_REPO_URL = 'https://github.com/roshan-ican/uae-theory-drive';

export function ContributeForm() {
  const [open, setOpen] = useState(false);
  const [topic, setTopic] = useState('Road Rules & Priority');
  const [question, setQuestion] = useState('');
  const [correctAnswer, setCorrectAnswer] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed) {
      setError('Please enter the question you saw.');
      return;
    }
    setError('');

    const subject = encodeURIComponent(`UAE Theory Question — ${topic}`);
    const body = encodeURIComponent(
      `Topic: ${topic}\n\nQuestion / Scenario:\n${trimmed}${
        correctAnswer.trim() ? `\n\nCorrect Answer:\n${correctAnswer.trim()}` : ''
      }`
    );

    window.location.href = `mailto:${CONTRIBUTE_EMAIL}?subject=${subject}&body=${body}`;
    setSent(true);
  }

  return (
    <section className="contribute-bar" aria-label="Contribute">
      <div className="contribute-row">
        <span className="contribute-prompt">Got a question on your real test?</span>
        <div className="contribute-links">
          <button
            id="btn-toggle-contribute"
            type="button"
            className="text-action"
            aria-expanded={open}
            onClick={() => {
              setOpen((v) => !v);
              setSent(false);
            }}
          >
            {open ? 'Close' : 'Share a question'}
          </button>
          <span className="sep" aria-hidden="true">·</span>
          <a
            className="text-action"
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            Contribute via code ↗
          </a>
        </div>
      </div>

      {open && (
        <form id="contribute-form" className="contribute-form" onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <select
              id="contrib-topic"
              aria-label="Topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            >
              <option value="Road Rules & Priority">Road Rules &amp; Priority</option>
              <option value="Roundabouts & City Driving">Roundabouts &amp; City Driving</option>
              <option value="Motorways & Overtaking">Motorways &amp; Overtaking</option>
              <option value="Night, Fog & Rain">Night, Fog &amp; Rain</option>
              <option value="Safety, Car Systems & Signs">Safety, Car Systems &amp; Signs</option>
            </select>
            <input
              id="contrib-answer"
              type="text"
              aria-label="Correct answer (optional)"
              value={correctAnswer}
              onChange={(e) => setCorrectAnswer(e.target.value)}
              placeholder="Correct answer (optional)"
            />
          </div>

          <textarea
            id="contrib-question"
            rows={2}
            required
            aria-label="Question or scenario"
            value={question}
            onChange={(e) => {
              setQuestion(e.target.value);
              if (error) setError('');
              if (sent) setSent(false);
            }}
            placeholder="Describe the question or road scenario you got on your test..."
          />

          <div className="contribute-submit-row">
            {error ? (
              <span className="field-error" role="alert">{error}</span>
            ) : sent ? (
              <span className="sent-ok" aria-live="polite">Opening your mail app to send to {CONTRIBUTE_EMAIL}.</span>
            ) : (
              <span className="hint-muted">Opens your mail app with the message prefilled.</span>
            )}
            <button type="submit" className="btn-pill btn-pill-dark">
              Send
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
