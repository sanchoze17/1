/* Этажи зала Саши: 1 - свободные веса, скамьи, тренажёры на грудь, Скотт, гакк, жим ногами, брусья; 2 - кардио; 3 - спина, блоки, Скотт, тренажёры на бёдра */
(function(){
  const has = (e, re) => re.test((e.n || '') + ' ' + (e.en || ''));
  // точечные правки Саши
  const FIX = {bk01: [1]};   // Хаммер Front Pulldown стоит на 1 этаже
  window.defaultFloors = function(e){
    if (!e) return [1];
    if (FIX[e.id]) return FIX[e.id];
    if (e.g === 'cardio') return [2];
    if (e.g === 'biceps' && e.s === 'preacher' && has(e, /скотт|preacher/i) && e.e !== 'cable') return [1, 3];
    if (e.e === 'cable') return [3];
    if (e.e === 'smith' || has(e, /смит|smith/i)) return [1, 3];   // Смит есть на обоих этажах
    if (e.e === 'machine'){
      if (e.g === 'back') return [3];
      if (e.g === 'chest') return [1];
      if (e.g === 'quads') return (e.s === 'ext') ? [3] : [1];
      if (e.g === 'hams' || e.g === 'glutes') return [3];
      if (e.g === 'calves') return has(e, /жим ногами|калф-пресс/i) ? [1] : [];   // Саша такие тренажёры пока не видел - без этажа
      if (e.g === 'biceps') return [1, 3];
      if (e.g === 'shoulders') return [3];
      return [1];
    }
    if (e.e === 'body' && e.g === 'back') return [3];   // подтягивания - рядом с тренажёрами на спину
    return [1];
  };
})();
