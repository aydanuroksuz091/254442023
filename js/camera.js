// js/camera.js

let videoStream = null;
let torchOn = false;
let scanningInterval = null;
let isProcessing = false; // Aynı anda birden fazla okumayı engeller

// 3 Aşamalı Doğrulama Değişkenleri
let threeStepEnabled = true;
let verificationReadings = [];

// ==========================================
// KAMERA BAŞLATMA VE DURDURMA
// ==========================================
async function startCamera(videoElement) {
  try {
    videoStream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: 'environment', // Arka kamera
        width: { ideal: 1280 },
        height: { ideal: 720 }
      },
      audio: false
    });
    
    videoElement.srcObject = videoStream;
    await videoElement.play();
    
    checkTorchSupport();
    startScanning(videoElement); // Otomatik taramayı başlat
    
    return true;
  } catch (error) {
    console.error('Kamera açılamadı:', error);
    if (typeof showPopup === 'function') {
      showPopup('Kamera açılamadı! Lütfen izinleri kontrol edin.', 'error');
    }
    return false;
  }
}

function stopCamera() {
  if (videoStream) {
    videoStream.getTracks().forEach(track => track.stop());
    videoStream = null;
    torchOn = false;
  }
  if (scanningInterval) {
    clearInterval(scanningInterval);
    scanningInterval = null;
  }
  isProcessing = false;
}

// ==========================================
// FENER KONTROLÜ
// ==========================================
function checkTorchSupport() {
  if (!videoStream) return;
  const track = videoStream.getVideoTracks()[0];
  const capabilities = track.getCapabilities ? track.getCapabilities() : {};
  
  if (!capabilities.torch) {
    console.log('Bu cihaz fener kontrolünü desteklemiyor.');
  }
}

async function toggleTorch() {
  if (!videoStream) {
    if (typeof showPopup === 'function') showPopup('Önce kamerayı açmalısınız.', 'info');
    return;
  }
  
  const track = videoStream.getVideoTracks()[0];
  const capabilities = track.getCapabilities ? track.getCapabilities() : {};
  
  if (!capabilities.torch) {
    if (typeof showPopup === 'function') showPopup('Bu cihaz fener kontrolünü desteklemiyor.', 'info');
    return;
  }

  try {
    torchOn = !torchOn;
    await track.applyConstraints({ advanced: [{ torch: torchOn }] });
    console.log('Fener durumu:', torchOn ? 'Açık' : 'Kapalı');
  } catch (err) {
    console.error('Fener hatası:', err);
  }
}

// ==========================================
// OTOMATİK TARAMA DÖNGÜSÜ
// ==========================================
function startScanning(videoElement) {
  if (scanningInterval) clearInterval(scanningInterval);
  
  const canvas = document.getElementById('camera-canvas');
  if (!canvas) {
    console.error("camera-canvas elementi bulunamadı!");
    return;
  }
  const ctx = canvas.getContext('2d');

  // Her 500 milisaniyede bir kameradan görüntü alıp analiz eder
  scanningInterval = setInterval(() => {
    if (isProcessing || !videoElement.videoWidth) return;

    canvas.width = videoElement.videoWidth;
    canvas.height = videoElement.videoHeight;
    ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
    
    // Görüntü İşleme (Gri ve Eşikleme)
    let imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    imageData = convertToGrayscale(imageData);
    imageData = thresholdImage(imageData, 130);
    ctx.putImageData(imageData, 0, 0);

    // Formu oku
    simulateFormRead(ctx, canvas.width, canvas.height);

  }, 500);
}

// ==========================================
// FORM OKUMA SİMÜLASYONU
// ==========================================
function simulateFormRead(ctx, width, height) {
  // Baloncuk koordinatlarını hesapla (sheet.js'den gelir)
  const coords = calculateBubbleCoordinates(width, height);
  // Baloncukları oku (sheet.js'den gelir)
  const result = readBubbles(ctx, coords);

  // Hatalı veya boş okumaları filtrele
  if (result.studentId.includes('X')) return; 
  if (result.studentId === "000000000") return; 

  // 3 Aşamalı Doğrulama Mantığı
  if (threeStepEnabled) {
    handleVerification(result);
  } else {
    finalizeReading(result);
  }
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

  const firstResult = verificationReadings[0];
  const isSameId = firstResult.studentId === result.studentId;
  const isSameAnswers = JSON.stringify(firstResult.answers) === JSON.stringify(result.answers);

  if (isSameId && isSameAnswers) {
    verificationReadings.push(result);
    if (verificationReadings.length === 3) {
      showTickIndicator('3/3');
      finalizeReading(result);
      verificationReadings = []; 
    } else {
      showTickIndicator(`${verificationReadings.length}/3`);
    }
  } else {
    // Farklı bir sonuç okunduysa baştan başla
    verificationReadings = [result];
    showTickIndicator('1/3');
  }
}

function showTickIndicator(text) {
  let tick = document.getElementById('tick-indicator');
  if (!tick) {
    tick = document.createElement('div');
    tick.id = 'tick-indicator';
    tick.style.cssText = 'position:fixed; top:30%; left:50%; transform:translateX(-50%); color:#22ff22; font-size:48px; font-weight:bold; z-index:9999; text-shadow: 0 0 10px #000; display:none;';
    document.body.appendChild(tick);
  }
  
  tick.textContent = '✓ ' + text;
  tick.style.display = 'block';
  
  clearTimeout(tick.timeout);
  tick.timeout = setTimeout(() => {
    tick.style.display = 'none';
  }, 1000);
}

// ==========================================
// OKUMAYI TAMAMLA VE KAYDET
// ==========================================
function finalizeReading(result) {
  isProcessing = true;
  const activeTab = document.querySelector('.tab.active').dataset.tab;
  
  if (activeTab === 'anahtar') {
    // Cevap Anahtarı Kaydı
    if (result.studentId === "000000000") {
      saveAnswerKey(result.answers);
      showPopup('Cevap anahtarı başarıyla kaydedildi!', 'success');
      renderAnswerKey();
      stopCamera();
    } else {
      showPopup('Lütfen cevap anahtarı için 000000000 numaralı formu okutun.', 'error');
    }
  } 
  else if (activeTab === 'tarama') {
    // Öğrenci Formu Kaydı
    const key = getAnswerKey();
    if (!key) {
      showPopup('Önce cevap anahtarı okutulmalıdır!', 'error');
      stopCamera();
      isProcessing = false;
      return;
    }

    const evalResult = evaluateForm(result.answers, key);
    const name = findStudentName(result.studentId) || 'Sistemde Kayıtlı Değil';

    const newResult = {
      no: result.studentId,
      name: name,
      score: evalResult.score,
      correct: evalResult.correct,
      wrong: evalResult.wrong,
      blank: evalResult.blank,
      details: evalResult.details,
      date: new Date().toLocaleString('tr-TR')
    };

    const allResults = getResults();
    allResults.push(newResult);
    saveResults(allResults);

    showPopup(`Okundu: ${result.studentId} - Puan: ${evalResult.score.toFixed(1)}`, 'success');
    renderResults();
    stopCamera();
  }

  isProcessing = false;
}