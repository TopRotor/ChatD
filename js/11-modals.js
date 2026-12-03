// ============================================================
// 11. МОДАЛКИ (настройки / изображение / превью / контекст) + МЕНЮ «⋯»
// ============================================================

/* ============================================================
   МЕНЮ «⋯» В ФУТЕРЕ САЙДБАРА
   ============================================================ */
function toggleSbMenu(force){
  const menu = document.getElementById('sbMenu');
  const btn = document.getElementById('moreBtn');
  if(!menu || !btn) return;
  const willOpen = (force === undefined) ? !menu.classList.contains('visible') : !!force;
  if(willOpen){
    menu.classList.add('visible');
    btn.classList.add('active');
  } else {
    menu.classList.remove('visible');
    btn.classList.remove('active');
  }
}

function closeSbMenu(){
  toggleSbMenu(false);
}

// ============================================================
// НАСТРОЙКИ
// ============================================================
function openSettings(){
  const urlEl   = $('cfgUrl');
  const keyEl   = $('cfgKey');
  const modEl   = $('cfgModels');
  const priceEl = $('cfgPrices');
  const presetEl= $('cfgPreset');
  const modal   = $('settingsModal');
  if(!modal) return;

    const _activeChat = (typeof getActiveChat === 'function') ? getActiveChat() : null;
  if(urlEl)  urlEl.value  = (typeof getEndpoint === 'function') ? (getEndpoint(_activeChat) || '') : '';
  if(keyEl)  keyEl.value  = CONFIG.apiKey || '';

    const modelsList = (typeof getModelsList === 'function')
    ? getModelsList()
    : [];
  if(modEl) modEl.value = modelsList.join(', ');

  /* Цены: "model1:in:out, model2:in:out" */
  const priceParts = [];
  if(CONFIG.prices){
    for(const [model, p] of Object.entries(CONFIG.prices)){
      if(p && (p.in != null || p.out != null || p.prompt != null || p.completion != null)){
        const pin  = (p.in  != null ? p.in  : (p.prompt     || 0));
        const pout = (p.out != null ? p.out : (p.completion || 0));
        priceParts.push(model + ':' + pin + ':' + pout);
      }
    }
  }
  if(priceEl)  priceEl.value  = priceParts.join(', ');
  if(presetEl) presetEl.value = '';

    /* ---------- Локальный / облачный эндпоинт ---------- */
  const _curUrl = (urlEl && urlEl.value) || '';
  const isLocal = /localhost|127\.0\.0\.1|192\.168\.|10\./.test(_curUrl);
  const keyLabel = document.querySelector('label[for="cfgKey"]');

  if(isLocal){
    if(presetEl) presetEl.value = 'ollama';
    if(keyEl)    keyEl.style.display = 'none';
    if(keyLabel) keyLabel.style.display = 'none';

    if(modEl && typeof fetchModels === 'function'){
      (async () => {
        modEl.disabled = true;
        const prevValue = modEl.value;
        modEl.value = 'Загрузка моделей…';
        const list = await fetchModels(_curUrl, '');
        modEl.disabled = false;
        if(list && list.length){
          const ids = list.map(m => m.id);
          const saved = modelsList.filter(id => id && !ids.includes(id));
          const all = ids.concat(saved.map(id => id + ' (не найдена)'));
          modEl.value = all.join(', ');
        } else {
          modEl.value = prevValue || modelsList.join(', ');
        }
      })();
    }
  } else {
    if(keyEl)    keyEl.style.display = '';
    if(keyLabel) keyLabel.style.display = '';
  }

  modal.classList.add('show');

  // Восстанавливаем блок статистики при КАЖДОМ открытии
  if(typeof renderBalanceBox === 'function') renderBalanceBox();
  if(typeof renderStats      === 'function') renderStats();
  if(CONFIG.apiKey && typeof refreshBalance === 'function') refreshBalance();
}

function closeSettings(){
  const modal = $('settingsModal');
  if(modal) modal.classList.remove('show');
}

async function saveSettings(){
  const key = ($('cfgKey')?.value || '').trim();
  const url = ($('cfgUrl')?.value || '').trim();

  const presetEl = $('cfgPreset');
  const preset   = presetEl ? PRESETS[presetEl.value] : null;
  const needsKey = preset ? (preset.needsKey !== false) : true;

  if(needsKey && !key){
    if(typeof toast === 'function') toast('Укажите API-ключ', 'error');
    else alert('Укажите API-ключ');
    return;
  }

    const _presetKey = (presetEl && presetEl.value) ? presetEl.value : 'deepseek';
  if(typeof saveApiKey === 'function'){
    await saveApiKey(key, url, _presetKey);
  } else {
    CONFIG.apiKey = key;
    if(url) CONFIG['baseUrl_' + _presetKey] = url;
  }

  closeSettings();

  if(typeof renderBalanceBox === 'function') renderBalanceBox();
  if(typeof renderStats      === 'function') renderStats();
  if(CONFIG.apiKey && typeof refreshBalance === 'function') refreshBalance();
}

// ============================================================
// МОДАЛКА ИЗОБРАЖЕНИЯ
// ============================================================
function openImg(src){
  const pic   = $('imgModalPic');
  const modal = $('imgModal');
  if(!pic || !modal) return;
  pic.src = src;
  modal.classList.add('show');
}

function closeImg(){
  const pic   = $('imgModalPic');
  const modal = $('imgModal');
  if(modal) modal.classList.remove('show');
  if(pic)   pic.src = '';
}

// ============================================================
// ПРЕВЬЮ HTML
// ============================================================
function openPreview(name, html){
  const nameEl = $('previewName');
  if(nameEl) nameEl.textContent = name;

  const allowJs = $('allowJs');
  if(allowJs) allowJs.checked = false;

  const frame = $('previewFrame');
  if(!frame) return;
  frame.setAttribute('sandbox', '');
  frame.srcdoc = html;

  const modal = $('previewModal');
  if(modal) modal.classList.add('show');
}

function closePreview(){
  const modal = $('previewModal');
  if(modal) modal.classList.remove('show');
  const frame = $('previewFrame');
  if(frame) frame.srcdoc = '';
}

function reloadPreview(){
  const frame = $('previewFrame');
  if(!frame) return;
  const html = frame.srcdoc;
  frame.srcdoc = '';
  setTimeout(() => { frame.srcdoc = html; }, 50);
}

/* Инициализация переключателя JS в превью — один раз */
function initPreviewJsToggle(){
  const cb = $('allowJs');
  const frame = $('previewFrame');
  if(!cb || !frame) return;
  if(cb._bound) return;
  cb._bound = true;

  cb.addEventListener('change', () => {
    if(cb.checked){
      frame.setAttribute('sandbox', 'allow-scripts');
    } else {
      frame.setAttribute('sandbox', '');
    }
    reloadPreview();
  });
}

// ============================================================
// КОНТЕКСТ
// ============================================================

/* Делегированный обработчик — навешивается ОДИН раз */
let _ctxLiveBound = false;
function bindCtxLive(){
  if(_ctxLiveBound) return;
  const modal = $('contextModal');
  if(!modal) return;
  _ctxLiveBound = true;

  const live = () => {
    const chatNow = (typeof getActiveChat === 'function')
      ? getActiveChat()
      : (typeof state !== 'undefined' ? state.chats.find(x => x.id === state.activeId) : null);
    if(!chatNow) return;

    // показать/скрыть custom-блок
    const customBlock = $('ctxCustom');
    const modeVal = $('ctxMode')?.value || 'normal';
    if(customBlock){
      customBlock.style.display = (modeVal === 'custom') ? 'block' : 'none';
    }

    // черновик — не трогаем state
    const draftCtx = {
      mode:      modeVal,
      depth:     parseInt($('ctxDepth')?.value, 10) || 10,
      trimFiles: !!$('ctxTrimFiles')?.checked,
      dropImages:!!$('ctxDropImages')?.checked,
      showUsage: !!$('ctxShowUsage')?.checked
    };
    const draft = Object.assign({}, chatNow, { context: draftCtx });

    if(typeof updateCtxStats    === 'function') updateCtxStats(draft);
    if(typeof updateCtxEstimate === 'function') updateCtxEstimate(draft);
  };

  modal.addEventListener('change', live);
  modal.addEventListener('input',  live);
}

function openContext(){
  const chat = (typeof getActiveChat === 'function')
    ? getActiveChat()
    : (typeof state !== 'undefined' ? state.chats.find(c => c.id === state.activeId) : null);
  if(!chat) return;

  const c = chat.context || {};

  const modeEl  = $('ctxMode');
  const depthEl = $('ctxDepth');
  if(modeEl)  modeEl.value  = c.mode  || 'normal';
  if(depthEl) depthEl.value = c.depth || 10;

  const trimEl   = $('ctxTrimFiles');
  const dropEl   = $('ctxDropImages');
  const usageEl  = $('ctxShowUsage');
  if(trimEl)  trimEl.checked  = !!c.trimFiles;
  if(dropEl)  dropEl.checked  = !!c.dropImages;
  if(usageEl) usageEl.checked = !!c.showUsage;

  const customBlock = $('ctxCustom');
  if(customBlock) customBlock.style.display = (c.mode === 'custom') ? 'block' : 'none';

  if(typeof updateCtxStats    === 'function') updateCtxStats(chat);
  if(typeof updateCtxEstimate === 'function') updateCtxEstimate(chat);

  const modal = $('contextModal');
  if(modal) modal.classList.add('show');

  // Обработчики — один раз на всю жизнь
  bindCtxLive();
}

function closeContext(){
  const modal = $('contextModal');
  if(modal) modal.classList.remove('show');
}

/* ============================================================
   СТАТИСТИКА КОНТЕКСТА — под текущий HTML:
     <b id="ctxStats">—</b>
     <b id="ctxEstimate">—</b>
   ============================================================ */

function updateCtxStats(chat){
  const el = document.getElementById('ctxStats');
  if(!el || !chat) return;

  const ctxMsgs = (typeof buildContextMessages === 'function')
    ? buildContextMessages(chat)
    : [];

  el.textContent = `${ctxMsgs.length} из ${chat.messages.length}`;
}

function updateCtxEstimate(chat){
  const el = document.getElementById('ctxEstimate');
  if(!el || !chat) return;

  const ctxMsgs = (typeof buildContextMessages === 'function')
    ? buildContextMessages(chat)
    : [];

  if(!ctxMsgs.length){
    el.textContent = 'ничего (пусто)';
    return;
  }

  let chars = 0;
  ctxMsgs.forEach(m => {
    chars += (m.content || '').length;
    if(m.files) m.files.forEach(f => { if(f.text) chars += f.text.length; });
  });
  const tokens = Math.round(chars / 4);

  // ⚠️ БЕЗ "📤 Будет отправлено:" — этот префикс уже в HTML
  el.textContent = `${ctxMsgs.length} сообщ. · ~${tokens.toLocaleString('ru-RU')} токенов · ${chars.toLocaleString('ru-RU')} символов`;
}

// ============================================================
// СОХРАНЕНИЕ КОНТЕКСТА
// ============================================================
function saveContext(){
  const chat = (typeof getActiveChat === 'function')
    ? getActiveChat()
    : (typeof state !== 'undefined' ? state.chats.find(c => c.id === state.activeId) : null);

  if(!chat){ closeContext(); return; }

  const mode      = $('ctxMode')?.value || 'normal';
  const depth     = parseInt($('ctxDepth')?.value, 10) || 10;
  const trimFiles = !!$('ctxTrimFiles')?.checked;
  const dropImages= !!$('ctxDropImages')?.checked;
  const showUsage = !!$('ctxShowUsage')?.checked;

  chat.context = {
    mode,
    depth,
    trimFiles,
    dropImages,
    showUsage
  };

  if(typeof saveState        === 'function') saveState();
  if(typeof updateContextBtn === 'function') updateContextBtn();
  if(typeof updateHeader     === 'function') updateHeader();

  closeContext();
}

// ============================================================
// ИНИЦИАЛИЗАЦИЯ (вызывается из 14-init.js)
// ============================================================
function initModals(){
  // #allowJs — один раз
  initPreviewJsToggle();

  // Делегирование для контекста — один раз
  bindCtxLive();
}
