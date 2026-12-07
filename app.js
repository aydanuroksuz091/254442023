// js/app.js

// ===== MOBİL / MASAÜSTÜ AYRIMI =====
const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
                 || ('ontouchstart' in window && window.innerWidth < 900);

function setupView() {
  const desktop = document.getElementById('desktop-view');
  const mobile = document.getElementById('mobile-app');
  if (!desktop || !mobile) return;

  if (isMobile) {
    desktop.style.display = 'none';
    mobile.style.display = 'block';
  } else {
    desktop.style.display = 'flex';
    mobile.style.display = 'none';
  }
}

// ===== SEKME YÖNETİMİ =====
function setupTabs() {
  const tabs = document.querySelectorAll('.tab');
  const contents = document.querySelectorAll('.tab-content');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;

      tabs.forEach(t => t.classList.remove('active'));
      contents.forEach(c => c.classList.remove('active'));

      tab.classList.add('active');
      const content = document.getElementById('tab-' + target);
      if (content) content.classList.add('active');

      // Sekme değiştiğinde ilgili ekranı hazırla
      if (target === 'anahtar') renderAnswerKey();
      if (target === 'tarama') renderScan();
      if (target === 'sonuclar') renderResults();
    });
  });
}

// ===== POP-UP =====
function showPopup(message, type = 'info', duration = 2500) {
  const layer = document.getElementById('popup-layer');
  if (!layer) return;

  const el = document.createElement('div');
  el.className = 'popup popup-' + type;
  el.textContent = message;
  layer.appendChild(el);

  if (type !== 'error' && duration > 0) {
    setTimeout(() => el.remove(), duration);
  } else {
    el.style.cursor = 'pointer';
    el.addEventListener('click', () => el.remove());
  }
}

// ===== ANAHTAR SEKMESİ ARAYÜZÜ =====
function renderAnswerKey() {
  const container = document.getElementById('tab-anahtar');
  if (!container) return;

  const key = getAnswerKey();

  let html = `
    <div class="camera-container" style="margin-bottom: 16px;">
      <video id="camera-video-anahtar" autoplay playsinline muted style="width:100%; height:100%; object-fit:cover;"></video>
      <canvas id="camera-canvas-anahtar" style="display:none;"></canvas>
    </div>
    
    <div style="margin-bottom: 16px; display: flex; gap: 10px;">
      <button class="btn btn-primary" onclick="startCamera(document.getElementById('camera-video-anahtar'))" style="flex:1;">📷 Kamerayı Aç</button>
      <button class="btn" onclick="toggleTorch()" style="flex:1; background:#333; color:white;">🔦 Fener</button>
    </div>
  `;

  if (!key) {
    html += `<p style="text-align:center; color:var(--warning); margin-top:20px;">Henüz cevap anahtarı okutulmadı. Lütfen 000000000 numaralı formu okutun.</p>`;
  } else {
    html += `<div style="background:var(--card); padding:16px; border-radius:12px;">`;
    html += `<h3 style="margin-bottom:12px; font-size:15px;">Mevcut Cevap Anahtarı</h3>`;
    html += `<div style="display:flex; flex-wrap:wrap; gap:8px;">`;
    key.forEach((ans, i) => {
      html += `<div style="background:var(--bg); padding:6px 10px; border-radius:6px; font-size:13px;">
        <span style="color:var(--muted);">${i+1}.</span> <strong>${ans || '-'}</strong>
      </div>`;
    });
    html += `</div>`;
    html += `<button class="btn" onclick="handleClearAnswerKey()" style="margin-top:16px; background:#ef4444; color:white; width:100%;">🗑️ Anahtarı Sil</button>`;
    html += `</div>`;
  }

  container.innerHTML = html;
}

// ===== TARAMA SEKMESİ ARAYÜZÜ =====
function renderScan() {
  const container = document.getElementById('tab-tarama');
  if (!container) return;
  
  // Eğer zaten açıksa tekrar çizme
  if (document.getElementById('camera-video-tarama')) return;

  container.innerHTML = `
    <div class="camera-container" style="margin-bottom: 16px;">
      <video id="camera-video-tarama" autoplay playsinline muted style="width:100%; height:100%; object-fit:cover;"></video>
      <canvas id="camera-canvas-tarama" style="display:none;"></canvas>
    </div>
    
    <div style="margin-bottom: 16px; display: flex; gap: 10px;">
      <button class="btn btn-primary" onclick="startCamera(document.getElementById('camera-video-tarama'))" style="flex:1;">📷 Kamerayı Aç</button>
      <button class="btn" onclick="toggleTorch()" style="flex:1; background:#333; color:white;">🔦 Fener</button>
    </div>
  `;
}

// ===== SONUÇLAR SEKMESİ ARAYÜZÜ =====
function renderResults() {
  const container = document.getElementById('tab-sonuclar');
  if (!container) return;

  const results = getResults();
  
  let html = `
    <div style="margin-bottom: 16px; display: flex; gap: 10px;">
      <button class="btn btn-primary" onclick="downloadResultsCSV()" style="flex:1;">📥 CSV İndir</button>
      <button class="btn" onclick="handleClearResults()" style="flex:1; background:#ef4444; color:white;">🗑️ Sonuçları Sil</button>
    </div>
    <p style="font-size:12px; color:var(--muted); margin-bottom:16px;">Sonuçlar cihazın tarayıcısında saklanır.</p>
  `;

  if (results.length === 0) {
    html += `<p style="text-align:center; color:var(--muted); margin-top:40px;">Henüz okutulmuş bir form yok.</p>`;
  } else {
    html += `<div class="results-list">`;
    results.forEach(r => {
      html += `
        <div class="result-card" style="background:var(--card); border:1px solid var(--border); border-radius:12px; padding:16px; margin-bottom:12px;">
          <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
            <strong>${r.no}</strong>
            <span style="color:var(--primary); font-weight:bold;">${r.score.toFixed(1)} Puan</span>
          </div>
          <div style="font-size:13px; color:var(--muted); margin-bottom:8px;">${r.name || 'Sistemde Kayıtlı Değil'}</div>
          <div style="display:flex; gap:12px; font-size:13px;">
            <span style="color:var(--success);">✅ Doğru: ${r.correct}</span>
            <span style="color:var(--danger);">❌ Yanlış: ${r.wrong}</span>
            <span style="color:var(--primary);">⚪ Boş: ${r.blank}</span>
          </div>
        </div>
      `;
    });
    html += `</div>`;
  }

  container.innerHTML = html;
}

// ===== DEĞERLENDİRME VE PUANLAMA =====
function evaluateForm(studentAnswers, answerKey) {
  let correct = 0, wrong = 0, blank = 0;
  const details = [];

  for (let i = 0; i < answerKey.length; i++) {
    const keyAns = answerKey[i];
    const stuAns = studentAnswers[i];

    if (stuAns === null || stuAns === undefined || stuAns === '') {
      blank++;
      details.push({ index: i + 1, status: 'blank', student: '-', correct: keyAns });
    } else if (Array.isArray(stuAns)) {
      wrong++; // Mükerrer yanlış sayılır
      details.push({ index: i + 1, status: 'duplicate', student: stuAns.join(','), correct: keyAns });
    } else if (stuAns === keyAns) {
      correct++;
      details.push({ index: i + 1, status: 'correct', student: stuAns, correct: keyAns });
    } else {
      wrong++;
      details.push({ index: i + 1, status: 'wrong', student: stuAns, correct: keyAns });
    }
  }

  const score = (correct / answerKey.length) * 100;
  return { correct, wrong, blank, score, details };
}

// ===== SİLME İŞLEMLERİ =====
function handleClearResults() {
  if (confirm('Tüm sonuçlar silinecek. Emin misiniz? (Cevap anahtarı korunacaktır)')) {
    clearResults();
    renderResults();
    showPopup('Sonuçlar silindi.', 'success');
  }
}

function handleClearAnswerKey() {
  if (confirm('Cevap anahtarı silinecek. Emin misiniz?')) {
    clearAnswerKey();
    renderAnswerKey();
    showPopup('Cevap anahtarı silindi.', 'success');
  }
}

// ===== BAŞLAT =====
document.addEventListener('DOMContentLoaded', () => {
  setupView();
  setupTabs();
  window.addEventListener('resize', setupView);

  // İlk açılışta sekmeleri hazırla
  renderAnswerKey();
  renderScan();
  renderResults();

  console.log('✅ Uygulama başlatıldı.');
});