// js/sheet.js

// Formun standart yapısı
const SHEET_CONFIG = {
  questions: 25,
  options: 5, // A, B, C, D, E
  studentIdDigits: 9, // Öğrenci numarası 9 hane
  studentIdOptions: 10 // 0'dan 9'a kadar rakamlar
};

/**
 * Formdaki baloncukların (kabarcıkların) koordinatlarını hesaplar.
 * Bu fonksiyon, perspektifi düzeltilmiş (dümdüz hale getirilmiş) 
 * formun genişliğine ve yüksekliğine göre baloncukların x, y merkezlerini bulur.
 */
function calculateBubbleCoordinates(width, height) {
  const coords = { studentId: [], answers: [] };

  // Öğrenci Numarası Alanı (Sol üst taraf)
  const idStartX = width * 0.18; // Biraz daha sağa aldık
  const idStartY = height * 0.22; // Biraz daha aşağı aldık
  const idColGap = width * 0.032; // Sütunlar arası
  const idRowGap = height * 0.018; // Satırlar arası

  for (let col = 0; col < 9; col++) {
    const colCoords = [];
    for (let row = 0; row < 10; row++) {
      colCoords.push({ x: idStartX + (col * idColGap), y: idStartY + (row * idRowGap) });
    }
    coords.studentId.push(colCoords);
  }

  // Cevaplar Alanı (Alt taraf - 3 sütun halinde)
  const ansStartX = width * 0.18; // Sol sütun
  const ansStartY = height * 0.50; // Cevapların başladığı yer
  const ansColGap = width * 0.28; // Sütunlar arası geniş boşluk
  const ansRowGap = height * 0.015; // Sorular arası dikey boşluk
  const ansOptGap = width * 0.035; // A, B, C, D, E arası yatay boşluk

  for (let col = 0; col < 3; col++) {
    let questionsInThisCol = col === 2 ? 5 : 10; 
    for (let row = 0; row < questionsInCol; row++) {
      const optionCoords = [];
      for (let opt = 0; opt < 5; opt++) {
        optionCoords.push({
          x: ansStartX + (col * ansColGap) + (opt * ansOptGap),
          y: ansStartY + (row * ansRowGap)
        });
      }
      coords.answers.push(optionCoords);
    }
  }
  return coords;
}

/**
 * Baloncukları okur ve işaretli olanları döndürür.
 * @param {CanvasRenderingContext2D} ctx - Perspektifi düzeltilmiş tuvalin context'i
 * @param {Object} coords - calculateBubbleCoordinates'ten gelen koordinatlar
 * @returns {Object} - { studentId: "123456789", answers: ["A", "B", null, ...] }
 */
function readBubbles(ctx, coords) {
  const result = {
    studentId: "",
    answers: []
  };

  const FILL_THRESHOLD = 0.4; // Baloncuğun %40'ı siyahsa işaretli say

  // 1. Öğrenci Numarasını Oku
  for (let col = 0; col < coords.studentId.length; col++) {
    let markedOption = null;
    let markedCount = 0;

    for (let row = 0; row < coords.studentId[col].length; row++) {
      const point = coords.studentId[col][row];
      const fillRatio = getBubbleFillRatio(ctx, point.x, point.y, 8); // 8px yarıçap
      
      if (fillRatio > FILL_THRESHOLD) {
        markedOption = row; // 0-9 arası rakam
        markedCount++;
      }
    }

    // Eğer birden fazla işaret varsa geçersiz say (veya ilkini al)
    if (markedCount === 1) {
      result.studentId += markedOption.toString();
    } else if (markedCount > 1) {
      result.studentId += "X"; // Mükerrer okuma hatası
    } else {
      result.studentId += "0"; // Boş bırakılmışsa
    }
  }

  // 2. Cevapları Oku (A, B, C, D, E)
  const optionsLetters = ['A', 'B', 'C', 'D', 'E'];
  
  for (let q = 0; q < coords.answers.length; q++) {
    const questionOptions = coords.answers[q];
    const markedLetters = [];

    for (let opt = 0; opt < questionOptions.length; opt++) {
      const point = questionOptions[opt];
      const fillRatio = getBubbleFillRatio(ctx, point.x, point.y, 8);
      
      if (fillRatio > FILL_THRESHOLD) {
        markedLetters.push(optionsLetters[opt]);
      }
    }

    if (markedLetters.length === 0) {
      result.answers.push(null); // Boş
    } else if (markedLetters.length === 1) {
      result.answers.push(markedLetters[0]); // Tek işaret (Doğru veya Yanlış)
    } else {
      result.answers.push(markedLetters); // Birden fazla işaret (Mükerrer)
    }
  }

  return result;
}