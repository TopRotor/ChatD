// ============================================================
// 1-config.js — конфиг + IndexedDB для API-ключа
// Зависит от: 0-utils.js
// Объявляет: THEME_KEY, DEFAULT_CONFIG, PRESETS,
//            MODELS, NO_VISION_MODELS, PRICE_IN, PRICE_OUT,
//            loadConfig, saveConfig, loadApiKey, saveApiKey, clearApiKey
// НЕ объявляет: $  (это 0-utils), CONFIG (const, 2-state), state, DOM-кэш
// ============================================================

const THEME_KEY = 'chatd_theme';

const DEFAULT_CONFIG = {
  apiUrl: 'https://api.deepseek.com/v1',
  models: ['deepseek-chat', 'deepseek-reasoner'],
  prices: {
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
  deepseek:   { label: 'DeepSeek',              url: 'https://api.deepseek.com/v1',  models: ['deepseek-chat','deepseek-reasoner'] },
  openrouter: { label: 'OpenRouter',            url: 'https://openrouter.ai/api/v1', models: ['deepseek/deepseek-chat','anthropic/claude-3.5-sonnet'] },
  openai:     { label: 'OpenAI',                url: 'https://api.openai.com/v1',    models: ['gpt-4o','gpt-4o-mini'] },
  custom:     { label: 'Custom (OpenAI-совм.)', url: '',                             models: [] }
};

// ============================================================
// Модели — метаданные для UI
// ============================================================
const MODEL_LABELS = {
  'deepseek-chat':                  'DeepSeek Chat',
  'deepseek-reasoner':              'DeepSeek Reasoner',
  'deepseek/deepseek-chat':         'DeepSeek Chat (OR)',
  'anthropic/claude-3.5-sonnet':    'Claude 3.5 Sonnet',
  'gpt-4o':                         'GPT-4o',
  'gpt-4o-mini':                    'GPT-4o mini'
};

const MODELS = [
  { id: 'deepseek-chat',               name: 'DeepSeek Chat',      vision: false },
  { id: 'deepseek-reasoner',           name: 'DeepSeek Reasoner',  vision: false },
  { id: 'deepseek/deepseek-chat',      name: 'DeepSeek Chat (OR)', vision: false },
  { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet',  vision: true  },
  { id: 'gpt-4o',                      name: 'GPT-4o',             vision: true  },
  { id: 'gpt-4o-mini',                 name: 'GPT-4o mini',        vision: true  }
];

const NO_VISION_MODELS = MODELS.filter(m => !m.vision).map(m => m.id);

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
      apiUrl: cfg.apiUrl, models: cfg.models, prices: cfg.prices,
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
  let url = '';
  try {
    if(typeof dbGetMeta === 'function'){
      key = (await dbGetMeta('apiKey', '')) || '';
      url = (await dbGetMeta('apiUrl', '')) || '';
    } else {
      key = localStorage.getItem('chatd_apikey') || '';
      url = localStorage.getItem('chatd_apiurl') || '';
    }
  } catch(e){ console.warn('[config] loadApiKey err', e); }

  if(url) CONFIG.apiUrl = url;
  CONFIG.apiKey = key;
  console.log('[config] loadApiKey:', key ? 'ключ есть (…' + key.slice(-4) + ')' : 'ключа нет');
  return key;
}

async function saveApiKey(key, url){
  CONFIG.apiKey = key || '';
  if(url !== undefined && url !== null) CONFIG.apiUrl = url;
  try {
    if(typeof dbSetMeta === 'function'){
      await dbSetMeta('apiKey', CONFIG.apiKey);
      await dbSetMeta('apiUrl', CONFIG.apiUrl);
    } else {
      localStorage.setItem('chatd_apikey', CONFIG.apiKey);
      localStorage.setItem('chatd_apiurl', CONFIG.apiUrl);
    }
  } catch(e){ console.warn('[config] saveApiKey err', e); }
  saveConfig(CONFIG);
  console.log('[config] saveApiKey:', CONFIG.apiKey ? 'ok' : 'empty');
}

async function clearApiKey(){
  CONFIG.apiKey = '';
  try {
    if(typeof dbSetMeta === 'function') await dbSetMeta('apiKey', '');
    else localStorage.removeItem('chatd_apikey');
  } catch(_){}
}

console.log('[1-config] ok');
