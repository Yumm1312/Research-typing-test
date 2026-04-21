/* =============================================
   TypeFlow — Typing Test
   script.js
   ============================================= */

/* ---------- Word List ---------- */
const WORDS = [
  "the", "be", "to", "of", "and", "a", "in", "that", "have", "it",
  "for", "on", "with", "he", "as", "you", "do", "at", "this", "but",
  "his", "by", "from", "they", "we", "say", "her", "she", "or", "an",
  "will", "my", "one", "all", "would", "there", "their", "what", "so", "up",
  "out", "if", "about", "who", "get", "which", "go", "me", "when", "make"
];

/* ---------- State ---------- */
let words          = [...WORDS];
let currentWordIdx = 0;
let currentInput   = "";
let startTime      = null;
let timerInterval  = null;
let totalTyped     = 0;
let correctChars   = 0;
let errorCount     = 0;
let correctWords   = 0;
let running        = false;
let sessionLog     = [];
let sessionNum     = 1;

/* ---------- DOM References ---------- */
const wordDisplay  = document.getElementById('word-display');
const inputBox     = document.getElementById('input-box');
const timerEl      = document.getElementById('timer-display');
const wpmEl        = document.getElementById('wpm-display');
const accEl        = document.getElementById('acc-display');
const errEl        = document.getElementById('err-display');
const wordsEl      = document.getElementById('words-display');
const progressBar  = document.getElementById('progress-bar');
const results      = document.getElementById('results');
const pidInput     = document.getElementById('pid-input');
const sessionNumEl = document.getElementById('session-num');

/* =============================================
   Build word display
   ============================================= */
function buildDisplay() {
  wordDisplay.innerHTML = '';
  words.forEach((word, wi) => {
    const span = document.createElement('span');
    span.className = 'word';
    span.dataset.idx = wi;
    word.split('').forEach((ch, ci) => {
      const c = document.createElement('span');
      c.className = 'char';
      c.dataset.ci = ci;
      c.textContent = ch;
      span.appendChild(c);
    });
    wordDisplay.appendChild(span);
  });
  updateCursor();
}

/* =============================================
   Cursor management
   ============================================= */
function getWordEl(idx) {
  return wordDisplay.querySelector(`.word[data-idx="${idx}"]`);
}

function updateCursor() {
  wordDisplay.querySelectorAll('.cursor-char').forEach(e => e.classList.remove('cursor-char'));
  const wordEl = getWordEl(currentWordIdx);
  if (!wordEl) return;
  const chars = wordEl.querySelectorAll('.char');
  const pos = currentInput.length;
  if (pos < chars.length) {
    chars[pos].classList.add('cursor-char');
  } else if (chars.length > 0) {
    chars[chars.length - 1].classList.add('cursor-char');
  }
}

/* =============================================
   Real-time character colouring
   ============================================= */
function colorWord(wordIdx, typed) {
  const wordEl = getWordEl(wordIdx);
  if (!wordEl) return;
  const word  = words[wordIdx];
  const chars = wordEl.querySelectorAll('.char');
  chars.forEach((c, i) => {
    c.classList.remove('correct', 'wrong', 'cursor-char');
    if (i < typed.length) {
      c.classList.add(typed[i] === word[i] ? 'correct' : 'wrong');
    }
  });
}

/* =============================================
   Timer
   ============================================= */
function startTimer() {
  startTime = Date.now();
  running   = true;
  timerInterval = setInterval(() => {
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(0);
    timerEl.textContent = elapsed + 's';
    updateLiveStats();
  }, 300);
}

/* =============================================
   Live stats update
   ============================================= */
function updateLiveStats() {
  if (!startTime) return;
  const elapsedMin = (Date.now() - startTime) / 1000 / 60;
  const wpm = elapsedMin > 0 ? Math.round(correctWords / elapsedMin) : 0;
  const acc = totalTyped  > 0 ? Math.round((correctChars / totalTyped) * 100) : 100;

  wpmEl.textContent   = wpm;
  accEl.textContent   = acc + '%';
  errEl.textContent   = errorCount;
  wordsEl.textContent = `${currentWordIdx}/50`;
  progressBar.style.width = `${(currentWordIdx / 50) * 100}%`;
}

/* =============================================
   Submit a completed word
   ============================================= */
function submitWord() {
  const word  = words[currentWordIdx];
  const typed = currentInput;

  // Score characters
  const maxLen = Math.max(word.length, typed.length);
  for (let i = 0; i < maxLen; i++) {
    if (i < typed.length) {
      totalTyped++;
      if (i < word.length && typed[i] === word[i]) correctChars++;
      else errorCount++;
    }
  }

  const isCorrectWord = (typed === word);
  if (isCorrectWord) correctWords++;

  // Highlight word as correct / error
  const wordEl = getWordEl(currentWordIdx);
  if (wordEl) wordEl.classList.add(isCorrectWord ? 'correct-word' : 'error-word');

  currentWordIdx++;
  currentInput   = "";
  inputBox.value = "";

  // Test complete?
  if (currentWordIdx >= words.length) {
    finish();
    return;
  }

  colorWord(currentWordIdx, '');
  updateCursor();
  scrollToCurrentWord();
  updateLiveStats();
}

function scrollToCurrentWord() {
  const el = getWordEl(currentWordIdx);
  if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

/* =============================================
   Finish — record result and show overlay
   ============================================= */
function finish() {
  clearInterval(timerInterval);
  running = false;
  inputBox.disabled = true;

  const elapsed    = (Date.now() - startTime) / 1000;
  const elapsedMin = elapsed / 60;
  const wpm        = elapsedMin > 0 ? Math.round(correctWords / elapsedMin) : 0;
  const acc        = totalTyped  > 0 ? Math.round((correctChars / totalTyped) * 100) : 100;
  const errorWords = 50 - correctWords;
  const pid        = pidInput.value.trim() || `P${String(sessionNum).padStart(3, '0')}`;
  const ts         = new Date().toISOString().replace('T', ' ').slice(0, 19);

  // Populate results overlay
  document.getElementById('r-wpm').textContent     = wpm;
  document.getElementById('r-acc').textContent     = acc + '%';
  document.getElementById('r-time').textContent    = elapsed.toFixed(1) + 's';
  document.getElementById('r-err').textContent     = errorCount;
  document.getElementById('r-correct').textContent = correctWords;
  document.getElementById('r-sessions').textContent = sessionLog.length + 1;

  const accVal = document.getElementById('r-acc');
  accVal.className = 'r-val ' + (acc >= 95 ? 'good' : acc >= 80 ? '' : 'bad');

  // Build session entry
  const entry = {
    session:           sessionNum,
    participant_id:    pid,
    wpm,
    accuracy_pct:      acc,
    correct_words:     correctWords,
    error_words:       errorWords,
    total_chars_typed: totalTyped,
    correct_chars:     correctChars,
    error_chars:       errorCount,
    time_seconds:      parseFloat(elapsed.toFixed(2)),
    timestamp:         ts
  };

  sessionLog.push(entry);
  addRowToTable(entry);

  // Refresh CSV textarea
  document.getElementById('csv-textarea').value = buildCSV();
  document.getElementById('csv-panel').classList.add('has-data');
  document.getElementById('session-panel').classList.add('has-data');

  progressBar.style.width = '100%';
  results.classList.add('show');
}

/* =============================================
   Session log table
   ============================================= */
function addRowToTable(e) {
  const tbody = document.getElementById('session-tbody');
  const tr    = document.createElement('tr');
  tr.innerHTML = `
    <td>${e.session}</td>
    <td>${e.participant_id}</td>
    <td class="${e.wpm >= 50 ? 'good' : e.wpm >= 30 ? '' : 'bad'}">${e.wpm}</td>
    <td class="${e.accuracy_pct >= 95 ? 'good' : e.accuracy_pct >= 80 ? '' : 'bad'}">${e.accuracy_pct}</td>
    <td class="good">${e.correct_words}</td>
    <td class="${e.error_words > 5 ? 'bad' : ''}">${e.error_words}</td>
    <td>${e.total_chars_typed}</td>
    <td class="good">${e.correct_chars}</td>
    <td class="${e.error_chars > 0 ? 'bad' : ''}">${e.error_chars}</td>
    <td>${e.time_seconds}</td>
    <td>${e.timestamp}</td>
  `;
  tbody.appendChild(tr);
  const wrap = document.querySelector('.session-table-wrap');
  wrap.scrollTop = wrap.scrollHeight;
}

/* =============================================
   CSV builder
   ============================================= */
function buildCSV() {
  const headers = [
    'Session', 'Participant_ID', 'WPM', 'Accuracy_Pct',
    'Correct_Words', 'Error_Words', 'Total_Chars_Typed',
    'Correct_Chars', 'Error_Chars', 'Time_Seconds', 'Timestamp'
  ];
  const rows = sessionLog.map(e => [
    e.session, e.participant_id, e.wpm, e.accuracy_pct,
    e.correct_words, e.error_words, e.total_chars_typed,
    e.correct_chars, e.error_chars, e.time_seconds, e.timestamp
  ].join(','));
  return [headers.join(','), ...rows].join('\n');
}

/* =============================================
   CSV download
   ============================================= */
function downloadCSV() {
  if (sessionLog.length === 0) return;
  const csv = buildCSV();
  const a   = document.createElement('a');
  a.href     = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
  a.download = `typeflow_results_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/* =============================================
   Copy CSV to clipboard
   ============================================= */
function copyCSV() {
  const ta = document.getElementById('csv-textarea');
  ta.select();
  ta.setSelectionRange(0, 99999);
  const btn  = document.getElementById('copy-csv-btn');
  const orig = btn.textContent;

  try {
    navigator.clipboard.writeText(ta.value)
      .then(() => flashBtn(btn, '✓ Copied!', orig))
      .catch(() => {
        document.execCommand('copy');
        flashBtn(btn, '✓ Copied!', orig);
      });
  } catch {
    document.execCommand('copy');
    flashBtn(btn, '✓ Copied!', orig);
  }
}

function flashBtn(btn, msg, orig) {
  btn.textContent = msg;
  setTimeout(() => { btn.textContent = orig; }, 2000);
}

/* =============================================
   Reset for next participant
   ============================================= */
function reset() {
  clearInterval(timerInterval);
  running        = false;
  startTime      = null;
  currentWordIdx = 0;
  currentInput   = "";
  totalTyped     = 0;
  correctChars   = 0;
  errorCount     = 0;
  correctWords   = 0;

  sessionNum++;
  sessionNumEl.textContent = sessionNum;

  timerEl.textContent = '0s';
  wpmEl.textContent   = '—';
  accEl.textContent   = '—';
  errEl.textContent   = '0';
  wordsEl.textContent = '0/50';
  progressBar.style.width = '0%';

  inputBox.disabled  = false;
  inputBox.value     = '';
  pidInput.value     = '';
  results.classList.remove('show');

  buildDisplay();
  pidInput.focus();
}

/* =============================================
   Event listeners
   ============================================= */
inputBox.addEventListener('input', () => {
  const val = inputBox.value;

  // Start timer on first keystroke
  if (!running && val.length > 0) startTimer();

  // Space → submit current word
  if (val.endsWith(' ')) {
    currentInput = val.trim();
    if (currentInput.length > 0) submitWord();
    else inputBox.value = '';
    return;
  }

  currentInput = val;
  colorWord(currentWordIdx, currentInput);
  updateCursor();

  // Auto-finish on last word typed correctly (no space needed)
  const isLastWord = currentWordIdx === words.length - 1;
  if (isLastWord && currentInput === words[currentWordIdx]) {
    submitWord();
  }
});

inputBox.addEventListener('keydown', (e) => {
  // Prevent backspace escaping current word
  if (e.key === 'Backspace' && currentInput === '' && inputBox.value === '') {
    e.preventDefault();
  }
});

document.getElementById('reset-btn').addEventListener('click', reset);
document.getElementById('play-again').addEventListener('click', reset);
document.getElementById('export-csv-btn').addEventListener('click', downloadCSV);
document.getElementById('dl-csv-main').addEventListener('click', downloadCSV);
document.getElementById('dl-csv-btn').addEventListener('click', downloadCSV);
document.getElementById('copy-csv-btn').addEventListener('click', copyCSV);

/* =============================================
   Initialise
   ============================================= */
buildDisplay();
pidInput.focus();
