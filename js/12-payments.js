// ============================================================
// 12. ПЛАТЕЖИ / БАЛАНС / ЦЕНЫ
// Считает стоимость запросов, показывает баланс, рисует мета под сообщениями
// Зависит от: 1-config.js (CONFIG.prices), 2-state.js (sessionSpent, currentBalance, lastBalanceRefresh)
// ============================================================

/* ---------- Цены ---------- */
function getPriceFor(model){
  const p = (CONFIG.prices && CONFIG.prices[model]) || null;
  if(!p) return null;
  return {
    prompt: Number(p.prompt) || 0,
    completion: Number(p.completion) || 0
  };
}

function calcCost(model, promptTokens, completionTokens){
  const p = getPriceFor(model);
  if(!p) return 0;
  return (promptTokens * p.prompt + completionTokens * p.completion) / 1_000_000;
}

function fmtUsd(v){
  if(v == null || !isFinite(v)) return '—';
  if(v === 0) return '0.00';
  if(v < 0.01) return '' + v.toFixed(4);
  if(v < 1) return '' + v.toFixed(3);
  return '' + v.toFixed(2);
}

/* ---------- Баланс ---------- */
function renderBalanceBox(){
  const b = $('balanceVal');
  const s = $('spentVal');
  if(b) b.textContent = currentBalance == null ? '—' : fmtUsd(currentBalance);
  if(s) s.textContent = sessionSpent > 0 ? fmtUsd(sessionSpent) : '0.00';
  const box = $('balanceBox');
  if(box) box.title = 'Баланс ($/¥): ' + (currentBalance == null ? '?' : fmtUsd(currentBalance)) +
                      '\nПотрачено за сессию: ' + fmtUsd(sessionSpent);
}

/* ---------- Бейдж контекста в шапке ---------- */
function updateContextBtn(){
  const badge = document.getElementById('ctxBadge');
  if(!badge) return;
  const chat = getActiveChat();
  if(!chat || !chat.context){ badge.textContent = '∞'; return; }
  const c = chat.context;
  const map = { min:'1', normal:'6', coder:'10', full:'∞', custom: String(c.depth || 10) };
  badge.textContent = map[c.mode] || '∞';
}

/* Баланс DeepSeek: /user/balance */
async function refreshBalance(){
  const activeChat = (typeof getActiveChat === 'function') ? getActiveChat() : null;
  const apiKey  = (typeof getApiKey === 'function') ? getApiKey(activeChat) : (CONFIG.apiKey || '');
  const endpoint = (typeof getEndpoint === 'function') ? getEndpoint(activeChat) : '';
  if(!apiKey) return;
  const box = $('balanceBox');
  if(box) box.classList.add('loading');
  try {
    const base = String(endpoint || '').replace(/\/+$/, '');
    // DeepSeek поддерживает /user/balance
    if(!/deepseek\.com/i.test(base)){ renderBalanceBox(); return; }
    const resp = await fetch(base + '/user/balance', {
      headers: { 'Authorization': 'Bearer ' + apiKey }
    });
    if(!resp.ok){ renderBalanceBox(); return; }
    const data = await resp.json();
    let total = null;
    if(Array.isArray(data.balance_infos)){
      total = data.balance_infos.reduce((sum, b) => sum + Number(b.total_balance || 0), 0);
    } else if(data.total_balance != null){
      total = Number(data.total_balance);
    }
    currentBalance = isFinite(total) ? total : null;
  } catch(e){
    console.warn('balance:', e);
  } finally {
    if(box) box.classList.remove('loading');
    renderBalanceBox();
  }
}

/* ---------- Мета после сообщения (usage + cost) + троттлинг баланса ---------- */
function appendMsgMeta(bubble, msg){
  if(!bubble || !msg) return;
  if(bubble.querySelector('.msg-meta')) return;
  const chat = getActiveChat();
  if(chat && chat.context && chat.context.showUsage === false) return;
  const u = msg.usage;
  if(!u && !msg.cost) return;
  const meta = document.createElement('div');
  meta.className = 'msg-meta';
  const parts = [];
  if(u){
    parts.push('↑ ' + (u.prompt_tokens||0));
    parts.push('↓ ' + (u.completion_tokens||0));
    if(u.total_tokens) parts.push('∑ ' + u.total_tokens);
  }
  if(msg.cost) parts.push(fmtUsd(msg.cost));
  meta.textContent = parts.join('  ·  ');
  bubble.appendChild(meta);
}

function maybeRefreshBalance(){
  const now = Date.now();
  if(now - lastBalanceRefresh < 30000) return;
  lastBalanceRefresh = now;
  refreshBalance();
}
