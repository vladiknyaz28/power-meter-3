// js/ui/tariffsModal.js
import { showConfirm, showAlert } from './modalUtils.js';

const fmt = {
  money: n => Number(n || 0).toLocaleString('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 2
  })
};

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function ensureModalRoot() {
  let root = document.getElementById('modalRoot');
  if (!root) {
    root = document.createElement('div');
    root.id = 'modalRoot';
    document.body.appendChild(root);
  }
  return root;
}

function setupCloseHandlers(modalElement, closeCallback) {
  modalElement.querySelectorAll('[data-close]').forEach(btn => {
    btn.addEventListener('click', closeCallback);
  });

  modalElement.addEventListener('click', (e) => {
    if (e.target === modalElement) {
      closeCallback();
    }
  });

  const escapeHandler = (e) => {
    if (e.key === 'Escape') {
      closeCallback();
      document.removeEventListener('keydown', escapeHandler);
    }
  };
  document.addEventListener('keydown', escapeHandler);
}

export function openTariffsModal({ meter, onSave }) {
  const root = ensureModalRoot();
  root.innerHTML = '';

  const modal = document.createElement('div');
  modal.className = 'modal';

  const dialog = document.createElement('div');
  dialog.className = 'modal__dialog';
  dialog.style.maxWidth = '600px';

  // Создаем элементы через DOM
  const header = document.createElement('div');
  header.className = 'modal__header';
  header.innerHTML = `
    <h3>Управление тарифами - ${meter?.id || ''}</h3>
    <button class="icon-btn" data-close>✖</button>
  `;

  const body = document.createElement('div');
  body.className = 'modal__body';

  // Текущие тарифы
  const currentSection = document.createElement('div');
  currentSection.className = 'tariff-section';
  currentSection.innerHTML = '<h4>Текущие тарифы</h4>';
  currentSection.appendChild(createCurrentTariffs(meter));
  body.appendChild(currentSection);

  // История изменений
  const historySection = document.createElement('div');
  historySection.className = 'tariff-section';
  historySection.innerHTML = '<h4>История изменений тарифов</h4>';
  historySection.appendChild(createTariffHistory(meter));
  body.appendChild(historySection);

  // Новое изменение
  const newSection = document.createElement('div');
  newSection.className = 'tariff-section';
  newSection.innerHTML = '<h4>Новое изменение тарифов</h4>';
  newSection.appendChild(createNewTariffForm(meter));
  body.appendChild(newSection);

  // Футер
  const footer = document.createElement('div');
  footer.className = 'modal__footer';
  footer.innerHTML = `
    <button class="btn" data-close>Закрыть</button>
    <button class="btn btn-accent" id="saveTariffs">Сохранить изменения</button>
  `;

  dialog.appendChild(header);
  dialog.appendChild(body);
  dialog.appendChild(footer);
  modal.appendChild(dialog);
  root.appendChild(modal);

  const closeModal = () => root.innerHTML = '';
  setupCloseHandlers(modal, closeModal);

  modal.querySelector('#saveTariffs').addEventListener('click', () => {
    const updatedMeter = updateMeterTariffs(meter);
    if (updatedMeter) {
      showConfirm('Сохранить изменения тарифов? При этом будут пересчитаны все показания.', () => {
        onSave(updatedMeter);

        // Просто перерисовываем интерфейс - computeRows сам пересчитает с новыми тарифами
        if (window.powerMeterApp) {
          window.powerMeterApp.renderAll();
        }

        closeModal();
      });
    }
  });

  function createCurrentTariffs(meter) {
    const container = document.createElement('div');
    const tariffs = meter?.tariffs || {};

    if (Object.keys(tariffs).length === 0) {
      container.innerHTML = '<div class="muted">Тарифы не установлены</div>';
      return container;
    }

    Object.entries(tariffs).forEach(([channel, price]) => {
      const item = document.createElement('div');
      item.className = 'tariff-item';
      item.innerHTML = `
        <span class="tariff-channel">${getChannelName(channel)}</span>
        <span class="tariff-price">${fmt.money(price)}</span>
      `;
      container.appendChild(item);
    });

    return container;
  }

  // В tariffsModal.js НАЙДИТЕ и ИСПРАВЬТЕ этот код:

  function createTariffHistory(meter) {
    const container = document.createElement('div');
    const history = meter?.tariffHistory || [];

    if (history.length === 0) {
      container.innerHTML = '<div class="muted">История изменений пуста</div>';
      return container;
    }

    // Сортируем историю по дате (новые сверху)
    const sortedHistory = [...history].sort((a, b) => b.from.localeCompare(a.from));

    sortedHistory.forEach((item, index) => {
      const historyItem = document.createElement('div');
      historyItem.className = 'tariff-history-item';

      const dateDiv = document.createElement('div');
      dateDiv.className = 'tariff-date';
      dateDiv.textContent = `С ${item.from}:`;

      const pricesDiv = document.createElement('div');
      pricesDiv.className = 'tariff-prices';
      pricesDiv.innerHTML = Object.entries(item.prices || {})
        .map(([ch, pr]) => `<span>${getChannelName(ch)}: ${fmt.money(pr)}</span>`)
        .join(', ');

      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'btn btn-sm btn-danger';
      deleteBtn.textContent = '🗑';
      deleteBtn.title = 'Удалить из истории';
      deleteBtn.addEventListener('click', () => {
        showConfirm('Удалить эту запись из истории?', () => {
          // Удаляем из массива истории
          history.splice(index, 1);

          // ПЕРЕСОЗДАЕМ весь блок истории
          const historySection = document.querySelector('.tariff-section:nth-child(2)');
          if (historySection) {
            historySection.innerHTML = '<h4>История изменений тарифов</h4>';
            historySection.appendChild(createTariffHistory(meter));
          }
        });
      });

      historyItem.appendChild(dateDiv);
      historyItem.appendChild(pricesDiv);
      historyItem.appendChild(deleteBtn);
      container.appendChild(historyItem);
    });

    return container;
  }

  function createNewTariffForm(meter) {
    const container = document.createElement('div');

    // Дата вступления
    const dateRow = document.createElement('div');
    dateRow.className = 'row';
    dateRow.innerHTML = `
      <label for="newTariffDate">Дата вступления в силу:</label>
      <input type="date" id="newTariffDate" value="${todayISO()}">
    `;
    container.appendChild(dateRow);

    // Поля тарифов
    const currentTariffs = meter?.tariffs || {};
    const fieldsContainer = document.createElement('div');
    fieldsContainer.id = 'newTariffFields';
    fieldsContainer.style.cssText = 'display: grid; gap: 12px; margin: 12px 0;';

    Object.keys(currentTariffs).forEach(channel => {
      const row = document.createElement('div');
      row.className = 'row';
      row.style.cssText = 'display: grid; grid-template-columns: 100px 1fr; gap: 8px; align-items: center;';

      const label = document.createElement('label');
      label.textContent = `${getChannelName(channel)}:`;
      label.htmlFor = `new_${channel}`;

      const input = document.createElement('input');
      input.type = 'number';
      input.step = '0.01';
      input.min = '0';
      input.id = `new_${channel}`;
      input.dataset.channel = channel;
      input.value = currentTariffs[channel] || '';
      input.placeholder = '0.00';

      row.appendChild(label);
      row.appendChild(input);
      fieldsContainer.appendChild(row);
    });

    container.appendChild(fieldsContainer);

    // Кнопка добавления
    const addBtn = document.createElement('button');
    addBtn.className = 'btn btn-sm';
    addBtn.id = 'addTariffChange';
    addBtn.textContent = '➕ Добавить изменение';
    addBtn.type = 'button';
    addBtn.addEventListener('click', addTariffChange);
    container.appendChild(addBtn);

    return container;
  }

  function addTariffChange() {
    const dateInput = document.getElementById('newTariffDate');
    const date = dateInput.value;

    if (!date) {
      showAlert('Укажите дату вступления в силу');
      return;
    }

    const newPrices = {};
    const inputs = document.querySelectorAll('#newTariffFields input');
    let hasValidData = false;

    inputs.forEach(input => {
      const channel = input.dataset.channel;
      const value = input.value.trim();
      if (value) {
        const numValue = parseFloat(value);
        if (!isNaN(numValue) && numValue >= 0) {
          newPrices[channel] = numValue;
          hasValidData = true;
        }
      }
    });

    if (!hasValidData) {
      showAlert('Введите хотя бы один тариф');
      return;
    }

    // Добавляем в историю
    if (!meter.tariffHistory) meter.tariffHistory = [];
    meter.tariffHistory.push({
      from: date,
      prices: newPrices
    });

    // Сортируем историю по дате
    meter.tariffHistory.sort((a, b) => a.from.localeCompare(b.from));

    // Обновляем отображение истории
    const historyContainer = document.querySelector('.tariff-section:nth-child(2)');
    historyContainer.innerHTML = '<h4>История изменений тарифов</h4>';
    historyContainer.appendChild(createTariffHistory(meter));

    // Очищаем поля
    inputs.forEach(input => input.value = '');
    dateInput.value = todayISO();

    showAlert('Изменение тарифов добавлено в историю!');
  }

  function updateMeterTariffs(meter) {
    // Обновляем текущие тарифы (последние из истории)
    if (meter.tariffHistory && meter.tariffHistory.length > 0) {
      const latest = meter.tariffHistory[meter.tariffHistory.length - 1];
      meter.tariffs = { ...latest.prices };
    }

    return meter;
  }

  function getChannelName(channel) {
    const names = {
      total: 'Общий',
      day: 'День',
      night: 'Ночь',
      other: 'Прочее'
    };
    return names[channel] || channel;
  }
}