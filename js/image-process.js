// js/image-process.js

// ==========================================
// GÖRÜNTÜ İŞLEME TEMEL FONKSİYONLARI
// ==========================================

/**
 * 1. Görüntüyü Gri Tonlamaya Çevirir
 * Formdaki renkli kalem izlerini (örneğin mavi tükenmez kalem) 
 * siyah-beyaz analiz edebilmek için önce griye çeviririz.
 */
function convertToGrayscale(imageData) {
  const data = imageData.data;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    // İnsan gözünün renk algısına göre ağırlıklı ortalama
    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    data[i] = gray;       // R
    data[i + 1] = gray;   // G
    data[i + 2] = gray;   // B
  }
  return imageData;
}

/**
 * 2. Eşikleme (Thresholding)
 * Gri tonlamalı resimde belirli bir parlaklığın altındakileri (kalem izleri) 
 * siyah (0), üstündekileri (kağıt) beyaz (255) yapar.
 */
function thresholdImage(imageData, threshold = 128) {
  const data = imageData.data;
  for (let i = 0; i < data.length; i += 4) {
    const gray = data[i];
    const val = gray < threshold ? 0 : 255;
    data[i] = val;
    data[i + 1] = val;
    data[i + 2] = val;
  }
  return imageData;
}

/**
 * 3. Homografi (Perspektif Düzeltme)
 * Formu kameraya yamuk tuttuğumuzda, 4 köşe işaretini kullanarak 
 * formu dümdüz bir dikdörtgen haline getirir.
 * (Şimdilik sadece iskeleti, hesaplama kısmını sonra ekleyeceğiz)
 */
function applyPerspectiveTransform(sourceCanvas, corners) {
  // corners: [solUst, sagUst, sagAlt, solAlt]
  // Bu kısım OpenCV'deki getPerspectiveTransform mantığının JS karşılığıdır.
  // İlerleyen aşamada burayı matematiksel olarak dolduracağız.
  console.log("Perspektif düzeltme başlatıldı. Köşeler:", corners);
  return sourceCanvas; // Şimdilik kaynağı geri döndür
}

/**
 * 4. Baloncuk (Bubble) Doluluk Oranını Hesaplama
 * Belirli bir alandaki siyah piksellerin oranına bakarak
 * o baloncuğun işaretli olup olmadığını anlarız.
 */
function getBubbleFillRatio(ctx, x, y, radius) {
  const w = radius * 2;
  const h = radius * 2;
  const imgData = ctx.getImageData(x - radius, y - radius, w, h);
  const data = imgData.data;
  
  let blackPixels = 0;
  const totalPixels = w * h;

  for (let i = 0; i < data.length; i += 4) {
    // Siyah piksel eşiği (Rengin 100'den koyu olması)
    if (data[i] < 100) {
      blackPixels++;
    }
  }
  
  return blackPixels / totalPixels; // 0.0 ile 1.0 arası bir oran döner
}

/**
 * Kamera görüntüsünü alıp işleme hazırlar
 */
function processVideoFrame(videoElement, canvasElement) {
  const ctx = canvasElement.getContext('2d');
  
  // Video boyutlarını canvas'a ata
  canvasElement.width = videoElement.videoWidth;
  canvasElement.height = videoElement.videoHeight;
  
  // Kameradaki anlık görüntüyü canvas'a çiz
  ctx.drawImage(videoElement, 0, 0, canvasElement.width, canvasElement.height);
  
  // Görüntü verisini al
  let imageData = ctx.getImageData(0, 0, canvasElement.width, canvasElement.height);
  
  // Griye çevir ve eşikle
  imageData = convertToGrayscale(imageData);
  imageData = thresholdImage(imageData, 130);
  
  // İşlenmiş resmi tekrar canvas'a yaz
  ctx.putImageData(imageData, 0, 0);
  
  return imageData;
}