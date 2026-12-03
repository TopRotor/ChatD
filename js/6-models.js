// ============================================================
// 6. МОДЕЛИ
// ============================================================
function getModelsList(){
  return MODELS.map(m => m.id);
}

function getModelObjects(){
  return MODELS;
}

// ============================================================
// Заполнение $modelSelect моделями, доступными для текущего чата
// ============================================================
function initModels(selected){
  if(!$modelSelect) return;

  $modelSelect.innerHTML = '';

  const chat = (typeof state !== 'undefined' && state.currentChat) ? state.currentChat : null;
  const models = getAvailableModels(chat);

  // Совсем ничего не настроено — заглушка
  if(!models.length){
    const opt = document.createElement('option');
    opt.value = '';
    opt.textContent = '— настройте провайдера —';
    opt.disabled = true;
    $modelSelect.appendChild(opt);
    $modelSelect.disabled = true;
    return;
  }

  $modelSelect.disabled = false;

  models.forEach(m => {
    const opt = document.createElement('option');
    opt.value = m.id;
    opt.textContent = m.name + (m.vision ? ' 👁' : '');
    opt.title = m.description || m.id;
    $modelSelect.appendChild(opt);
  });

  // Выбор: явный selected → модель текущего чата → первая доступная
  const wantId = selected || (chat && chat.model) || models[0].id;
  const found = models.find(m => normalizeModelId(m.id) === normalizeModelId(wantId));
  $modelSelect.value = found ? found.id : models[0].id;
}

