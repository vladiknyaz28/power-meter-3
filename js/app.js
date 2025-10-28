// js/app.js
import {store} from './core/store.js';
import {theme} from './features/theme.js';
import {importExport} from './features/importExport.js';
import {$} from './ui/dom.js';
import {
  renderCategoryMenu,
  renderMeterCard,
  renderReadingsTable
} from './ui/render.js';
import {renderMainChart} from './ui/charts.js';
import {openMeterModal, openReadingModal} from './ui/modals.js';
import {openTariffsModal} from './ui/tariffsModal.js';
import {todayISO, computeRows} from './core/model.js';

class PowerMeterApp {
  constructor() {
    this.store = store;
    this.init();
  }

  async init() {
    await this.store.init();
    this.setupTheme();
    this.setupImportExport();
    this.setupEventListeners();
    this.renderAll();
  }

  setupTheme() {
    theme.initSelect($('themeSelect'));
  }

  setupImportExport() {
    importExport.wire({
      exportBtn: $('exportBtn'),
      importBtn: $('importBtn'),
      importFile: $('importFile'),
      demoBtn: $('demoBtn'),
      onImported: (data) => {
        this.store.replaceFromPayload(data);
        this.renderAll();
        alert('Данные успешно импортированы!');
      }
    });
  }

  setupEventListeners() {
    // Категории
    $('addCategoryBtn').addEventListener('click', () => this.addCategory());
    $('meterSelect').addEventListener('change', (e) => {
      this.store.setActiveMeterId(e.target.value);
      this.renderAll();
    });

    // Период фильтра
    $('applyPeriod').addEventListener('click', () => this.applyPeriod());
    $('clearPeriod').addEventListener('click', () => this.clearPeriod());

    // Действия со счетчиками
    $('addMeterBtn').addEventListener('click', () => this.addMeter());
    $('editMeterBtn').addEventListener('click', () => this.editMeter());
    $('tariffsBtn').addEventListener('click', () => this.manageTariffs());
    $('deleteMeterBtn').addEventListener('click', () => this.deleteMeter());

    // Показания
    $('addReadingBtn').addEventListener('click', () => this.addReading());
    $('editLastReadingBtn').addEventListener('click', () => this.editLastReading());

    // Редактирование показаний по двойному клику
    $('readingsTbody').addEventListener('dblclick', (e) => {
      const row = e.target.closest('tr');
      if (row && !e.target.closest('button')) {
        const date = row.cells[0].textContent;
        this.editReadingByDate(date);
      }
    });

    // Анализ
    $('historyBtn').addEventListener('click', () => this.showAnalysis());
  }

  async showAnalysis() {
    console.log('🔴 Кнопка Анализ нажата - НАЧАЛО');

    const meter = this.store.getMeters().find(m => m.id === this.store.getActiveMeterId());
    if (!meter) {
      console.log('🔴 Нет выбранного счетчика');
      alert('Выберите счетчик для анализа');
      return;
    }

    console.log('🟢 Выбран счетчик:', meter.id);

    try {
      console.log('📦 Пытаемся загрузить модуль анализа...');

      // Пробуем разные пути импорта
      let analysisModule;
      try {
        analysisModule = await import('./ui/analysisModal.js');
        console.log('✅ Модуль загружен через относительный путь');
      } catch (e1) {
        console.log('❌ Ошибка относительного пути:', e1);
        try {
          analysisModule = await import('/js/ui/analysisModal.js');
          console.log('✅ Модуль загружен через абсолютный путь');
        } catch (e2) {
          console.log('❌ Ошибка абсолютного пути:', e2);
          throw new Error('Не удалось загрузить модуль анализа');
        }
      }

      console.log('🟢 Модуль анализа:', analysisModule);

      if (analysisModule && analysisModule.openAnalysisModal) {
        console.log('🚀 Вызываем openAnalysisModal');
        analysisModule.openAnalysisModal({
          meters: this.store.getMeters(),
          categories: this.store.getCategories(),
          store: this.store
        });
        console.log('🟢 Модалка анализа должна быть открыта');
      } else {
        console.log('❌ openAnalysisModal не найдена в модуле');
        throw new Error('Функция openAnalysisModal не найдена');
      }

    } catch (error) {
      console.error('🔴 КРИТИЧЕСКАЯ ОШИБКА:', error);
      console.log('🔄 Переходим к fallback анализу');
      this.showOldAnalysis();
    }
  }

  showOldAnalysis() {
    const meter = this.store.getMeters().find(m => m.id === this.store.getActiveMeterId());
    if (!meter) {
      alert('Выберите счетчик для анализа');
      return;
    }

    const rows = computeRows(meter);
    if (rows.length === 0) {
      alert('Нет данных для анализа');
      return;
    }

    const totalConsumption = rows.reduce((sum, row) => sum + (row.totalQty || 0), 0);
    const totalCost = rows.reduce((sum, row) => sum + (row.totalCost || 0), 0);
    const avgMonthly = totalConsumption / rows.length;

    const analysisText = `
Анализ потребления для ${meter.id}:

Всего периодов: ${rows.length}
Общее потребление: ${totalConsumption.toFixed(2)} ${meter.unit}
Общая стоимость: ${this.fmt.money(totalCost)}
Среднемесячное: ${avgMonthly.toFixed(2)} ${meter.unit}
    `.trim();

    alert(analysisText);
  }

  async loadDemoData() {
    const loaded = await this.store.loadDemo();
    if (loaded) {
      this.renderAll();
      alert('Демо-данные загружены!');
    }
  }

  renderAll() {
    this.renderCategoryMenu();
    this.renderMeterSelect();
    this.renderMeterCard();
    this.renderReadingsTable();
    this.renderChart();
    this.updatePeriodInputs();
  }

  renderCategoryMenu() {
    const container = $('categoryMenu');
    const categories = this.store.getCategories();
    const activeId = this.store.getActiveCategory();

    renderCategoryMenu({
      container,
      categories,
      activeId,
      onSwitch: (catId) => {
        this.store.setActiveCategory(catId);
        const meters = this.store.getMeters().filter(m => m.category === catId);
        this.store.setActiveMeterId(meters[0]?.id || null);
        this.renderAll();
      }
    });
  }

  renderMeterSelect() {
    const select = $('meterSelect');
    select.innerHTML = '';

    const meters = this.store.getMeters()
      .filter(m => m.category === this.store.getActiveCategory());

    if (meters.length === 0) {
      const option = document.createElement('option');
      option.value = '';
      option.textContent = 'Нет счетчиков';
      select.appendChild(option);
      select.disabled = true;
      return;
    }

    select.disabled = false;
    meters.forEach(meter => {
      const option = document.createElement('option');
      option.value = meter.id;
      option.textContent = `${meter.id}${meter.role === 'control' ? ' (контрольный)' : ''}`;
      if (meter.id === this.store.getActiveMeterId()) option.selected = true;
      select.appendChild(option);
    });
  }

  renderMeterCard() {
    const meter = this.store.getMeters().find(m => m.id === this.store.getActiveMeterId());
    renderMeterCard({
      meter,
      todayStr: todayISO()
    });
  }

  renderReadingsTable() {
    const meter = this.store.getMeters().find(m => m.id === this.store.getActiveMeterId());
    const period = this.store.getPeriod();
    const rows = computeRows(meter, period.from, period.to);

    renderReadingsTable({
      meter,
      rows,
      tableHead: $('readingsThead'),
      tableBody: $('readingsTbody'),
      onEditReading: (reading) => {
        openReadingModal({
          meter,
          reading: reading,
          onSave: (updatedReading) => {
            this.store.addReading(meter.id, updatedReading);
            this.renderAll();
            alert('Показание обновлено!');
          }
        });
      }
    });
  }

  renderChart() {
    const meter = this.store.getMeters().find(m => m.id === this.store.getActiveMeterId());
    const period = this.store.getPeriod();
    const rows = computeRows(meter, period.from, period.to);

    renderMainChart({meter, rows});
  }

  updatePeriodInputs() {
    const period = this.store.getPeriod();
    $('p_from').value = period.from || '';
    $('p_to').value = period.to || '';
  }

  // Методы действий
  addCategory() {
    const nameInput = $('newCategoryName');
    const name = (nameInput.value || '').trim();

    if (!name) {
      alert('Введите название категории');
      return;
    }

    const categories = this.store.getCategories();
    const exists = categories.some(c => c.name.toLowerCase() === name.toLowerCase());

    if (exists) {
      alert('Такая категория уже существует');
      return;
    }

    const id = name.toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^\w\-а-яё]/gi, '')
      .slice(0, 24) || 'category';

    const newCategories = [...categories, {id, name, unit: 'ед.'}];
    this.store.setCategories(newCategories);
    this.store.setActiveCategory(id);

    nameInput.value = '';
    this.renderAll();
  }

  editReadingByDate(date) {
    const meter = this.store.getMeters().find(m => m.id === this.store.getActiveMeterId());
    if (!meter) {
      alert('Выберите счетчик');
      return;
    }

    const reading = meter.readings.find(r => r.date === date);
    if (!reading) {
      alert('Показания не найдены');
      return;
    }

    openReadingModal({
      meter,
      reading: reading,
      onSave: (updatedReading) => {
        this.store.addReading(meter.id, updatedReading);
        this.renderAll();
        alert('Показание обновлено!');
      }
    });
  }

  addMeter() {
    const categories = this.store.getCategories();

    openMeterModal({
      categories,
      onSave: (meterData) => {
        const newMeter = {
          ...meterData,
          tariffHistory: [],
          readings: []
        };

        const currentMeters = this.store.getMeters();
        this.store.setMeters([...currentMeters, newMeter]);
        this.store.setActiveMeterId(newMeter.id);
        this.renderAll();

        alert(`Счетчик "${newMeter.id}" добавлен!`);
      }
    });
  }

  editMeter() {
    const meter = this.store.getMeters().find(m => m.id === this.store.getActiveMeterId());
    if (!meter) {
      alert('Выберите счетчик для редактирования');
      return;
    }

    const categories = this.store.getCategories();

    openMeterModal({
      meter,
      categories,
      onSave: (meterData) => {
        const updatedMeter = {
          ...meter,
          ...meterData,
          tariffHistory: meter.tariffHistory || [],
          readings: meter.readings || []
        };

        const currentMeters = this.store.getMeters().map(m =>
          m.id === meter.id ? updatedMeter : m
        );
        this.store.setMeters(currentMeters);
        this.store.setActiveMeterId(updatedMeter.id);
        this.renderAll();

        alert(`Счетчик "${updatedMeter.id}" обновлен!`);
      },
      onDelete: () => {
        this.store.deleteMeter(meter.id);
        this.renderAll();
        alert(`Счетчик "${meter.id}" удален!`);
      }
    });
  }

  manageTariffs() {
    const meter = this.store.getMeters().find(m => m.id === this.store.getActiveMeterId());
    if (!meter) {
      alert('Выберите счетчик');
      return;
    }

    openTariffsModal({
      meter,
      onSave: (updatedMeter) => {
        const currentMeters = this.store.getMeters().map(m =>
          m.id === updatedMeter.id ? updatedMeter : m
        );
        this.store.setMeters(currentMeters);
        this.renderAll();
        alert('Тарифы обновлены! Пересчитайте показания для применения новых тарифов.');
      }
    });
  }

  deleteMeter() {
    const meter = this.store.getMeters().find(m => m.id === this.store.getActiveMeterId());
    if (!meter) return;

    if (confirm(`Удалить счетчик "${meter.id}"?`)) {
      this.store.deleteMeter(meter.id);
      this.renderAll();
    }
  }

  addReading() {
    const meter = this.store.getMeters().find(m => m.id === this.store.getActiveMeterId());
    if (!meter) {
      alert('Выберите счетчик');
      return;
    }

    openReadingModal({
      meter,
      onSave: (reading) => {
        this.store.addReading(meter.id, reading);
        this.renderAll();
        alert('Показание добавлено!');
      }
    });
  }

  editLastReading() {
    const meter = this.store.getMeters().find(m => m.id === this.store.getActiveMeterId());
    if (!meter || !meter.readings || meter.readings.length === 0) {
      alert('Нет показаний для редактирования');
      return;
    }

    const lastReading = meter.readings[meter.readings.length - 1];

    openReadingModal({
      meter,
      reading: lastReading,
      onSave: (reading) => {
        this.store.addReading(meter.id, reading);
        this.renderAll();
        alert('Показание обновлено!');
      }
    });
  }

  applyPeriod() {
    const from = $('p_from').value || null;
    const to = $('p_to').value || null;
    this.store.setPeriod({from, to});
    this.renderAll();
  }

  clearPeriod() {
    $('p_from').value = '';
    $('p_to').value = '';
    this.store.setPeriod({from: null, to: null});
    this.renderAll();
  }

  // Вспомогательная функция форматирования
  fmt = {
    money: n => Number(n || 0).toLocaleString('ru-RU', {
      style: 'currency',
      currency: 'RUB',
      maximumFractionDigits: 2
    })
  }
}

// Глобальная функция для демо-кнопки
window.loadDemoData = () => {
  if (window.powerMeterApp) {
    window.powerMeterApp.loadDemoData();
  }
};

// Запуск приложения когда DOM готов
document.addEventListener('DOMContentLoaded', () => {
  window.powerMeterApp = new PowerMeterApp();
});