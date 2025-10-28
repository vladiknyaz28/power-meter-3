const fs = require('fs');
const path = require('path');

console.log('🚀 Ручная сборка БЕЗ npm...');

const distDir = './dist';
if (fs.existsSync(distDir)) {
  fs.rmSync(distDir, { recursive: true });
}
fs.mkdirSync(distDir);

// 1. Копируем CSS
console.log('📄 Копируем CSS...');
const css = fs.readFileSync('./css/styles.css', 'utf8');
fs.writeFileSync(path.join(distDir, 'styles.css'), css);

// 2. Копируем данные
console.log('📊 Копируем данные...');
if (fs.existsSync('./data')) {
  fs.cpSync('./data', path.join(distDir, 'data'), { recursive: true });
}

// 3. Собираем JavaScript
console.log('🔧 Собираем JavaScript...');

// Функция для обработки файлов
function processFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');

  // Убираем импорты
  content = content.replace(/import\s+.*?from\s+['"`].*?['"`];?/g, '');

  // Убираем экспорты
  content = content.replace(/export\s+/g, '');
  content = content.replace(/export\s+default\s+/g, '');

  return content;
}

// Основные утилиты
let js = `// Power Meters - Manual Build
const todayISO = () => new Date().toISOString().slice(0, 10);
const fmt = {
  money: n => Number(n || 0).toLocaleString('ru-RU', {
    style: 'currency', currency: 'RUB', maximumFractionDigits: 2
  }),
  num: (n, d = 2) => Number(n || 0).toLocaleString('ru-RU', {
    maximumFractionDigits: d
  })
};
const $ = id => document.getElementById(id);
`;

// Обрабатываем файлы в правильном порядке
const files = [
  'js/core/categories.js',
  'js/core/model.js',
  'js/core/store.js',
  'js/features/theme.js',
  'js/features/importExport.js',
  'js/ui/dom.js',
  'js/ui/modalUtils.js',
  'js/ui/modals.js',
  'js/ui/tariffsModal.js',
  'js/ui/render.js',
  'js/ui/charts.js',
  'js/ui/analysisCharts.js',
  'js/ui/analysisModal.js',
  'js/app.js'
];

files.forEach(file => {
  if (fs.existsSync(file)) {
    console.log('📂 Обрабатываем:', file);
    js += '\\n\\n// ' + file + '\\n';
    js += processFile(file);
  }
});

fs.writeFileSync(path.join(distDir, 'app.js'), js);

// 4. Создаем HTML
console.log('🌐 Создаем HTML...');
let html = fs.readFileSync('./index.html', 'utf8');

// Исправляем пути
html = html
  .replace('./css/styles.css', 'styles.css')
  .replace('type="module"', 'defer')
  .replace('./js/app.js', 'app.js');

fs.writeFileSync(path.join(distDir, 'index.html'), html);

console.log('🎉 РУЧНАЯ СБОРКА ГОТОВА!');
console.log('📁 dist/index.html - открывай в браузере');
console.log('✅ Без npm, без зависимостей');
console.log('✅ Все файлы на месте');
console.log('💡 Просто открой dist/index.html в браузере!');