// js/export.js

/**
 * Sonuçları CSV dosyası olarak indirir.
 * Türkçe karakterlerin Excel'de düzgün görünmesi için BOM (\uFEFF) eklenir.
 */
function downloadResultsCSV() {
  const results = getResults(); // storage.js'den gelir
  
  if (!results || results.length === 0) {
    showPopup('İndirilecek sonuç bulunamadı.', 'info');
    return;
  }

  // Başlık satırı
  let csvContent = '\uFEFF'; // UTF-8 BOM
  csvContent += 'Öğrenci No;Ad Soyad;Puan;Doğru;Yanlış;Boş;Tarih\n';

  // Veri satırları
  results.forEach(r => {
    const name = r.name || 'Sistemde Yok';
    const date = r.date || '';
    csvContent += `${r.no};${name};${r.score};${r.correct};${r.wrong};${r.blank};${date}\n`;
  });

  // Dosyayı indir
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'OMR_Sonuclari.csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}