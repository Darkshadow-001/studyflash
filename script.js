// Cards state synced with browser LocalStorage automatically
let cards = JSON.parse(localStorage.getItem('study_flash_cards')) || [
  { id: 1, front: "What is Lipolysis?", back: "The metabolic breakdown of fats into fatty acids." },
  { id: 2, front: "What does HTML stand for?", back: "HyperText Markup Language" },
  { id: 3, front: "What is 15 x 12?", back: "180" },
  { id: 4, front: "What is the capital of Ghana?", back: "Accra" },
  { id: 5, front: "What does API stand for?", back: "Application Programming Interface" }
];

// Persistent Statistics & Rating Tracking
let stats = JSON.parse(localStorage.getItem('study_flash_stats')) || {
  sessions: 0,
  totalReviewed: 0,
  totalKnown: 0
};

let currentDeck = [];
let currentIndex = 0;
let knowCount = 0;
let isFlipped = false;

// DOM Elements
const views = document.querySelectorAll('.view');
const homeCardStatus = document.getElementById('home-card-status');
const startStudyBtn = document.getElementById('start-study-btn');
const cardList = document.getElementById('card-list');
const savedCount = document.getElementById('saved-count');

function init() {
  saveCardsToStorage();
  saveStatsToStorage();
  renderHomeView();
  renderManageView();
}

function showView(viewId) {
  views.forEach(v => v.classList.remove('active'));
  document.getElementById(viewId).classList.add('active');
  if (viewId === 'home-view') renderHomeView();
  if (viewId === 'progress-view') renderProgressView();
}

/* Automatic LocalStorage Storage Functions */
function saveCardsToStorage() {
  localStorage.setItem('study_flash_cards', JSON.stringify(cards));
}

function saveStatsToStorage() {
  localStorage.setItem('study_flash_stats', JSON.stringify(stats));
}

function renderHomeView() {
  const total = cards.length;
  homeCardStatus.textContent = `You have ${total} card${total === 1 ? '' : 's'} saved in local storage.`;
  
  if (total < 5) {
    startStudyBtn.disabled = true;
    startStudyBtn.innerText = `Start Study (Needs ${5 - total} more)`;
  } else {
    startStudyBtn.disabled = false;
    startStudyBtn.innerText = "Start Studying Cards";
  }
}

function renderManageView() {
  savedCount.textContent = cards.length;
  cardList.innerHTML = '';

  if (cards.length === 0) {
    cardList.innerHTML = '<p style="color: var(--text-muted); font-size: 0.9rem; text-align: center;">No cards saved yet.</p>';
    return;
  }

  cards.forEach(card => {
    const div = document.createElement('div');
    div.className = 'card-item';
    div.innerHTML = `
      <span class="card-item-text">${escapeHtml(card.front)}</span>
      <button class="delete-btn" onclick="deleteCard(${card.id})">Delete</button>
    `;
    cardList.appendChild(div);
  });
}

function renderProgressView() {
  document.getElementById('stat-total-cards').textContent = cards.length;
  document.getElementById('stat-sessions').textContent = stats.sessions;
  document.getElementById('stat-reviewed').textContent = stats.totalReviewed;
  
  const accuracy = stats.totalReviewed > 0 
    ? Math.round((stats.totalKnown / stats.totalReviewed) * 100) 
    : 0;
  document.getElementById('stat-accuracy').textContent = `${accuracy}%`;

  // Compute Overall Rank & Rating
  const rankEl = document.getElementById('overall-rank');
  const titleEl = document.getElementById('overall-rating-title');
  const descEl = document.getElementById('overall-rating-desc');

  if (stats.sessions === 0) {
    rankEl.textContent = '-';
    titleEl.textContent = 'Unranked';
    descEl.textContent = 'Complete your first study session to get rated!';
  } else if (accuracy >= 90) {
    rankEl.textContent = 'S';
    titleEl.textContent = 'Mastery Level';
    descEl.textContent = 'Outstanding recall precision! Keep up the great work.';
  } else if (accuracy >= 75) {
    rankEl.textContent = 'A';
    titleEl.textContent = 'Advanced';
    descEl.textContent = 'Strong memory retention across most cards.';
  } else if (accuracy >= 60) {
    rankEl.textContent = 'B';
    titleEl.textContent = 'Intermediate';
    descEl.textContent = 'Good effort! Review missed cards to push for A-Rank.';
  } else {
    rankEl.textContent = 'C';
    titleEl.textContent = 'Needs Practice';
    descEl.textContent = 'Keep practicing regularly to build stronger recall.';
  }
}

function resetStats() {
  if (confirm("Are you sure you want to reset all study statistics?")) {
    stats = { sessions: 0, totalReviewed: 0, totalKnown: 0 };
    saveStatsToStorage();
    renderProgressView();
  }
}

/* Save Cards directly to user's Local Folder as JSON backup file */
function exportCardsToFolder() {
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(cards, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute("href", dataStr);
  downloadAnchor.setAttribute("download", "study_flash_backup.json");
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

function addCard(e) {
  e.preventDefault();
  const frontVal = document.getElementById('front-input').value.trim();
  const backVal = document.getElementById('back-input').value.trim();

  if (!frontVal || !backVal) return;

  // Add new card and automatically save to LocalStorage
  cards.push({ id: Date.now(), front: frontVal, back: backVal });
  saveCardsToStorage();
  
  document.getElementById('card-form').reset();
  renderManageView();
  renderHomeView();
}

function deleteCard(id) {
  cards = cards.filter(card => card.id !== id);
  saveCardsToStorage();
  renderManageView();
  renderHomeView();
}

/* Fisher-Yates Deck Shuffle */
function shuffleDeck(array) {
  let shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function startStudy() {
  if (cards.length < 5) return;
  
  currentDeck = shuffleDeck(cards);
  currentIndex = 0;
  knowCount = 0;
  
  showView('study-view');
  showCard();
}

function showCard() {
  isFlipped = false;
  const flashcard = document.getElementById('flashcard');
  flashcard.classList.remove('flipped');

  document.getElementById('flip-btn').style.display = 'block';
  document.getElementById('answer-buttons').style.display = 'none';

  const card = currentDeck[currentIndex];
  document.getElementById('study-progress').textContent = `Card ${currentIndex + 1} of ${currentDeck.length}`;
  document.getElementById('card-front-text').textContent = card.front;
  document.getElementById('card-back-text').textContent = card.back;
}

function flipCard() {
  if (isFlipped) return;
  isFlipped = true;
  
  document.getElementById('flashcard').classList.add('flipped');
  
  document.getElementById('flip-btn').style.display = 'none';
  document.getElementById('answer-buttons').style.display = 'flex';
}

function markCard(isKnown) {
  if (isKnown) knowCount++;
  currentIndex++;

  if (currentIndex < currentDeck.length) {
    showCard();
  } else {
    showResults();
  }
}

function showResults() {
  // Update total stats
  stats.sessions += 1;
  stats.totalReviewed += currentDeck.length;
  stats.totalKnown += knowCount;
  saveStatsToStorage();

  const sessionAccuracy = Math.round((knowCount / currentDeck.length) * 100);
  
  // Calculate Session Rating
  const ratingTag = document.getElementById('session-rating-tag');
  const ratingFeedback = document.getElementById('session-rating-feedback');

  if (sessionAccuracy === 100) {
    ratingTag.textContent = "⭐⭐⭐⭐⭐ Perfect 100%";
    ratingFeedback.textContent = "Flawless performance! You've mastered these cards.";
  } else if (sessionAccuracy >= 80) {
    ratingTag.textContent = "⭐⭐⭐⭐ Excellent";
    ratingFeedback.textContent = "Great memory retention! Almost perfect.";
  } else if (sessionAccuracy >= 60) {
    ratingTag.textContent = "⭐⭐⭐ Good Effort";
    ratingFeedback.textContent = "Nice work! Practice a bit more to achieve perfection.";
  } else {
    ratingTag.textContent = "⭐⭐ Needs Review";
    ratingFeedback.textContent = "Keep practicing! Repetition will make it easier.";
  }

  showView('results-view');
  document.getElementById('score-text').textContent = `${knowCount}/${currentDeck.length} Know`;
}

function escapeHtml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

init();