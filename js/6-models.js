// ============================================================
// 6. МОДЕЛИ
// ============================================================
function getModelsList(){
  return (CONFIG.models && CONFIG.models.length) ? CONFIG.models : DEFAULTS.models;
}
function initModels(selected){
  $modelSelect.innerHTML = '';
  const models = getModelsList();
  models.forEach(m => {
    const o = document.createElement('option');
    o.value = m; o.textContent = m;
    $modelSelect.appendChild(o);
  });
  if(selected && models.includes(selected)) $modelSelect.value = selected;
}

