import { $ } from './dom.js';
import { fmt, computeRows } from '../core/model.js';
import {
  renderComparisonChart,
  renderAveragesChart,
  renderTrendsChart,
  renderDetailedComparisonChart,
  renderCumulativeSavingsChart,
  renderConsumptionTrendChart,
  renderCostTrendChart,
  renderSummaryChart
} from './analysisCharts.js';

let currentModal = null;

export function openAnalysisModal({ meters, categories, store }) {
  // Закрываем предыдущую модалку если есть
  if (currentModal) {
    document.body.removeChild(currentModal);
  }

  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0,0,0,0.6);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 1000;
  `;

  const dialog = document.createElement('div');
  dialog.className = 'modal__dialog';
  dialog.style.cssText = `
    background: var(--bg-soft);
    border-radius: 12px;
    padding: 24px;
    max-width: 95vw;
    width: 1200px;
    max-height: 90vh;
    overflow-y: auto;
    border: 1px solid var(--border);
    position: relative;
  `;

  const activeCategory = store.getActiveCategory();
  const primaryMeter = meters.find(m => m.id === store.getActiveMeterId());
  const controlMeters = meters.filter(m => m.category === activeCategory && m.role === 'control');

  // Заголовок
  const header = document.createElement('div');
  header.className = 'modal__header';
  header.style.cssText = 'display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;';

  const title = document.createElement('h3');
  title.textContent = `📊 Анализ потребления - ${primaryMeter?.id || 'Не выбран счетчик'}`;

  const closeBtn = document.createElement('button');
  closeBtn.className = 'icon-btn';
  closeBtn.innerHTML = '✖';
  closeBtn.style.cssText = 'cursor: pointer; background: none; border: none; font-size: 18px;';

  header.appendChild(title);
  header.appendChild(closeBtn);

  // Тело
  const body = document.createElement('div');
  body.className = 'modal__body';

  if (!primaryMeter) {
    body.innerHTML = '<p class="muted">Выберите основной счетчик для анализа</p>';
  } else {
    // Выбор контрольного счетчика
    const controlSelector = createControlSelector(controlMeters, primaryMeter);
    body.appendChild(controlSelector);

    // Период анализа
    const periodSelector = createPeriodSelector();
    body.appendChild(periodSelector);

    // Контейнер для результатов
    const resultsContainer = document.createElement('div');
    resultsContainer.id = 'analysisResults';
    resultsContainer.innerHTML = '<p class="muted">Нажмите "Запустить анализ" для отображения результатов</p>';
    body.appendChild(resultsContainer);

    // Кнопка анализа
    const analyzeBtn = document.createElement('button');
    analyzeBtn.className = 'btn btn-accent';
    analyzeBtn.textContent = '🔄 Запустить анализ';
    analyzeBtn.style.cssText = 'margin: 16px 0;';
    analyzeBtn.onclick = (e) => {
      e.stopPropagation();
      const selectedControlId = document.getElementById('controlMeterSelect').value;
      const periodFrom = document.getElementById('analysisFrom').value;
      const periodTo = document.getElementById('analysisTo').value;

      const controlMeter = meters.find(m => m.id === selectedControlId);
      performAnalysis(primaryMeter, controlMeter, periodFrom, periodTo, resultsContainer);
    };
    body.appendChild(analyzeBtn);
  }

  // Футер
  const footer = document.createElement('div');
  footer.className = 'modal__footer';
  footer.style.cssText = 'display: flex; justify-content: flex-end; margin-top: 20px;';

  const closeFooterBtn = document.createElement('button');
  closeFooterBtn.className = 'btn';
  closeFooterBtn.textContent = 'Закрыть';
  footer.appendChild(closeFooterBtn);

  // Собираем модалку
  dialog.appendChild(header);
  dialog.appendChild(body);
  dialog.appendChild(footer);
  modal.appendChild(dialog);
  document.body.appendChild(modal);

  currentModal = modal;

  // ПРОСТЫЕ обработчики
  const closeModal = () => {
    if (currentModal) {
      document.body.removeChild(currentModal);
      currentModal = null;
    }
  };

  closeBtn.onclick = closeModal;
  closeFooterBtn.onclick = closeModal;

  // Закрытие по клику на фон
  modal.onclick = (e) => {
    if (e.target === modal) {
      closeModal();
    }
  };

  // Закрытие по Escape
  const handleEscape = (e) => {
    if (e.key === 'Escape') {
      closeModal();
      document.removeEventListener('keydown', handleEscape);
    }
  };
  document.addEventListener('keydown', handleEscape);

  console.log('✅ Модалка анализа открыта');
}

// Остальные функции без изменений
function createControlSelector(controlMeters, primaryMeter) {
  const container = document.createElement('div');
  container.className = 'row';
  container.style.cssText = 'margin-bottom: 20px;';

  const label = document.createElement('label');
  label.textContent = 'Контрольный счетчик для сравнения:';
  label.htmlFor = 'controlMeterSelect';

  const select = document.createElement('select');
  select.id = 'controlMeterSelect';
  select.className = 'select';

  const noneOption = document.createElement('option');
  noneOption.value = '';
  noneOption.textContent = '-- Без сравнения --';
  select.appendChild(noneOption);

  controlMeters.forEach(meter => {
    if (meter.id !== primaryMeter.id) {
      const option = document.createElement('option');
      option.value = meter.id;
      option.textContent = `${meter.id} (${meter.type})`;
      select.appendChild(option);
    }
  });

  container.appendChild(label);
  container.appendChild(select);
  return container;
}

function createPeriodSelector() {
  const today = new Date().toISOString().slice(0, 10);
  const lastMonth = new Date();
  lastMonth.setMonth(lastMonth.getMonth() - 1);
  const lastMonthStr = lastMonth.toISOString().slice(0, 10);

  const container = document.createElement('div');
  container.className = 'row';
  container.style.cssText = 'display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 20px;';

  const fromDiv = document.createElement('div');
  fromDiv.innerHTML = `
    <label for="analysisFrom">Период с:</label>
    <input type="date" id="analysisFrom" class="input" value="${lastMonthStr}">
  `;

  const toDiv = document.createElement('div');
  toDiv.innerHTML = `
    <label for="analysisTo">Период по:</label>
    <input type="date" id="analysisTo" class="input" value="${today}">
  `;

  container.appendChild(fromDiv);
  container.appendChild(toDiv);
  return container;
}

function performAnalysis(primaryMeter, controlMeter, periodFrom, periodTo, container) {
  container.innerHTML = '<p>Выполняется анализ...</p>';

  setTimeout(() => {
    const primaryRows = computeRows(primaryMeter, periodFrom, periodTo);
    const controlRows = controlMeter ? computeRows(controlMeter, periodFrom, periodTo) : [];

    const comparisonData = prepareComparisonData(primaryRows, controlRows, primaryMeter, controlMeter);

    renderAnalysisResults(comparisonData, primaryMeter, controlMeter, container);
  }, 100);
}

function prepareComparisonData(primaryRows, controlRows, primaryMeter, controlMeter) {
  const comparison = [];

  const allDates = [...new Set([
    ...primaryRows.map(r => r.date),
    ...controlRows.map(r => r.date)
  ])].sort();

  allDates.forEach(date => {
    const primaryRow = primaryRows.find(r => r.date === date);
    const controlRow = controlRows.find(r => r.date === date);

    if (primaryRow) {
      comparison.push({
        date,
        primaryConsumption: primaryRow.totalQty || 0,
        primaryCost: primaryRow.totalCost || 0,
        controlConsumption: controlRow?.totalQty || 0,
        controlCost: controlRow?.totalCost || 0,
        totalConsumption: (primaryRow.totalQty || 0) + (controlRow?.totalQty || 0),
        totalCost: (primaryRow.totalCost || 0) + (controlRow?.totalCost || 0),
        consumptionDiff: (primaryRow.totalQty || 0) - (controlRow?.totalQty || 0),
        costDiff: (primaryRow.totalCost || 0) - (controlRow?.totalCost || 0)
      });
    }
  });

  return comparison;
}


function renderAnalysisResults(comparisonData, primaryMeter, controlMeter, container) {
  if (comparisonData.length === 0) {
    container.innerHTML = '<p class="muted">Нет данных для анализа в выбранном периоде</p>';
    return;
  }

  container.innerHTML = '';

  // Статистика
  const stats = calculateStatistics(comparisonData);
  const statsElement = createStatsElement(stats, primaryMeter, controlMeter, comparisonData);
  container.appendChild(statsElement);

  // Таблица сравнения
  const tableElement = createComparisonTable(comparisonData, primaryMeter, controlMeter);
  container.appendChild(tableElement);

  // СРАВНИТЕЛЬНЫЙ ГРАФИК под таблицей
  if (controlMeter) {
    const comparisonChartSection = document.createElement('div');
    comparisonChartSection.style.cssText = 'margin-top: 30px; padding-top: 20px; border-top: 1px solid var(--border);';

    const chartTitle = document.createElement('h4');
    chartTitle.textContent = '📊 Сравнительный анализ: Основной vs Контрольный';
    chartTitle.style.cssText = 'margin-bottom: 16px; color: var(--primary);';
    comparisonChartSection.appendChild(chartTitle);

    const comparisonChartCanvas = document.createElement('canvas');
    comparisonChartCanvas.id = 'detailedComparisonChart';
    comparisonChartCanvas.height = 400;
    comparisonChartSection.appendChild(comparisonChartCanvas);

    container.appendChild(comparisonChartSection);
  }

  // ОСНОВНЫЕ ГРАФИКИ АНАЛИЗА
  const chartsContainer = document.createElement('div');
  chartsContainer.style.cssText = 'display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-top: 30px;';

  // График 1: Динамика потребления
  const chart1Section = document.createElement('div');
  chart1Section.innerHTML = '<h4>📈 Динамика потребления</h4>';
  const chart1 = document.createElement('canvas');
  chart1.id = 'averagesChart';
  chart1.height = 300;
  chart1Section.appendChild(chart1);

  // График 2: Динамика стоимости
  const chart2Section = document.createElement('div');
  chart2Section.innerHTML = '<h4>💰 Динамика стоимости</h4>';
  const chart2 = document.createElement('canvas');
  chart2.id = 'comparisonChart';
  chart2.height = 300;
  chart2Section.appendChild(chart2);

  // График 3: Накопительная экономия
  const chart3Section = document.createElement('div');
  chart3Section.style.cssText = 'grid-column: 1 / -1;';
  if (controlMeter) {
    chart3Section.innerHTML = '<h4>📊 Накопительная экономия/перерасход</h4>';
  } else {
    chart3Section.innerHTML = '<h4>📈 Динамика показателей</h4>';
  }
  const chart3 = document.createElement('canvas');
  chart3.id = 'trendsChart';
  chart3.height = 300;
  chart3Section.appendChild(chart3);

  chartsContainer.appendChild(chart1Section);
  chartsContainer.appendChild(chart2Section);
  chartsContainer.appendChild(chart3Section);
  container.appendChild(chartsContainer);

  // Рендерим все графики
  // В функции renderAnalysisResults замени рендеринг графиков:
  setTimeout(() => {
    try {
      // Сравнительный график (только если есть контрольный счетчик)
      if (controlMeter) {
        renderDetailedComparisonChart(comparisonData, primaryMeter, controlMeter);
      }

      // Динамика потребления
      renderConsumptionTrendChart(comparisonData, primaryMeter, controlMeter);

      // Динамика стоимости
      renderCostTrendChart(comparisonData, primaryMeter, controlMeter);

      // Накопительная экономия или обычные тренды
      if (controlMeter) {
        renderCumulativeSavingsChart(comparisonData, primaryMeter, controlMeter);
      } else {
        // Если нет контрольного счетчика, показываем сводный график
        renderSummaryChart(comparisonData, primaryMeter);
      }

      console.log('✅ Все графики отрендерены');
    } catch (error) {
      console.error('❌ Ошибка при рендеринге графиков:', error);
    }
  }, 500);
}




// function renderAnalysisResults(comparisonData, primaryMeter, controlMeter, container) {
//   if (comparisonData.length === 0) {
//     container.innerHTML = '<p class="muted">Нет данных для анализа в выбранном периоде</p>';
//     return;
//   }
//
//   container.innerHTML = '';
//
//   // Статистика
//   const stats = calculateStatistics(comparisonData);
//   const statsElement = createStatsElement(stats, primaryMeter, controlMeter, comparisonData);
//   container.appendChild(statsElement);
//
//   // Таблица сравнения
//   const tableElement = createComparisonTable(comparisonData, primaryMeter, controlMeter);
//   container.appendChild(tableElement);
//
//   // СРАВНИТЕЛЬНЫЙ ГРАФИК под таблицей (только если есть контрольный счетчик)
//   if (controlMeter) {
//     const comparisonChartSection = document.createElement('div');
//     comparisonChartSection.style.cssText = 'margin-top: 30px; padding-top: 20px; border-top: 1px solid var(--border);';
//
//     const chartTitle = document.createElement('h4');
//     chartTitle.textContent = '📊 Сравнительный анализ: Основной vs Контрольный';
//     chartTitle.style.cssText = 'margin-bottom: 16px; color: var(--primary);';
//     comparisonChartSection.appendChild(chartTitle);
//
//     const comparisonChartCanvas = document.createElement('canvas');
//     comparisonChartCanvas.id = 'detailedComparisonChart';
//     comparisonChartCanvas.height = 400;
//     comparisonChartSection.appendChild(comparisonChartCanvas);
//
//     container.appendChild(comparisonChartSection);
//
//     // Рендерим сравнительный график
//     setTimeout(() => {
//       renderDetailedComparisonChart(comparisonData, primaryMeter, controlMeter);
//     }, 100);
//   }
//
//   // ОСНОВНЫЕ ГРАФИКИ АНАЛИЗА
//   const chartsContainer = document.createElement('div');
//   chartsContainer.style.cssText = 'display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-top: 30px;';
//
//   // График 1: Сравнение потребления
//   const chart1Section = document.createElement('div');
//   chart1Section.innerHTML = '<h4>📈 Сравнение потребления</h4>';
//   const chart1 = document.createElement('canvas');
//   chart1.id = 'comparisonChart';
//   chart1.height = 300;
//   chart1Section.appendChild(chart1);
//
//   // График 2: Средние значения
//   const chart2Section = document.createElement('div');
//   chart2Section.innerHTML = '<h4>📊 Средние значения</h4>';
//   const chart2 = document.createElement('canvas');
//   chart2.id = 'averagesChart';
//   chart2.height = 300;
//   chart2Section.appendChild(chart2);
//
//   // График 3: Тренды
//   const chart3Section = document.createElement('div');
//   chart3Section.style.cssText = 'grid-column: 1 / -1;';
//   chart3Section.innerHTML = '<h4>📉 Тренды экономии/перерасхода</h4>';
//   const chart3 = document.createElement('canvas');
//   chart3.id = 'trendsChart';
//   chart3.height = 300;
//   chart3Section.appendChild(chart3);
//
//   chartsContainer.appendChild(chart1Section);
//   chartsContainer.appendChild(chart2Section);
//   chartsContainer.appendChild(chart3Section);
//   container.appendChild(chartsContainer);
//
//   // Рендерим все графики с задержкой для инициализации DOM
//   setTimeout(() => {
//     try {
//       // График сравнения (только если есть контрольный счетчик)
//       if (controlMeter && typeof renderComparisonChart === 'function') {
//         renderComparisonChart(comparisonData, primaryMeter, controlMeter);
//       }
//
//       // График средних значений
//       if (typeof renderAveragesChart === 'function') {
//         renderAveragesChart(comparisonData, primaryMeter, controlMeter);
//       }
//
//       // График трендов (только если есть контрольный счетчик)
//       if (controlMeter && typeof renderTrendsChart === 'function') {
//         renderTrendsChart(comparisonData, primaryMeter, controlMeter);
//       }
//
//       console.log('✅ Все графики отрендерены');
//     } catch (error) {
//       console.error('❌ Ошибка при рендеринге графиков:', error);
//     }
//   }, 500);
// }

function calculateStatistics(comparisonData) {
  const stats = {
    totalPrimaryConsumption: 0,
    totalPrimaryCost: 0,
    totalControlConsumption: 0,
    totalControlCost: 0,
    avgPrimaryConsumption: 0,
    avgPrimaryCost: 0,
    avgControlConsumption: 0,
    avgControlCost: 0,
    totalSavings: 0,
    avgSavings: 0
  };

  comparisonData.forEach(item => {
    stats.totalPrimaryConsumption += item.primaryConsumption;
    stats.totalPrimaryCost += item.primaryCost;
    stats.totalControlConsumption += item.controlConsumption;
    stats.totalControlCost += item.controlCost;
    stats.totalSavings += item.costDiff;
  });

  const periodCount = comparisonData.length;
  if (periodCount > 0) {
    stats.avgPrimaryConsumption = stats.totalPrimaryConsumption / periodCount;
    stats.avgPrimaryCost = stats.totalPrimaryCost / periodCount;
    stats.avgControlConsumption = stats.totalControlConsumption / periodCount;
    stats.avgControlCost = stats.totalControlCost / periodCount;
    stats.avgSavings = stats.totalSavings / periodCount;
  }

  return stats;
}

function createStatsElement(stats, primaryMeter, controlMeter, comparisonData) {
  const container = document.createElement('div');
  container.className = 'analysis-stats';
  container.style.cssText = `
    background: var(--chip-bg);
    border-radius: 12px;
    padding: 16px;
    margin-bottom: 20px;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 12px;
  `;

  const statItem = (label, value, isPositive = null) => {
    const div = document.createElement('div');
    div.innerHTML = `
      <div style="font-size: 12px; color: var(--muted);">${label}</div>
      <div style="font-size: 16px; font-weight: 600; ${
      isPositive === true ? 'color: #10b981;' :
        isPositive === false ? 'color: #ef4444;' : ''
    }">${value}</div>
    `;
    return div;
  };

  container.appendChild(statItem('Периодов анализа', comparisonData.length));
  container.appendChild(statItem(`Общее потребление (${primaryMeter.unit})`, fmt.num(stats.totalPrimaryConsumption)));
  container.appendChild(statItem('Общая стоимость', fmt.money(stats.totalPrimaryCost)));

  if (controlMeter) {
    container.appendChild(statItem('Среднее потребление', fmt.num(stats.avgPrimaryConsumption)));
    container.appendChild(statItem('Средняя стоимость', fmt.money(stats.avgPrimaryCost)));
    container.appendChild(statItem('Экономия/перерасход', fmt.money(stats.totalSavings), stats.totalSavings <= 0));
    container.appendChild(statItem('Средняя экономия', fmt.money(stats.avgSavings), stats.avgSavings <= 0));
  }

  return container;
}

function createComparisonTable(comparisonData, primaryMeter, controlMeter) {
  const container = document.createElement('div');
  container.style.cssText = 'overflow-x: auto; margin-bottom: 20px;';

  const table = document.createElement('table');
  table.className = 'table';

  const thead = document.createElement('thead');
  thead.innerHTML = `
    <tr>
      <th>Дата</th>
      <th>Основной (${primaryMeter.unit})</th>
      <th>Основной (₽)</th>
      ${controlMeter ? `
        <th>Контрольный (${controlMeter.unit})</th>
        <th>Контрольный (₽)</th>
        <th>Разница (${primaryMeter.unit})</th>
        <th>Разница (₽)</th>
        <th>Статус</th>
      ` : ''}
    </tr>
  `;
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  comparisonData.forEach(item => {
    const tr = document.createElement('tr');

    const consumptionDiff = controlMeter ? item.consumptionDiff : null;
    const costDiff = controlMeter ? item.costDiff : null;

    const consumptionColor = consumptionDiff <= 0 ? '#10b981' : '#ef4444';
    const costColor = costDiff <= 0 ? '#10b981' : '#ef4444';
    const status = costDiff <= 0 ? '✅ Экономия' : '⚠️ Перерасход';

    tr.innerHTML = `
      <td>${item.date}</td>
      <td>${fmt.num(item.primaryConsumption)}</td>
      <td>${fmt.money(item.primaryCost)}</td>
      ${controlMeter ? `
        <td>${fmt.num(item.controlConsumption)}</td>
        <td>${fmt.money(item.controlCost)}</td>
        <td style="color: ${consumptionColor}">${fmt.num(consumptionDiff)}</td>
        <td style="color: ${costColor}">${fmt.money(costDiff)}</td>
        <td style="color: ${costColor}">${status}</td>
      ` : ''}
    `;
    tbody.appendChild(tr);
  });

  table.appendChild(tbody);
  container.appendChild(table);
  return container;
}