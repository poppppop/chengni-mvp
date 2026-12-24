// 撐你・數據營運與引流後台（#/admin）
// 使用 Supabase Auth（管理員電郵＋密碼）+ RLS 白名單（public.admin_users）保護全部數據
import { S } from './store.js?v=18';
import { CONFIG } from './config.js';

const AUTH_KEY = 'chengni:admin_auth';

const getSbUrl = () => (S.cfg.sbUrl || CONFIG.SUPABASE_URL || '').trim().replace(/\/+$/, '');
const getSbKey = () => (S.cfg.sbKey || CONFIG.SUPABASE_ANON_KEY || '').trim();

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const MODULE_LABELS = {
  home: '🏠 主頁',
  battery: '🔋 今日幾多電',
  guess: '🤔 你估我揀',
  johari: '🪞 人設盲區',
  wingman: '🚨 幫 FD 脫單',
  slang: '🇭🇰 港漂潮語',
  dex: '📖 角色圖鑑',
  inbox: '📬 收件箱',
  payload: '🔗 朋友連結',
  me: '⚙️ 設定',
};

const CONTACT_LABELS = {
  wechat: '💬 微信',
  instagram: '📸 IG',
  xiaohongshu: '📕 小紅書',
  phone: '📱 手機/WA',
  email: '✉️ 電郵',
  other: '🔖 其他',
};

function fmtTime(iso) {
  if (!iso) return '-';
  try {
    const d = new Date(iso);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch { return String(iso); }
}

function pct(num, den) {
  if (!den) return '0%';
  return `${Math.round((num / den) * 1000) / 10}%`;
}

function readSession() {
  try { return JSON.parse(sessionStorage.getItem(AUTH_KEY) || 'null'); } catch { return null; }
}
function saveSession(sess) {
  try {
    if (sess) sessionStorage.setItem(AUTH_KEY, JSON.stringify(sess));
    else sessionStorage.removeItem(AUTH_KEY);
  } catch { /* ignore */ }
}

async function signIn(email, password) {
  const res = await fetch(`${getSbUrl()}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: getSbKey() },
    body: JSON.stringify({ email: email.trim(), password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.msg || data.message || `登入失敗（HTTP ${res.status}）`);
  }
  const sess = {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Date.now() + (Number(data.expires_in || 3600) - 60) * 1000,
    user: data.user || { email: email.trim() },
  };
  saveSession(sess);
  return sess;
}

async function ensureFreshSession() {
  const sess = readSession();
  if (!sess?.access_token) return null;
  if (!sess.expires_at || Date.now() < sess.expires_at) return sess;
  if (!sess.refresh_token) { saveSession(null); return null; }
  const res = await fetch(`${getSbUrl()}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: getSbKey() },
    body: JSON.stringify({ refresh_token: sess.refresh_token }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    saveSession(null);
    return null;
  }
  const next = {
    access_token: data.access_token,
    refresh_token: data.refresh_token || sess.refresh_token,
    expires_at: Date.now() + (Number(data.expires_in || 3600) - 60) * 1000,
    user: data.user || sess.user,
  };
  saveSession(next);
  return next;
}

async function signOut(sess) {
  if (sess?.access_token) {
    fetch(`${getSbUrl()}/auth/v1/logout`, {
      method: 'POST',
      headers: { apikey: getSbKey(), Authorization: `Bearer ${sess.access_token}` },
    }).catch(() => {});
  }
  saveSession(null);
}

function authHeaders(sess) {
  return {
    'Content-Type': 'application/json',
    apikey: getSbKey(),
    Authorization: `Bearer ${sess.access_token}`,
  };
}

async function fetchDashboardData(sess, daysBack) {
  const [statsRes, leadsRes] = await Promise.all([
    fetch(`${getSbUrl()}/rest/v1/rpc/get_admin_dashboard_stats`, {
      method: 'POST',
      headers: authHeaders(sess),
      body: JSON.stringify({ days_back: daysBack }),
    }),
    fetch(`${getSbUrl()}/rest/v1/leads?select=*&order=created_at.desc&limit=500`, {
      headers: authHeaders(sess),
    }),
  ]);

  if (statsRes.status === 401 || leadsRes.status === 401) {
    saveSession(null);
    throw Object.assign(new Error('登入階段已過期，請重新登入'), { code: 'EXPIRED' });
  }
  if (!statsRes.ok) {
    const err = await statsRes.json().catch(() => ({}));
    const msg = err.message || `HTTP ${statsRes.status}`;
    if (err.code === '42501' || /admin access required/i.test(msg)) {
      throw Object.assign(new Error('此帳號尚未列入管理員白名單'), { code: 'NOT_ADMIN' });
    }
    throw new Error(msg);
  }
  const stats = await statsRes.json();
  const leads = leadsRes.ok ? await leadsRes.json() : [];
  return { stats, leads };
}

async function deleteLead(sess, id) {
  const res = await fetch(`${getSbUrl()}/rest/v1/leads?id=eq.${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(sess),
  });
  if (!res.ok) throw new Error(`刪除失敗（HTTP ${res.status}）`);
}

function downloadCsv(filename, headers, rows) {
  const cell = (v) => {
    const s = String(v ?? '').replace(/"/g, '""');
    return /[",\n\r]/.test(s) ? `"${s}"` : s;
  };
  const csv = '\uFEFF' + [headers.map(cell).join(','), ...rows.map((r) => r.map(cell).join(','))].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}

function renderTrendBars(daily, metric) {
  if (!daily?.length) return '<div class="empty">暫時未有數據</div>';
  const slice = daily.slice(-14);
  const max = Math.max(1, ...slice.map((d) => Number(d[metric] || 0)));
  return `
    <div class="adm-bars">
      ${slice.map((d) => {
        const val = Number(d[metric] || 0);
        const h = Math.max(val > 0 ? 12 : 4, Math.round((val / max) * 100));
        return `
          <div class="adm-bar-col" title="${esc(d.day)}：${val}">
            <span class="adm-bar-val">${val || ''}</span>
            <div class="adm-bar-track"><div class="adm-bar-fill ${metric}" style="height:${h}%"></div></div>
            <span class="adm-bar-day">${esc(d.day.slice(5))}</span>
          </div>`;
      }).join('')}
    </div>`;
}

function snapSummary(snap) {
  if (!snap || typeof snap !== 'object') return '-';
  const parts = [];
  if (snap.today?.char) parts.push(`角色：${snap.today.char}`);
  if (snap.latest_wingman?.target) parts.push(`幫脫單：${snap.latest_wingman.target}`);
  if (snap.collected_count) parts.push(`圖鑑 ${snap.collected_count}/16`);
  if (snap.rooms_count) parts.push(`開房 ${snap.rooms_count}`);
  return parts.join(' · ') || '-';
}

export function renderAdmin($app, { toast }) {
  const state = {
    sess: null,
    days: 30,
    tab: 'overview', // overview | leads | players
    metric: 'uv', // uv | plays | shares | leads
    leadSearch: '',
    leadType: 'all',
    utmSource: 'xiaohongshu',
    utmCampaign: 'launch',
    utmLanding: '',
    loading: false,
    error: null,
    notAdmin: false,
    stats: null,
    leads: [],
  };

  const baseAppUrl = () => location.href.split('#')[0].split('?')[0];

  const load = async () => {
    state.loading = true;
    state.error = null;
    state.notAdmin = false;
    draw();
    try {
      state.sess = await ensureFreshSession();
      if (!state.sess) {
        state.loading = false;
        draw();
        return;
      }
      const { stats, leads } = await fetchDashboardData(state.sess, state.days);
      state.stats = stats;
      state.leads = leads;
    } catch (err) {
      if (err.code === 'NOT_ADMIN') state.notAdmin = true;
      else if (err.code === 'EXPIRED') state.sess = null;
      state.error = err.message || '載入數據失敗';
    } finally {
      state.loading = false;
      draw();
    }
  };

  const drawLogin = () => {
    $app.innerHTML = `
      <header class="top">
        <a href="#/" class="icon-btn" aria-label="返回主頁">←</a>
        <h1>🔐 撐你・管理後台</h1>
        <span></span>
      </header>
      <main class="adm-login-wrap">
        <div class="card adm-login-card">
          <p class="sub">管理員登入（Supabase Auth）</p>
          <p class="muted" style="margin-top:4px">只有列入資料庫管理員白名單的帳號才可查看訪客統計與已收集的用戶留資 DATA。</p>
          ${state.error ? `<p class="warn" style="margin-top:10px">❌ ${esc(state.error)}</p>` : ''}
          <form id="adm-login-form">
            <input id="adm-email" type="email" required placeholder="管理員電郵（例如：admin@yourdomain.com）" autocomplete="username">
            <input id="adm-pass" type="password" required placeholder="登入密碼" autocomplete="current-password">
            <button type="submit" class="btn btn-primary btn-block" style="margin-top:14px" id="adm-login-btn">🔐 登入數據後台</button>
          </form>
          <details class="link-preview" style="margin-top:14px">
            <summary>首次設定管理員帳號步驟</summary>
            <p class="muted" style="margin-top:8px">1. 進入 Supabase Dashboard → <b>Authentication → Users → Add user</b> 建立電郵與密碼（勾選 Auto Confirm User）。<br>2. 於 SQL Editor 執行 <code>supabase/analytics_admin.sql</code> 頂部的白名單授權 SQL 即可登入。</p>
          </details>
        </div>
      </main>`;
    const form = $app.querySelector('#adm-login-form');
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = $app.querySelector('#adm-email').value.trim();
      const pass = $app.querySelector('#adm-pass').value;
      const btn = $app.querySelector('#adm-login-btn');
      btn.disabled = true;
      btn.textContent = '登入驗證中…';
      try {
        state.sess = await signIn(email, pass);
        toast('✅ 管理員登入成功');
        await load();
      } catch (err) {
        state.error = err.message;
        draw();
      }
    });
  };

  const drawNotAdmin = () => {
    const email = state.sess?.user?.email || '';
    const sql = `insert into public.admin_users (user_id, email)\nselect id, email from auth.users where email = '${email.replace(/'/g, "''")}'\non conflict (user_id) do update set email = excluded.email;`;
    $app.innerHTML = `
      <header class="top">
        <a href="#/" class="icon-btn" aria-label="返回主頁">←</a>
        <h1>🔐 權限未授權</h1>
        <button class="icon-btn" id="adm-out" title="退出登入">🚪</button>
      </header>
      <main>
        <div class="card">
          <p class="sub">帳號已登入，但尚未加入管理員白名單</p>
          <p class="muted" style="margin-top:6px">目前登入帳號：<b>${esc(email)}</b></p>
          <p class="muted" style="margin-top:6px">為了保護你收集的用戶 DATA 不被一般註冊帳號存取，請於 Supabase SQL Editor 執行以下授權指令後點擊「重新檢查」：</p>
          <textarea readonly rows="4" style="font-family:monospace;font-size:12px">${esc(sql)}</textarea>
          <div class="row" style="margin-top:12px">
            <button class="btn btn-primary" id="adm-retry">🔄 重新檢查權限</button>
            <button class="btn" id="adm-copy-sql">📋 複製 SQL</button>
          </div>
        </div>
      </main>`;
    $app.querySelector('#adm-out')?.addEventListener('click', async () => { await signOut(state.sess); state.sess = null; draw(); });
    $app.querySelector('#adm-retry')?.addEventListener('click', load);
    $app.querySelector('#adm-copy-sql')?.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(sql); toast('已複製授權 SQL ✅'); } catch { toast('請手動選取複製'); }
    });
  };

  const draw = () => {
    if (!state.sess) return drawLogin();
    if (state.notAdmin) return drawNotAdmin();

    const s = state.stats?.summary || {};
    const daily = state.stats?.daily_trend || [];
    const modules = state.stats?.modules || [];
    const utms = state.stats?.utm_channels || [];
    const dl = state.stats?.devices_and_lang || { devices: [], langs: [], wechat_uv: 0 };
    const chars = state.stats?.character_stats || [];
    const players = state.stats?.recent_players || [];
    const wingmen = state.stats?.recent_wingman || [];

    const filteredLeads = state.leads.filter((l) => {
      if (state.leadType !== 'all' && l.contact_type !== state.leadType) return false;
      if (state.leadSearch) {
        const q = state.leadSearch.toLowerCase();
        const hay = [l.player_name, l.contact_value, l.interest, l.note, l.utm_source, l.source_module].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const promoParams = new URLSearchParams();
    if (state.utmSource.trim()) promoParams.set('utm_source', state.utmSource.trim());
    if (state.utmCampaign.trim()) promoParams.set('utm_campaign', state.utmCampaign.trim());
    const qs = promoParams.toString();
    const promoUrl = `${baseAppUrl()}${qs ? `?${qs}` : ''}${state.utmLanding ? `#/${state.utmLanding}` : ''}`;

    $app.innerHTML = `
      <header class="adm-top">
        <div class="adm-top-left">
          <a href="#/" class="icon-btn" aria-label="返回遊戲">←</a>
          <div>
            <h1>📊 撐你・營運數據後台</h1>
            <small class="muted">管理員：${esc(state.sess.user?.email || '')} · 香港時間（UTC+8）</small>
          </div>
        </div>
        <div class="adm-top-actions">
          <select id="adm-days" class="adm-select" aria-label="統計範圍">
            <option value="7" ${state.days === 7 ? 'selected' : ''}>最近 7 天</option>
            <option value="30" ${state.days === 30 ? 'selected' : ''}>最近 30 天</option>
            <option value="90" ${state.days === 90 ? 'selected' : ''}>最近 90 天</option>
          </select>
          <button class="btn adm-btn-sm" id="adm-refresh" ${state.loading ? 'disabled' : ''}>${state.loading ? '載入中…' : '🔄 刷新'}</button>
          <button class="btn adm-btn-sm" id="adm-logout">退出</button>
        </div>
      </header>

      <main class="adm-main">
        ${state.error ? `<p class="warn">❌ ${esc(state.error)}</p>` : ''}

        <section class="adm-kpi-grid">
          <div class="adm-kpi k1"><small>總獨立訪客（UV）</small><b>${s.total_uv ?? 0}</b><span>今日 +${s.today_uv ?? 0} · 近 ${state.days} 天 ${s.window_uv ?? 0}</span></div>
          <div class="adm-kpi k2"><small>總瀏覽量（PV）</small><b>${s.total_pv ?? 0}</b><span>今日 +${s.today_pv ?? 0}</span></div>
          <div class="adm-kpi k3"><small>總遊玩／互動次數</small><b>${s.total_plays ?? 0}</b><span>今日 +${s.today_plays ?? 0}</span></div>
          <div class="adm-kpi k4"><small>分享／存海報次數</small><b>${s.total_shares ?? 0}</b><span>遊玩分享率 ${pct(s.total_shares, s.total_plays)}</span></div>
          <div class="adm-kpi k5"><small>收集用戶 DATA（留資）</small><b>${s.total_leads ?? 0}</b><span>今日 +${s.today_leads ?? 0} · UV 轉化 ${pct(s.total_leads, s.total_uv)}</span></div>
          <div class="adm-kpi k6"><small>雲端房間 / 好友回覆</small><b>${s.total_rooms ?? 0} / ${s.total_replies ?? 0}</b><span>平均每房回覆 ${s.total_rooms ? (s.total_replies / s.total_rooms).toFixed(2) : '0.00'}</span></div>
        </section>

        <nav class="adm-tabs">
          <button class="btn adm-tab ${state.tab === 'overview' ? 'btn-primary' : ''}" data-tab="overview">📈 數據總覽與引流工具</button>
          <button class="btn adm-tab ${state.tab === 'leads' ? 'btn-primary' : ''}" data-tab="leads">📋 用戶留資 DATA (${state.leads.length})</button>
          <button class="btn adm-tab ${state.tab === 'players' ? 'btn-primary' : ''}" data-tab="players">👥 玩家與玩法沉澱 (${players.length})</button>
        </nav>

        ${state.tab === 'overview' ? `
          <section class="card">
            <div class="adm-sec-head">
              <p class="sub">📅 最近 14 天趨勢</p>
              <div class="chips">
                ${[['uv', '訪客 UV'], ['plays', '遊玩次數'], ['shares', '分享/海報'], ['leads', '用戶留資']].map(([k, lbl]) => `
                  <button class="word ${state.metric === k ? 'on' : ''}" data-metric="${k}">${lbl}</button>`).join('')}
              </div>
            </div>
            ${renderTrendBars(daily, state.metric)}
          </section>

          <div class="adm-two-col">
            <section class="card">
              <p class="sub">🎮 各玩法熱度排行（近 ${state.days} 天）</p>
              ${modules.length ? `
                <div class="adm-table-wrap">
                  <table class="adm-table">
                    <thead><tr><th>玩法模塊</th><th>UV</th><th>瀏覽</th><th>遊玩</th><th>分享</th></tr></thead>
                    <tbody>
                      ${modules.map((m) => `<tr><td><b>${esc(MODULE_LABELS[m.module] || m.module)}</b></td><td>${m.uv}</td><td>${m.views}</td><td><b>${m.plays}</b></td><td>${m.shares}</td></tr>`).join('')}
                    </tbody>
                  </table>
                </div>` : '<div class="empty" style="margin-top:10px">暫時未有模塊數據，去主頁試玩一局就會即時出現！</div>'}
            </section>

            <section class="card">
              <p class="sub">📣 推廣渠道（UTM）轉化（近 ${state.days} 天）</p>
              ${utms.length ? `
                <div class="adm-table-wrap">
                  <table class="adm-table">
                    <thead><tr><th>渠道 utm_source</th><th>UV</th><th>遊玩</th><th>留資</th><th>轉化率</th></tr></thead>
                    <tbody>
                      ${utms.map((u) => `<tr><td><code>${esc(u.source)}</code></td><td>${u.uv}</td><td>${u.plays}</td><td><b>${u.leads}</b></td><td>${pct(u.leads, u.uv)}</td></tr>`).join('')}
                    </tbody>
                  </table>
                </div>` : '<div class="empty" style="margin-top:10px">暫時未有渠道數據</div>'}
            </section>
          </div>

          <section class="card adm-promo-card">
            <p class="sub">🚀 引流推廣連結生成器（自動追蹤各渠道效果）</p>
            <p class="muted" style="margin-top:4px">投去小紅書、微信群、IG Bio、Threads 時用唔同渠道名，後台會自動統計邊個渠道最吸人、最多留資！</p>
            <div class="adm-promo-grid">
              <div>
                <label class="lead-label">渠道名 (utm_source)</label>
                <input id="utm-src" value="${esc(state.utmSource)}" placeholder="如：xiaohongshu / wx_group / threads">
              </div>
              <div>
                <label class="lead-label">活動／貼文標籤 (utm_campaign)</label>
                <input id="utm-cmp" value="${esc(state.utmCampaign)}" placeholder="如：dec_launch / wingman_post">
              </div>
              <div>
                <label class="lead-label">落地頁面</label>
                <select id="utm-land" class="adm-select" style="width:100%;margin-top:12px;height:48px">
                  <option value="" ${state.utmLanding === '' ? 'selected' : ''}>🏠 主頁（全部玩法）</option>
                  <option value="battery" ${state.utmLanding === 'battery' ? 'selected' : ''}>🔋 今日幾多電</option>
                  <option value="wingman" ${state.utmLanding === 'wingman' ? 'selected' : ''}>🚨 幫 FD 脫單海報</option>
                  <option value="guess" ${state.utmLanding === 'guess' ? 'selected' : ''}>🤔 你估我揀</option>
                  <option value="johari" ${state.utmLanding === 'johari' ? 'selected' : ''}>🪞 人設盲區</option>
                  <option value="slang" ${state.utmLanding === 'slang' ? 'selected' : ''}>🇭🇰 港漂學香港話</option>
                </select>
              </div>
            </div>
            <div class="adm-promo-out">
              <input readonly id="utm-result" value="${esc(promoUrl)}">
              <button class="btn btn-primary" id="utm-copy">📋 複製推廣連結</button>
            </div>
          </section>

          <div class="adm-two-col">
            <section class="card">
              <p class="sub">📱 設備與語言分佈（近 ${state.days} 天）</p>
              <div class="chips" style="margin-top:10px">
                ${(dl.devices || []).map((d) => `<span class="chip">${esc(d.label.toUpperCase())}：${d.uv} UV</span>`).join('') || '<span class="muted">暫無</span>'}
                ${(dl.langs || []).map((l) => `<span class="chip">${l.label === 'cn' ? '🇨🇳 简体' : '🇭🇰 繁體'}：${l.uv} UV</span>`).join('')}
                <span class="chip">💬 微信內打開：${dl.wechat_uv || 0} UV</span>
              </div>
            </section>

            <section class="card">
              <p class="sub">🎭 熱門性格貼紙分佈</p>
              <div class="chips" style="margin-top:10px">
                ${chars.length ? chars.map((c) => `<span class="chip">${esc(c.label)} <b>×${c.cnt}</b></span>`).join('') : '<span class="muted">暫時未有角色抽取紀錄</span>'}
              </div>
            </section>
          </div>
        ` : ''}

        ${state.tab === 'leads' ? `
          <section class="card">
            <div class="adm-sec-head">
              <p class="sub">📋 已收集用戶留資 DATA（共 ${filteredLeads.length} 條）</p>
              <button class="btn btn-primary adm-btn-sm" id="adm-export-leads">⬇️ 導出 CSV（Excel 可直接開）</button>
            </div>
            <div class="adm-filter-bar">
              <input id="adm-lead-q" value="${esc(state.leadSearch)}" placeholder="搜索暱稱、微信號、手機、意向、備註或 UTM 渠道…">
              <div class="chips" style="margin-top:8px">
                <button class="word ${state.leadType === 'all' ? 'on' : ''}" data-ltype="all">全部 (${state.leads.length})</button>
                ${Object.entries(CONTACT_LABELS).map(([k, lbl]) => {
                  const cnt = state.leads.filter((x) => x.contact_type === k).length;
                  return cnt ? `<button class="word ${state.leadType === k ? 'on' : ''}" data-ltype="${k}">${lbl} (${cnt})</button>` : '';
                }).join('')}
              </div>
            </div>

            ${filteredLeads.length ? `
              <div class="adm-table-wrap" style="margin-top:12px">
                <table class="adm-table">
                  <thead>
                    <tr>
                      <th>時間</th>
                      <th>暱稱</th>
                      <th>聯繫方式</th>
                      <th>意向 / 來源</th>
                      <th>玩法畫像 / 備註</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${filteredLeads.map((l) => `
                      <tr>
                        <td class="nowrap">${esc(fmtTime(l.created_at))}<br><small class="muted">${l.lang === 'cn' ? '简体' : '繁體'}</small></td>
                        <td><b>${esc(l.player_name || '未填名')}</b></td>
                        <td>
                          <span class="chip">${esc(CONTACT_LABELS[l.contact_type] || l.contact_type)}</span>
                          <div style="margin-top:4px;font-weight:900;word-break:break-all">${esc(l.contact_value)}</div>
                        </td>
                        <td>
                          <div>${esc(l.interest || '-')}</div>
                          <small class="muted">${esc(MODULE_LABELS[l.source_module] || l.source_module || '-')} · ${esc(l.utm_source || 'direct')}</small>
                        </td>
                        <td>
                          <div>${esc(snapSummary(l.game_snapshot))}</div>
                          ${l.note ? `<small class="muted">備註：${esc(l.note)}</small>` : ''}
                        </td>
                        <td class="nowrap">
                          <button class="chip-btn" data-copy-contact="${esc(l.contact_value)}">複製</button>
                          <button class="chip-btn adm-del-btn" data-del-lead="${l.id}">刪除</button>
                        </td>
                      </tr>`).join('')}
                  </tbody>
                </table>
              </div>` : '<div class="empty" style="margin-top:12px">暫時未有符合條件的留資紀錄。</div>'}
          </section>
        ` : ''}

        ${state.tab === 'players' ? `
          <section class="card">
            <div class="adm-sec-head">
              <p class="sub">👥 最近活躍玩家（最新 50 位）</p>
              <button class="btn adm-btn-sm" id="adm-export-players">⬇️ 導出玩家 CSV</button>
            </div>
            ${players.length ? `
              <div class="adm-table-wrap" style="margin-top:10px">
                <table class="adm-table">
                  <thead><tr><th>玩家暱稱</th><th>玩過模塊</th><th>互動 / 遊玩</th><th>渠道 / 設備</th><th>最後活躍</th></tr></thead>
                  <tbody>
                    ${players.map((p) => `
                      <tr>
                        <td><b>${esc(p.player_name || '匿名訪客')}</b><br><small class="muted">${esc(String(p.visitor_id || '').slice(0, 10))}</small></td>
                        <td>${(p.modules || []).map((m) => `<span class="chip" style="margin:2px">${esc(MODULE_LABELS[m] || m)}</span>`).join('')}</td>
                        <td>${p.events_count} 事件 / <b>${p.plays_count} 遊玩</b></td>
                        <td><code>${esc(p.utm_source || 'direct')}</code><br><small class="muted">${esc((p.device || '').toUpperCase())} · ${p.lang === 'cn' ? '简体' : '繁體'}${p.in_wechat ? ' · 微信' : ''}</small></td>
                        <td class="nowrap">${esc(fmtTime(p.last_seen))}</td>
                      </tr>`).join('')}
                  </tbody>
                </table>
              </div>` : '<div class="empty" style="margin-top:10px">暫時未有玩家紀錄</div>'}
          </section>

          <section class="card">
            <p class="sub">🚨 「幫 FD 脫單」招親內容沉澱（最新 30 條）</p>
            ${wingmen.length ? `
              <div class="adm-table-wrap" style="margin-top:10px">
                <table class="adm-table">
                  <thead><tr><th>時間</th><th>出賣人 → 目標</th><th>單身原因</th><th>優點 / 免責聲明</th><th>招親暗號</th></tr></thead>
                  <tbody>
                    ${wingmen.map((w) => `
                      <tr>
                        <td class="nowrap">${esc(fmtTime(w.created_at))}</td>
                        <td><b>${esc(w.by_name || '-')}</b> → <b>【${esc(w.target_name || '-')}】</b></td>
                        <td>${esc(w.why || '-')}</td>
                        <td><small>✅ ${esc((w.pros || []).join('、'))}<br>⚠️ ${esc((w.warns || []).join('、'))}</small></td>
                        <td>${esc(w.cta || '-')}</td>
                      </tr>`).join('')}
                  </tbody>
                </table>
              </div>` : '<div class="empty" style="margin-top:10px">暫時未有「幫 FD 脫單」分享紀錄</div>'}
          </section>
        ` : ''}
      </main>`;

    $app.querySelector('#adm-days')?.addEventListener('change', (e) => {
      state.days = Number(e.target.value) || 30;
      load();
    });
    $app.querySelector('#adm-refresh')?.addEventListener('click', load);
    $app.querySelector('#adm-logout')?.addEventListener('click', async () => {
      await signOut(state.sess);
      state.sess = null;
      state.stats = null;
      state.leads = [];
      toast('已退出後台');
      draw();
    });

    $app.querySelectorAll('[data-tab]').forEach((b) => {
      b.addEventListener('click', () => { state.tab = b.dataset.tab; draw(); });
    });
    $app.querySelectorAll('[data-metric]').forEach((b) => {
      b.addEventListener('click', () => { state.metric = b.dataset.metric; draw(); });
    });

    const syncPromo = () => {
      state.utmSource = $app.querySelector('#utm-src')?.value || '';
      state.utmCampaign = $app.querySelector('#utm-cmp')?.value || '';
      state.utmLanding = $app.querySelector('#utm-land')?.value || '';
      const p = new URLSearchParams();
      if (state.utmSource.trim()) p.set('utm_source', state.utmSource.trim());
      if (state.utmCampaign.trim()) p.set('utm_campaign', state.utmCampaign.trim());
      const q = p.toString();
      const out = `${baseAppUrl()}${q ? `?${q}` : ''}${state.utmLanding ? `#/${state.utmLanding}` : ''}`;
      const resEl = $app.querySelector('#utm-result');
      if (resEl) resEl.value = out;
    };
    $app.querySelector('#utm-src')?.addEventListener('input', syncPromo);
    $app.querySelector('#utm-cmp')?.addEventListener('input', syncPromo);
    $app.querySelector('#utm-land')?.addEventListener('change', syncPromo);
    $app.querySelector('#utm-copy')?.addEventListener('click', async () => {
      const val = $app.querySelector('#utm-result')?.value || promoUrl;
      try { await navigator.clipboard.writeText(val); toast('✅ 已複製帶 UTM 追蹤的推廣連結！'); }
      catch { toast('請手動複製連結'); }
    });

    $app.querySelector('#adm-lead-q')?.addEventListener('input', (e) => {
      state.leadSearch = e.target.value;
      const pos = e.target.selectionStart;
      draw();
      const inp = $app.querySelector('#adm-lead-q');
      if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
    });
    $app.querySelectorAll('[data-ltype]').forEach((b) => {
      b.addEventListener('click', () => { state.leadType = b.dataset.ltype; draw(); });
    });

    $app.querySelectorAll('[data-copy-contact]').forEach((b) => {
      b.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(b.dataset.copyContact); toast('已複製聯繫方式 ✅'); }
        catch { toast('複製失敗'); }
      });
    });
    $app.querySelectorAll('[data-del-lead]').forEach((b) => {
      b.addEventListener('click', async () => {
        if (!confirm('確定刪除此條留資紀錄？刪除後不可恢復。')) return;
        try {
          await deleteLead(state.sess, b.dataset.delLead);
          state.leads = state.leads.filter((x) => String(x.id) !== String(b.dataset.delLead));
          toast('已刪除紀錄');
          draw();
        } catch (err) { toast(err.message); }
      });
    });

    $app.querySelector('#adm-export-leads')?.addEventListener('click', () => {
      downloadCsv(
        `chengni-leads-${new Date().toISOString().slice(0, 10)}.csv`,
        ['時間', '暱稱', '聯繫方式類型', '聯繫方式', '意向', '來源玩法', 'UTM渠道', '活動標籤', '語言', '玩法畫像', '備註', '訪客ID'],
        filteredLeads.map((l) => [
          l.created_at, l.player_name || '', l.contact_type, l.contact_value,
          l.interest || '', l.source_module || '', l.utm_source || 'direct',
          l.utm_campaign || '', l.lang || 'hk', snapSummary(l.game_snapshot),
          l.note || '', l.visitor_id,
        ]),
      );
      toast(`✅ 已導出 ${filteredLeads.length} 條留資 CSV`);
    });

    $app.querySelector('#adm-export-players')?.addEventListener('click', () => {
      downloadCsv(
        `chengni-players-${new Date().toISOString().slice(0, 10)}.csv`,
        ['訪客ID', '暱稱', '玩過模塊', '總事件', '總遊玩', 'UTM渠道', '設備', '語言', '微信內', '最後活躍'],
        players.map((p) => [
          p.visitor_id, p.player_name || '', (p.modules || []).join('|'),
          p.events_count, p.plays_count, p.utm_source || 'direct',
          p.device || '', p.lang || 'hk', p.in_wechat ? '是' : '否', p.last_seen,
        ]),
      );
      toast(`✅ 已導出 ${players.length} 位玩家 CSV`);
    });
  };

  load();
}
