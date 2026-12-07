// ===== LOCALSTORAGE ANAHTARLARI =====
const STORAGE_KEYS = {
  STUDENTS: 'omr_students',
  ANSWER_KEY: 'omr_answer_key',
  RESULTS: 'omr_results'
};

// ===== BAŞLANGIÇ ÖĞRENCİ LİSTESİ =====
const DEFAULT_STUDENTS = [
  { no: '234442001', name: 'Halil Arslan' },
  { no: '234442003', name: 'Elif Karaca' },
  { no: '234442006', name: 'Mert Yıldırım' },
  { no: '234442007', name: 'Zeynep Aydın' },
  { no: '234442011', name: 'Kerem Demir' },
  { no: '254442023', name: 'Aydanur Öksüz' }   // ← SİZ
];

// ===== İLK AÇILIŞTA ÖĞRENCİLERİ KAYDET =====
function initStorage() {
  if (!localStorage.getItem(STORAGE_KEYS.STUDENTS)) {
    localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(DEFAULT_STUDENTS));
  }
}

// ===== ÖĞRENCİ NUMARASINDAN İSİM BUL =====
function findStudentName(no) {
  const students = JSON.parse(localStorage.getItem(STORAGE_KEYS.STUDENTS) || '[]');
  const found = students.find(s => s.no === no);
  return found ? found.name : null;
}

// ===== CEVAP ANAHTARI =====
function saveAnswerKey(key) {
  localStorage.setItem(STORAGE_KEYS.ANSWER_KEY, JSON.stringify(key));
}

function getAnswerKey() {
  const raw = localStorage.getItem(STORAGE_KEYS.ANSWER_KEY);
  return raw ? JSON.parse(raw) : null;
}

function clearAnswerKey() {
  localStorage.removeItem(STORAGE_KEYS.ANSWER_KEY);
}

// ===== SONUÇLAR =====
function getResults() {
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.RESULTS) || '[]');
}

function saveResults(results) {
  localStorage.setItem(STORAGE_KEYS.RESULTS, JSON.stringify(results));
}

function clearResults() {
  localStorage.removeItem(STORAGE_KEYS.RESULTS);
}

// ===== BAŞLAT =====
initStorage();