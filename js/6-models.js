// ============================================================
// 6. МОДЕЛИ
// ============================================================
function getModelsList(){
  return MODELS.map(m => m.id);
}

function getModelObjects(){
  return MODELS;
}

function initModels(selected){
  $modelSelect.innerHTML = '';
  const models = getModelsList();
  models.forEach(id => {
    const o = document.createElement('option');
    o.value = id;
    o.textContent = (typeof findModel === 'function' && findModel(id) && findModel(id).name) || id;
    $modelSelect.appendChild(o);
  });
  if(selected && models.includes(selected)) $modelSelect.value = selected;
}

