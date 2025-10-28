// js/ui/autocomplete.js
export class Autocomplete {
  constructor(input, options = {}) {
    this.input = input;
    this.options = options;
    this.suggestions = options.suggestions || [];
    this.createDropdown();
    this.bindEvents();
  }

  createDropdown() {
    this.dropdown = document.createElement('div');
    this.dropdown.className = 'autocomplete-dropdown';
    this.dropdown.style.cssText = `
      position: absolute;
      background: var(--bg-soft);
      border: 1px solid var(--border);
      border-radius: 8px;
      max-height: 200px;
      overflow-y: auto;
      z-index: 1000;
      width: ${this.input.offsetWidth}px;
      display: none;
      box-shadow: 0 4px 12px rgba(0,0,0,0.1);
    `;

    this.input.parentNode.style.position = 'relative';
    this.input.parentNode.appendChild(this.dropdown);
  }

  bindEvents() {
    this.input.addEventListener('input', () => this.handleInput());
    this.input.addEventListener('focus', () => this.showAllSuggestions());
    this.input.addEventListener('blur', () => {
      setTimeout(() => this.hideDropdown(), 150);
    });

    document.addEventListener('click', (e) => {
      if (!this.input.contains(e.target) && !this.dropdown.contains(e.target)) {
        this.hideDropdown();
      }
    });
  }

  handleInput() {
    const value = this.input.value.toLowerCase();
    if (value.length === 0) {
      this.showAllSuggestions();
      return;
    }

    const filtered = this.suggestions.filter(item =>
      item.toLowerCase().includes(value)
    );
    this.showSuggestions(filtered);
  }

  showAllSuggestions() {
    this.showSuggestions(this.suggestions);
  }

  showSuggestions(suggestions) {
    if (suggestions.length === 0) {
      this.hideDropdown();
      return;
    }

    this.dropdown.innerHTML = '';
    suggestions.forEach(suggestion => {
      const item = document.createElement('div');
      item.className = 'autocomplete-item';
      item.textContent = suggestion;
      item.style.cssText = `
        padding: 8px 12px;
        cursor: pointer;
        border-bottom: 1px solid var(--border);
      `;

      item.addEventListener('mouseenter', () => {
        item.style.background = 'var(--chip-bg)';
      });

      item.addEventListener('mouseleave', () => {
        item.style.background = 'transparent';
      });

      item.addEventListener('click', () => {
        this.input.value = suggestion;
        this.hideDropdown();
        this.input.focus();
      });

      this.dropdown.appendChild(item);
    });

    this.dropdown.style.display = 'block';
  }

  hideDropdown() {
    this.dropdown.style.display = 'none';
  }

  updateSuggestions(newSuggestions) {
    this.suggestions = [...new Set([...this.suggestions, ...newSuggestions])];
  }
}