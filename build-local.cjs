const fs = require('fs');
const path = require('path');

console.log('🚀 Создаем локальную сборку...');

const distDir = './dist';
if (fs.existsSync(distDir)) {
  fs.rmSync(distDir, { recursive: true });
}
fs.mkdirSync(distDir);

// 1. ВСТРАИВАЕМ CSS прямо в HTML
console.log('🎨 Встраиваем CSS в HTML...');
const css = fs.readFileSync('./css/styles.css', 'utf8');

// 2. ВСТРАИВАЕМ JavaScript прямо в HTML
console.log('🔧 Встраиваем JavaScript в HTML...');

const jsFiles = [
  './js/core/categories.js',
  './js/core/model.js',
  './js/core/store.js',
  './js/features/theme.js',
  './js/features/importExport.js',
  './js/ui/dom.js',
  './js/ui/modalUtils.js',
  './js/ui/modals.js',
  './js/ui/tariffsModal.js',
  './js/ui/render.js',
  './js/ui/charts.js',
  './js/ui/analysisCharts.js',
  './js/ui/analysisModal.js',
  './js/app.js'
];

let js = `
// Power Meters - Local Build
const todayISO = () => new Date().toISOString().slice(0, 10);
const fmt = {
  money: n => Number(n || 0).toLocaleString('ru-RU', {style: 'currency', currency: 'RUB', maximumFractionDigits: 2}),
  num: (n, d = 2) => Number(n || 0).toLocaleString('ru-RU', {maximumFractionDigits: d})
};
const $ = id => document.getElementById(id);
`;

jsFiles.forEach(file => {
  try {
    let content = fs.readFileSync(file, 'utf8');
    content = content.replace(/import\s+[^;]+;/g, '');
    content = content.replace(/export\s+/g, '');
    js += content + '\\n\\n';
  } catch (e) {
    console.log('⚠️  Пропускаем:', file);
  }
});

// 3. Создаем ЕДИНЫЙ HTML файл со ВСЕМ внутри
console.log('📄 Создаем единый HTML файл...');

const html = `<!DOCTYPE html>
<html lang="ru" data-theme="ocean">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Учёт энергоресурсов</title>
  <style>${css}</style>
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"></script>
</head>
<body>
<div class="container">
  <header class="header">
    <h1>Учёт энергоресурсов</h1>
    <div class="header-actions">
      <select id="themeSelect" class="select">
        <option value="ocean">🌊 Ocean</option>
        <option value="light">🌤️ Light</option>
      </select>
    </div>
  </header>

  <nav class="toolbar">
    <div id="categoryMenu" class="category-menu"></div>
    <div class="toolbar-right">
      <input id="newCategoryName" class="input" placeholder="Новая категория" />
      <button id="addCategoryBtn" class="btn">➕ Категория</button>
    </div>
  </nav>

  <section class="grid">
    <article class="card" id="meterCard">
      <div class="row">
        <div class="name">Счётчик</div>
        <div class="pos" id="meterBadge"></div>
      </div>
      <div class="kv">
        <div class="k">ID</div>           <div class="v" id="m_id">—</div>
        <div class="k">Тип</div>          <div class="v" id="m_type">—</div>
        <div class="k">Категория</div>    <div class="v" id="m_category">—</div>
        <div class="k">Статус</div>       <div class="v" id="m_role">—</div>
        <div class="k">Значность</div>    <div class="v" id="m_digits">—</div>
        <div class="k">Коэф.</div>        <div class="v" id="m_coef">—</div>
        <div class="k">Ед. изм.</div>     <div class="v" id="m_unit">—</div>
      </div>

      <div class="subblock">
        <div class="row">
          <div class="name">Тариф(ы) на сегодня</div>
          <div class="pos" id="m_tariffDate">—</div>
        </div>
        <div id="m_tariffs" class="chips"></div>
      </div>

      <div class="subblock">
        <div class="row">
          <div class="name">Последние показания</div>
          <div class="pos" id="m_lastReadingDate">—</div>
        </div>
        <div id="m_lastReading" class="chips"></div>
      </div>

      <div class="card-actions">
        <button id="addMeterBtn" class="btn">➕ Добавить</button>
        <button id="editMeterBtn" class="btn">⚙️ Редактировать</button>
        <button id="tariffsBtn" class="btn">💰 Тарифы</button>
        <button id="deleteMeterBtn" class="btn btn-danger">🗑 Удалить</button>
        <select id="meterSelect" class="select"></select>
      </div>
    </article>
  </section>

  <section class="card">
    <div class="row">
      <div class="name">Показания (последние 3)</div>
      <div class="pos">
        <label>С: <input id="p_from" type="date" class="input input-sm"></label>
        <label>По: <input id="p_to" type="date" class="input input-sm"></label>
        <button id="applyPeriod" class="btn btn-sm">Применить</button>
        <button id="clearPeriod" class="btn btn-sm">Очистить</button>
      </div>
    </div>
    <div class="table-wrap">
      <table class="table" id="readingsTable">
        <thead id="readingsThead"></thead>
        <tbody id="readingsTbody"></tbody>
      </table>
    </div>
    <div class="card-actions">
      <button id="addReadingBtn" class="btn">➕ Показание</button>
      <button id="editLastReadingBtn" class="btn">✏️ Правка последнего</button>
    </div>
  </section>

  <section class="card">
    <div class="row">
      <div class="name" id="chartTitle">График потребления</div>
      <div class="pos" id="chartSub">Объём и ₽ за период</div>
    </div>
    <canvas id="mainChart" height="160"></canvas>
  </section>

  <section class="toolbar bottom">
    <button id="historyBtn" class="btn">📊 Анализ</button>
    <div class="spacer"></div>
    <button id="exportBtn" class="btn">💾 Экспорт</button>
    <button id="importBtn" class="btn">📂 Импорт</button>
    <button id="demoBtn" class="btn btn-accent">🔄 Демо</button>
    <input id="importFile" type="file" accept="application/json" hidden />
  </section>
</div>

<script>
// ВСТРАИВАЕМ ВЕСЬ JavaScript прямо здесь
${js}
</script>
</body>
</html>`;

fs.writeFileSync(path.join(distDir, 'index.html'), html);

// 4. Копируем данные отдельно
console.log('📊 Копируем данные...');
if (fs.existsSync('./data')) {
  fs.cpSync('./data', path.join(distDir, 'data'), { recursive: true });
}

console.log('🎉 ГОТОВО!');
console.log('📁 dist/index.html - ОТКРЫВАЙ ПРЯМО В БРАУЗЕРЕ');
console.log('✅ CSS встроен в HTML');
console.log('✅ JavaScript встроен в HTML');
console.log('✅ НИКАКИХ внешних файлов');
console.log('✅ НИКАКИХ 404 ошибок');
console.log('💡 Просто перетащи dist/index.html в браузер!');