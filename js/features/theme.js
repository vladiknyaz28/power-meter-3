// js/features/theme.js
export const theme = {
  initSelect(sel){
    if(!sel) return;
    const saved = localStorage.getItem('ea-theme') || 'ocean';
    document.documentElement.setAttribute('data-theme', saved);
    sel.value = saved;
    sel.onchange = () => {
      document.documentElement.setAttribute('data-theme', sel.value);
      localStorage.setItem('ea-theme', sel.value);
    };
  }
};
