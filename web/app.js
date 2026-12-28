// UAE Driving Theory Free Study App — Practice Mode + 45-Question 30-Min Abu Dhabi Exam Mode

const LETTERS = ['A', 'B', 'C', 'D'];
const EXAM_DURATION_SEC = 30 * 60; // 30 minutes
const EXAM_PASS_SCORE = 36;        // 36/45 = 80% Abu Dhabi standard (max 9 mistakes)
const FEDERAL_PASS_SCORE = 34;     // 75% UAE federal min starting Jan 1, 2027
// Optional: paste a free Formspree or Web3Forms endpoint URL here when deployed
const CONTRIBUTE_ENDPOINT = '';
const CONTRIBUTE_EMAIL = 'hello@example.com';
const CONTRIB_STORAGE_KEY = 'uae_theory_contributions_v1';

const CHAPTER_GROUPS = [
  { key: 'all', label: 'All (45)', match: () => true },
  { key: 'ch1', label: 'Ch 1 · Road Rules (12)', match: (q) => q.chapter === 1 },
  { key: 'ch2', label: 'Ch 2 · City & Roundabouts (8)', match: (q) => q.chapter === 2 },
  { key: 'ch3', label: 'Ch 3 · Motorways (7)', match: (q) => q.chapter === 3 },
  { key: 'ch4', label: 'Ch 4 · Night & Weather (6)', match: (q) => q.chapter === 4 },
  { key: 'ch58', label: 'Ch 5–8 · Safety & Signs (12)', match: (q) => q.chapter >= 5 },
];

const ICONS = {
  check: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>`,
  cross: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18M6 6l12 12"/></svg>`,
  trophy: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>`,
  book: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>`,
};

const state = {
  allQuestions: [],
  activeQuestions: [],
  currentIndex: 0,
  answers: {},
  flagged: new Set(),
  showingMode: 'question',
  view: 'practice',         // 'practice' | 'exam-intro' | 'exam' | 'exam-review' | 'gallery'
  practiceFilter: 'all',
  galleryFilter: 'all',
  examSecondsLeft: EXAM_DURATION_SEC,
  examTimerId: null,
  examStartTime: null,
  lastExamQuestions: [],
  lastExamAnswers: {},
};

const el = {
  tabPractice: document.getElementById('tab-practice'),
  tabExam: document.getElementById('tab-exam'),
  tabGallery: document.getElementById('tab-gallery'),
  examIntro: document.getElementById('exam-intro'),
  chkShuffle: document.getElementById('chk-shuffle'),
  btnStartExam: document.getElementById('btn-start-exam'),
  btnBackPractice: document.getElementById('btn-back-practice'),
  quizView: document.getElementById('quiz-view'),
  practiceFilters: document.getElementById('practice-filters'),
  examBar: document.getElementById('exam-bar'),
  examTimer: document.getElementById('exam-timer'),
  examAnsweredCount: document.getElementById('exam-answered-count'),
  btnFlag: document.getElementById('btn-flag'),
  btnSubmitExam: document.getElementById('btn-submit-exam'),
  quizCard: document.getElementById('quiz-card'),
  summaryCard: document.getElementById('summary-card'),
  progressText: document.getElementById('progress-text'),
  scoreText: document.getElementById('score-text'),
  progressBar: document.getElementById('progress-bar'),
  progressFill: document.getElementById('progress-fill'),
  questionPills: document.getElementById('question-pills'),
  badgeSection: document.getElementById('badge-section'),
  badgePage: document.getElementById('badge-page'),
  badgeView: document.getElementById('badge-view'),
  gifToggle: document.getElementById('gif-toggle'),
  btnShowQuestion: document.getElementById('btn-show-question'),
  btnShowAnswer: document.getElementById('btn-show-answer'),
  stageGif: document.getElementById('stage-gif'),
  stageStatus: document.getElementById('stage-status'),
  btnReplay: document.getElementById('btn-replay'),
  questionTitle: document.getElementById('question-title'),
  questionText: document.getElementById('question-text'),
  optionsList: document.getElementById('options-list'),
  feedbackBox: document.getElementById('feedback-box'),
  feedbackIcon: document.getElementById('feedback-icon'),
  feedbackHeader: document.getElementById('feedback-header'),
  feedbackMove: document.getElementById('feedback-move'),
  feedbackExplanation: document.getElementById('feedback-explanation'),
  btnPrev: document.getElementById('btn-prev'),
  btnNext: document.getElementById('btn-next'),
  btnNextLabel: document.getElementById('btn-next-label'),
  summaryIcon: document.getElementById('summary-icon'),
  summaryHeading: document.getElementById('summary-heading'),
  summaryScore: document.getElementById('summary-score'),
  summaryStats: document.getElementById('summary-stats'),
  summaryNote: document.getElementById('summary-note'),
  btnReviewMissed: document.getElementById('btn-review-missed'),
  btnReviewAll: document.getElementById('btn-review-all'),
  btnRestart: document.getElementById('btn-restart'),
  galleryView: document.getElementById('gallery-view'),
  galleryFilters: document.getElementById('gallery-filters'),
  galleryGrid: document.getElementById('gallery-grid'),
};

function assetUrl(relPath) {
  return `../${relPath}`;
}

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function stopExamTimer() {
  if (state.examTimerId) {
    clearInterval(state.examTimerId);
    state.examTimerId = null;
  }
}

function updateTimerDisplay() {
  el.examTimer.textContent = formatTime(state.examSecondsLeft);
  const chip = el.examTimer.closest('.exam-chip');
  chip.classList.toggle('warn', state.examSecondsLeft <= 300 && state.examSecondsLeft > 60);
  chip.classList.toggle('danger', state.examSecondsLeft <= 60);
}

function startExamTimer() {
  stopExamTimer();
  state.examSecondsLeft = EXAM_DURATION_SEC;
  state.examStartTime = Date.now();
  updateTimerDisplay();
  state.examTimerId = setInterval(() => {
    state.examSecondsLeft = Math.max(0, state.examSecondsLeft - 1);
    updateTimerDisplay();
    if (state.examSecondsLeft === 0) {
      finishExam(true);
    }
  }, 1000);
}

function setStageGif(q, mode, bustCache = false) {
  state.showingMode = mode;
  const raw = assetUrl(mode === 'answer' ? q.answerGif : q.questionGif);
  el.stageGif.src = bustCache ? `${raw}?r=${Date.now()}` : raw;
  el.stageGif.alt = `${q.title} — ${mode === 'answer' ? 'Right move animation' : 'Scenario animation'}`;

  if (mode === 'answer') {
    el.stageStatus.textContent = 'Right Move Reveal';
    el.stageStatus.className = 'stage-status status-answer';
    el.btnShowAnswer.classList.add('active');
    el.btnShowQuestion.classList.remove('active');
  } else {
    el.stageStatus.textContent = state.view === 'exam' ? 'Exam Scenario' : 'Watch the scenario';
    el.stageStatus.className = 'stage-status status-scenario';
    el.btnShowQuestion.classList.add('active');
    el.btnShowAnswer.classList.remove('active');
  }
}

function renderFilterChips(container, activeKey, onSelect) {
  container.innerHTML = '';
  for (const grp of CHAPTER_GROUPS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'filter-chip' + (grp.key === activeKey ? ' active' : '');
    btn.textContent = grp.label;
    btn.addEventListener('click', () => onSelect(grp.key));
    container.appendChild(btn);
  }
}

function renderPills() {
  el.questionPills.innerHTML = '';
  const isExamLive = state.view === 'exam';

  state.activeQuestions.forEach((q, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'q-pill';
    btn.textContent = String(idx + 1);
    btn.setAttribute('aria-label', `Question ${idx + 1}: ${q.title}`);

    if (idx === state.currentIndex) {
      btn.classList.add('current');
      btn.setAttribute('aria-current', 'step');
    }

    if (isExamLive) {
      if (state.flagged.has(q.id)) btn.classList.add('flagged');
      else if (q.id in state.answers) btn.classList.add('answered-exam');
    } else if (q.id in state.answers) {
      btn.classList.add(state.answers[q.id] === q.correctIndex ? 'correct' : 'wrong');
    }

    btn.addEventListener('click', () => {
      state.currentIndex = idx;
      renderQuestion();
    });
    el.questionPills.appendChild(btn);
  });

  const activePill = el.questionPills.querySelector('.q-pill.current');
  if (activePill) {
    activePill.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }
}

function renderProgress() {
  const total = state.activeQuestions.length;
  const answered = state.activeQuestions.filter((q) => q.id in state.answers);
  const pct = Math.round((answered.length / total) * 100);

  el.progressText.textContent = `Question ${state.currentIndex + 1} of ${total}`;
  el.progressFill.style.width = `${pct}%`;
  el.progressBar.setAttribute('aria-valuenow', String(pct));

  if (state.view === 'exam') {
    el.scoreText.textContent = `${answered.length} / ${total} answered`;
    el.examAnsweredCount.textContent = `${answered.length} / ${total} answered`;
  } else {
    const correct = answered.filter((q) => state.answers[q.id] === q.correctIndex).length;
    el.scoreText.textContent = `Score: ${correct} / ${answered.length}`;
  }
}

function renderQuestion() {
  el.summaryCard.classList.add('hidden');
  el.quizCard.classList.remove('hidden');

  const q = state.activeQuestions[state.currentIndex];
  const selected = state.answers[q.id];
  const isExamLive = state.view === 'exam';
  const revealFeedback = !isExamLive && selected !== undefined;

  el.badgeSection.textContent = `Ch ${q.chapter} · Sec ${q.section}`;
  el.badgePage.textContent = `Handbook p. ${q.page}`;
  el.badgeView.textContent = q.perspective === 'sideview' ? 'Side-View' : 'Top-Down';

  el.questionTitle.textContent = q.title;
  el.questionText.textContent = q.question;

  if (isExamLive) {
    el.gifToggle.classList.add('hidden');
    setStageGif(q, 'question', false);
    const isFlagged = state.flagged.has(q.id);
    el.btnFlag.textContent = isFlagged ? 'Flagged' : 'Flag';
    el.btnFlag.classList.toggle('flagged', isFlagged);
  } else if (revealFeedback) {
    el.gifToggle.classList.remove('hidden');
    setStageGif(q, 'answer', true);
  } else {
    el.gifToggle.classList.add('hidden');
    setStageGif(q, 'question', false);
  }

  el.optionsList.innerHTML = '';
  q.options.forEach((optText, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'option-btn';
    btn.disabled = !isExamLive && selected !== undefined;

    if (isExamLive) {
      if (idx === selected) btn.classList.add('selected-exam');
    } else if (selected !== undefined) {
      if (idx === q.correctIndex) btn.classList.add('correct');
      else if (idx === selected) btn.classList.add('wrong');
    }

    btn.innerHTML = `<span class="option-key">${LETTERS[idx]}</span><span>${optText}</span>`;
    btn.addEventListener('click', () => selectAnswer(idx));
    el.optionsList.appendChild(btn);
  });

  if (revealFeedback) {
    const ok = selected === q.correctIndex;
    el.feedbackBox.classList.remove('hidden');
    el.feedbackBox.classList.toggle('wrong', !ok);
    el.feedbackIcon.innerHTML = ok ? ICONS.check : ICONS.cross;
    el.feedbackHeader.textContent = ok
      ? 'Correct — watch the right move above.'
      : 'Not quite — watch the right move above to see why.';
    el.feedbackMove.textContent = `Right move: ${q.rightMoveSummary}`;
    el.feedbackExplanation.textContent = q.explanation;
  } else {
    el.feedbackBox.classList.add('hidden');
  }

  el.btnPrev.disabled = state.currentIndex === 0;
  const isLast = state.currentIndex === state.activeQuestions.length - 1;
  el.btnNextLabel.textContent = isLast
    ? (isExamLive ? 'Submit Exam' : 'See Score')
    : 'Next Question';

  renderProgress();
  renderPills();
}

function selectAnswer(optionIdx) {
  const q = state.activeQuestions[state.currentIndex];
  if (state.view !== 'exam' && q.id in state.answers) return;
  state.answers[q.id] = optionIdx;
  renderQuestion();
}

function finishExam(timedOut = false) {
  stopExamTimer();
  state.lastExamQuestions = [...state.activeQuestions];
  state.lastExamAnswers = { ...state.answers };
  const elapsedSec = EXAM_DURATION_SEC - state.examSecondsLeft;

  el.examBar.classList.add('hidden');
  el.quizCard.classList.add('hidden');
  el.summaryCard.classList.remove('hidden');

  const total = state.activeQuestions.length;
  const correct = state.activeQuestions.filter((q) => state.answers[q.id] === q.correctIndex).length;
  const mistakes = total - correct;
  const pct = Math.round((correct / total) * 100);
  const passedAbuDhabi = correct >= EXAM_PASS_SCORE;
  const passedFederal = correct >= FEDERAL_PASS_SCORE;

  el.summaryIcon.innerHTML = passedAbuDhabi ? ICONS.trophy : ICONS.book;
  el.summaryIcon.classList.toggle('passed', passedAbuDhabi);
  el.summaryHeading.textContent = timedOut
    ? 'Time’s Up — Exam Submitted'
    : (passedAbuDhabi ? 'Passed Abu Dhabi Standard!' : 'Keep Practicing — Almost There');
  el.summaryScore.textContent = `${correct} / ${total} Correct (${pct}%)`;

  el.summaryStats.innerHTML = `
    <span class="summary-badge ${passedAbuDhabi ? 'pass' : 'fail'}">Abu Dhabi 80% (36/45): ${passedAbuDhabi ? 'PASS' : 'NEED ' + (EXAM_PASS_SCORE - correct) + ' MORE'}</span>
    <span class="summary-badge ${passedFederal ? 'pass' : 'fail'}">UAE 2027 75% (34/45): ${passedFederal ? 'PASS' : 'FAIL'}</span>
    <span class="summary-badge">Mistakes: ${mistakes} / 9 max</span>
    <span class="summary-badge">Time: ${formatTime(elapsedSec)}</span>
  `;

  el.summaryNote.textContent = passedAbuDhabi
    ? 'You hit 36+ out of 45 within 30 minutes — right on track for your real Abu Dhabi theory test!'
    : 'Review every missed question below with its Right Move GIF so you lock in the rules before retaking.';

  el.btnReviewMissed.classList.toggle('hidden', mistakes === 0);
  el.btnReviewAll.classList.remove('hidden');
  el.btnRestart.textContent = 'Retake 45-Question Exam';
}

function showPracticeSummary() {
  el.quizCard.classList.add('hidden');
  el.summaryCard.classList.remove('hidden');

  const total = state.activeQuestions.length;
  const correct = state.activeQuestions.filter((q) => state.answers[q.id] === q.correctIndex).length;
  const mistakes = total - correct;
  const pct = Math.round((correct / total) * 100);
  const passed = pct >= 80;

  el.summaryIcon.innerHTML = passed ? ICONS.trophy : ICONS.book;
  el.summaryIcon.classList.toggle('passed', passed);
  el.summaryHeading.textContent = passed ? 'Strong Practice Score!' : 'Good Practice — Keep Reviewing';
  el.summaryScore.textContent = `${correct} / ${total} Correct (${pct}%)`;
  el.summaryStats.innerHTML = `<span class="summary-badge ${passed ? 'pass' : 'fail'}">Target: 80% (${Math.ceil(total * 0.8)}/${total})</span>`;
  el.summaryNote.textContent = passed
    ? 'Ready to test yourself under real exam pressure? Try the 45-question, 30-minute Exam Mode!'
    : 'Review the missed Right Move GIFs below and try again.';

  el.btnReviewMissed.classList.toggle('hidden', mistakes === 0);
  el.btnReviewAll.classList.add('hidden');
  el.btnRestart.textContent = 'Restart Practice';
}

function renderGallery() {
  const grp = CHAPTER_GROUPS.find((g) => g.key === state.galleryFilter) || CHAPTER_GROUPS[0];
  const list = state.allQuestions.filter(grp.match);

  el.galleryGrid.innerHTML = '';
  for (const q of list) {
    const item = document.createElement('article');
    item.className = 'gallery-item';
    item.innerHTML = `
      <div class="gallery-item-head">
        <h3>${q.id.toUpperCase()} — ${q.title}</h3>
        <div class="badges">
          <span class="pill pill-blue">Ch ${q.chapter} · Sec ${q.section}</span>
          <span class="pill pill-slate">p. ${q.page}</span>
        </div>
      </div>
      <div class="gallery-pair">
        <div class="gallery-frame">
          <div class="gallery-frame-label label-scenario">Scenario Setup</div>
          <img src="${assetUrl(q.questionGif)}" width="800" height="500" alt="${q.title} scenario" loading="lazy" />
        </div>
        <div class="gallery-frame">
          <div class="gallery-frame-label label-answer">Right Move</div>
          <img src="${assetUrl(q.answerGif)}" width="800" height="500" alt="${q.title} right move" loading="lazy" />
        </div>
      </div>
      <p class="gallery-rule"><strong>Rule:</strong> ${q.explanation}</p>
    `;
    el.galleryGrid.appendChild(item);
  }
}

function setActiveTab(tab) {
  el.tabPractice.classList.toggle('active', tab === 'practice');
  el.tabPractice.setAttribute('aria-selected', String(tab === 'practice'));
  el.tabExam.classList.toggle('active', tab === 'exam');
  el.tabExam.setAttribute('aria-selected', String(tab === 'exam'));
  el.tabGallery.classList.toggle('active', tab === 'gallery');
  el.tabGallery.setAttribute('aria-selected', String(tab === 'gallery'));
}

function openPractice(filterKey = state.practiceFilter) {
  stopExamTimer();
  state.view = 'practice';
  state.practiceFilter = filterKey;
  setActiveTab('practice');

  const grp = CHAPTER_GROUPS.find((g) => g.key === filterKey) || CHAPTER_GROUPS[0];
  state.activeQuestions = state.allQuestions.filter(grp.match);
  state.answers = {};
  state.flagged.clear();
  state.currentIndex = 0;

  el.examIntro.classList.add('hidden');
  el.galleryView.classList.add('hidden');
  el.quizView.classList.remove('hidden');
  el.practiceFilters.classList.remove('hidden');
  el.examBar.classList.add('hidden');

  renderFilterChips(el.practiceFilters, state.practiceFilter, (key) => openPractice(key));
  renderQuestion();
}

function openExamIntro() {
  stopExamTimer();
  state.view = 'exam-intro';
  setActiveTab('exam');

  el.quizView.classList.add('hidden');
  el.galleryView.classList.add('hidden');
  el.examIntro.classList.remove('hidden');
}

function startExam() {
  state.view = 'exam';
  setActiveTab('exam');

  state.activeQuestions = el.chkShuffle.checked ? shuffle(state.allQuestions) : [...state.allQuestions];
  state.answers = {};
  state.flagged.clear();
  state.currentIndex = 0;

  el.examIntro.classList.add('hidden');
  el.galleryView.classList.add('hidden');
  el.quizView.classList.remove('hidden');
  el.practiceFilters.classList.add('hidden');
  el.examBar.classList.remove('hidden');

  startExamTimer();
  renderQuestion();
}

function openGallery() {
  stopExamTimer();
  state.view = 'gallery';
  setActiveTab('gallery');

  el.examIntro.classList.add('hidden');
  el.quizView.classList.add('hidden');
  el.galleryView.classList.remove('hidden');

  const onSelectGalleryFilter = (key) => {
    state.galleryFilter = key;
    renderFilterChips(el.galleryFilters, state.galleryFilter, onSelectGalleryFilter);
    renderGallery();
  };
  renderFilterChips(el.galleryFilters, state.galleryFilter, onSelectGalleryFilter);
  renderGallery();
}

// Event bindings
el.tabPractice.addEventListener('click', () => openPractice(state.practiceFilter));
el.tabExam.addEventListener('click', () => openExamIntro());
el.tabGallery.addEventListener('click', () => openGallery());

el.btnStartExam.addEventListener('click', () => startExam());
el.btnBackPractice.addEventListener('click', () => openPractice(state.practiceFilter));

el.btnFlag.addEventListener('click', () => {
  const q = state.activeQuestions[state.currentIndex];
  if (state.flagged.has(q.id)) state.flagged.delete(q.id);
  else state.flagged.add(q.id);
  renderQuestion();
});

el.btnSubmitExam.addEventListener('click', () => finishExam(false));

el.btnShowQuestion.addEventListener('click', () => {
  setStageGif(state.activeQuestions[state.currentIndex], 'question', true);
});
el.btnShowAnswer.addEventListener('click', () => {
  setStageGif(state.activeQuestions[state.currentIndex], 'answer', true);
});
el.btnReplay.addEventListener('click', () => {
  setStageGif(state.activeQuestions[state.currentIndex], state.showingMode, true);
});

el.btnPrev.addEventListener('click', () => {
  if (state.currentIndex > 0) {
    state.currentIndex--;
    renderQuestion();
  }
});

el.btnNext.addEventListener('click', () => {
  if (state.currentIndex < state.activeQuestions.length - 1) {
    state.currentIndex++;
    renderQuestion();
  } else if (state.view === 'exam') {
    finishExam(false);
  } else {
    showPracticeSummary();
  }
});

el.btnReviewMissed.addEventListener('click', () => {
  const sourceQs = state.lastExamQuestions.length && state.view === 'exam' ? state.lastExamQuestions : state.activeQuestions;
  const sourceAns = state.view === 'exam' ? state.lastExamAnswers : state.answers;
  const missed = sourceQs.filter((q) => sourceAns[q.id] !== q.correctIndex);
  if (missed.length > 0) {
    state.view = 'practice';
    state.activeQuestions = missed;
    state.answers = {};
    missed.forEach((q) => {
      if (q.id in sourceAns) state.answers[q.id] = sourceAns[q.id];
    });
    state.currentIndex = 0;
    renderQuestion();
  }
});

el.btnReviewAll.addEventListener('click', () => {
  state.view = 'practice';
  state.activeQuestions = [...state.lastExamQuestions];
  state.answers = { ...state.lastExamAnswers };
  state.currentIndex = 0;
  renderQuestion();
});

el.btnRestart.addEventListener('click', () => {
  if (el.tabExam.classList.contains('active')) {
    openExamIntro();
  } else {
    openPractice(state.practiceFilter);
  }
});

window.addEventListener('keydown', (e) => {
  if (!['practice', 'exam'].includes(state.view) || !el.summaryCard.classList.contains('hidden')) return;
  if (['1', '2', '3', '4'].includes(e.key)) {
    selectAnswer(Number(e.key) - 1);
  } else if (e.key === 'ArrowRight') {
    el.btnNext.click();
  } else if (e.key === 'ArrowLeft' && !el.btnPrev.disabled) {
    el.btnPrev.click();
  }
});

async function init() {
  const res = await fetch('../data/questions.json');
  state.allQuestions = await res.json();
  openPractice('all');
  initContributeForm();
}

function initContributeForm() {
  const toggleBtn = document.getElementById('btn-toggle-contribute');
  const form = document.getElementById('contribute-form');
  const topicInput = document.getElementById('contrib-topic');
  const qInput = document.getElementById('contrib-question');
  const ansInput = document.getElementById('contrib-answer');
  const tipInput = document.getElementById('contrib-tip');
  const errEl = document.getElementById('contrib-error');
  const successEl = document.getElementById('contrib-success');
  const successText = document.getElementById('contrib-success-text');
  const emailBtn = document.getElementById('btn-contrib-email');
  const listWrap = document.getElementById('contrib-list-wrap');
  const listEl = document.getElementById('contrib-list');
  const countEl = document.getElementById('contrib-count');
  const copyBtn = document.getElementById('btn-copy-contribs');

  const loadContribs = () => {
    try {
      return JSON.parse(localStorage.getItem(CONTRIB_STORAGE_KEY) || '[]');
    } catch {
      return [];
    }
  };

  const renderContribs = () => {
    const items = loadContribs();
    listWrap.classList.toggle('hidden', items.length === 0);
    countEl.textContent = `Your submitted questions (${items.length})`;
    listEl.innerHTML = '';
    items.slice().reverse().forEach((item) => {
      const li = document.createElement('li');
      li.innerHTML = `<strong>${item.topic}</strong>${item.question}${item.correctAnswer ? ` · <em>Answer: ${item.correctAnswer}</em>` : ''}`;
      listEl.appendChild(li);
    });
  };

  toggleBtn.addEventListener('click', () => {
    const isHidden = form.classList.toggle('hidden');
    toggleBtn.setAttribute('aria-expanded', String(!isHidden));
    toggleBtn.textContent = isHidden ? 'Contribute a Question' : 'Hide Form';
    if (!isHidden) qInput.focus();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const question = qInput.value.trim();
    if (!question) {
      errEl.classList.remove('hidden');
      qInput.focus();
      return;
    }
    errEl.classList.add('hidden');

    const entry = {
      topic: topicInput.value,
      question,
      correctAnswer: ansInput.value.trim(),
      tip: tipInput.value.trim(),
      submittedAt: new Date().toISOString(),
    };

    const items = loadContribs();
    items.push(entry);
    localStorage.setItem(CONTRIB_STORAGE_KEY, JSON.stringify(items));

    if (CONTRIBUTE_ENDPOINT) {
      try {
        await fetch(CONTRIBUTE_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(entry),
        });
        successText.textContent = 'Thank you! Your question was sent and saved.';
      } catch {
        successText.textContent = 'Saved locally! You can also click "Send via Email" to share it.';
      }
    } else {
      successText.textContent = 'Thank you! Your question was saved below — click "Copy JSON" or "Send via Email" to share it.';
    }

    successEl.classList.remove('hidden');
    qInput.value = '';
    ansInput.value = '';
    tipInput.value = '';
    renderContribs();
  });

  emailBtn.addEventListener('click', () => {
    const q = qInput.value.trim();
    const subject = encodeURIComponent(`UAE Theory Question Contribution — ${topicInput.value}`);
    const body = encodeURIComponent(
      `Topic: ${topicInput.value}\n\nQuestion:\n${q || '(write question here)'}\n\nCorrect Answer:\n${ansInput.value.trim() || '(optional)'}\n\nTip:\n${tipInput.value.trim() || '(optional)'}`
    );
    window.location.href = `mailto:${CONTRIBUTE_EMAIL}?subject=${subject}&body=${body}`;
  });

  copyBtn.addEventListener('click', async () => {
    const json = JSON.stringify(loadContribs(), null, 2);
    try {
      await navigator.clipboard.writeText(json);
      copyBtn.textContent = 'Copied!';
      setTimeout(() => { copyBtn.textContent = 'Copy JSON'; }, 1800);
    } catch {
      copyBtn.textContent = 'Select & Copy';
    }
  });

  renderContribs();
}

init();
