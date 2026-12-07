// js/camera.js

let videoStream = null;
let torchOn = false;
let scanningInterval = null;
let isProcessing = false; 
let threeStepEnabled = true;
let verificationReadings = [];

// ==========================================
// KAMERA BAŞLATMA
// ==========================================
async function startCamera(videoElement) {
  try {
    videoStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false
    });
    videoElement.srcObject = videoStream;
    await videoElement.play();
    checkTorchSupport();
    
    // Taramayı başlat
    if (scanningInterval) clearInterval(scanningInterval);
    scanningInterval = setInterval(() => {
      if (isProcessing || !videoElement.videoWidth) return;
      
      // Hangi sekmedeysek o sekmenin canvas'ını bul
      const activeTab = document.querySelector('.tab.active').dataset.tab;
      const canvasId = activeTab === 'anahtar' ? 'camera-canvas-anahtar' : 'camera-canvas-tarama';
      const canvas = document.getElementById(canvasId);
      
      if (!canvas) return; // Eğer canvas yoksa devam etme

      const ctx = canvas.getContext('2d');
      canvas.width = videoElement.videoWidth;
      canvas.height = videoElement.videoHeight;
      ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
      
      // Görüntü İşleme fonksiyonunu çağır (image-process.js içinde)
      if (typeof simulateFormRead === 'function') {
        simulateFormRead(ctx, canvas.width, canvas.height);
      }
    }, 500);

    return true;
  } catch (error) {
    console.error('Kamera hatası:', error);
    if (typeof showPopup === 'function') showPopup('Kamera açılamadı!', 'error');
    return false;
  }
}

function stopCamera() {
  if (videoStream) {
    videoStream.getTracks().forEach(track => track.stop());
    videoStream = null;
  }
  if (scanningInterval) clearInterval(scanningInterval);
}

// ==========================================
// FENER KONTROLÜ
// ==========================================
function checkTorchSupport() {
  if (!videoStream) return;
  const track = videoStream.getVideoTracks()[0];
  const capabilities = track.getCapabilities ? track.getCapabilities() : {};
  if (!capabilities.torch) console.log('Fener desteklenmiyor.');
}

async function toggleTorch() {
  if (!videoStream) {
    if (typeof showPopup === 'function') showPopup('Önce kamerayı açmalısınız.', 'info');
    return;
  }
  const track = videoStream.getVideoTracks()[0];
  const capabilities = track.getCapabilities ? track.getCapabilities() : {};
  if (!capabilities.torch) {
    if (typeof showPopup === 'function') showPopup('Bu cihaz feneri desteklemiyor.', 'info');
    return;
  }
  try {
    torchOn = !torchOn;
    await track.applyConstraints({ advanced: [{ torch: torchOn }] });
  } catch (err) { console.error('Fener hatası:', err); }
}

// ==========================================
// ÜÇ AŞAMALI DOĞRULAMA MANTIĞI
// ==========================================
function handleVerification(result) {
  if (verificationReadings.length === 0) {
    verificationReadings.push(result);
    showTickIndicator('1/3');
    return;
  }
  const first = verificationReadings[0];
  if (first.studentId === result.studentId && JSON.stringify(first.answers) === JSON.stringify(result.answers)) {
    verificationReadings.push(result);
    if (verificationReadings.length === 3) {
      showTickIndicator('3/3');
      finalizeReading(result);
      verificationReadings = []; 
    } else {
      showTickIndicator(`${verificationReadings.length}/3`);
    }
  } else {
    verificationReadings = [result];
    showTickIndicator('1/3');
  }
}

function showTickIndicator(text) {
  let tick = document.getElementById('tick-indicator');
  if (!tick) {
    tick = document.createElement('div');
    tick.id = 'tick-indicator';
    tick.style.cssText = 'position:fixed; top:30%; left:50%; transform:translateX(-50%); color:#22ff22; font-size:64px; font-weight:bold; z-index:9999; text-shadow: 0 0 15px #000; display:none;';
    document.body.appendChild(tick);
  }
  tick.textContent = '✓ ' + text;
  tick.style.display = 'block';
  clearTimeout(tick.timeout);
  tick.timeout = setTimeout(() => { tick.style.display = 'none'; }, 1000);
}

// ==========================================
// OKUMAYI KAYDET VE TAMAMLA
// ==========================================
function finalizeReading(result) {
  isProcessing = true;
  const activeTab = document.querySelector('.tab.active').dataset.tab;
  
  if (activeTab === 'anahtar') {
    if (result.studentId === "000000000") {
      saveAnswerKey(result.answers);
      showPopup('Cevap anahtarı kaydedildi!', 'success');
      renderAnswerKey();
      stopCamera();
    } else {
      showPopup('Anahtar için 000000000 okutun!', 'error');
      isProcessing = false; // Hata olursa tekrar okumaya izin ver
    }
  } else if (activeTab === 'tarama') {
    const key = getAnswerKey();
    if (!key) {
      showPopup('Önce cevap anahtarı okutulmalıdır!', 'error');
      stopCamera(); 
      isProcessing = false; 
      return;
    }
    const evalRes = evaluateForm(result.answers, key);
    const name = findStudentName(result.studentId) || 'Kayıtlı Değil';
    
    const newResult = {
      no: result.studentId, name: name, score: evalRes.score,
      correct: evalRes.correct, wrong: evalRes.wrong, blank: evalRes.blank,
      details: evalRes.details, date: new Date().toLocaleString('tr-TR')
    };
    
    const allResults = getResults();
    allResults.push(newResult);
    saveResults(allResults);
    
    showPopup(`Okundu: ${result.studentId} - Puan: ${evalRes.score.toFixed(1)}`, 'success');
    renderResults();
    stopCamera();
  }
  isProcessing = false;
}