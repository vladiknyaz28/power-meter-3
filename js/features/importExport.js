// js/features/importExport.js
export const importExport = {
  wire({ exportBtn, importBtn, importFile, demoBtn, onImported }) {
    // Экспорт
    exportBtn.addEventListener('click', () => {
      try {
        const data = localStorage.getItem('pm-store-v1') || '{}';
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `power-meters-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
      } catch (error) {
        alert('Ошибка при экспорте: ' + error.message);
      }
    });

    // Импорт
    importBtn.addEventListener('click', () => importFile.click());

    importFile.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;

      try {
        const text = await file.text();
        const data = JSON.parse(text);

        if (onImported) {
          onImported(data);
        }
      } catch (error) {
        alert('Ошибка при импорте: ' + error.message);
      } finally {
        e.target.value = '';
      }
    });

    // Демо
    demoBtn.addEventListener('click', () => {
      // Демо обрабатывается в app.js
      if (typeof window.loadDemoData === 'function') {
        window.loadDemoData();
      }
    });
  }
};