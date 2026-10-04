/**
 * ==============================================================================
 * CIVIL SERVICE CBT PRACTICE & MOUSE SKILLS APPLICATION (VANILLA JAVASCRIPT)
 * ==============================================================================
 * 
 * FCSC Question Bank CBT System with 25-Question Modular Practice.
 * Single Source of Truth: fcsc_quiz_modules.json
 * 
momComputerMastercbt * Key Architectural Features:
 * 1. Zero Backend & Zero External Dependencies: 100% offline-compatible.
 * 2. Type-Annotated Data Models: Structured JSDoc definitions for Subject, Module, Question.
 * 3. LocalStorage Candidate Persistence: Candidate enters details once, then practices freely.
 * 4. Modular Exam Engine: 25 questions per module with full answer persistence across navigation.
 * 5. Detailed Review Mode: Side-by-side comparison of candidate selections vs. official answers.
 * ==============================================================================
 */

"use strict";

/* --------------------------------------------------------------------------
   1. DATA TYPE DEFINITIONS (JSDoc)
   -------------------------------------------------------------------------- */

/**
 * @typedef {Object} Question
 * @property {number} id - Printed question number from the past questions source
 * @property {string} question - Question prompt text
 * @property {Record<string, string>} options - Map of options keyed by 'A', 'B', 'C', 'D'
 * @property {string} answer - Official correct answer letter ('A', 'B', 'C', or 'D')
 * @property {number} [source_page] - Scanned PDF source page
 * @property {string} [source_text] - Raw OCR transcription
 */

/**
 * @typedef {Object} Module
 * @property {number} module - Module sequence number (e.g. 1, 2, 3, 4)
 * @property {string} question_range - Question range label (e.g. "1-25", "26-50")
 * @property {number} question_count - Total number of questions in module (always 25)
 * @property {Question[]} questions - Array of 25 Question objects
 */

/**
 * @typedef {Object} Subject
 * @property {string} key - Subject identifier key
 * @property {string} title - Human-readable subject title
 * @property {string} description - Subject overview
 * @property {number} totalQuestions - Total count across all modules
 * @property {number} moduleCount - Total module count
 * @property {Module[]} modules - Array of Module objects
 */

/**
 * Static metadata configuration for FCSC subjects.
 */
const SUBJECT_CONFIG = {
  mathematics: {
    key: "mathematics",
    title: "Mathematics",
    description: "Quantitative aptitude, arithmetic, proportions, word problems, algebra, and geometry."
  },
  english: {
    key: "english",
    title: "English",
    description: "Grammatical rules, vocabulary, sentence completion, comprehension, and verbal aptitude."
  },
  current_affairs: {
    key: "current_affairs",
    title: "Current Affairs",
    description: "Nigerian government, federal institutions, national history, leadership, and public administration."
  },
  general_knowledge: {
    key: "general_knowledge",
    title: "General Knowledge",
    description: "Public Service Rules (PSR), administrative ethics, civil service appointment, and discipline."
  }
};

/* --------------------------------------------------------------------------
   2. APPLICATION STATE
   -------------------------------------------------------------------------- */
const appState = {
  // Candidate Profile (Persisted to localStorage)
  candidate: {
    fullName: "",
    examNo: "",
    department: "",
    gender: "",
    agreed: false,
    isCompleted: false
  },

  // Raw and Parsed Quiz Bank
  isDataLoaded: false,
  /** @type {Record<string, Subject>} */
  subjects: {},

  // Active Navigation & Exam State
  currentSubjectKey: null,
  currentModuleIndex: null,
  /** @type {Question[]} */
  currentQuestions: [],
  currentQuestionIndex: 0,
  
  // Answers Map: Key = question index (0 to 24), Value = selected letter ('A', 'B', 'C', 'D')
  answers: {},

  // 25-Minute Countdown Timer for 25 Questions (1500 seconds)
  totalTimeSeconds: 25 * 60,
  timeRemainingSeconds: 25 * 60,
  timerIntervalId: null,
  isExamSubmitted: false,

  // Warmup Interactive Exercise
  warmupClickCount: 0
};

/* --------------------------------------------------------------------------
   3. DOM ELEMENT SELECTORS
   -------------------------------------------------------------------------- */
const DOM = {
  // Screen Panels
  screens: {
    welcome: document.getElementById("screen-welcome"),
    registration: document.getElementById("screen-registration"),
    subjects: document.getElementById("screen-subjects"),
    modules: document.getElementById("screen-modules"),
    exam: document.getElementById("screen-exam"),
    results: document.getElementById("screen-results")
  },

  // Header Elements
  headerCandidateBadge: document.getElementById("header-candidate-badge"),
  headerCandidateAvatar: document.getElementById("header-candidate-avatar"),
  headerCandidateName: document.getElementById("header-candidate-name"),
  btnEditCandidate: document.getElementById("btn-edit-candidate"),
  headerStatusText: document.getElementById("header-status-text"),

  // Offline Loading Banner
  offlineBanner: document.getElementById("offline-load-banner"),
  inputQuizJsonFile: document.getElementById("input-quiz-json-file"),

  // Screen 1: Welcome Elements
  warmupButton: document.getElementById("btn-warmup-target"),
  warmupFeedback: document.getElementById("warmup-feedback"),
  btnStartWelcome: document.getElementById("btn-start-welcome"),

  // Screen 2: Candidate Registration Elements
  formRegistration: document.getElementById("candidate-form"),
  btnBackToWelcome: document.getElementById("btn-back-to-welcome"),
  inputFullName: document.getElementById("input-fullname"),
  inputExamNo: document.getElementById("input-examno"),
  selectDepartment: document.getElementById("select-department"),
  genderRadios: document.getElementsByName("gender"),
  checkboxAgree: document.getElementById("checkbox-agree"),
  validationStatus: document.getElementById("form-validation-status"),
  btnProceedExam: document.getElementById("btn-proceed-exam"),

  // Screen 3: Subject Selection Elements
  subjectCards: document.querySelectorAll(".subject-card"),

  // Screen 4: Module Selection Elements
  moduleSubjectPill: document.getElementById("module-subject-pill"),
  modulesHeading: document.getElementById("modules-heading"),
  moduleSelectionDesc: document.getElementById("module-selection-desc"),
  btnBackToSubjects: document.getElementById("btn-back-to-subjects"),
  moduleCardsContainer: document.getElementById("module-cards-container"),

  // Screen 5: Live Exam Dashboard
  displayCandidateName: document.getElementById("display-candidate-name"),
  displayCandidateExamNo: document.getElementById("display-candidate-examno"),
  displayExamSubjectModule: document.getElementById("display-exam-subject-module"),
  candidateAvatar: document.getElementById("candidate-avatar"),
  labelQuestionNumber: document.getElementById("label-question-number"),
  labelAnsweredCount: document.getElementById("label-answered-count"),
  examProgressFill: document.getElementById("exam-progress-fill"),
  timerCard: document.getElementById("timer-card"),
  timerDisplay: document.getElementById("timer-display"),

  // Screen 5: Question Area & Controls
  questionCategory: document.getElementById("question-category"),
  questionTitle: document.getElementById("exam-heading"),
  optionsForm: document.getElementById("options-form"),
  paletteGrid: document.getElementById("question-palette-grid"),
  btnPrevQuestion: document.getElementById("btn-prev-question"),
  btnNextQuestion: document.getElementById("btn-next-question"),
  btnClearAnswer: document.getElementById("btn-clear-answer"),
  btnTriggerSubmit: document.getElementById("btn-trigger-submit"),

  // Confirmation Modal
  submitModal: document.getElementById("submit-confirm-modal"),
  modalStatTotal: document.getElementById("modal-stat-total"),
  modalStatAnswered: document.getElementById("modal-stat-answered"),
  modalStatRemaining: document.getElementById("modal-stat-remaining"),
  btnModalCancel: document.getElementById("btn-modal-cancel"),
  btnModalConfirm: document.getElementById("btn-modal-confirm"),

  // Screen 6: Results Elements
  resultCandidateName: document.getElementById("result-candidate-name"),
  resultCandidateExamNo: document.getElementById("result-candidate-examno"),
  resultSubjectModule: document.getElementById("result-subject-module"),
  resultTimeSpent: document.getElementById("result-time-spent"),
  resultScoreFraction: document.getElementById("result-score-fraction"),
  resultScorePercent: document.getElementById("result-score-percent"),
  resultCorrectCount: document.getElementById("result-correct-count"),
  resultWrongCount: document.getElementById("result-wrong-count"),
  resultUnansweredCount: document.getElementById("result-unanswered-count"),
  resultsSummaryStatement: document.getElementById("results-summary-statement"),
  btnReviewAnswers: document.getElementById("btn-review-answers"),
  btnChooseModule: document.getElementById("btn-choose-module"),
  btnChooseSubject: document.getElementById("btn-choose-subject"),
  btnRetakeModule: document.getElementById("btn-retake-module"),
  btnBottomChooseModule: document.getElementById("btn-bottom-choose-module"),
  btnBottomChooseSubject: document.getElementById("btn-bottom-choose-subject"),
  reviewSectionTarget: document.getElementById("review-section-target"),
  reviewQuestionsList: document.getElementById("review-questions-list")
};

/* --------------------------------------------------------------------------
   4. DATA LOADING & INITIALIZATION
   -------------------------------------------------------------------------- */

/**
 * Loads the question bank from 'fcsc_quiz_modules.json'.
 * Handles fetch failures gracefully (such as browser security restrictions on file:// URLs).
 */
async function loadQuizData() {
  try {
    const response = await fetch("./fcsc_quiz_modules.json");
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const jsonData = await response.json();
    processRawQuizJson(jsonData);
  } catch (err) {
    console.warn("Direct fetch of fcsc_quiz_modules.json unsuccessful (likely running under file:// protocol). Showing offline file loader:", err);
    DOM.offlineBanner.style.display = "block";
    DOM.headerStatusText.textContent = "Offline Loader Ready";
  }
}

/**
 * Processes the raw JSON data and populates appState.subjects.
 * @param {Object} rawData 
 */
function processRawQuizJson(rawData) {
  if (!rawData || !rawData.sections) {
    console.error("Invalid quiz JSON structure: Missing 'sections' key");
    return;
  }

  const sections = rawData.sections;
  appState.subjects = {};

  Object.keys(SUBJECT_CONFIG).forEach((subjectKey) => {
    const sectionData = sections[subjectKey];
    const meta = SUBJECT_CONFIG[subjectKey];

    if (sectionData && Array.isArray(sectionData.modules)) {
      appState.subjects[subjectKey] = {
        key: subjectKey,
        title: meta.title,
        description: meta.description,
        totalQuestions: sectionData.total_questions || (sectionData.modules.length * 25),
        moduleCount: sectionData.module_count || sectionData.modules.length,
        modules: sectionData.modules
      };
    }
  });

  appState.isDataLoaded = true;
  DOM.offlineBanner.style.display = "none";
  DOM.headerStatusText.textContent = "Question Bank Loaded (350 Questions)";

  // Update subject badges on Screen 3
  updateSubjectCardBadges();
}

/**
 * Sets badge text on subject cards based on loaded data.
 */
function updateSubjectCardBadges() {
  const badgeMath = document.getElementById("badge-math");
  const badgeEnglish = document.getElementById("badge-english");
  const badgeCurrentAffairs = document.getElementById("badge-current-affairs");
  const badgeGenKnowledge = document.getElementById("badge-gen-knowledge");

  if (appState.subjects.mathematics && badgeMath) {
    badgeMath.textContent = `${appState.subjects.mathematics.moduleCount} Modules • ${appState.subjects.mathematics.totalQuestions} Questions`;
  }
  if (appState.subjects.english && badgeEnglish) {
    badgeEnglish.textContent = `${appState.subjects.english.moduleCount} Modules • ${appState.subjects.english.totalQuestions} Questions`;
  }
  if (appState.subjects.current_affairs && badgeCurrentAffairs) {
    badgeCurrentAffairs.textContent = `${appState.subjects.current_affairs.moduleCount} Modules • ${appState.subjects.current_affairs.totalQuestions} Questions`;
  }
  if (appState.subjects.general_knowledge && badgeGenKnowledge) {
    badgeGenKnowledge.textContent = `${appState.subjects.general_knowledge.moduleCount} Modules • ${appState.subjects.general_knowledge.totalQuestions} Questions`;
  }
}

/**
 * File input handler for loading fcsc_quiz_modules.json offline.
 */
DOM.inputQuizJsonFile.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const parsed = JSON.parse(event.target.result);
      processRawQuizJson(parsed);
      alert("✅ FCSC Question Bank loaded successfully! You may now begin your practice test.");
    } catch (parseError) {
      alert("⚠️ Error parsing the selected file. Please ensure you selected 'fcsc_quiz_modules.json'.");
    }
  };
  reader.readAsText(file);
});

/* --------------------------------------------------------------------------
   5. SCREEN ROUTING CONTROLLER
   -------------------------------------------------------------------------- */

/**
 * Switches the currently visible screen with smooth transition.
 * @param {'welcome' | 'registration' | 'subjects' | 'modules' | 'exam' | 'results'} screenKey 
 */
function switchScreen(screenKey) {
  Object.keys(DOM.screens).forEach((key) => {
    const screenEl = DOM.screens[key];
    if (screenEl) {
      if (key === screenKey) {
        screenEl.classList.add("active");
      } else {
        screenEl.classList.remove("active");
      }
    }
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* --------------------------------------------------------------------------
   6. CANDIDATE PROFILE & LOCALSTORAGE PERSISTENCE
   -------------------------------------------------------------------------- */

const CANDIDATE_STORAGE_KEY = "fcsc_cbt_candidate_profile";

/**
 * Loads candidate profile from localStorage if present.
 */
function loadCandidateProfile() {
  try {
    const stored = localStorage.getItem(CANDIDATE_STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed && parsed.fullName && parsed.examNo) {
        appState.candidate = { ...parsed, isCompleted: true };
        updateHeaderCandidateBadge();
        prefillRegistrationForm();
      }
    }
  } catch (err) {
    console.warn("Could not read candidate profile from localStorage:", err);
  }
}

/**
 * Saves candidate profile to localStorage.
 */
function saveCandidateProfile() {
  try {
    localStorage.setItem(CANDIDATE_STORAGE_KEY, JSON.stringify(appState.candidate));
  } catch (err) {
    console.warn("Could not save candidate profile to localStorage:", err);
  }
}

/**
 * Updates the candidate status pill in the top official header.
 */
function updateHeaderCandidateBadge() {
  if (appState.candidate.isCompleted && appState.candidate.fullName) {
    DOM.headerCandidateBadge.style.display = "flex";
    const initial = appState.candidate.fullName.trim().charAt(0).toUpperCase() || "C";
    DOM.headerCandidateAvatar.textContent = initial;
    DOM.headerCandidateName.textContent = appState.candidate.fullName;
  } else {
    DOM.headerCandidateBadge.style.display = "none";
  }
}

/**
 * Pre-fills registration form with saved profile.
 */
function prefillRegistrationForm() {
  if (appState.candidate.fullName) DOM.inputFullName.value = appState.candidate.fullName;
  if (appState.candidate.examNo) DOM.inputExamNo.value = appState.candidate.examNo;
  if (appState.candidate.department) DOM.selectDepartment.value = appState.candidate.department;
  
  if (appState.candidate.gender) {
    Array.from(DOM.genderRadios).forEach((radio) => {
      radio.checked = radio.value === appState.candidate.gender;
    });
  }

  DOM.checkboxAgree.checked = !!appState.candidate.agreed;
  validateRegistrationForm();
}

/**
 * Edit button in header allows candidate to update their profile.
 */
DOM.btnEditCandidate.addEventListener("click", () => {
  prefillRegistrationForm();
  switchScreen("registration");
});

/* --------------------------------------------------------------------------
   7. SCREEN 1 LOGIC: MOUSE WARMUP EXERCISE
   -------------------------------------------------------------------------- */

DOM.warmupButton.addEventListener("click", () => {
  appState.warmupClickCount += 1;
  const count = appState.warmupClickCount;

  DOM.warmupFeedback.classList.add("success");
  if (count === 1) {
    DOM.warmupFeedback.innerHTML = "✅ <strong>Great click!</strong> You just performed a successful mouse click. Click it again if you want more practice.";
  } else if (count === 2) {
    DOM.warmupFeedback.innerHTML = "🌟 <strong>Excellent hand control!</strong> You clicked twice. Your mouse pointing and clicking skills are ready.";
  } else {
    DOM.warmupFeedback.innerHTML = `🎯 <strong>Mouse is working perfectly!</strong> (${count} successful clicks recorded). Now proceed below.`;
  }
});

/**
 * Clicking "Start Practice Test" on the Welcome screen:
 * - If candidate info is already completed once, skip registration and go directly to Subject Selection.
 * - Otherwise, take candidate to the Registration form.
 */
DOM.btnStartWelcome.addEventListener("click", () => {
  if (appState.candidate.isCompleted && appState.candidate.fullName) {
    switchScreen("subjects");
  } else {
    switchScreen("registration");
    DOM.inputFullName.focus();
  }
});

/* --------------------------------------------------------------------------
   8. SCREEN 2 LOGIC: CANDIDATE REGISTRATION
   -------------------------------------------------------------------------- */

function validateRegistrationForm() {
  const fullName = DOM.inputFullName.value.trim();
  const examNo = DOM.inputExamNo.value.trim();
  const department = DOM.selectDepartment.value;
  const isAgreed = DOM.checkboxAgree.checked;
  
  let selectedGender = "";
  for (const radio of DOM.genderRadios) {
    if (radio.checked) {
      selectedGender = radio.value;
      break;
    }
  }

  const missingItems = [];
  if (!fullName) missingItems.push("Full Name");
  if (!examNo) missingItems.push("Exam Roll Number");
  if (!department) missingItems.push("Department");
  if (!selectedGender) missingItems.push("Gender");
  if (!isAgreed) missingItems.push("Agreement Checkbox");

  const isValid = missingItems.length === 0;

  if (isValid) {
    DOM.validationStatus.className = "validation-note ready";
    DOM.validationStatus.innerHTML = "✅ <strong>All details completed!</strong> Click the button below to select your exam subject.";
    DOM.btnProceedExam.disabled = false;
  } else {
    DOM.validationStatus.className = "validation-note";
    DOM.validationStatus.innerHTML = `⚠️ <strong>Please complete:</strong> ${missingItems.join(", ")}.`;
    DOM.btnProceedExam.disabled = true;
  }

  // Update in-memory state
  appState.candidate.fullName = fullName;
  appState.candidate.examNo = examNo;
  appState.candidate.department = department;
  appState.candidate.gender = selectedGender;
  appState.candidate.agreed = isAgreed;

  return isValid;
}

// Validation event listeners
DOM.inputFullName.addEventListener("input", validateRegistrationForm);
DOM.inputExamNo.addEventListener("input", validateRegistrationForm);
DOM.selectDepartment.addEventListener("change", validateRegistrationForm);
Array.from(DOM.genderRadios).forEach(radio => radio.addEventListener("change", validateRegistrationForm));
DOM.checkboxAgree.addEventListener("change", validateRegistrationForm);

DOM.btnBackToWelcome.addEventListener("click", () => {
  switchScreen("welcome");
});

DOM.formRegistration.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!validateRegistrationForm()) return;

  appState.candidate.isCompleted = true;
  saveCandidateProfile();
  updateHeaderCandidateBadge();

  // Proceed directly to Subject Selection
  switchScreen("subjects");
});

/* --------------------------------------------------------------------------
   9. SCREEN 3 LOGIC: SUBJECT SELECTION
   -------------------------------------------------------------------------- */

DOM.subjectCards.forEach((card) => {
  const subjectKey = card.getAttribute("data-subject");

  // Allow clicking anywhere on card or pressing Enter/Space
  const handleSelect = () => {
    openSubjectModules(subjectKey);
  };

  card.addEventListener("click", handleSelect);
  card.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleSelect();
    }
  });
});

/**
 * Navigates into the Module Selection screen for the chosen subject.
 * @param {string} subjectKey 
 */
function openSubjectModules(subjectKey) {
  if (!appState.isDataLoaded) {
    alert("⚠️ Questions are still loading. If running offline directly in a browser, please select 'fcsc_quiz_modules.json' in the yellow alert banner above.");
    return;
  }

  const subject = appState.subjects[subjectKey];
  if (!subject) {
    alert(`Subject data for "${subjectKey}" not found.`);
    return;
  }

  appState.currentSubjectKey = subjectKey;

  // Update Module Screen Header
  DOM.moduleSubjectPill.textContent = subject.title;
  DOM.modulesHeading.textContent = `${subject.title} Modules`;
  DOM.moduleSelectionDesc.textContent = `Choose a 25-question module below to begin practicing. ${subject.description}`;

  // Render Module Cards (25 questions each)
  renderModuleCards(subject);

  switchScreen("modules");
}

/* --------------------------------------------------------------------------
   10. SCREEN 4 LOGIC: MODULE SELECTION (25-QUESTION MODULES)
   -------------------------------------------------------------------------- */

/**
 * Renders module cards dynamically from the subject's modules array.
 * @param {Subject} subject 
 */
function renderModuleCards(subject) {
  DOM.moduleCardsContainer.innerHTML = "";

  subject.modules.forEach((mod, modIdx) => {
    const card = document.createElement("div");
    card.className = "module-card";
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    card.setAttribute("aria-label", `Select Module ${mod.module}: Questions ${mod.question_range}`);

    card.innerHTML = `
      <div>
        <div class="module-card-header">
          <span class="module-num-badge">Module ${mod.module}</span>
          <span class="module-count-badge">${mod.question_count} Questions</span>
        </div>
        <h3 class="module-range-title">Questions ${mod.question_range}</h3>
        <p class="module-desc">
          Official FCSC ${subject.title} questions ${mod.question_range}. Ideal for practicing single-click mouse answer selection.
        </p>
      </div>
      <div class="module-card-action">
        <button type="button" class="btn btn-primary module-btn">
          Start Module ${mod.module} ➔
        </button>
      </div>
    `;

    const startModule = () => {
      launchModuleExam(subject.key, modIdx);
    };

    card.addEventListener("click", startModule);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        startModule();
      }
    });

    DOM.moduleCardsContainer.appendChild(card);
  });
}

DOM.btnBackToSubjects.addEventListener("click", () => {
  switchScreen("subjects");
});

/* --------------------------------------------------------------------------
   11. SCREEN 5 LOGIC: 25-QUESTION QUIZ ENGINE
   -------------------------------------------------------------------------- */

/**
 * Launches the 25-question exam for a specific module.
 * @param {string} subjectKey 
 * @param {number} moduleIndex 
 */
function launchModuleExam(subjectKey, moduleIndex) {
  const subject = appState.subjects[subjectKey];
  if (!subject || !subject.modules[moduleIndex]) return;

  const modData = subject.modules[moduleIndex];

  appState.currentSubjectKey = subjectKey;
  appState.currentModuleIndex = moduleIndex;
  appState.currentQuestions = modData.questions;
  appState.currentQuestionIndex = 0;
  appState.answers = {};
  appState.isExamSubmitted = false;
  appState.timeRemainingSeconds = appState.totalTimeSeconds;

  // Candidate Mini Profile in Top Exam Bar
  DOM.displayCandidateName.textContent = appState.candidate.fullName || "Candidate";
  DOM.displayCandidateExamNo.textContent = appState.candidate.examNo || "FCSC/2026/0000";
  const avatarChar = (appState.candidate.fullName || "C").trim().charAt(0).toUpperCase();
  DOM.candidateAvatar.textContent = avatarChar;

  // Active Module Pill
  DOM.displayExamSubjectModule.textContent = `${subject.title} • Module ${modData.module} (${modData.question_range})`;

  // Build question palette for the 25 questions
  renderQuestionPalette();

  // Render first question
  renderCurrentQuestion();

  // Launch countdown timer
  startExamTimer();

  // Switch to exam room
  switchScreen("exam");
}

/**
 * Renders the question number buttons (1 to 25) in the sidebar palette.
 */
function renderQuestionPalette() {
  DOM.paletteGrid.innerHTML = "";
  const total = appState.currentQuestions.length;

  for (let i = 0; i < total; i++) {
    const paletteBtn = document.createElement("button");
    paletteBtn.type = "button";
    paletteBtn.className = "palette-btn";
    paletteBtn.id = `palette-btn-${i}`;
    paletteBtn.textContent = (i + 1).toString();
    paletteBtn.setAttribute("aria-label", `Jump to Question ${i + 1}`);

    paletteBtn.addEventListener("click", () => {
      navigateToQuestion(i);
    });

    DOM.paletteGrid.appendChild(paletteBtn);
  }

  updatePaletteVisualState();
}

/**
 * Updates visual status (current, answered, unanswered) across palette buttons.
 */
function updatePaletteVisualState() {
  const total = appState.currentQuestions.length;

  for (let i = 0; i < total; i++) {
    const btn = document.getElementById(`palette-btn-${i}`);
    if (!btn) continue;

    btn.classList.remove("current", "answered");

    if (appState.answers.hasOwnProperty(i)) {
      btn.classList.add("answered");
    }

    if (i === appState.currentQuestionIndex) {
      btn.classList.add("current");
    }
  }

  updateExamProgressMetrics();
}

/**
 * Updates progress indicators: "Question X of 25", answered count, and progress bar.
 */
function updateExamProgressMetrics() {
  const total = appState.currentQuestions.length;
  const answeredCount = Object.keys(appState.answers).length;
  const percent = total > 0 ? Math.round((answeredCount / total) * 100) : 0;

  DOM.labelQuestionNumber.textContent = `Question ${appState.currentQuestionIndex + 1} of ${total}`;
  DOM.labelAnsweredCount.textContent = `${answeredCount} of ${total} answered`;
  DOM.examProgressFill.style.width = `${percent}%`;
}

/**
 * Renders the active question and its 4 options (A, B, C, D).
 * Preserves the selected option across navigation.
 */
function renderCurrentQuestion() {
  const currentIdx = appState.currentQuestionIndex;
  const qData = appState.currentQuestions[currentIdx];
  if (!qData) return;

  const subject = appState.subjects[appState.currentSubjectKey];
  const modData = subject.modules[appState.currentModuleIndex];
  const optionLetters = ["A", "B", "C", "D"];

  // Update Category Badge & Prompt Text
  DOM.questionCategory.textContent = `${subject.title} • Module ${modData.module} (Q${currentIdx + 1} of 25)`;
  DOM.questionTitle.textContent = `${currentIdx + 1}. ${qData.question}`;

  // Clear previous options
  DOM.optionsForm.innerHTML = "";

  // Check if candidate already has a saved answer for this question
  const savedAnswerLetter = appState.answers[currentIdx];

  // Render 4 Options: A, B, C, D
  optionLetters.forEach((letter) => {
    const isChecked = savedAnswerLetter === letter;

    // Get option text from JSON or provide clean fallback if key was missing from OCR extraction
    let optionText = "";
    if (qData.options && qData.options[letter]) {
      optionText = qData.options[letter];
    } else {
      // If OCR had options embedded inside prompt string or missing in map
      optionText = `Option ${letter}`;
    }

    const labelCard = document.createElement("label");
    labelCard.className = `option-card-label ${isChecked ? "selected" : ""}`;
    labelCard.htmlFor = `opt-${currentIdx}-${letter}`;

    // Hidden accessible radio input
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = `question-${currentIdx}-options`;
    radio.id = `opt-${currentIdx}-${letter}`;
    radio.value = letter;
    radio.checked = isChecked;

    // Letter badge (A, B, C, D)
    const badge = document.createElement("span");
    badge.className = "option-badge-letter";
    badge.textContent = letter;

    // Option text span
    const textSpan = document.createElement("span");
    textSpan.className = "option-text";
    textSpan.textContent = optionText;

    // Option selection listener
    radio.addEventListener("change", () => {
      handleOptionSelected(currentIdx, letter);
    });

    labelCard.appendChild(radio);
    labelCard.appendChild(badge);
    labelCard.appendChild(textSpan);
    DOM.optionsForm.appendChild(labelCard);
  });

  // Navigation button states
  DOM.btnPrevQuestion.disabled = currentIdx === 0;

  // Final question button label
  if (currentIdx === appState.currentQuestions.length - 1) {
    DOM.btnNextQuestion.textContent = "Finish & Review ▶";
  } else {
    DOM.btnNextQuestion.textContent = "Next Question ▶";
  }

  updatePaletteVisualState();
}

/**
 * Records candidate's answer selection and updates option styling.
 * @param {number} questionIndex 
 * @param {string} selectedLetter ('A', 'B', 'C', 'D')
 */
function handleOptionSelected(questionIndex, selectedLetter) {
  appState.answers[questionIndex] = selectedLetter;

  // Update visual selection across option cards
  const cards = DOM.optionsForm.querySelectorAll(".option-card-label");
  const optionLetters = ["A", "B", "C", "D"];

  cards.forEach((card, idx) => {
    if (optionLetters[idx] === selectedLetter) {
      card.classList.add("selected");
    } else {
      card.classList.remove("selected");
    }
  });

  updatePaletteVisualState();
}

/**
 * Clears selected answer for the current question.
 */
DOM.btnClearAnswer.addEventListener("click", () => {
  const currentIdx = appState.currentQuestionIndex;
  if (appState.answers.hasOwnProperty(currentIdx)) {
    delete appState.answers[currentIdx];
  }

  const radios = DOM.optionsForm.querySelectorAll('input[type="radio"]');
  radios.forEach(r => { r.checked = false; });

  const cards = DOM.optionsForm.querySelectorAll(".option-card-label");
  cards.forEach(card => card.classList.remove("selected"));

  updatePaletteVisualState();
});

/**
 * Navigates to a specific question index within the active module.
 * @param {number} newIndex 
 */
function navigateToQuestion(newIndex) {
  if (newIndex < 0 || newIndex >= appState.currentQuestions.length) return;
  appState.currentQuestionIndex = newIndex;
  renderCurrentQuestion();
}

// Next and Previous navigation listeners
DOM.btnPrevQuestion.addEventListener("click", () => {
  if (appState.currentQuestionIndex > 0) {
    navigateToQuestion(appState.currentQuestionIndex - 1);
  }
});

DOM.btnNextQuestion.addEventListener("click", () => {
  if (appState.currentQuestionIndex < appState.currentQuestions.length - 1) {
    navigateToQuestion(appState.currentQuestionIndex + 1);
  } else {
    // Reached end of 25 questions: open submit confirmation modal
    openSubmitConfirmationModal();
  }
});

/* --------------------------------------------------------------------------
   12. EXAM TIMER ENGINE
   -------------------------------------------------------------------------- */

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const mm = minutes.toString().padStart(2, "0");
  const ss = seconds.toString().padStart(2, "0");
  return `${mm}:${ss}`;
}

function startExamTimer() {
  clearInterval(appState.timerIntervalId);
  DOM.timerCard.classList.remove("timer-warning");
  DOM.timerDisplay.textContent = formatTime(appState.timeRemainingSeconds);

  appState.timerIntervalId = setInterval(() => {
    appState.timeRemainingSeconds -= 1;

    // Visual warning when less than 3 minutes (180 seconds) remaining
    if (appState.timeRemainingSeconds <= 180) {
      DOM.timerCard.classList.add("timer-warning");
    }

    // Time expired
    if (appState.timeRemainingSeconds <= 0) {
      clearInterval(appState.timerIntervalId);
      appState.timeRemainingSeconds = 0;
      DOM.timerDisplay.textContent = "00:00";
      alert("⏰ Time is up! Your module examination will now be submitted automatically.");
      closeSubmitConfirmationModal();
      finishAndSubmitExam();
      return;
    }

    DOM.timerDisplay.textContent = formatTime(appState.timeRemainingSeconds);
  }, 1000);
}

/* --------------------------------------------------------------------------
   13. SUBMISSION CONFIRMATION MODAL
   -------------------------------------------------------------------------- */

function openSubmitConfirmationModal() {
  const total = appState.currentQuestions.length;
  const answered = Object.keys(appState.answers).length;
  const remaining = total - answered;

  DOM.modalStatTotal.textContent = total.toString();
  DOM.modalStatAnswered.textContent = answered.toString();
  DOM.modalStatRemaining.textContent = remaining.toString();

  DOM.submitModal.removeAttribute("hidden");
  DOM.btnModalConfirm.focus();
}

function closeSubmitConfirmationModal() {
  DOM.submitModal.setAttribute("hidden", "true");
}

DOM.btnTriggerSubmit.addEventListener("click", openSubmitConfirmationModal);
DOM.btnModalCancel.addEventListener("click", closeSubmitConfirmationModal);

DOM.btnModalConfirm.addEventListener("click", () => {
  closeSubmitConfirmationModal();
  finishAndSubmitExam();
});

DOM.submitModal.addEventListener("click", (e) => {
  if (e.target === DOM.submitModal) {
    closeSubmitConfirmationModal();
  }
});

/* --------------------------------------------------------------------------
   14. SCREEN 6 LOGIC: RESULTS SCREEN & REVIEW MODE
   -------------------------------------------------------------------------- */

/**
 * Calculates candidate score, compiles answer analysis, and displays Result Slip.
 */
function finishAndSubmitExam() {
  clearInterval(appState.timerIntervalId);
  appState.isExamSubmitted = true;

  const totalQuestions = appState.currentQuestions.length;
  const timeSpentSeconds = appState.totalTimeSeconds - appState.timeRemainingSeconds;
  const formattedTimeSpent = formatTime(timeSpentSeconds);

  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;

  appState.currentQuestions.forEach((q, index) => {
    const candidateAnswer = appState.answers[index];
    if (candidateAnswer === undefined) {
      unansweredCount += 1;
    } else if (candidateAnswer.trim().toUpperCase() === q.answer.trim().toUpperCase()) {
      correctCount += 1;
    } else {
      wrongCount += 1;
    }
  });

  const percentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  const subject = appState.subjects[appState.currentSubjectKey];
  const modData = subject.modules[appState.currentModuleIndex];

  // Populate Candidate Details
  DOM.resultCandidateName.textContent = appState.candidate.fullName || "Candidate";
  DOM.resultCandidateExamNo.textContent = appState.candidate.examNo || "FCSC/2026/0000";
  DOM.resultSubjectModule.textContent = `${subject.title} • Module ${modData.module} (${modData.question_range})`;
  DOM.resultTimeSpent.textContent = formattedTimeSpent;

  // Populate Score Badges (/25)
  DOM.resultScoreFraction.textContent = `${correctCount} / ${totalQuestions}`;
  DOM.resultScorePercent.textContent = `${percentage}%`;
  DOM.resultCorrectCount.textContent = correctCount.toString();
  DOM.resultWrongCount.textContent = wrongCount.toString();
  DOM.resultUnansweredCount.textContent = unansweredCount.toString();

  // Encouraging summary statement
  if (percentage >= 80) {
    DOM.resultsSummaryStatement.innerHTML = `🎉 <strong>Excellent Score!</strong> You scored ${percentage}% on this module. You demonstrated great mouse navigation and strong test proficiency.`;
  } else if (percentage >= 50) {
    DOM.resultsSummaryStatement.innerHTML = `👍 <strong>Good Effort!</strong> You scored ${percentage}%. Click "Review Answers" below to inspect correct answers and build further mastery.`;
  } else {
    DOM.resultsSummaryStatement.innerHTML = `📖 <strong>Keep Practicing!</strong> You scored ${percentage}%. CBT mouse training takes repetition. Review the questions below and try again!`;
  }

  // Populate Detailed Review List
  renderAnswersReviewList();

  // Switch to Results Screen
  switchScreen("results");
}

/**
 * Builds the question-by-question review cards showing candidate answer vs
 * official correct answer with highlighted choices.
 */
function renderAnswersReviewList() {
  DOM.reviewQuestionsList.innerHTML = "";
  const optionLetters = ["A", "B", "C", "D"];
  const subject = appState.subjects[appState.currentSubjectKey];

  appState.currentQuestions.forEach((q, qIndex) => {
    const candidateAnswer = appState.answers[qIndex];
    const isAnswered = candidateAnswer !== undefined;
    const isCorrect = isAnswered && (candidateAnswer.trim().toUpperCase() === q.answer.trim().toUpperCase());

    const card = document.createElement("div");
    card.className = `review-item-card ${isCorrect ? "correct" : isAnswered ? "wrong" : ""}`;

    // Header with status badge
    let badgeHtml = "";
    if (isCorrect) {
      badgeHtml = `<span class="review-badge correct">✔ Correct (+1)</span>`;
    } else if (isAnswered) {
      badgeHtml = `<span class="review-badge wrong">✖ Incorrect (0)</span>`;
    } else {
      badgeHtml = `<span class="review-badge skipped">⚪ Unattempted</span>`;
    }

    const reviewHeader = document.createElement("div");
    reviewHeader.className = "review-header";
    reviewHeader.innerHTML = `
      <span class="review-qnum">Question ${qIndex + 1} of 25 (${subject.title})</span>
      ${badgeHtml}
    `;

    // Prompt
    const promptEl = document.createElement("p");
    promptEl.className = "review-prompt";
    promptEl.textContent = q.question;

    // Options breakdown
    const choicesContainer = document.createElement("div");
    choicesContainer.className = "review-choices";

    optionLetters.forEach((letter) => {
      const line = document.createElement("div");
      line.className = "review-choice-line";

      const optText = (q.options && q.options[letter]) ? q.options[letter] : `Option ${letter}`;
      const letterBadge = `<strong>${letter}.</strong>`;

      if (letter === q.answer.trim().toUpperCase()) {
        line.classList.add("target-correct");
        line.innerHTML = `${letterBadge} ${optText} &nbsp; <em>(Official Correct Answer ✔)</em>`;
      } else if (letter === candidateAnswer) {
        line.classList.add("selected-wrong");
        line.innerHTML = `${letterBadge} ${optText} &nbsp; <em>(Your Selection ✖)</em>`;
      } else {
        line.innerHTML = `${letterBadge} ${optText}`;
      }

      choicesContainer.appendChild(line);
    });

    card.appendChild(reviewHeader);
    card.appendChild(promptEl);
    card.appendChild(choicesContainer);

    // If source information or page exists
    if (q.source_page) {
      const explanationBox = document.createElement("div");
      explanationBox.className = "review-explanation";
      explanationBox.innerHTML = `<strong>Official Document Reference:</strong> Federal Civil Service Commission Recruitment Past Questions (Source Page: ${q.source_page}).`;
      card.appendChild(explanationBox);
    }

    DOM.reviewQuestionsList.appendChild(card);
  });
}

// Result Screen Action Buttons
DOM.btnReviewAnswers.addEventListener("click", () => {
  DOM.reviewSectionTarget.scrollIntoView({ behavior: "smooth" });
});

DOM.btnChooseModule.addEventListener("click", () => {
  openSubjectModules(appState.currentSubjectKey);
});

DOM.btnBottomChooseModule.addEventListener("click", () => {
  openSubjectModules(appState.currentSubjectKey);
});

DOM.btnChooseSubject.addEventListener("click", () => {
  switchScreen("subjects");
});

DOM.btnBottomChooseSubject.addEventListener("click", () => {
  switchScreen("subjects");
});

DOM.btnRetakeModule.addEventListener("click", () => {
  launchModuleExam(appState.currentSubjectKey, appState.currentModuleIndex);
});

/* --------------------------------------------------------------------------
   15. INITIALIZATION ON PAGE LOAD
   -------------------------------------------------------------------------- */
document.addEventListener("DOMContentLoaded", () => {
  // Load candidate profile from localStorage
  loadCandidateProfile();

  // Load question bank from JSON
  loadQuizData();

  // Start on Screen 1: Welcome
  switchScreen("welcome");
});
