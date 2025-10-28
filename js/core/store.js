// js/core/store.js
import { Meter } from './model.js';

const LS_KEY = 'pm-store-v1';

let _state = {
  categories: [],
  meters: [],
  activeCategory: 'electric',
  activeMeterId: null,
  period: { from: null, to: null }
};

// Демо-данные по умолчанию
const DEFAULT_DEMO_DATA = {
  "categories": [
    { "id": "electric", "name": "Электричество", "unit": "кВт⋅ч" },
    { "id": "coldwater", "name": "Холодная вода", "unit": "м³" },
    { "id": "hotwater", "name": "Горячая вода", "unit": "м³" },
    { "id": "heating", "name": "Отопление", "unit": "Гкал" },
    { "id": "gas", "name": "Газ", "unit": "м³" }
  ],
  "meters": [
    {
      "id": "A-00112233",
      "type": "Двухтарифный",
      "tariffType": "multi",
      "category": "electric",
      "role": "primary",
      "digits": 6,
      "coef": 1,
      "unit": "кВт⋅ч",
      "tariffs": {
        "day": 6.26,
        "night": 2.59
      },
      "tariffHistory": [
        {
          "from": "2024-01-01",
          "prices": {
            "day": 6.26,
            "night": 2.59
          }
        }
      ],
      "readings": [
        { "date": "2024-11-22", "registers": { "day": 0, "night": 0 } },
        { "date": "2024-12-22", "registers": { "day": 609, "night": 215 } },
        { "date": "2025-01-22", "registers": { "day": 1385, "night": 537 } }
      ]
    },
    {
      "id": "ХВС-001",
      "type": "Ультразвуковой",
      "tariffType": "single",
      "category": "coldwater",
      "role": "primary",
      "digits": 6,
      "coef": 1,
      "unit": "м³",
      "tariffs": {
        "total": 45.20
      },
      "tariffHistory": [
        {
          "from": "2025-01-01",
          "prices": {
            "total": 42.80
          }
        },
        {
          "from": "2025-07-01",
          "prices": {
            "total": 45.20
          }
        }
      ],
      "readings": [
        { "date": "2025-07-22", "registers": { "total": 1234 } },
        { "date": "2025-08-22", "registers": { "total": 1256 } }
      ]
    }
  ],
  "activeCategory": "electric",
  "activeMeterId": "A-00112233",
  "period": {
    "from": null,
    "to": null
  }
};

export const store = {
  async init() {
    await this.loadFromStorage();
  },

  // Getters
  getCategories() { return [..._state.categories]; },
  getMeters() { return _state.meters.map(m => new Meter(m)); },
  getActiveCategory() { return _state.activeCategory; },
  getActiveMeterId() { return _state.activeMeterId; },
  getPeriod() { return { ..._state.period }; },

  // Setters
  setCategories(categories) {
    _state.categories = [...categories];
    this.persist();
  },

  setMeters(meters) {
    _state.meters = [...meters];

    // Проверяем, что активный счетчик все еще существует
    if (_state.activeMeterId && !meters.find(m => m.id === _state.activeMeterId)) {
      const meterInCategory = meters.find(m => m.category === _state.activeCategory);
      _state.activeMeterId = meterInCategory?.id || meters[0]?.id || null;
    }

    this.persist();
  },

  setActiveCategory(categoryId) {
    _state.activeCategory = categoryId;

    // Обновляем активный счетчик при смене категории
    const metersInCategory = _state.meters.filter(m => m.category === categoryId);
    if (metersInCategory.length > 0 && !metersInCategory.find(m => m.id === _state.activeMeterId)) {
      _state.activeMeterId = metersInCategory[0].id;
    } else if (metersInCategory.length === 0) {
      _state.activeMeterId = null;
    }

    this.persist();
  },

  setActiveMeterId(meterId) {
    _state.activeMeterId = meterId;
    this.persist();
  },

  setPeriod(period) {
    _state.period = { ...period };
    this.persist();
  },

  // Meter operations
  createMeter(categoryId) {
    const meter = new Meter({
      id: `M-${Date.now()}`,
      category: categoryId,
      type: 'Новый счетчик',
      role: 'primary',
      digits: 6,
      coef: 1,
      unit: 'ед.',
      tariffs: {},
      readings: []
    });

    _state.meters.push(meter);
    this.persist();
    return meter;
  },


  recalculateAllReadings() {
    console.log('🔢 Пересчет всех показаний...');

    // Используй _state.meters вместо this.meters
    _state.meters.forEach(meter => {
      if (!meter.readings || meter.readings.length === 0) return;

      console.log(`📊 Счетчик ${meter.id}: ${meter.readings.length} показаний будут пересчитаны`);
    });

    this.persist();

    // Принудительно перерисуй интерфейс
    if (window.powerMeterApp) {
      window.powerMeterApp.renderAll();
    }
  },


  // // В класс store добавь метод:
  // recalculateAllReadings() {
  //   console.log('🔢 Пересчет всех показаний...');
  //
  //   this.meters.forEach(meter => {
  //     if (!meter.readings || meter.readings.length === 0) return;
  //
  //     // Просто помечаем, что данные нужно пересчитать при следующем рендеринге
  //     console.log(`📊 Счетчик ${meter.id}: ${meter.readings.length} показаний будут пересчитаны`);
  //   });
  //
  //   this.persist();
  // },



  // recalculateAllReadings() {
  //   console.log('Пересчет всех показаний...');
  //
  //   _state.meters.forEach(meter => {
  //     if (!meter.readings || meter.readings.length === 0) return;
  //
  //     // Сортируем показания по дате
  //     const sortedReadings = [...meter.readings].sort((a, b) => a.date.localeCompare(b.date));
  //
  //     // Просто помечаем, что нужен пересчет при следующем отображении
  //     // Фактический пересчет будет в computeRows при рендеринге
  //     console.log(`Счетчик ${meter.id}: ${sortedReadings.length} показаний будут пересчитаны`);
  //   });
  //
  //   this.persist();
  // },

  deleteMeter(meterId) {
    _state.meters = _state.meters.filter(m => m.id !== meterId);
    if (_state.activeMeterId === meterId) {
      const metersInCategory = _state.meters.filter(m => m.category === _state.activeCategory);
      _state.activeMeterId = metersInCategory[0]?.id || _state.meters[0]?.id || null;
    }
    this.persist();
  },

  addReading(meterId, reading) {
    const meterIndex = _state.meters.findIndex(m => m.id === meterId);
    if (meterIndex === -1) return false;

    if (!_state.meters[meterIndex].readings) {
      _state.meters[meterIndex].readings = [];
    }

    const existingIndex = _state.meters[meterIndex].readings.findIndex(r => r.date === reading.date);
    if (existingIndex >= 0) {
      _state.meters[meterIndex].readings[existingIndex] = reading;
    } else {
      _state.meters[meterIndex].readings.push(reading);
    }

    // Сортировка по дате
    _state.meters[meterIndex].readings.sort((a, b) => a.date.localeCompare(b.date));
    this.persist();
    return true;
  },

  replaceFromPayload(payload) {
    _state = { ..._state, ...payload };
    this.normalizeData();
    this.persist();
  },

  // Private methods
  async loadFromStorage() {
    try {
      const stored = localStorage.getItem(LS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        _state = { ..._state, ...parsed };
        this.normalizeData();
        console.log('Данные загружены из localStorage');
      } else {
        await this.loadDemoData();
      }
    } catch (error) {
      console.warn('Failed to load from storage, loading demo data', error);
      await this.loadDemoData();
    }
  },

  async loadDemoData() {
    try {
      const response = await fetch('./data/demo.json');
      if (response.ok) {
        const demoData = await response.json();
        this.replaceFromPayload(demoData);
        console.log('Демо-данные загружены из demo.json');
        return;
      }
    } catch (error) {
      console.warn('Не удалось загрузить demo.json, используем встроенные демо-данные', error);
    }

    this.replaceFromPayload(DEFAULT_DEMO_DATA);
    console.log('Используются встроенные демо-данные');
  },

  async loadDemo() {
    if (confirm('Загрузить демо-данные? Текущие данные будут потеряны.')) {
      await this.loadDemoData();
      return true;
    }
    return false;
  },

  normalizeData() {
    _state.categories = _state.categories || [];
    _state.meters = _state.meters || [];
    _state.period = _state.period || { from: null, to: null };

    // Ensure active meter exists
    if (_state.activeMeterId && !_state.meters.find(m => m.id === _state.activeMeterId)) {
      _state.activeMeterId = _state.meters[0]?.id || null;
    }

    // Ensure active category exists
    if (!_state.categories.find(c => c.id === _state.activeCategory)) {
      _state.activeCategory = _state.categories[0]?.id || 'electric';
    }
  },

  persist() {
    localStorage.setItem(LS_KEY, JSON.stringify(_state));
  }
};