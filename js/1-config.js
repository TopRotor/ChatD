// ============================================================
// 1-config.js — конфиг + IndexedDB для API-ключа
// Зависит от: 0-utils.js
// Объявляет: THEME_KEY, DEFAULT_MODEL_ID, DEFAULT_CONFIG, PRESETS,
//            MODELS, NO_VISION_MODELS, PROVIDERS,
//            findModel, getEndpoint, getApiKey,
//            loadConfig, saveConfig, loadApiKey, saveApiKey, clearApiKey
// НЕ объявляет: $  (это 0-utils), CONFIG (const, 2-state), state, DOM-кэш
// ============================================================

const THEME_KEY = 'chatd_theme';

const DEFAULT_MODEL_ID = 'deepseek-chat';

const DEFAULT_CONFIG = {
  prices: {
    'llama3.2:latest':   { in: 0, out: 0 },
    'deepseek-chat':     { in: 0.27, out: 1.10 },
    'deepseek-reasoner': { in: 0.55, out: 2.19 }
  },
  // контекст
  ctxMode: 'normal',
  ctxDepth: 6,
  ctxTrimFiles: true,
  ctxDropImages: false,
  ctxShowUsage: true,
  // дефолт температуры (использует 10-composer)
  temperature: 0.7
};

const PRESETS = {
  ollama: {
    label: 'Ollama (локально)',
    url: 'http://localhost:11434/v1',
    needsKey: false,
    dynamicModels: true,
    models: []
  },
  deepseek: {
    label: 'DeepSeek (API)',
    url: 'https://api.deepseek.com/v1',
    needsKey: true,
    dynamicModels: false,
    models: ['deepseek-chat', 'deepseek-reasoner']
  }
};

// 1-config.js — конфиг моделей
// Только DeepSeek (облако) + локальные (Ollama).
// Локальные модели добавляются вручную — id должен ТОЧНО совпадать с `ollama list`.

const MODELS = [
  // ═══════════════════════════════════════════════════════════
  //  DeepSeek (облако, через api.deepseek.com или OpenRouter)
  // ═══════════════════════════════════════════════════════════
  {
    id: 'deepseek-chat',
    name: 'DeepSeek Chat',
    provider: 'deepseek',
    vision: false,
    reasoning: false,
    context: 64_000,
    description: 'Быстрый и дешёвый, для обычных задач'
  },
  {
    id: 'deepseek-reasoner',
    name: 'DeepSeek R1 (reasoner)',
    provider: 'deepseek',
    vision: false,
    reasoning: true,
    context: 64_000,
    description: 'С цепочкой размышлений, для сложных задач'
  },

  // ═══════════════════════════════════════════════════════════
  //  Локальные (Ollama) — id = имя модели из `ollama list`
  //  Пример: `ollama list` → `deepseek-r1:7b` → id: 'deepseek-r1:7b'
  // ═══════════════════════════════════════════════════════════
  {
    id: 'deepseek-r1:7b',
    name: 'DeepSeek R1 7B (local)',
    provider: 'ollama',
    vision: false,
    reasoning: true,
    context: 32_000,
    description: 'Локальная, ~5 ГБ, работает без интернета'
  },
  {
    id: 'deepseek-r1:14b',
    name: 'DeepSeek R1 14B (local)',
    provider: 'ollama',
    vision: false,
    reasoning: true,
    context: 32_000,
    description: 'Локальная, ~9 ГБ, умнее, но медленнее'
  },
  {
    id: 'deepseek-coder-v2:16b',
    name: 'DeepSeek Coder V2 16B (local)',
    provider: 'ollama',
    vision: false,
    reasoning: false,
    context: 32_000,
    description: 'Локальная, для кода'
  },
  {
    id: 'llama3.2:latest',
    name: 'Llama 3.2 3B (local)',
    provider: 'ollama',
    vision: false,
    reasoning: false,
    context: 32_000,
    description: 'Лёгкая локальная, быстрая'
  },
  {
    id: 'llava:latest',
    name: 'LLaVA (local, vision)',
    provider: 'ollama',
    vision: true,
    reasoning: false,
    context: 8_000,
    description: 'Локальная, понимает картинки'
  }
];

// Провайдеры — куда слать запрос
const PROVIDERS = {
  deepseek: {
    name: 'DeepSeek (облако)',
    baseUrl: 'https://api.deepseek.com/v1',
    needsKey: true,
    keyHint: 'sk-... (получить на platform.deepseek.com)'
  },
  ollama: {
    name: 'Ollama (локально)',
    baseUrl: 'http://localhost:11434/v1',
    needsKey: false,
    keyHint: 'не нужен'
  }
};



const NO_VISION_MODELS = MODELS.filter(m => !m.vision).map(m => m.id);

// ============================================================
// Поиск модели по id (с нормализацией)
//   'provider/xxx' → 'xxx'   (убираем префикс провайдера)
//   'xxx:latest'   → 'xxx'   (убираем тег latest)
// ============================================================
function normalizeModelId(id){
  return String(id || '')
    .replace(/^[^/]+\//, '')   // strip 'provider/' prefix
    .replace(/:latest$/, '');  // strip ':latest' tag
}

function findModel(id){
  if(!id) return null;
  const norm = normalizeModelId(id);
  return MODELS.find(m => normalizeModelId(m.id) === norm) || null;
}

// ============================================================
// Endpoint / ключ — по провайдеру модели чата
// override: CONFIG['baseUrl_' + provider]
// ============================================================
function getProviderFor(chat){
  const modelId = (chat && typeof chat === 'object') ? chat.model
                : (typeof chat === 'string' ? chat : null);
  const m = findModel(modelId) || findModel(DEFAULT_MODEL_ID);
  return (m && m.provider) || 'deepseek';
}

function getEndpoint(chat){
  const provider = getProviderFor(chat);
  const override = CONFIG['baseUrl_' + provider];
  if(override) return override;
  return (PROVIDERS[provider] && PROVIDERS[provider].baseUrl)
      || PROVIDERS.deepseek.baseUrl;
}

function getApiKey(chat){
  const provider = getProviderFor(chat);
  const p = PROVIDERS[provider];
  if(p && p.needsKey === false) return '';
  return CONFIG['apiKey_' + provider] || CONFIG.apiKey || '';
}

// Удобные «прайс-хелперы» для 12-payments.js (на случай если они там ждут объекта DEFAULTS)
const DEFAULTS = {
  temperature: 0.7,
  prices: DEFAULT_CONFIG.prices
};

// ============================================================
// LocalStorage config
// ============================================================
const LS_CONFIG_KEY = 'chatd_config';

function loadConfig(){
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(LS_CONFIG_KEY) || 'null'); } catch(_){}
  const base = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
  if(saved && typeof saved === 'object'){
    for(const k of ['apiUrl','models','prices','ctxMode','ctxDepth','ctxTrimFiles','ctxDropImages','ctxShowUsage','temperature']){
      if(saved[k] !== undefined) base[k] = saved[k];
    }
  }
  return base;
}

function saveConfig(cfg){
  try {
        localStorage.setItem(LS_CONFIG_KEY, JSON.stringify({
      prices: cfg.prices,
      ctxMode: cfg.ctxMode, ctxDepth: cfg.ctxDepth,
      ctxTrimFiles: cfg.ctxTrimFiles, ctxDropImages: cfg.ctxDropImages,
      ctxShowUsage: cfg.ctxShowUsage, temperature: cfg.temperature
    }));
  } catch(_){}
}

// ============================================================
// API-ключ (IndexedDB с фолбэком на localStorage)
// ============================================================
async function loadApiKey(){
  let key = '';
  let baseDs = '';
  let baseOl = '';
  try {
    if(typeof dbGetMeta === 'function'){
      key    = (await dbGetMeta('apiKey', ''))            || '';
      baseDs = (await dbGetMeta('baseUrl_deepseek', ''))  || '';
      baseOl = (await dbGetMeta('baseUrl_ollama', ''))    || '';
    } else {
      key    = localStorage.getItem('chatd_apikey')       || '';
      baseDs = localStorage.getItem('baseUrl_deepseek')   || '';
      baseOl = localStorage.getItem('baseUrl_ollama')     || '';
    }
  } catch(e){ console.warn('[config] loadApiKey err', e); }

  if(baseDs) CONFIG.baseUrl_deepseek = baseDs;
  if(baseOl) CONFIG.baseUrl_ollama   = baseOl;
  CONFIG.apiKey = key;

  console.log('[config] loadApiKey:', key ? 'ключ есть (…' + key.slice(-4) + ')' : 'ключа нет',
              '| deepseek:', CONFIG.baseUrl_deepseek || '(default)',
              '| ollama:', CONFIG.baseUrl_ollama || '(default)');
  return key;
}

// ============================================================
// Динамический список моделей (OpenAI-совместимый /models)
// ============================================================
async function fetchModels(apiUrl, apiKey){
  const base = (apiUrl || '').replace(/\/+$/, '');
  if(!base) return [];
  const ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 5000) : null;
  try {
    const headers = {};
    if(apiKey) headers['Authorization'] = 'Bearer ' + apiKey;
    const res = await fetch(base + '/models', {
      method: 'GET',
      headers,
      signal: ctrl ? ctrl.signal : undefined
    });
    if(!res.ok) { console.warn('[config] fetchModels', 'HTTP ' + res.status); return []; }
    let json = null;
    try { json = await res.json(); } catch(_){ console.warn('[config] fetchModels', 'not json'); return []; }
    const data = (json && Array.isArray(json.data)) ? json.data : [];
    return data
      .filter(m => m && typeof m.id === 'string')
      .map(m => ({
        id: m.id,
        name: m.id.replace(/:latest$/, ''),
        vision: /vision|llava|minicpm-v|qwen2?-vl/i.test(m.id)
      }));
  } catch(e){
    console.warn('[config] fetchModels', e);
    return [];
  } finally {
    if(timer) clearTimeout(timer);
  }
}

async function saveApiKey(key, url, provider){
  CONFIG.apiKey = key || '';
  provider = provider || 'deepseek';
  if(url !== undefined && url !== null && String(url).trim()){
    CONFIG['baseUrl_' + provider] = String(url).trim();
  }
  try {
    if(typeof dbSetMeta === 'function'){
      await dbSetMeta('apiKey', CONFIG.apiKey);
      await dbSetMeta('baseUrl_deepseek', CONFIG.baseUrl_deepseek || '');
      await dbSetMeta('baseUrl_ollama',   CONFIG.baseUrl_ollama   || '');
    } else {
      localStorage.setItem('chatd_apikey', CONFIG.apiKey);
      localStorage.setItem('baseUrl_deepseek', CONFIG.baseUrl_deepseek || '');
      localStorage.setItem('baseUrl_ollama',   CONFIG.baseUrl_ollama   || '');
    }
  } catch(e){ console.warn('[config] saveApiKey err', e); }
  saveConfig(CONFIG);
  console.log('[config] saveApiKey:', CONFIG.apiKey ? 'ok' : 'empty', '| provider:', provider);
}

async function clearApiKey(){
  CONFIG.apiKey = '';
  try {
    if(typeof dbSetMeta === 'function') await dbSetMeta('apiKey', '');
    else localStorage.removeItem('chatd_apikey');
  } catch(_){}
}

console.log('[1-config] ok');
