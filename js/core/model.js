// js/core/model.js
export class Meter {
  constructor(data = {}) {
    this.id = data.id || '';
    this.type = data.type || '';
    this.tariffType = data.tariffType || 'single';
    this.category = data.category || 'electric';
    this.role = data.role || 'primary';
    this.digits = data.digits || 6;
    this.coef = data.coef || 1;
    this.unit = data.unit || 'ед.';
    this.tariffs = data.tariffs || {};
    this.tariffHistory = data.tariffHistory || [];
    this.readings = data.readings || [];
  }
}

export const todayISO = () => new Date().toISOString().slice(0, 10);

export const fmt = {
  money: n => Number(n || 0).toLocaleString('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 2
  }),
  num: (n, d = 2) => Number(n || 0).toLocaleString('ru-RU', {
    maximumFractionDigits: d
  })
};

// Цены на конкретную дату с учетом истории
export function pricesOnDate(meter, dateISO) {
  if (!meter) return {};

  const dateStr = dateISO ? dateISO.slice(0, 10) : todayISO();

  console.log(`🔍 Поиск тарифа для ${meter.id} на дату ${dateStr}`);
  console.log('История тарифов:', meter.tariffHistory);

  // Если нет истории, используем текущие тарифы
  if (!meter.tariffHistory || meter.tariffHistory.length === 0) {
    console.log('📝 Нет истории, используем текущие тарифы:', meter.tariffs);
    return meter.tariffs || {};
  }

  // Сортируем историю по дате (от старых к новым)
  const sortedHistory = [...meter.tariffHistory]
    .filter(v => v.from && v.prices)
    .sort((a, b) => a.from.localeCompare(b.from));

  console.log('📊 Отсортированная история:', sortedHistory);

  let activeTariff = null;

  // Ищем последний тариф, который начал действовать ДО или В указанную дату
  for (let i = sortedHistory.length - 1; i >= 0; i--) {
    const tariff = sortedHistory[i];
    if (tariff.from <= dateStr) {
      activeTariff = tariff;
      break;
    }
  }

  // Если не нашли, используем самый старый тариф
  if (!activeTariff && sortedHistory.length > 0) {
    activeTariff = sortedHistory[0];
  }

  const result = activeTariff?.prices || meter.tariffs || {};
  console.log('✅ Выбран тариф:', result);

  return result;
}

// Определяем тип счетчика для расчетов
function getMeterType(meter) {
  if (!meter) return 'other';

  // Используем поле tariffType вместо анализа тарифов
  if (meter.tariffType === 'multi') {
    return 'electric';
  }

  return 'other';
}

// Правильная реализация computeRows с учетом истории тарифов
export function computeRows(meter, fromDate = null, toDate = null) {
  if (!meter) return [];

  console.log(`=== Пересчет показаний для ${meter.id} ===`);
  console.log('Текущие тарифы:', meter.tariffs);
  console.log('История тарифов:', meter.tariffHistory);

  // Сортируем показания по дате по возрастанию для правильного расчета дельт
  const allReadings = (meter.readings || [])
    .filter(r => r?.date)
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date));

  // Фильтруем по периоду
  const filteredReadings = allReadings.filter(r => {
    return (!fromDate || r.date >= fromDate) && (!toDate || r.date <= toDate);
  });

  // Берем последние 3 если период не задан
  const readingsToShow = (fromDate || toDate) ? filteredReadings : filteredReadings.slice(-3);

  const result = [];
  const meterType = getMeterType(meter);

  for (let i = 0; i < readingsToShow.length; i++) {
    const current = readingsToShow[i];
    const currentIndex = allReadings.findIndex(r => r.date === current.date);
    const previous = currentIndex > 0 ? allReadings[currentIndex - 1] : null;

    // Получаем тарифы на дату текущего показания с учетом истории
    const prices = pricesOnDate(meter, current.date);

    console.log(`📅 Показание ${current.date}:`, {
      дата: current.date,
      тарифы: prices,
      показания: current.registers
    });

    if (meterType === 'electric') {
      // Расчет для электрики (день/ночь)
      const dayCurrent = Number(current.registers?.day || 0);
      const nightCurrent = Number(current.registers?.night || 0);

      const dayPrevious = Number(previous?.registers?.day || 0);
      const nightPrevious = Number(previous?.registers?.night || 0);

      // Расчет дельт с учетом переполнения счетчика
      let dayDelta = dayCurrent - dayPrevious;
      let nightDelta = nightCurrent - nightPrevious;

      if (dayDelta < 0 && meter.digits) {
        dayDelta = dayCurrent + Math.pow(10, meter.digits) - dayPrevious;
      }
      if (nightDelta < 0 && meter.digits) {
        nightDelta = nightCurrent + Math.pow(10, meter.digits) - nightPrevious;
      }

      // Применяем коэффициент
      dayDelta = Math.max(0, dayDelta) * (meter.coef || 1);
      nightDelta = Math.max(0, nightDelta) * (meter.coef || 1);

      const dayCost = dayDelta * (prices.day || 0);
      const nightCost = nightDelta * (prices.night || 0);

      const totalQty = dayDelta + nightDelta;
      const totalCost = dayCost + nightCost;

      result.push({
        date: current.date,
        registers: current.registers,
        prev: previous?.registers || null,
        prices,

        // Данные для дня
        day: {
          current: dayCurrent,
          previous: dayPrevious,
          delta: dayDelta,
          cost: dayCost,
          price: prices.day || 0
        },

        // Данные для ночи
        night: {
          current: nightCurrent,
          previous: nightPrevious,
          delta: nightDelta,
          cost: nightCost,
          price: prices.night || 0
        },

        // Итоги
        totalQty,
        totalCost,
        unit: meter.unit,
        isElectric: true,
        meterType: 'electric'
      });
    } else {
      // Расчет для обычных счетчиков
      const channels = Object.keys(prices);
      const deltas = {};
      const costs = {};
      let totalQty = 0;
      let totalCost = 0;

      channels.forEach(channel => {
        const currentVal = Number(current.registers?.[channel] || 0);
        const previousVal = Number(previous?.registers?.[channel] || 0);

        let delta = currentVal - previousVal;
        if (delta < 0 && meter.digits) {
          delta = currentVal + Math.pow(10, meter.digits) - previousVal;
        }

        delta = Math.max(0, delta) * (meter.coef || 1);
        const cost = delta * (prices[channel] || 0);

        deltas[channel] = delta;
        costs[channel] = cost;
        totalQty += delta;
        totalCost += cost;
      });

      result.push({
        date: current.date,
        registers: current.registers,
        prev: previous?.registers || null,
        prices,
        deltas,
        costs,
        totalQty,
        totalCost,
        unit: meter.unit,
        isElectric: false,
        meterType: 'other'
      });
    }
  }

  // Сортируем по убыванию даты для отображения (новые сверху)
  return result.sort((a, b) => b.date.localeCompare(a.date));
}