// js/ui/modalUtils.js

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
  // Закрытие по крестику
  modalElement.querySelectorAll('[data-close]').forEach(btn => {
    btn.addEventListener('click', closeCallback);
  });

  // Закрытие по клику вне модалки
  modalElement.addEventListener('click', (e) => {
    if (e.target === modalElement) {
      closeCallback();
    }
  });

  // Закрытие по Escape
  const escapeHandler = (e) => {
    if (e.key === 'Escape') {
      closeCallback();
      document.removeEventListener('keydown', escapeHandler);
    }
  };
  document.addEventListener('keydown', escapeHandler);
}

export function showAlert(message) {
  const root = ensureModalRoot();
  root.innerHTML = '';

  const modal = document.createElement('div');
  modal.className = 'modal';

  const dialog = document.createElement('div');
  dialog.className = 'modal__dialog';
  dialog.style.maxWidth = '400px';

  dialog.innerHTML = `
    <div class="modal__header">
      <h3>Внимание</h3>
      <button class="icon-btn" data-close>✖</button>
    </div>
    <div class="modal__body">
      <p style="margin: 0; line-height: 1.5; white-space: pre-line;">${message}</p>
    </div>
    <div class="modal__footer">
      <button class="btn btn-accent" data-close>OK</button>
    </div>
  `;

  modal.appendChild(dialog);
  root.appendChild(modal);

  const closeModal = () => {
    root.innerHTML = '';
  };

  setupCloseHandlers(modal, closeModal);
}

export function showConfirm(message, onConfirm, onCancel = null) {
  const root = ensureModalRoot();
  root.innerHTML = '';

  const modal = document.createElement('div');
  modal.className = 'modal';

  const dialog = document.createElement('div');
  dialog.className = 'modal__dialog';
  dialog.style.maxWidth = '450px';

  dialog.innerHTML = `
    <div class="modal__header">
      <h3>Подтверждение</h3>
      <button class="icon-btn" data-close>✖</button>
    </div>
    <div class="modal__body">
      <p style="margin: 0; line-height: 1.5;">${message}</p>
    </div>
    <div class="modal__footer">
      <button class="btn" id="cancelBtn">Отмена</button>
      <button class="btn btn-accent" id="confirmBtn">Подтвердить</button>
    </div>
  `;

  modal.appendChild(dialog);
  root.appendChild(modal);

  const closeModal = () => {
    root.innerHTML = '';
  };

  // Обработчики закрытия
  setupCloseHandlers(modal, closeModal);

  // Подтверждение
  modal.querySelector('#confirmBtn').addEventListener('click', () => {
    onConfirm();
    closeModal();
  });

  // Отмена
  modal.querySelector('#cancelBtn').addEventListener('click', () => {
    if (onCancel) onCancel();
    closeModal();
  });
}