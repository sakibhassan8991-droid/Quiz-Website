// State Management
const state = {
  apiKey: '',
  resolvedModels: ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'], // Fallback defaults
  currentQuiz: null,
  currentQuestionIndex: 0,
  selectedOptionIndex: null,
  userAnswers: [],
  quizStartTime: null,
  timerInterval: null,
  timeLeft: 30,
  totalQuestions: 5,
  isReviewingMode: false,
  history: []
};

// DOM Elements
const screens = {
  apiSetup: document.getElementById('screenApiSetup'),
  quizConfig: document.getElementById('screenQuizConfig'),
  loading: document.getElementById('screenLoading'),
  quizPlay: document.getElementById('screenQuizPlay'),
  results: document.getElementById('screenResults')
};

const elements = {
  apiKeyInput: document.getElementById('apiKeyInput'),
  btnSaveKey: document.getElementById('btnSaveKey'),
  btnResetKey: document.getElementById('btnResetKey'),
  apiStatusPill: document.getElementById('apiStatusPill'),
  apiStatusDot: document.getElementById('apiStatusDot'),
  apiStatusText: document.getElementById('apiStatusText'),
  
  formQuizConfig: document.getElementById('formQuizConfig'),
  quizTopic: document.getElementById('quizTopic'),
  quizQuantity: document.getElementById('quizQuantity'),
  quizDifficulty: document.getElementById('quizDifficulty'),
  quizType: document.getElementById('quizType'),
  quizTone: document.getElementById('quizTone'),
  btnGenerateQuiz: document.getElementById('btnGenerateQuiz'),
  
  loadingStatusMsg: document.getElementById('loadingStatusMsg'),
  
  currentQuestionNum: document.getElementById('currentQuestionNum'),
  totalQuestionsNum: document.getElementById('totalQuestionsNum'),
  timerCountdown: document.getElementById('timerCountdown'),
  quizTimerBox: document.getElementById('quizTimerBox'),
  progressBarFill: document.getElementById('progressBarFill'),
  questionText: document.getElementById('questionText'),
  optionsContainer: document.getElementById('optionsContainer'),
  btnNextQuestion: document.getElementById('btnNextQuestion'),
  
  scoreBadgeText: document.getElementById('scoreBadgeText'),
  resultsRadialFill: document.getElementById('resultsRadialFill'),
  resultsPercentageText: document.getElementById('resultsPercentageText'),
  scoreSummaryText: document.getElementById('scoreSummaryText'),
  quizPerformanceDesc: document.getElementById('quizPerformanceDesc'),
  resultTopicVal: document.getElementById('resultTopicVal'),
  resultDifficultyVal: document.getElementById('resultDifficultyVal'),
  resultTimeVal: document.getElementById('resultTimeVal'),
  resultAccuracyVal: document.getElementById('resultAccuracyVal'),
  reviewQuestionsContainer: document.getElementById('reviewQuestionsContainer'),
  btnExportQuiz: document.getElementById('btnExportQuiz'),
  btnResultsRestart: document.getElementById('btnResultsRestart'),
  
  btnShowHistory: document.getElementById('btnShowHistory'),
  btnCloseHistory: document.getElementById('btnCloseHistory'),
  historyModalOverlay: document.getElementById('historyModalOverlay'),
  historyItemsContainer: document.getElementById('historyItemsContainer'),
  
  toastContainer: document.getElementById('toastContainer')
};

// Loading Screen Step Messages
const LOADING_STEPS = [
  "Connecting to Gemini API...",
  "Consulting the knowledge bases...",
  "Brainstorming questions...",
  "Structuring answer choices...",
  "Adding incorrect distractors...",
  "Drafting educational explanations...",
  "Fine-tuning difficulty curve...",
  "Almost ready, setting up your canvas..."
];

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  loadApiKey();
  loadHistory();
  setupEventListeners();
});

// Load API Key from LocalStorage
function loadApiKey() {
  const savedKey = localStorage.getItem('gemini_api_key');
  if (savedKey) {
    state.apiKey = savedKey;
    elements.apiKeyInput.value = savedKey;
    updateApiStatus(true);
    navigateTo('quizConfig');
    elements.btnResetKey.style.display = 'inline-flex';
    // Asynchronously pull available models for the key
    refreshModelsList(savedKey);
  } else {
    updateApiStatus(false);
    navigateTo('apiSetup');
    elements.btnResetKey.style.display = 'none';
  }
}

// Load Quiz History from LocalStorage
function loadHistory() {
  const savedHistory = localStorage.getItem('quiz_history');
  if (savedHistory) {
    try {
      state.history = JSON.parse(savedHistory);
    } catch (e) {
      state.history = [];
    }
  }
  renderHistory();
}

// Update Header API Indicator
function updateApiStatus(active) {
  if (active) {
    elements.apiStatusDot.classList.add('active');
    elements.apiStatusText.textContent = 'API Connected';
  } else {
    elements.apiStatusDot.classList.remove('active');
    elements.apiStatusText.textContent = 'API Offline';
  }
}

// SPA Screen Router
function navigateTo(screenId) {
  Object.keys(screens).forEach(id => {
    if (id === screenId) {
      screens[id].style.display = 'block';
      // Trigger animations
      setTimeout(() => {
        screens[id].classList.add('active');
      }, 50);
    } else {
      screens[id].classList.remove('active');
      screens[id].style.display = 'none';
    }
  });
}

// Event Listeners setup
function setupEventListeners() {
  // API key save
  elements.btnSaveKey.addEventListener('click', handleSaveApiKey);
  
  // API key delete
  elements.btnResetKey.addEventListener('click', handleResetApiKey);
  
  // Quiz Generate Form
  elements.formQuizConfig.addEventListener('submit', handleQuizGeneration);
  
  // Next/Submit Action Button in Quiz
  elements.btnNextQuestion.addEventListener('click', handleQuizAction);
  
  // Reset Results Button
  elements.btnResultsRestart.addEventListener('click', () => {
    navigateTo('quizConfig');
  });
  
  // Export quiz data to JSON file
  elements.btnExportQuiz.addEventListener('click', handleExportQuiz);
  
  // History Modal trigger
  elements.btnShowHistory.addEventListener('click', () => {
    elements.historyModalOverlay.classList.add('active');
  });
  
  elements.btnCloseHistory.addEventListener('click', () => {
    elements.historyModalOverlay.classList.remove('active');
  });
  
  elements.historyModalOverlay.addEventListener('click', (e) => {
    if (e.target === elements.historyModalOverlay) {
      elements.historyModalOverlay.classList.remove('active');
    }
  });
}

// Toast Notification Engine
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  let iconSvg = '';
  if (type === 'success') {
    iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14m1-1.06L12 13.06 9.69 10.75"/></svg>`;
  } else if (type === 'error') {
    iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`;
  } else {
    iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`;
  }
  
  toast.innerHTML = `${iconSvg} <span>${message}</span>`;
  elements.toastContainer.appendChild(toast);
  
  // trigger animation
  setTimeout(() => toast.classList.add('show'), 10);
  
  // autohide
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 4000);
}

// Save API Key Handler
async function handleSaveApiKey() {
  const key = elements.apiKeyInput.value.trim();
  if (!key) {
    showToast('Please enter a valid API Key', 'error');
    return;
  }
  
  elements.btnSaveKey.disabled = true;
  elements.btnSaveKey.innerHTML = 'Validating... <span class="status-dot active"></span>';
  
  const isValid = await validateApiKey(key);
  
  if (isValid) {
    state.apiKey = key;
    localStorage.setItem('gemini_api_key', key);
    await refreshModelsList(key);
    updateApiStatus(true);
    showToast('API Key saved and validated successfully!', 'success');
    elements.btnResetKey.style.display = 'inline-flex';
    navigateTo('quizConfig');
  } else {
    showToast('Validation failed. Please verify your Gemini API Key.', 'error');
    elements.btnSaveKey.disabled = false;
    elements.btnSaveKey.innerHTML = 'Save Key & Continue <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>';
  }
}

// Delete API Key Handler
function handleResetApiKey() {
  if (confirm('Are you sure you want to remove your Gemini API Key? This will sign you out.')) {
    localStorage.removeItem('gemini_api_key');
    state.apiKey = '';
    elements.apiKeyInput.value = '';
    updateApiStatus(false);
    elements.btnResetKey.style.display = 'none';
    showToast('API Key removed.', 'info');
    navigateTo('apiSetup');
    // Restore button text
    elements.btnSaveKey.disabled = false;
    elements.btnSaveKey.innerHTML = 'Save Key & Continue <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>';
  }
}

// Dynamically fetch available models from Google Generative Language API
async function fetchAvailableModels(key) {
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${key}`;
    const response = await fetch(url);
    if (response.ok) {
      const data = await response.json();
      if (data.models && data.models.length > 0) {
        // Filter only models that support content generation
        const found = data.models
          .filter(m => m.supportedGenerationMethods && m.supportedGenerationMethods.includes('generateContent'))
          .map(m => m.name.replace('models/', ''));
        
        console.log("Dynamically discovered models:", found);
        return found;
      }
    }
  } catch (error) {
    console.error("Error fetching available models:", error);
  }
  return [];
}

// Compile a sorted list of candidate models (priority first, followed by others discovered)
async function getModelsList(key) {
  const discovered = await fetchAvailableModels(key);
  const priority = [
    'gemini-2.5-flash', 
    'gemini-2.0-flash', 
    'gemini-1.5-flash-8b', 
    'gemini-1.5-flash', 
    'gemini-1.5-pro',
    'gemini-2.0-flash-lite'
  ];
  
  if (discovered.length === 0) {
    return priority;
  }
  
  const ordered = [];
  // Add priority models if they are supported by the key
  priority.forEach(p => {
    if (discovered.includes(p)) {
      ordered.push(p);
    }
  });
  
  // Add any other discovered models that support generation
  discovered.forEach(d => {
    if (!ordered.includes(d)) {
      ordered.push(d);
    }
  });
  
  return ordered;
}

// Refresh the state's resolved model list
async function refreshModelsList(key) {
  state.resolvedModels = await getModelsList(key);
  console.log("Resolved API models list for generation:", state.resolvedModels);
}

// Helper function to call Gemini API with automatic model fallbacks (resilient to deprecations and server overload)
async function callGeminiAPI(endpoint, key, payload) {
  const models = state.resolvedModels || ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];
  let lastError = null;
  
  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:${endpoint}?key=${key}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });
      
      // If the response is successful (2xx), or is a client error that fallback cannot fix
      // (such as 400 Bad Request or 403 Forbidden/Invalid API key), return it.
      // If it is 404 (not found), 429 (rate limited), or 5xx (server error/high demand), try the next model.
      if (response.ok || (response.status !== 404 && response.status !== 429 && response.status < 500)) {
        return response;
      }
      
      const errorText = await response.text().catch(() => '');
      const errorMsg = `Model ${model} failed with status ${response.status}: ${errorText}`;
      console.warn(errorMsg);
      lastError = new Error(`Gemini API Error (HTTP ${response.status}): ${errorText || response.statusText}`);
    } catch (error) {
      console.warn(`Fetch error for model ${model}:`, error);
      lastError = error;
    }
  }
  
  throw lastError || new Error("All configured Gemini models failed to process the request.");
}

// Test Gemini API Key Validation
async function validateApiKey(key) {
  try {
    // Send a very small validation prompt to check key credentials
    const payload = {
      contents: [{
        parts: [{ text: "Hello. Answer in exactly one word." }]
      }],
      generationConfig: {
        maxOutputTokens: 5
      }
    };
    
    const response = await callGeminiAPI('generateContent', key, payload);
    
    if (response.ok) {
      const data = await response.json();
      return !!(data.candidates && data.candidates[0]);
    }
    return false;
  } catch (error) {
    console.error('API Verification error:', error);
    return false;
  }
}

// Generate Quiz Form Submission Handler
async function handleQuizGeneration() {
  const topic = elements.quizTopic.value.trim();
  const quantity = parseInt(elements.quizQuantity.value);
  const difficulty = elements.quizDifficulty.value;
  const style = elements.quizType.value;
  const tone = elements.quizTone.value;
  
  if (!topic) {
    showToast('Please enter a quiz topic', 'error');
    return;
  }
  
  if (!state.apiKey) {
    showToast('API Key missing. Please set it up first.', 'error');
    navigateTo('apiSetup');
    return;
  }
  
  navigateTo('loading');
  
  // Cycle loading step messages
  let stepIndex = 0;
  elements.loadingStatusMsg.textContent = LOADING_STEPS[stepIndex];
  const stepInterval = setInterval(() => {
    stepIndex = (stepIndex + 1) % LOADING_STEPS.length;
    elements.loadingStatusMsg.textContent = LOADING_STEPS[stepIndex];
  }, 1800);
  
  try {
    const quiz = await fetchQuizFromAI(topic, quantity, difficulty, style, tone);
    clearInterval(stepInterval);
    
    if (quiz && quiz.questions && quiz.questions.length > 0) {
      // Store current quiz states
      state.currentQuiz = quiz;
      state.totalQuestions = quiz.questions.length;
      state.currentQuestionIndex = 0;
      state.selectedOptionIndex = null;
      state.userAnswers = [];
      state.isReviewingMode = false;
      state.quizStartTime = Date.now();
      
      showToast('Quiz generated successfully!', 'success');
      startQuizPlay();
    } else {
      throw new Error("Invalid structure returned from Gemini API");
    }
  } catch (error) {
    clearInterval(stepInterval);
    console.error('Quiz Generation Error:', error);
    showToast('Failed to generate quiz: ' + error.message, 'error');
    navigateTo('quizConfig');
  }
}

// Call Gemini API to fetch Structured Quiz JSON
async function fetchQuizFromAI(topic, quantity, difficulty, style, tone) {
  // Specify JSON Output schema for Gemini API
  const responseSchema = {
    type: "OBJECT",
    properties: {
      title: { type: "STRING" },
      description: { type: "STRING" },
      questions: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            question: { type: "STRING" },
            options: {
              type: "ARRAY",
              items: { type: "STRING" }
            },
            correctAnswerIndex: { type: "INTEGER" },
            explanation: { type: "STRING" }
          },
          required: ["question", "options", "correctAnswerIndex", "explanation"]
        }
      }
    },
    required: ["title", "description", "questions"]
  };

  const systemInstructions = `You are a master educator and trivia compiler. You build highly engaging and scientifically accurate quizzes.
Generate a structured quiz about: "${topic}" conforming strictly to the requested difficulty, format, count and tone.

Guidelines:
- Topic: ${topic}
- Questions count: exactly ${quantity} questions.
- Difficulty: ${difficulty}
- Question type: ${style} (Provide exactly 4 options for multiple-choice questions, and exactly 2 options ("True" and "False") for true-false format).
- Tone: ${tone} style (Casual, formal, academic or humorous).
- Explanations: Make the "explanation" key highly informative. Describe WHY the correct index is correct and WHY other distractors are wrong in a educational, friendly voice.
- Double-check that correctIndex accurately corresponds to the correct option index (0-indexed).`;

  const payload = {
    contents: [{
      parts: [{ text: systemInstructions }]
    }],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: responseSchema,
      temperature: 0.7
    }
  };

  try {
    const response = await callGeminiAPI('generateContent', state.apiKey, payload);

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Gemini API Error (HTTP ${response.status}): ${errorText}`);
    }

    const data = await response.json();
    
    // Extract generated text block
    if (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts[0]) {
      const textResponse = data.candidates[0].content.parts[0].text;
      return JSON.parse(textResponse);
    } else {
      throw new Error("Gemini returned an empty candidate list.");
    }
  } catch (error) {
    throw error;
  }
}

// Start playing the quiz
function startQuizPlay() {
  navigateTo('quizPlay');
  renderQuestion();
}

// Render active question details
function renderQuestion() {
  // Clear previous states
  state.selectedOptionIndex = null;
  elements.btnNextQuestion.disabled = true;
  elements.btnNextQuestion.querySelector('span').textContent = 'Submit Answer';
  
  // Set question meta info
  elements.currentQuestionNum.textContent = state.currentQuestionIndex + 1;
  elements.totalQuestionsNum.textContent = state.totalQuestions;
  
  // Update progress bar
  const progressPercent = ((state.currentQuestionIndex) / state.totalQuestions) * 100;
  elements.progressBarFill.style.width = `${progressPercent}%`;
  
  const questionObj = state.currentQuiz.questions[state.currentQuestionIndex];
  elements.questionText.textContent = questionObj.question;
  
  // Render options list
  elements.optionsContainer.innerHTML = '';
  questionObj.options.forEach((optionText, index) => {
    const btn = document.createElement('button');
    btn.className = 'option-btn';
    btn.innerHTML = `
      <span>${escapeHtml(optionText)}</span>
      <span class="option-letter">${String.fromCharCode(65 + index)}</span>
    `;
    
    btn.addEventListener('click', () => selectOption(index));
    elements.optionsContainer.appendChild(btn);
  });
  
  // Reset and start countdown timer
  startCountdown();
}

// Countdown Timer logic
function startCountdown() {
  clearInterval(state.timerInterval);
  state.timeLeft = 30; // 30 seconds per question
  updateTimerUI();
  
  state.timerInterval = setInterval(() => {
    state.timeLeft--;
    updateTimerUI();
    
    if (state.timeLeft <= 0) {
      clearInterval(state.timerInterval);
      handleTimeOut();
    }
  }, 1000);
}

// Update countdown view styles
function updateTimerUI() {
  elements.timerCountdown.textContent = `${state.timeLeft}s`;
  elements.quizTimerBox.className = 'timer-box';
  
  if (state.timeLeft <= 10 && state.timeLeft > 5) {
    elements.quizTimerBox.classList.add('warning');
  } else if (state.timeLeft <= 5) {
    elements.quizTimerBox.classList.add('danger');
  }
}

// Handle Option Select action
function selectOption(index) {
  if (state.isReviewingMode) return; // Prevent clicking after submitting
  
  state.selectedOptionIndex = index;
  
  // Highlight option
  const optionBtns = elements.optionsContainer.querySelectorAll('.option-btn');
  optionBtns.forEach((btn, idx) => {
    if (idx === index) {
      btn.classList.add('selected');
    } else {
      btn.classList.remove('selected');
    }
  });
  
  elements.btnNextQuestion.disabled = false;
}

// Handle submit or move forward button actions
function handleQuizAction() {
  const isSubmitState = elements.btnNextQuestion.querySelector('span').textContent === 'Submit Answer';
  
  if (isSubmitState) {
    // Grade the question
    clearInterval(state.timerInterval);
    state.isReviewingMode = true;
    
    const questionObj = state.currentQuiz.questions[state.currentQuestionIndex];
    const correctIdx = questionObj.correctAnswerIndex;
    
    // Store user's selected index
    state.userAnswers.push(state.selectedOptionIndex);
    
    // Update visual states for option buttons
    const optionBtns = elements.optionsContainer.querySelectorAll('.option-btn');
    optionBtns.forEach((btn, idx) => {
      btn.disabled = true; // disable clicks
      
      if (idx === correctIdx) {
        btn.style.borderColor = 'var(--success)';
        btn.style.backgroundColor = 'var(--success-glow)';
        btn.querySelector('.option-letter').style.backgroundColor = 'var(--success)';
        btn.querySelector('.option-letter').style.color = 'white';
      }
      
      if (idx === state.selectedOptionIndex && idx !== correctIdx) {
        btn.style.borderColor = 'var(--error)';
        btn.style.backgroundColor = 'var(--error-glow)';
        btn.querySelector('.option-letter').style.backgroundColor = 'var(--error)';
        btn.querySelector('.option-letter').style.color = 'white';
      }
    });
    
    // Render brief inline explanation if available
    const explanationDiv = document.createElement('div');
    explanationDiv.className = 'explanation-box';
    explanationDiv.innerHTML = `<strong>Explanation:</strong> ${escapeHtml(questionObj.explanation)}`;
    elements.optionsContainer.appendChild(explanationDiv);
    
    // Determine next step label
    const isLastQuestion = state.currentQuestionIndex === state.totalQuestions - 1;
    elements.btnNextQuestion.querySelector('span').textContent = isLastQuestion ? 'Finish & See Results' : 'Next Question';
  } else {
    // Move to next question or end quiz
    state.isReviewingMode = false;
    const isLastQuestion = state.currentQuestionIndex === state.totalQuestions - 1;
    
    if (isLastQuestion) {
      finishQuiz();
    } else {
      state.currentQuestionIndex++;
      renderQuestion();
    }
  }
}

// Handle Time Out scenario
function handleTimeOut() {
  state.isReviewingMode = true;
  state.selectedOptionIndex = -1; // -1 represents timeout / unanswered
  state.userAnswers.push(-1);
  
  const questionObj = state.currentQuiz.questions[state.currentQuestionIndex];
  const correctIdx = questionObj.correctAnswerIndex;
  
  // Highlight correct answer only
  const optionBtns = elements.optionsContainer.querySelectorAll('.option-btn');
  optionBtns.forEach((btn, idx) => {
    btn.disabled = true;
    if (idx === correctIdx) {
      btn.style.borderColor = 'var(--success)';
      btn.style.backgroundColor = 'var(--success-glow)';
      btn.querySelector('.option-letter').style.backgroundColor = 'var(--success)';
      btn.querySelector('.option-letter').style.color = 'white';
    }
  });
  
  // Show timeout note & explanation
  const timeoutDiv = document.createElement('div');
  timeoutDiv.className = 'explanation-box';
  timeoutDiv.style.borderLeftColor = 'var(--error)';
  timeoutDiv.innerHTML = `<span style="color: var(--error); font-weight: 700;">Time's Up!</span><br><strong>Explanation:</strong> ${escapeHtml(questionObj.explanation)}`;
  elements.optionsContainer.appendChild(timeoutDiv);
  
  // Toggle action button state
  elements.btnNextQuestion.disabled = false;
  const isLastQuestion = state.currentQuestionIndex === state.totalQuestions - 1;
  elements.btnNextQuestion.querySelector('span').textContent = isLastQuestion ? 'Finish & See Results' : 'Next Question';
  
  showToast("Time runs out for this question!", "warning");
}

// Finish Quiz and compile final marks
function finishQuiz() {
  clearInterval(state.timerInterval);
  
  const totalQuestions = state.totalQuestions;
  let correctCount = 0;
  
  state.currentQuiz.questions.forEach((q, idx) => {
    if (state.userAnswers[idx] === q.correctAnswerIndex) {
      correctCount++;
    }
  });
  
  const percentage = Math.round((correctCount / totalQuestions) * 100);
  const timeTakenSec = Math.round((Date.now() - state.quizStartTime) / 1000);
  const timeFormatted = formatTime(timeTakenSec);
  
  // Save Quiz to history
  const historyItem = {
    id: Date.now().toString(),
    topic: elements.quizTopic.value.trim() || state.currentQuiz.title,
    difficulty: elements.quizDifficulty.value,
    date: new Date().toLocaleDateString(undefined, {month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'}),
    score: correctCount,
    totalQuestions: totalQuestions,
    timeSpent: timeFormatted,
    quizData: state.currentQuiz,
    userAnswers: state.userAnswers
  };
  
  state.history.unshift(historyItem);
  localStorage.setItem('quiz_history', JSON.stringify(state.history));
  renderHistory();
  
  // Render results screen stats
  elements.resultTopicVal.textContent = historyItem.topic;
  elements.resultDifficultyVal.textContent = historyItem.difficulty;
  elements.resultTimeVal.textContent = timeFormatted;
  elements.resultAccuracyVal.textContent = `${percentage}%`;
  elements.scoreSummaryText.textContent = `Score: ${correctCount} / ${totalQuestions}`;
  
  // Set Radial Score Dial
  elements.resultsPercentageText.textContent = `${percentage}%`;
  const strokeDashoffset = 408 - (408 * percentage) / 100;
  elements.resultsRadialFill.style.strokeDashoffset = strokeDashoffset;
  
  // Select badge rating text
  if (percentage === 100) {
    elements.scoreBadgeText.textContent = "Perfect Score! 🌟";
    elements.quizPerformanceDesc.textContent = "You fully mastered this topic! Flawless knowledge representation.";
  } else if (percentage >= 80) {
    elements.scoreBadgeText.textContent = "Outstanding! 🚀";
    elements.quizPerformanceDesc.textContent = "Excellent depth of understanding. Keep up the amazing work.";
  } else if (percentage >= 50) {
    elements.scoreBadgeText.textContent = "Good Try! 👍";
    elements.quizPerformanceDesc.textContent = "A very solid attempt. Read the explanations to lock in the rest.";
  } else {
    elements.scoreBadgeText.textContent = "Keep Learning! 📚";
    elements.quizPerformanceDesc.textContent = "Quizzing is the best way to study. Review details below to grow.";
  }
  
  // Generate correction list cards
  renderCorrectionReview();
  navigateTo('results');
}

// Render dynamic review cards
function renderCorrectionReview() {
  elements.reviewQuestionsContainer.innerHTML = '';
  
  state.currentQuiz.questions.forEach((q, idx) => {
    const userAnswerIndex = state.userAnswers[idx];
    const isCorrect = userAnswerIndex === q.correctAnswerIndex;
    
    const reviewItem = document.createElement('div');
    reviewItem.className = 'review-item';
    
    let badgeText = isCorrect ? 'Correct' : 'Incorrect';
    if (userAnswerIndex === -1) badgeText = 'Timed Out';
    
    reviewItem.innerHTML = `
      <div class="review-item-header">
        <h4 class="review-question">${idx + 1}. ${escapeHtml(q.question)}</h4>
        <span class="correctness-badge ${isCorrect ? 'correct' : 'incorrect'}">${badgeText}</span>
      </div>
      <div class="review-options">
        ${q.options.map((optText, optIdx) => {
          let extraClass = '';
          if (optIdx === q.correctAnswerIndex) {
            extraClass = 'correct-answer';
          } else if (optIdx === userAnswerIndex) {
            extraClass = 'selected-incorrect';
          }
          return `<div class="review-option ${extraClass}">${String.fromCharCode(65 + optIdx)}. ${escapeHtml(optText)}</div>`;
        }).join('')}
      </div>
      <div class="explanation-box">
        <strong>Explanation:</strong> ${escapeHtml(q.explanation)}
      </div>
    `;
    
    elements.reviewQuestionsContainer.appendChild(reviewItem);
  });
}

// Render Saved Quiz Library
function renderHistory() {
  elements.historyItemsContainer.innerHTML = '';
  
  if (state.history.length === 0) {
    elements.historyItemsContainer.innerHTML = `<div class="empty-history-text">No quizzes generated yet. Once you complete your first quiz, it will show up here.</div>`;
    return;
  }
  
  state.history.forEach((item) => {
    const div = document.createElement('div');
    div.className = 'history-item';
    div.innerHTML = `
      <div class="history-info">
        <div class="history-title">${escapeHtml(item.topic)}</div>
        <div class="history-meta">
          <span>${item.date}</span>
          <span>&bull;</span>
          <span style="text-transform: capitalize;">${item.difficulty}</span>
          <span>&bull;</span>
          <span>${item.totalQuestions} Qs</span>
        </div>
      </div>
      
      <div class="history-actions">
        <span class="badge-history-score">${item.score} / ${item.totalQuestions}</span>
        <button class="btn btn-secondary btn-sm btn-retake" style="padding: 0.4rem 0.75rem; font-size:0.8rem;" title="Retake Quiz">
          Retake
        </button>
        <button class="btn btn-danger btn-sm btn-delete" style="padding: 0.4rem; border-radius: var(--radius-sm);" title="Delete Record">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
        </button>
      </div>
    `;
    
    // Retake action listener
    div.querySelector('.btn-retake').addEventListener('click', () => {
      elements.historyModalOverlay.classList.remove('active');
      state.currentQuiz = item.quizData;
      state.totalQuestions = item.quizData.questions.length;
      state.currentQuestionIndex = 0;
      state.selectedOptionIndex = null;
      state.userAnswers = [];
      state.isReviewingMode = false;
      state.quizStartTime = Date.now();
      
      showToast(`Loading: ${item.topic}`, 'info');
      startQuizPlay();
    });
    
    // Delete item action listener
    div.querySelector('.btn-delete').addEventListener('click', (e) => {
      e.stopPropagation();
      if (confirm('Delete this quiz from history?')) {
        deleteHistoryItem(item.id);
      }
    });
    
    elements.historyItemsContainer.appendChild(div);
  });
}

// Delete Quiz from LocalStorage History
function deleteHistoryItem(id) {
  state.history = state.history.filter(item => item.id !== id);
  localStorage.setItem('quiz_history', JSON.stringify(state.history));
  renderHistory();
  showToast('Quiz deleted from history.', 'info');
}

// Export quiz data to local JSON file
function handleExportQuiz() {
  if (!state.currentQuiz) return;
  
  const quizJson = JSON.stringify(state.currentQuiz, null, 2);
  const blob = new Blob([quizJson], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  
  // Format filename cleanly
  const filename = `${state.currentQuiz.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_quiz.json`;
  a.download = filename;
  
  document.body.appendChild(a);
  a.click();
  
  // Cleanup
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('Quiz exported successfully!', 'success');
}

// Format Seconds into readable mm:ss
function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s}s`;
  return `${m}m ${s}s`;
}

// Helper to escape HTML characters securely
function escapeHtml(text) {
  if (typeof text !== 'string') return text;
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
