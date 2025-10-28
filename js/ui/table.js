// js/ui/table.js
import { fmt } from '../core/model.js';

export function renderReadingsTable({ meter, rows, theadEl, tbodyEl }){
  theadEl.innerHTML = '';
  tbodyEl.innerHTML = '';

  if(!meter || !rows.length) {
    const tr = document.createElement('tr');
    tr.innerHTML = '<td colspan="20" class="muted" style="text-align: center; padding: 20px;">Нет данных для отображения</td>';
    tbodyEl.appendChild(tr);
    return;
  }

  const isElectric = rows[0]?.isElectric;

  // === Заголовок таблицы ===
  const head = document.createElement('tr');

  // Базовые колонки
  const columns = [th('Дата')];

  if (isElectric) {
    // Для электрики
    columns.push(
      th('День тек.'), th('День пред.'), th(`День Δ (${rows[0]?.unit||''})`), th('День тариф (₽/ед.)'), th('День ₽'),
      th('Ночь тек.'), th('Ночь пред.'), th(`Ночь Δ (${rows[0]?.unit||''})`), th('Ночь тариф (₽/ед.)'), th('Ночь ₽'),
      th('Other тек.'), th('Other пред.'), th(`Other Δ (${rows[0]?.unit||''})`), th('Other тариф (₽/ед.)'), th('Other ₽')
    );
  } else {
    // Для не-электрики
    const channels = Object.keys(rows[0]?.prices || {});
    channels.forEach(channel => {
      const channelName = channel === 'total' ? 'Общий' : channel;
      columns.push(
        th(`${channelName} тек.`),
        th(`${channelName} пред.`),
        th(`${channelName} Δ (${rows[0]?.unit||''})`),
        th(`${channelName} тариф (₽/ед.)`),
        th(`${channelName} ₽`)
      );
    });
  }

  // Итоговые колонки
  columns.push(
    th(`Итого Δ (${rows[0]?.unit||''})`),
    th('Сумма ₽')
  );

  if (isElectric) {
    columns.push(th('Other ₽'));
  }

  head.append(...columns);
  theadEl.appendChild(head);

  // === Строки данных ===
  rows.forEach(r => {
    const tr = document.createElement('tr');

    // Дата
    tr.appendChild(td(r.date));

    if (isElectric) {
      // Данные для электрики
      tr.append(
        td(val(r.day?.current)), td(val(r.day?.previous)), td(fmt.num(r.day?.delta || 0)),
        td(fmt.num(r.day?.price || 0, 4)), td(fmt.money(r.day?.cost || 0)),

        td(val(r.night?.current)), td(val(r.night?.previous)), td(fmt.num(r.night?.delta || 0)),
        td(fmt.num(r.night?.price || 0, 4)), td(fmt.money(r.night?.cost || 0)),

        td(val(r.other?.current)), td(val(r.other?.previous)), td(fmt.num(r.other?.delta || 0)),
        td(fmt.num(r.other?.price || 0, 4)), td(fmt.money(r.other?.cost || 0))
      );
    } else {
      // Данные для не-электрики
      const channels = Object.keys(r.prices || {});
      channels.forEach(channel => {
        tr.append(
          td(val(r.registers?.[channel])),
          td(val(r.prev?.[channel])),
          td(fmt.num(r.deltas?.[channel] || 0)),
          td(fmt.num(r.prices?.[channel] || 0, 4)),
          td(fmt.money(r.costs?.[channel] || 0))
        );
      });
    }

    // Итоговые данные
    tr.append(
      td(fmt.num(r.totalQty || 0)),
      td(fmt.money(r.totalCost || 0))
    );

    if (isElectric) {
      tr.appendChild(td(fmt.money(r.totalOtherCost || 0)));
    }

    tbodyEl.appendChild(tr);
  });

  // Вспомогательные функции
  function th(text) {
    const e = document.createElement('th');
    e.textContent = text;
    return e;
  }

  function td(text) {
    const e = document.createElement('td');
    e.textContent = String(text ?? '—');
    return e;
  }

  function val(x) {
    return (x === 0 || Number.isFinite(Number(x))) ? String(x) : '—';
  }
}