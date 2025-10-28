import { categoriesAPI } from '../core/categories.js';
const LS = {
  cat: 'eem:activeCat',
  idx: 'eem:activeIndex',
  theme: 'eem:theme',
  data: 'eem:meters'
};

export const state = {
  get activeCategory(){ return localStorage.getItem(LS.cat) || 'electric'; },
  set activeCategory(v){ localStorage.setItem(LS.cat, v); },

  get activeIndex(){
    const n = Number(localStorage.getItem(LS.idx) || 0);
    return Number.isFinite(n) ? n : 0;
  },
  set activeIndex(n){ localStorage.setItem(LS.idx, String(n||0)); },

  get theme(){ return localStorage.getItem(LS.theme) || 'ocean'; },
  set theme(v){ localStorage.setItem(LS.theme, v); },

  saveMeters(arr){ localStorage.setItem(LS.data, JSON.stringify(arr)); },
  loadMeters(){
    try{
      const raw = localStorage.getItem(LS.data);
      if(!raw) return null;
      const data = JSON.parse(raw);
      return Array.isArray(data) ? data : null;
    }catch{ return null; }
  }
};
