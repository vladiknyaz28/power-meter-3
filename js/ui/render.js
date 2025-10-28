// js/ui/render.js
import { $, el } from './dom.js';
import { fmt } from '../core/model.js';

export function renderCategoryMenu({ container, categories, activeId, onSwitch }) {
  container.innerHTML = '';
  categories.forEach(cat => {
    const button = document.createElement('button');
    button.className = 'btn' + (cat.id === activeId ? ' btn-accent' : '');
    button.textContent = cat.name;
    button.addEventListener('click', () => onSwitch(cat.id));
    container.appendChild(button);
  });
}

export function renderMeterCard({ meter, todayStr }) {
  const put = (id, txt) => {
    const e = $(id);
    if (e) e.textContent = (txt ?? '—');
  };
  const badge = $('meterBadge');

  if (!meter) {
    ['m_id', 'm_type', 'm_category', 'm_role', 'm_digits', 'm_coef', 'm_unit'].forEach(id => put(id, '—'));
    $('m_tariffs').innerHTML = '';
    $('m_tariffDate').textContent = '—';
    $('m_lastReading').innerHTML = '';
    $('m_lastReadingDate').textContent = '—';
    badge.innerHTML = '';
    return;
  }

  put('m_id', meter.id);
  put('m_type', meter.type);

  const categoryName = meter.category === 'electric' ? 'Электричество' :
    meter.category === 'coldwater' ? 'Холодная вода' :
      meter.category === 'hotwater' ? 'Горячая вода' :
        meter.category === 'heating' ? 'Отопление' :
          meter.category === 'gas' ? 'Газ' : meter.category;
  put('m_category', categoryName);

  put('m_role', meter.role === 'control' ? 'Контрольный' : 'Основной');
  put('m_digits', meter.digits);
  put('m_coef', meter.coef);
  put('m_unit', meter.unit);

  badge.innerHTML = meter.role === 'control' ? '<span class="chip">контрольный</span>' : '';

  // Тарифы на сегодня
  const prices = meter.tariffs || {};
  $('m_tariffDate').textContent = todayStr;
  $('m_tariffs').innerHTML = Object.entries(prices)
    .map(([k, v]) => {
      const name = k === 'total' ? 'Общий' : k === 'day' ? 'День' : k === 'night' ? 'Ночь' : k;
      return `<span class="chip">${name}: ${fmt.money(v)}</span>`;
    })
    .join(' ') || '<span class="muted">нет цен</span>';

  // Последние показания
  const lastReading = meter.readings && meter.readings.length > 0
    ? meter.readings[meter.readings.length - 1]
    : null;

  if (lastReading) {
    $('m_lastReadingDate').textContent = lastReading.date;
    $('m_lastReading').innerHTML = Object.entries(lastReading.registers || {})
      .map(([k, v]) => {
        const name = k === 'total' ? 'Общий' : k === 'day' ? 'День' : k === 'night' ? 'Ночь' : k;
        return `<span class="chip">${name}: ${v ?? '—'}</span>`;
      })
      .join(' ');
  } else {
    $('m_lastReadingDate').textContent = '—';
    $('m_lastReading').innerHTML = '<span class="muted">нет показаний</span>';
  }
}

export function renderReadingsTable({ meter, rows, tableHead, tableBody, onEditReading }) {
  tableHead.innerHTML = '';
  tableBody.innerHTML = '';

  if (!meter || !rows.length) {
    const tr = document.createElement('tr');
    tr.innerHTML = '<td colspan="20" class="muted" style="text-align: center; padding: 20px;">Нет данных для отображения</td>';
    tableBody.appendChild(tr);
    return;
  }

  const isElectric = rows[0]?.isElectric;

  // THEAD
  const head = document.createElement('tr');
  head.appendChild(createTh('Дата'));
  head.appendChild(createTh('Действия'));

  if (isElectric) {
    head.appendChild(createTh('День тек.'));
    head.appendChild(createTh('День пред.'));
    head.appendChild(createTh('День Δ'));
    head.appendChild(createTh('День тариф'));
    head.appendChild(createTh('День ₽'));

    head.appendChild(createTh('Ночь тек.'));
    head.appendChild(createTh('Ночь пред.'));
    head.appendChild(createTh('Ночь Δ'));
    head.appendChild(createTh('Ночь тариф'));
    head.appendChild(createTh('Ночь ₽'));

    head.appendChild(createTh(`Итого (${meter.unit})`));
    head.appendChild(createTh('Сумма ₽'));
  } else {
    const channels = Object.keys(rows[0]?.prices || {});
    channels.forEach(channel => {
      const channelName = channel === 'total' ? 'Общий' : channel;
      head.appendChild(createTh(`${channelName} тек.`));
      head.appendChild(createTh(`${channelName} пред.`));
      head.appendChild(createTh(`${channelName} Δ`));
      head.appendChild(createTh(`${channelName} тариф`));
      head.appendChild(createTh(`${channelName} ₽`));
    });

    head.appendChild(createTh(`Итого (${meter.unit})`));
    head.appendChild(createTh('Сумма ₽'));
  }

  tableHead.appendChild(head);

  // TBODY
  rows.forEach((row, index) => {
    const tr = document.createElement('tr');

    // Дата
    tr.appendChild(createTd(row.date));

    // Кнопки действий
    const actionsTd = document.createElement('td');
    actionsTd.style.cssText = 'display: flex; gap: 4px;';

    const editBtn = document.createElement('button');
    editBtn.className = 'btn btn-sm';
    editBtn.innerHTML = '✏️';
    editBtn.title = 'Редактировать показания';
    editBtn.style.cssText = 'padding: 4px 8px; font-size: 12px;';
    editBtn.addEventListener('click', () => {
      const originalReading = meter.readings.find(r => r.date === row.date);
      if (originalReading && onEditReading) {
        onEditReading(originalReading);
      }
    });

    actionsTd.appendChild(editBtn);
    tr.appendChild(actionsTd);

    if (isElectric) {
      // День
      tr.appendChild(createTd(formatValue(row.day.current)));
      tr.appendChild(createTd(formatValue(row.day.previous)));
      tr.appendChild(createTd(fmt.num(row.day.delta)));
      tr.appendChild(createTd(fmt.num(row.day.price, 4)));
      tr.appendChild(createTd(fmt.money(row.day.cost)));

      // Ночь
      tr.appendChild(createTd(formatValue(row.night.current)));
      tr.appendChild(createTd(formatValue(row.night.previous)));
      tr.appendChild(createTd(fmt.num(row.night.delta)));
      tr.appendChild(createTd(fmt.num(row.night.price, 4)));
      tr.appendChild(createTd(fmt.money(row.night.cost)));

      // Итоги
      tr.appendChild(createTd(fmt.num(row.totalQty)));
      tr.appendChild(createTd(fmt.money(row.totalCost)));
    } else {
      // Не-электрика
      const channels = Object.keys(row.prices || {});
      channels.forEach(channel => {
        tr.appendChild(createTd(formatValue(row.registers?.[channel])));
        tr.appendChild(createTd(formatValue(row.prev?.[channel])));
        tr.appendChild(createTd(fmt.num(row.deltas?.[channel] || 0)));
        tr.appendChild(createTd(fmt.num(row.prices?.[channel] || 0, 4)));
        tr.appendChild(createTd(fmt.money(row.costs?.[channel] || 0)));
      });

      tr.appendChild(createTd(fmt.num(row.totalQty)));
      tr.appendChild(createTd(fmt.money(row.totalCost)));
    }

    tableBody.appendChild(tr);
  });

  function createTh(text) {
    const th = document.createElement('th');
    th.textContent = text;
    return th;
  }

  function createTd(text) {
    const td = document.createElement('td');
    td.textContent = String(text ?? '—');
    return td;
  }

  function formatValue(value) {
    return (value === 0 || Number.isFinite(Number(value))) ? String(value) : '—';
  }
}