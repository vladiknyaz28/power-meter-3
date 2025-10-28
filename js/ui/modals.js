// js/ui/modals.js
import { showConfirm, showAlert } from './modalUtils.js';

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

function getDefaultUnit(category) {
  const units = {
    electric: 'кВт⋅ч',
    coldwater: 'м³',
    hotwater: 'м³',
    heating: 'Гкал',
    gas: 'м³'
  };
  return units[category] || 'ед.';
}

// Вспомогательные функции для создания элементов
function createFormRow(labelText, forId) {
  const row = document.createElement('div');
  row.className = 'row';

  const label = document.createElement('label');
  label.textContent = labelText;
  label.htmlFor = forId;

  row.appendChild(label);
  return row;
}

function createTextInput(id, value, placeholder, required = false) {
  const input = document.createElement('input');
  input.type = 'text';
  input.id = id;
  input.value = value;
  input.placeholder = placeholder;
  if (required) input.required = true;
  return input;
}

function createNumberInput(id, value, min, max, step, placeholder) {
  const input = document.createElement('input');
  input.type = 'number';
  input.id = id;
  input.value = value;
  if (min) input.min = min;
  if (max) input.max = max;
  if (step) input.step = step;
  if (placeholder) input.placeholder = placeholder;
  return input;
}

function createSelect(id, options, selectedValue) {
  const select = document.createElement('select');
  select.id = id;

  options.forEach(opt => {
    const option = document.createElement('option');
    option.value = opt.value || opt.id;
    option.textContent = opt.label || opt.name;
    if (option.value === selectedValue) option.selected = true;
    select.appendChild(option);
  });

  return select;
}

function createButton(text, className, id, isClose = false) {
  const button = document.createElement('button');
  button.className = `btn ${className}`;
  button.textContent = text;
  button.id = id;
  if (isClose) button.setAttribute('data-close', '');
  return button;
}

export function openMeterModal({ meter = null, categories, onSave, onDelete = null }) {
  const root = ensureModalRoot();
  root.innerHTML = '';

  const isEdit = !!meter;
  const activeCategory = window.powerMeterApp?.store.getActiveCategory() || 'electric';

  const modal = document.createElement('div');
  modal.className = 'modal';

  const dialog = document.createElement('div');
  dialog.className = 'modal__dialog';
  dialog.style.maxWidth = '500px';

  // Заголовок
  const header = document.createElement('div');
  header.className = 'modal__header';
  header.innerHTML = `
    <h3>${isEdit ? 'Редактирование' : 'Добавление'} счетчика</h3>
    <button class="icon-btn" data-close>✖</button>
  `;

  // Тело
  const body = document.createElement('div');
  body.className = 'modal__body';

  // ID счетчика
  const idRow = createFormRow('ID счетчика:', 'meter_id');
  const idInput = createTextInput('meter_id', meter?.id || '', 'EL-001', true);
  idRow.appendChild(idInput);
  body.appendChild(idRow);

  // Тип счетчика
  const typeRow = createFormRow('Тип счетчика:', 'meter_type');
  const typeInput = createTextInput('meter_type', meter?.type || '', 'Ультразвуковой', true);
  typeRow.appendChild(typeInput);
  body.appendChild(typeRow);

  // Тарифность
  const tariffTypeRow = createFormRow('Тарифность:', 'meter_tariff_type');
  const tariffTypeSelect = createSelect('meter_tariff_type', [
    {value: 'single', label: 'Однотарифный'},
    {value: 'multi', label: 'Многотарифный'}
  ], 'single');
  tariffTypeRow.appendChild(tariffTypeSelect);
  body.appendChild(tariffTypeRow);

  // Контейнер для тарифов (будет обновляться динамически)
  const tariffsContainer = document.createElement('div');
  tariffsContainer.id = 'tariffs_container';
  body.appendChild(tariffsContainer);

  // Категория
  const categoryRow = createFormRow('Категория:', 'meter_category');
  const categorySelect = createSelect('meter_category', categories, meter?.category || activeCategory);
  categoryRow.appendChild(categorySelect);
  body.appendChild(categoryRow);

  // Роль
  const roleRow = createFormRow('Роль:', 'meter_role');
  const roleSelect = createSelect('meter_role', [
    {value: 'primary', label: 'Основной'},
    {value: 'control', label: 'Контрольный'}
  ], meter?.role || 'primary');
  roleRow.appendChild(roleSelect);
  body.appendChild(roleRow);

  // Значность и коэффициент
  const digitsCoefRow = document.createElement('div');
  digitsCoefRow.className = 'row';
  digitsCoefRow.style.cssText = 'display: grid; grid-template-columns: 1fr 1fr; gap: 12px;';

  const digitsDiv = document.createElement('div');
  const digitsLabel = document.createElement('label');
  digitsLabel.textContent = 'Значность:';
  digitsLabel.htmlFor = 'meter_digits';
  const digitsInput = createNumberInput('meter_digits', meter?.digits || 6, 4, 10, 1);
  digitsDiv.appendChild(digitsLabel);
  digitsDiv.appendChild(digitsInput);

  const coefDiv = document.createElement('div');
  const coefLabel = document.createElement('label');
  coefLabel.textContent = 'Коэффициент:';
  coefLabel.htmlFor = 'meter_coef';
  const coefInput = createNumberInput('meter_coef', meter?.coef || 1, 0.1, null, 0.1);
  coefDiv.appendChild(coefLabel);
  coefDiv.appendChild(coefInput);

  digitsCoefRow.appendChild(digitsDiv);
  digitsCoefRow.appendChild(coefDiv);
  body.appendChild(digitsCoefRow);

  // Единица измерения
  const unitRow = createFormRow('Единица измерения:', 'meter_unit');
  const unitInput = createTextInput('meter_unit', meter?.unit || '', 'кВт⋅ч, м³');
  unitRow.appendChild(unitInput);
  body.appendChild(unitRow);

  // Футер
  const footer = document.createElement('div');
  footer.className = 'modal__footer';

  const leftButtons = document.createElement('div');
  if (isEdit && onDelete) {
    const deleteBtn = createButton('Удалить', 'btn-danger', 'deleteBtn');
    leftButtons.appendChild(deleteBtn);
  }

  const rightButtons = document.createElement('div');
  rightButtons.style.cssText = 'display: flex; gap: 8px;';
  rightButtons.appendChild(createButton('Отмена', 'btn', 'cancelBtn', true));
  rightButtons.appendChild(createButton('Сохранить', 'btn-accent', 'saveBtn'));

  footer.appendChild(leftButtons);
  footer.appendChild(rightButtons);

  // Собираем модалку
  dialog.appendChild(header);
  dialog.appendChild(body);
  dialog.appendChild(footer);
  modal.appendChild(dialog);
  root.appendChild(modal);

  // Функция обновления тарифных полей
  function updateTariffFields() {
    const container = document.getElementById('tariffs_container');
    const tariffType = document.getElementById('meter_tariff_type').value;

    container.innerHTML = '';

    if (tariffType === 'single') {
      // Однотарифный - только общий тариф
      const row = createFormRow('Общий тариф:', 'tariff_total');
      const input = createNumberInput('tariff_total', meter?.tariffs?.total || '', 0, null, 0.01, '5.5');
      row.appendChild(input);
      container.appendChild(row);
    } else {
      // Многотарифный - день, ночь
      const dayRow = createFormRow('Тариф день:', 'tariff_day');
      const dayInput = createNumberInput('tariff_day', meter?.tariffs?.day || '', 0, null, 0.01, '6.5');
      dayRow.appendChild(dayInput);

      const nightRow = createFormRow('Тариф ночь:', 'tariff_night');
      const nightInput = createNumberInput('tariff_night', meter?.tariffs?.night || '', 0, null, 0.01, '2.5');
      nightRow.appendChild(nightInput);

      container.appendChild(dayRow);
      container.appendChild(nightRow);
    }
  }

  // Функция получения тарифов из формы
  function getTariffsFromForm() {
    const tariffs = {};
    const tariffType = document.getElementById('meter_tariff_type').value;

    if (tariffType === 'single') {
      const total = document.getElementById('tariff_total')?.value;
      if (total) tariffs.total = parseFloat(total);
    } else {
      const day = document.getElementById('tariff_day')?.value;
      const night = document.getElementById('tariff_night')?.value;

      if (day) tariffs.day = parseFloat(day);
      if (night) tariffs.night = parseFloat(night);
    }

    return tariffs;
  }

  // Функция валидации
  function validateForm(data) {
    const errors = [];

    if (!data.id.trim()) errors.push('• Введите ID счетчика');
    if (!data.type.trim()) errors.push('• Введите тип счетчика');

    const tariffs = Object.keys(data.tariffs);
    if (tariffs.length === 0) errors.push('• Введите хотя бы один тариф');

    return errors;
  }

  // Настройка валидации в реальном времени
  function setupValidation() {
    const requiredFields = ['meter_id', 'meter_type'];

    requiredFields.forEach(fieldId => {
      const field = document.getElementById(fieldId);
      if (field) {
        field.addEventListener('input', function() {
          if (this.value.trim()) {
            this.style.borderColor = 'var(--border)';
          } else {
            this.style.borderColor = 'var(--danger)';
          }
        });

        if (!field.value.trim()) {
          field.style.borderColor = 'var(--danger)';
        }
      }
    });
  }

  // Обработчики
  const closeModal = () => root.innerHTML = '';
  setupCloseHandlers(modal, closeModal);

  // Инициализация
  updateTariffFields();
  setupValidation();

  // Обработчик изменения тарифности
  document.getElementById('meter_tariff_type').addEventListener('change', updateTariffFields);

  // Удаление
  if (isEdit && onDelete) {
    modal.querySelector('#deleteBtn').addEventListener('click', () => {
      showConfirm(`Удалить счетчик "${meter.id}"?`, () => {
        onDelete();
        closeModal();
      });
    });
  }

  // Сохранение
  modal.querySelector('#saveBtn').addEventListener('click', () => {
    const formData = {
      id: document.getElementById('meter_id').value.trim(),
      type: document.getElementById('meter_type').value.trim(),
      tariffType: document.getElementById('meter_tariff_type').value,
      category: document.getElementById('meter_category').value,
      role: document.getElementById('meter_role').value,
      digits: parseInt(document.getElementById('meter_digits').value) || 6,
      coef: parseFloat(document.getElementById('meter_coef').value) || 1,
      unit: document.getElementById('meter_unit').value.trim() || getDefaultUnit(document.getElementById('meter_category').value),
      tariffs: getTariffsFromForm(),
      tariffHistory: isEdit ? (meter.tariffHistory || []) : [],
      readings: isEdit ? (meter.readings || []) : []
    };

    const errors = validateForm(formData);
    if (errors.length > 0) {
      showAlert(errors.join('\n'));
      return;
    }

    onSave(formData);
    closeModal();
  });
}

export function openReadingModal({ meter, reading = null, onSave }) {
  const root = ensureModalRoot();
  root.innerHTML = '';

  const isEdit = !!reading;
  const isElectric = meter?.tariffType === 'multi';

  const modal = document.createElement('div');
  modal.className = 'modal';

  const dialog = document.createElement('div');
  dialog.className = 'modal__dialog';
  dialog.style.maxWidth = '500px';

  // Заголовок
  const header = document.createElement('div');
  header.className = 'modal__header';
  header.innerHTML = `
    <h3>${isEdit ? 'Редактирование' : 'Добавление'} показаний</h3>
    <button class="icon-btn" data-close>✖</button>
  `;

  // Тело
  const body = document.createElement('div');
  body.className = 'modal__body';

  // Дата
  const dateRow = document.createElement('div');
  dateRow.className = 'row';
  dateRow.innerHTML = `
    <label for="reading_date">Дата:</label>
    <input type="date" id="reading_date" value="${reading?.date || todayISO()}" max="${todayISO()}">
  `;
  body.appendChild(dateRow);

  // Поля показаний
  const tariffs = meter?.tariffs || {};
  Object.keys(tariffs).forEach(channel => {
    const label = channel === 'total' ? 'Общий' :
      channel === 'day' ? 'День' :
        channel === 'night' ? 'Ночь' : channel;

    const fieldRow = document.createElement('div');
    fieldRow.className = 'row';
    fieldRow.innerHTML = `
      <label for="reading_${channel}">${label}:</label>
      <input type="number" id="reading_${channel}" data-channel="${channel}" 
             value="${reading?.registers?.[channel] || ''}" 
             placeholder="0" min="0" step="1">
    `;
    body.appendChild(fieldRow);
  });

  // Футер
  const footer = document.createElement('div');
  footer.className = 'modal__footer';
  footer.innerHTML = `
    <button class="btn" data-close>Отмена</button>
    <button class="btn btn-accent" id="saveReadingBtn">Сохранить</button>
  `;

  dialog.appendChild(header);
  dialog.appendChild(body);
  dialog.appendChild(footer);
  modal.appendChild(dialog);
  root.appendChild(modal);

  const closeModal = () => root.innerHTML = '';
  setupCloseHandlers(modal, closeModal);

  modal.querySelector('#saveReadingBtn').addEventListener('click', () => {
    const date = document.getElementById('reading_date').value;
    if (!date) {
      showAlert('Укажите дату');
      return;
    }

    const registers = {};
    let hasValidData = false;

    Object.keys(tariffs).forEach(channel => {
      const input = document.getElementById(`reading_${channel}`);
      const value = input.value.trim();
      if (value) {
        const numValue = parseInt(value);
        if (!isNaN(numValue) && numValue >= 0) {
          registers[channel] = numValue;
          hasValidData = true;
        }
      }
    });

    if (!hasValidData) {
      showAlert('Введите хотя бы одно показание');
      return;
    }

    onSave({ date, registers });
    closeModal();
  });
}