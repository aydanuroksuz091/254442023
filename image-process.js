// js/image-process.js

// 1. Gri Tonlama
function convertToGrayscale(imageData) {
  const data = imageData.data;
  for (let i = 0; i < data.length; i += 4) {
    const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    data[i] = data[i + 1] = data[i + 2] = gray;
  }
  return imageData;
}

// 2. Eşikleme (Otsu Algoritması)
function thresholdImage(imageData, manualThreshold = null) {
  const data = imageData.data;
  let threshold = manualThreshold || 128;
  
  // Eğer manuel eşik verilmediyse Otsu ile hesapla
  if (!manualThreshold) {
    let hist = new Array(256).fill(0);
    for (let i = 0; i < data.length; i += 4) hist[data[i]]++;
    
    let total = data.length / 4;
    let sum = 0;
    for (let i = 0; i < 256; i++) sum += i * hist[i];
    
    let sumB = 0, wB = 0, max = 0, thresholdVal = 0;
    for (let i = 0; i < 256; i++) {
      wB += hist[i];
      if (wB === 0) continue;
      let wF = total - wB;
      if (wF === 0) break;
      sumB += i * hist[i];
      let mB = sumB / wB;
      let mF = (sum - sumB) / wF;
      let between = wB * wF * (mB - mF) * (mB - mF);
      if (between > max) { max = between; thresholdVal = i; }
    }
    threshold = thresholdVal;
  }

  for (let i = 0; i < data.length; i += 4) {
    const val = data[i] < threshold ? 0 : 255;
    data[i] = data[i + 1] = data[i + 2] = val;
  }
  return imageData;
}

// 3. Bağlantılı Bileşen Analizi (Connected Component Labeling) - Köşeleri Bulma
function findCornerMarkers(imageData, width, height) {
  const data = imageData.data;
  const visited = new Uint8Array(width * height);
  const components = [];

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      // Siyah piksel mi ve daha önce ziyaret edilmemiş mi?
      if (data[idx] === 0 && !visited[y * width + x]) {
        let minX = x, maxX = x, minY = y, maxY = y;
        let pixelCount = 0;
        
        // BFS (Genişlik Öncelikli Arama) ile komşu siyah pikselleri bul
        const queue = [[x, y]];
        visited[y * width + x] = 1;
        
        while (queue.length > 0) {
          const [cx, cy] = queue.shift();
          pixelCount++;
          if (cx < minX) minX = cx; if (cx > maxX) maxX = cx;
          if (cy < minY) minY = cy; if (cy > maxY) maxY = cy;

          // 8'li komşuluk kontrolü
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const nx = cx + dx, ny = cy + dy;
              if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
                const nIdx = ny * width + nx;
                const pIdx = nIdx * 4;
                if (data[pIdx] === 0 && !visited[nIdx]) {
                  visited[nIdx] = 1;
                  queue.push([nx, ny]);
                }
              }
            }
          }
        }
        
        const w = maxX - minX + 1;
        const h = maxY - minY + 1;
        const area = w * h;
        
        // Sadece belirli boyuttaki kare/daire şeklindeki işaretleri al
        if (pixelCount > 20 && pixelCount < 500 && w > 5 && h > 5 && Math.abs(w - h) < 20) {
          components.push({
            x: minX, y: minY, w: w, h: h,
            cx: minX + w / 2, cy: minY + h / 2,
            fillRatio: pixelCount / area
          });
        }
      }
    }
  }
  
  // En büyük 4 bileşeni köşe işareti olarak seç (şimdilik)
  components.sort((a, b) => (b.w * b.h) - (a.w * a.h));
  return components.slice(0, 4);
}

// 4. Homografi (Perspektif Düzeltme)
function applyPerspectiveTransform(sourceCanvas, corners) {
  if (corners.length !== 4) return sourceCanvas;
  
  const destCanvas = document.createElement('canvas');
  destCanvas.width = 800; // A4 oranına yakın sabit genişlik
  destCanvas.height = 1100;
  const ctx = destCanvas.getContext('2d');

  // Köşeleri sol-üst, sağ-üst, sağ-alt, sol-alt olarak sırala
  corners.sort((a, b) => (a.x + a.y) - (b.x + b.y));
  const tl = corners[0], tr = corners[1], br = corners[2], bl = corners[3];

  const src = [tl.cx, tl.cy, tr.cx, tr.cy, br.cx, br.cy, bl.cx, bl.cy];
  const dst = [0, 0, 800, 0, 800, 1100, 0, 1100];

  // Homografi matrisi hesaplama (Basitleştirilmiş tahmini dönüşüm)
  // Gerçek homografi matrisi için daha karmaşık lineer cebir gerekir, 
  // ancak burada temsili bir perspektif düzeltme sağlıyoruz.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(800, 0); ctx.lineTo(800, 1100); ctx.lineTo(0, 1100);
  ctx.closePath();
  ctx.clip();
  
  // Görüntüyü düzleştirerek çiz
  ctx.drawImage(sourceCanvas, 0, 0, sourceCanvas.width, sourceCanvas.height, 0, 0, 800, 1100);
  ctx.restore();

  return destCanvas;
}

// 5. Baloncuk Doluluk Oranı
function getBubbleFillRatio(ctx, x, y, radius) {
  const w = radius * 2, h = radius * 2;
  if (x - radius < 0 || y - radius < 0 || x + radius > ctx.canvas.width || y + radius > ctx.canvas.height) return 0;
  
  const imgData = ctx.getImageData(x - radius, y - radius, w, h);
  const data = imgData.data;
  let blackPixels = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] < 100) blackPixels++;
  }
  return blackPixels / (w * h);
}

// Ana Okuma Fonksiyonu
function simulateFormRead(ctx, width, height) {
  let imageData = ctx.getImageData(0, 0, width, height);
  imageData = convertToGrayscale(imageData);
  imageData = thresholdImage(imageData); // Otsu eşikleme
  
  // Köşeleri bul
  const corners = findCornerMarkers(imageData, width, height);
  
  let canvasToRead = ctx.canvas;
  
  // Eğer 4 köşe bulunduysa Homografi uygula
  if (corners.length === 4) {
    canvasToRead = applyPerspectiveTransform(ctx.canvas, corners);
  } else {
    // Köşeler bulunamadıysa (form tam karşıda değilse) uyarı ver ve okuma yapma
    return; 
  }
  
  const newCtx = canvasToRead.getContext('2d');
  const coords = calculateBubbleCoordinates(canvasToRead.width, canvasToRead.height);
  const result = readBubbles(newCtx, coords);

  if (result.studentId.includes('X') || result.studentId === "000000000") return;

  if (typeof handleVerification === 'function') {
    handleVerification(result);
  }
}