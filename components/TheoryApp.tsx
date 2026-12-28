'use client';

import { useEffect, useMemo, useState } from 'react';
import { CHAPTER_GROUPS, type TheoryQuestion } from '@/lib/questions';
import { GifStage } from './GifStage';
import { ContributeForm } from './ContributeForm';

const LETTERS = ['A', 'B', 'C', 'D'];
const EXAM_DURATION_SEC = 30 * 60;
const EXAM_PASS_SCORE = 36;
const FEDERAL_PASS_SCORE = 34;

type ViewMode = 'practice' | 'exam-intro' | 'exam' | 'gallery';

function formatTime(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function TheoryApp({ questions }: { questions: TheoryQuestion[] }) {
  const [view, setView] = useState<ViewMode>('practice');
  const [practiceFilter, setPracticeFilter] = useState('all');
  const [galleryFilter, setGalleryFilter] = useState('ch1');
  const [activeQuestions, setActiveQuestions] = useState<TheoryQuestion[]>(questions);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [gifView, setGifView] = useState<'question' | 'answer'>('question');
  const [showSummary, setShowSummary] = useState(false);
  const [showJumpGrid, setShowJumpGrid] = useState(false);

  const [shuffleExam, setShuffleExam] = useState(true);
  const [examSecondsLeft, setExamSecondsLeft] = useState(EXAM_DURATION_SEC);
  const [examTimedOut, setExamTimedOut] = useState(false);
  const [isExamSummary, setIsExamSummary] = useState(false);
  const [lastExamQuestions, setLastExamQuestions] = useState<TheoryQuestion[]>([]);
  const [lastExamAnswers, setLastExamAnswers] = useState<Record<string, number>>({});

  const currentQuestion = activeQuestions[currentIndex] || questions[0];
  const selectedOption = currentQuestion ? answers[currentQuestion.id] : undefined;
  const isExamLive = view === 'exam' && !showSummary;
  const revealFeedback = !isExamLive && selectedOption !== undefined;

  useEffect(() => {
    if (!isExamLive) return;
    const id = window.setInterval(() => {
      setExamSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setExamTimedOut(true);
          setIsExamSummary(true);
          setLastExamQuestions(activeQuestions);
          setLastExamAnswers(answers);
          setShowSummary(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isExamLive, activeQuestions, answers]);

  useEffect(() => {
    if (view !== 'practice' && view !== 'exam') return;
    // Preload current question's Right Move GIF so answer flip is instant on mobile
    if (currentQuestion) {
      const ansImg = new window.Image();
      ansImg.src = currentQuestion.answerGif;
    }
    const nextQ = activeQuestions[currentIndex + 1];
    if (nextQ) {
      const nextImg = new window.Image();
      nextImg.src = nextQ.questionGif;
    }
  }, [view, activeQuestions, currentIndex, currentQuestion]);

  useEffect(() => {
    if (isExamLive) setGifView('question');
    else if (selectedOption !== undefined) setGifView('answer');
    else setGifView('question');
  }, [currentIndex, isExamLive, selectedOption]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (showSummary || (view !== 'practice' && view !== 'exam')) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (['1', '2', '3', '4'].includes(e.key)) handleSelectOption(Number(e.key) - 1);
      else if (e.key === 'ArrowRight') handleNext();
      else if (e.key === 'ArrowLeft' && currentIndex > 0) setCurrentIndex((i) => i - 1);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  function openPractice(filterKey = practiceFilter) {
    const grp = CHAPTER_GROUPS.find((g) => g.key === filterKey) || CHAPTER_GROUPS[0];
    setView('practice');
    setPracticeFilter(filterKey);
    setActiveQuestions(questions.filter(grp.match));
    setAnswers({});
    setFlagged({});
    setCurrentIndex(0);
    setShowSummary(false);
    setIsExamSummary(false);
    setShowJumpGrid(false);
  }

  function startExam() {
    const qs = shuffleExam ? shuffleArray(questions) : [...questions];
    setView('exam');
    setActiveQuestions(qs);
    setAnswers({});
    setFlagged({});
    setCurrentIndex(0);
    setShowSummary(false);
    setIsExamSummary(false);
    setShowJumpGrid(false);
    setExamTimedOut(false);
    setExamSecondsLeft(EXAM_DURATION_SEC);
  }

  function submitExam() {
    setLastExamQuestions(activeQuestions);
    setLastExamAnswers(answers);
    setIsExamSummary(true);
    setShowSummary(true);
    setShowJumpGrid(false);
  }

  function handleSelectOption(idx: number) {
    if (!currentQuestion) return;
    if (!isExamLive && currentQuestion.id in answers) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: idx }));
  }

  function handleNext() {
    if (currentIndex < activeQuestions.length - 1) {
      setCurrentIndex((i) => i + 1);
    } else if (isExamLive) {
      submitExam();
    } else {
      setIsExamSummary(false);
      setShowSummary(true);
    }
  }

  function reviewMissed() {
    const srcQs = isExamSummary ? lastExamQuestions : activeQuestions;
    const srcAns = isExamSummary ? lastExamAnswers : answers;
    const missed = srcQs.filter((q) => srcAns[q.id] !== q.correctIndex);
    if (missed.length === 0) return;
    const preserved: Record<string, number> = {};
    missed.forEach((q) => {
      if (q.id in srcAns) preserved[q.id] = srcAns[q.id];
    });
    setView('practice');
    setActiveQuestions(missed);
    setAnswers(preserved);
    setCurrentIndex(0);
    setShowSummary(false);
    setIsExamSummary(false);
  }

  function reviewAllExam() {
    setView('practice');
    setActiveQuestions(lastExamQuestions);
    setAnswers(lastExamAnswers);
    setCurrentIndex(0);
    setShowSummary(false);
    setIsExamSummary(false);
  }

  const answeredCount = useMemo(
    () => activeQuestions.filter((q) => q.id in answers).length,
    [activeQuestions, answers]
  );

  const correctCount = useMemo(
    () => activeQuestions.filter((q) => answers[q.id] === q.correctIndex).length,
    [activeQuestions, answers]
  );

  const galleryQuestions = useMemo(() => {
    const grp = CHAPTER_GROUPS.find((g) => g.key === galleryFilter) || CHAPTER_GROUPS[1];
    return questions.filter(grp.match);
  }, [questions, galleryFilter]);

  const progressPct = activeQuestions.length
    ? Math.round((answeredCount / activeQuestions.length) * 100)
    : 0;

  return (
    <>
      <header className="nav-glass">
        <div className="container nav-inner">
          <div className="brand">
            <span className="brand-dot" aria-hidden="true" />
            <span className="brand-name">UAE Theory Drive</span>
          </div>

          <nav className="segmented" role="tablist" aria-label="Study mode">
            <button
              id="tab-practice"
              type="button"
              role="tab"
              aria-selected={view === 'practice'}
              className={`seg-btn${view === 'practice' ? ' active' : ''}`}
              onClick={() => openPractice(practiceFilter)}
            >
              Practice
            </button>
            <button
              id="tab-exam"
              type="button"
              role="tab"
              aria-selected={view === 'exam' || view === 'exam-intro'}
              className={`seg-btn${view === 'exam' || view === 'exam-intro' ? ' active' : ''}`}
              onClick={() => {
                setView('exam-intro');
                setShowSummary(false);
              }}
            >
              Exam
            </button>
            <button
              id="tab-gallery"
              type="button"
              role="tab"
              aria-selected={view === 'gallery'}
              className={`seg-btn${view === 'gallery' ? ' active' : ''}`}
              onClick={() => setView('gallery')}
            >
              GIFs
            </button>
          </nav>
        </div>
      </header>

      <main className="container main-content">
        {/* EXAM INTRO */}
        {view === 'exam-intro' && (
          <section id="exam-intro" className="surface-card exam-intro-card">
            <h1 className="display-title">Abu Dhabi Theory Mock Exam</h1>
            <p className="subtitle">
              45 questions in 30 minutes. No spoilers until you submit, then review every missed question with its Right Move animation.
            </p>

            <div className="metrics-row">
              <div className="metric">
                <span className="metric-num tabular">45</span>
                <span className="metric-label">Questions</span>
              </div>
              <div className="metric">
                <span className="metric-num tabular">30:00</span>
                <span className="metric-label">Time limit</span>
              </div>
              <div className="metric">
                <span className="metric-num tabular">36 / 45</span>
                <span className="metric-label">Pass (80% · 9 max errors)</span>
              </div>
            </div>

            <p className="caption-note">
              UAE 2027 federal minimum is 75% (34/45). Aiming for 36/45 keeps you safe under the Abu Dhabi standard.
            </p>

            <label className="check-row">
              <input
                type="checkbox"
                checked={shuffleExam}
                onChange={(e) => setShuffleExam(e.target.checked)}
              />
              <span>Shuffle question order</span>
            </label>

            <div className="center-actions">
              <button id="btn-start-exam" type="button" className="btn-pill btn-pill-primary" onClick={startExam}>
                Start 30-Minute Exam
              </button>
            </div>
          </section>
        )}

        {/* PRACTICE / EXAM WORKSPACE */}
        {(view === 'practice' || view === 'exam') && !showSummary && (
          <section aria-label="Study workspace">
            {/* Single slim control bar — replaces 50+ cluttered pills */}
            <div className="slim-bar">
              <div className="slim-left">
                <button
                  type="button"
                  className="jump-trigger tabular"
                  aria-expanded={showJumpGrid}
                  onClick={() => setShowJumpGrid((v) => !v)}
                >
                  {currentIndex + 1} / {activeQuestions.length}
                  <span className="chevron" aria-hidden="true">▾</span>
                </button>

                {view === 'practice' ? (
                  <select
                    aria-label="Filter chapter"
                    className="chapter-select"
                    value={practiceFilter}
                    onChange={(e) => openPractice(e.target.value)}
                  >
                    {CHAPTER_GROUPS.map((grp) => (
                      <option key={grp.key} value={grp.key}>
                        {grp.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span
                    id="exam-timer"
                    className={`timer-text tabular${
                      examSecondsLeft <= 60 ? ' danger' : examSecondsLeft <= 300 ? ' warn' : ''
                    }`}
                  >
                    {formatTime(examSecondsLeft)}
                  </span>
                )}
              </div>

              <div className="slim-right">
                {isExamLive ? (
                  <>
                    <button
                      id="btn-flag"
                      type="button"
                      className={`text-action${flagged[currentQuestion.id] ? ' active-flag' : ''}`}
                      onClick={() =>
                        setFlagged((prev) => ({ ...prev, [currentQuestion.id]: !prev[currentQuestion.id] }))
                      }
                    >
                      {flagged[currentQuestion.id] ? 'Flagged' : 'Flag'}
                    </button>
                    <button id="btn-submit-exam" type="button" className="btn-pill btn-pill-dark btn-compact" onClick={submitExam}>
                      Submit
                    </button>
                  </>
                ) : (
                  <span className="score-label tabular">
                    {correctCount} / {answeredCount} correct
                  </span>
                )}
              </div>
            </div>

            {/* Thin 3px Apple progress hairline */}
            <div className="hairline-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progressPct}>
              <div className="hairline-fill" style={{ width: `${progressPct}%` }} />
            </div>

            {/* Optional collapsible Jump Grid (hidden by default so screen stays sleek!) */}
            {showJumpGrid && (
              <div className="jump-grid" aria-label="Jump to question">
                {activeQuestions.map((q, idx) => {
                  let cls = 'jump-cell';
                  if (idx === currentIndex) cls += ' current';
                  if (isExamLive) {
                    if (flagged[q.id]) cls += ' flagged';
                    else if (q.id in answers) cls += ' answered';
                  } else if (q.id in answers) {
                    cls += answers[q.id] === q.correctIndex ? ' correct' : ' wrong';
                  }
                  return (
                    <button
                      key={q.id}
                      type="button"
                      className={cls}
                      onClick={() => {
                        setCurrentIndex(idx);
                        setShowJumpGrid(false);
                      }}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Main Study Card */}
            <article className="surface-card quiz-card">
              <div className="card-meta-bar">
                <span className="meta-caption">
                  Ch {currentQuestion.chapter} · Sec {currentQuestion.section} · p. {currentQuestion.page}
                </span>

                {revealFeedback && (
                  <div className="mini-seg" role="group" aria-label="Animation mode">
                    <button
                      type="button"
                      className={`mini-seg-btn${gifView === 'question' ? ' active' : ''}`}
                      onClick={() => setGifView('question')}
                    >
                      Scenario
                    </button>
                    <button
                      type="button"
                      className={`mini-seg-btn${gifView === 'answer' ? ' active' : ''}`}
                      onClick={() => setGifView('answer')}
                    >
                      Right Move
                    </button>
                  </div>
                )}
              </div>

              <GifStage
                src={gifView === 'answer' ? currentQuestion.answerGif : currentQuestion.questionGif}
                alt={`${currentQuestion.title} — ${gifView === 'answer' ? 'Right move' : 'Scenario'}`}
              />

              <div className="card-body">
                <h1 className="question-title">{currentQuestion.title}</h1>
                <p className="question-text">{currentQuestion.question}</p>

                <div className="options-stack" role="group" aria-label="Answer choices">
                  {currentQuestion.options.map((opt, idx) => {
                    let cls = 'option-row';
                    if (isExamLive) {
                      if (idx === selectedOption) cls += ' selected';
                    } else if (selectedOption !== undefined) {
                      if (idx === currentQuestion.correctIndex) cls += ' correct';
                      else if (idx === selectedOption) cls += ' wrong';
                    }
                    return (
                      <button
                        key={idx}
                        type="button"
                        className={cls}
                        disabled={!isExamLive && selectedOption !== undefined}
                        onClick={() => handleSelectOption(idx)}
                      >
                        <span className="opt-letter">{LETTERS[idx]}</span>
                        <span className="opt-copy">{opt}</span>
                      </button>
                    );
                  })}
                </div>

                {revealFeedback && (
                  <div
                    id="feedback-box"
                    className={`feedback-note${selectedOption !== currentQuestion.correctIndex ? ' wrong' : ''}`}
                    aria-live="polite"
                  >
                    <p className="feedback-lead">
                      {selectedOption === currentQuestion.correctIndex ? 'Correct.' : 'Not quite.'}{' '}
                      <span>{currentQuestion.rightMoveSummary}</span>
                    </p>
                    <p className="feedback-desc">{currentQuestion.explanation}</p>
                  </div>
                )}

                <div className="nav-footer">
                  <button
                    type="button"
                    className="nav-link"
                    disabled={currentIndex === 0}
                    onClick={() => setCurrentIndex((i) => i - 1)}
                  >
                    ← Previous
                  </button>
                  <button type="button" className="btn-pill btn-pill-primary" onClick={handleNext}>
                    {currentIndex === activeQuestions.length - 1
                      ? isExamLive
                        ? 'Submit Exam'
                        : 'Finish'
                      : 'Next →'}
                  </button>
                </div>
              </div>
            </article>
          </section>
        )}

        {/* SUMMARY */}
        {(view === 'practice' || view === 'exam') && showSummary && (() => {
          const total = activeQuestions.length;
          const mistakes = total - correctCount;
          const pct = Math.round((correctCount / total) * 100);
          const passed = isExamSummary ? correctCount >= EXAM_PASS_SCORE : pct >= 80;
          const passedFed = correctCount >= FEDERAL_PASS_SCORE;
          const elapsedSec = EXAM_DURATION_SEC - examSecondsLeft;

          return (
            <section className="surface-card summary-card" aria-label="Result summary">
              <h1 className="display-title">
                {isExamSummary
                  ? examTimedOut
                    ? 'Time’s Up'
                    : passed
                    ? 'Passed Abu Dhabi Standard'
                    : 'Keep Practicing'
                  : passed
                  ? 'Strong Session'
                  : 'Session Complete'}
              </h1>
              <p className="big-score tabular">
                {correctCount} / {total} <span>({pct}%)</span>
              </p>

              {isExamSummary && (
                <div id="summary-stats" className="result-meta tabular">
                  <span>Abu Dhabi 80% (36/45): <strong>{passed ? 'Pass' : `Need ${EXAM_PASS_SCORE - correctCount} more`}</strong></span>
                  <span>·</span>
                  <span>UAE 2027 75%: <strong>{passedFed ? 'Pass' : 'Fail'}</strong></span>
                  <span>·</span>
                  <span>Mistakes: <strong>{mistakes}/9</strong></span>
                  <span>·</span>
                  <span>Time: <strong>{formatTime(elapsedSec)}</strong></span>
                </div>
              )}

              <div className="center-actions">
                {mistakes > 0 && (
                  <button type="button" className="btn-pill btn-pill-primary" onClick={reviewMissed}>
                    Review Missed ({mistakes})
                  </button>
                )}
                {isExamSummary && (
                  <button type="button" className="btn-pill btn-pill-light" onClick={reviewAllExam}>
                    Review All 45
                  </button>
                )}
                <button
                  type="button"
                  className="btn-pill btn-pill-light"
                  onClick={() => (isExamSummary ? setView('exam-intro') : openPractice(practiceFilter))}
                >
                  {isExamSummary ? 'Retake Exam' : 'Restart'}
                </button>
              </div>
            </section>
          );
        })()}

        {/* GALLERY */}
        {view === 'gallery' && (
          <section aria-label="Visual cheat sheet">
            <div className="slim-bar">
              <h1 className="gallery-title">Visual Cheat Sheet</h1>
              <select
                aria-label="Filter gallery chapter"
                className="chapter-select"
                value={galleryFilter}
                onChange={(e) => setGalleryFilter(e.target.value)}
              >
                {CHAPTER_GROUPS.map((grp) => (
                  <option key={grp.key} value={grp.key}>
                    {grp.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="gallery-stack">
              {galleryQuestions.map((q) => (
                <article key={q.id} className="surface-card gallery-card">
                  <div className="gallery-head">
                    <h2>{q.title}</h2>
                    <span className="meta-caption">Ch {q.chapter} · p. {q.page}</span>
                  </div>
                  <div className="gallery-pair">
                    <GifStage src={q.questionGif} alt={`${q.title} scenario`} showReplay={false} lazy />
                    <GifStage src={q.answerGif} alt={`${q.title} right move`} showReplay={false} lazy />
                  </div>
                  <p className="gallery-desc">{q.explanation}</p>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="site-footer">
        <div className="container">
          <ContributeForm />

          <div className="credit-bar">
            <span className="credit-author">
              Developed by{' '}
              <a
                href="https://www.linkedin.com/in/roshansahani"
                target="_blank"
                rel="noopener noreferrer"
              >
                Roshan Sahani
              </a>
            </span>
            <div className="credit-links">
              <a
                href="https://roshansahani.dev/?ref=hire"
                target="_blank"
                rel="noopener noreferrer"
              >
                Hire me (Freelance / Job) ↗
              </a>
              <span className="sep" aria-hidden="true">·</span>
              <a
                href="https://cal.com/roshan-ican-ysw53g/15min"
                target="_blank"
                rel="noopener noreferrer"
              >
                Schedule a Meet ↗
              </a>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
