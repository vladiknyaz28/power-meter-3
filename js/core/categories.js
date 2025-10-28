// js/core/categories.js
export const DEFAULT_CATEGORIES = [
  { id:'electric',   name:'Электричество', unit:'кВт⋅ч' },
  { id:'coldwater',  name:'Холодная вода', unit:'м³'    },
  { id:'hotwater',   name:'Горячая вода',  unit:'м³'    },
  { id:'heating',    name:'Отопление',     unit:'Гкал'  }
];

export const isElectric = (catId) => catId === 'electric';

export function unitFor(catId){
  return DEFAULT_CATEGORIES.find(c=>c.id===catId)?.unit || 'ед.';
}

export function nameFor(catId){
  return DEFAULT_CATEGORIES.find(c=>c.id===catId)?.name || catId;
}
