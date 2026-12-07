// js/image-process.js

// Gri Tonlama
function convertToGrayscale(imageData) {
  const data = imageData.data;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    data[i] = data[i + 1] = data[i + 2] = gray;
  }
  return imageData;
}

// Eşikleme (Siyah-Beyaz)
function thresholdImage(imageData, threshold = 130) {
  const data = imageData.data;
  for (let i = 0; i < data.length; i += 4) {
    const val = data[i] < threshold ? 0 : 255;
    data[i] = data[i + 1] = data[i + 2] = val;
  }
  return imageData;
}

// Baloncuk Doluluk Oranı
function getBubbleFillRatio(ctx, x, y, radius) {
  const w = radius * 2, h = radius * 2;
  // Ekran dışına taşmayı önle
  if (x - radius < 0 || y - radius < 0 || x + radius > ctx.canvas.width || y + radius > ctx.canvas.height) return 0;
  
  const imgData = ctx.getImageData(x - radius, y - radius, w, h);
  const data = imgData.data;
  let blackPixels = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] < 100) blackPixels++;
  }
  return blackPixels / (w * h);
}

// Temsili Köşe Bulma ve Okuma (Gerçek form.html'e göre oranlar ayarlandı)
function simulateFormRead(ctx, width, height) {
  const coords = calculateBubbleCoordinates(width, height);
  const result = readBubbles(ctx, coords);

  // Eğer öğrenci numarası 9 haneli değilse veya X içeriyorsa (okunamadıysa) boş ver
  if (result.studentId.includes('X') || result.studentId === "000000000") return;

  // 3 Aşamalı Doğrulama Mantığına Gönder
  if (typeof handleVerification === 'function') {
    handleVerification(result);
  }
}