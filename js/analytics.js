// 匿名行為埋點 + 引流留資收集（直連 Supabase，零第三方依賴，靜默容錯不影響遊戲體驗）
import { S, save } from './store.js';
import { CONFIG } from './config.js';
import { getChar, charView } from './data/characters.js';

const VID_KEY = 'chengni:vid';
const SID_KEY = 'chengni:sid';
const UTM_KEY = 'chengni:utm';

const getSbUrl = () => (S.cfg.sbUrl || CONFIG.SUPABASE_URL || '').trim().replace(/\/+$/, '');
const getSbKey = () => (S.cfg.sbKey || CONFIG.SUPABASE_ANON_KEY || '').trim();

function randId(prefix) {
  const bytes = new Uint8Array(8);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = (Math.random() * 256) | 0;
  }
  return prefix + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function getVisitorId() {
  try {
    let v = localStorage.getItem(VID_KEY);
    if (!v || v.length < 6) {
      v = randId('v_');
      localStorage.setItem(VID_KEY, v);
    }
    return v;
  } catch {
    return randId('v_');
  }
}

export function getSessionId() {
  try {
    let s = sessionStorage.getItem(SID_KEY);
    if (!s || s.length < 6) {
      s = randId('s_');
      sessionStorage.setItem(SID_KEY, s);
    }
    return s;
  } catch {
    return randId('s_');
  }
}

function detectDevice() {
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  if (/Windows|Macintosh|Linux/i.test(ua)) return 'desktop';
  return 'other';
}

function isWeChat() {
  return /MicroMessenger/i.test(navigator.userAgent || '');
}

function parseParams() {
  const out = {};
  const read = (str) => {
    if (!str) return;
    const sp = new URLSearchParams(str);
    for (const [k, v] of sp.entries()) {
      if (v) out[k.toLowerCase()] = v.trim();
    }
  };
  read(location.search.replace(/^\?/, ''));
  const hashQ = location.hash.indexOf('?');
  if (hashQ >= 0) read(location.hash.slice(hashQ + 1));
  return out;
}

export function captureUtm() {
  let saved = {};
  try { saved = JSON.parse(sessionStorage.getItem(UTM_KEY) || '{}') || {}; } catch { saved = {}; }
  const q = parseParams();
  const next = {
    utm_source: (q.utm_source || q.ref || q.from || saved.utm_source || '').slice(0, 64),
    utm_medium: (q.utm_medium || saved.utm_medium || '').slice(0, 64),
    utm_campaign: (q.utm_campaign || saved.utm_campaign || '').slice(0, 64),
    referrer: saved.referrer || (document.referrer && !document.referrer.startsWith(location.origin) ? document.referrer.slice(0, 256) : ''),
  };
  try { sessionStorage.setItem(UTM_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  return next;
}

export function getUtm() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(UTM_KEY) || 'null');
    if (saved) return saved;
  } catch { /* ignore */ }
  return captureUtm();
}

function sbHeaders() {
  const key = getSbKey();
  const h = { 'Content-Type': 'application/json', apikey: key, Prefer: 'return=minimal' };
  if (!key.startsWith('sb_publishable_')) h.Authorization = `Bearer ${key}`;
  return h;
}

let lastPvKey = '';
let lastPvAt = 0;

export function track(eventType, { module = null, meta = {} } = {}) {
  const url = getSbUrl();
  const key = getSbKey();
  if (!url || !key) return;

  if (eventType === 'page_view') {
    const pvKey = `${module || ''}:${location.hash.split('?')[0]}`;
    const now = Date.now();
    if (pvKey === lastPvKey && now - lastPvAt < 2000) return;
    lastPvKey = pvKey;
    lastPvAt = now;
  }

  const utm = getUtm();
  const body = {
    visitor_id: getVisitorId(),
    session_id: getSessionId(),
    event_type: eventType,
    module: module ? String(module).slice(0, 32) : null,
    player_name: S.me?.name ? String(S.me.name).slice(0, 32) : null,
    lang: S.cfg?.zh === 'cn' ? 'cn' : 'hk',
    spicy: Boolean(S.cfg?.spicy),
    utm_source: utm.utm_source || null,
    utm_medium: utm.utm_medium || null,
    utm_campaign: utm.utm_campaign || null,
    referrer: utm.referrer || null,
    device: detectDevice(),
    in_wechat: isWeChat(),
    meta: meta && typeof meta === 'object' ? meta : {},
  };

  try {
    fetch(`${url}/rest/v1/analytics_events`, {
      method: 'POST',
      headers: sbHeaders(),
      body: JSON.stringify(body),
      keepalive: true,
    }).catch(() => {});
  } catch { /* silent */ }
}

export function buildGameSnapshot() {
  const snap = {
    collected_count: Array.isArray(S.collected) ? S.collected.length : 0,
    rooms_count: Array.isArray(S.myRooms) ? S.myRooms.length : 0,
    inbox_count: S.inbox ? Object.keys(S.inbox).length : 0,
  };
  if (S.today && S.today.type && S.today.energy) {
    const raw = getChar(S.today.type, S.today.energy);
    const ch = raw ? charView(raw, Boolean(S.cfg?.spicy)) : null;
    snap.today = {
      date: S.today.date,
      energy: S.today.energy,
      type: S.today.type,
      char: ch?.displayName || `${S.today.type}-${S.today.energy}`,
    };
  }
  const wmList = Object.values(S.wingman || {}).sort((a, b) => (b.created || 0) - (a.created || 0));
  if (wmList.length) {
    snap.latest_wingman = { target: wmList[0].target, why: wmList[0].why };
  }
  return snap;
}

export async function submitLead({ contactType, contactValue, interest = '', note = '', sourceModule = 'home' }) {
  const url = getSbUrl();
  const key = getSbKey();
  if (!url || !key) throw new Error('未連接雲端後端，請稍後再試');

  const val = String(contactValue || '').trim().slice(0, 120);
  if (val.length < 2) throw new Error('請填寫有效的聯繫方式');

  const utm = getUtm();
  const payload = {
    visitor_id: getVisitorId(),
    player_name: S.me?.name ? String(S.me.name).slice(0, 32) : null,
    contact_type: contactType || 'wechat',
    contact_value: val,
    interest: interest ? String(interest).slice(0, 64) : null,
    note: note ? String(note).trim().slice(0, 200) : null,
    source_module: sourceModule ? String(sourceModule).slice(0, 32) : 'home',
    utm_source: utm.utm_source || null,
    utm_campaign: utm.utm_campaign || null,
    lang: S.cfg?.zh === 'cn' ? 'cn' : 'hk',
    game_snapshot: buildGameSnapshot(),
  };

  const res = await fetch(`${url}/rest/v1/leads`, {
    method: 'POST',
    headers: sbHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`提交失敗（HTTP ${res.status}）${txt ? '' : ''}`);
  }

  S.leadSubmitted = true;
  S.leadInfo = { contactType: payload.contact_type, at: Date.now() };
  save();
  track('lead_submit', {
    module: sourceModule,
    meta: { contact_type: payload.contact_type, interest: payload.interest || '' },
  });
  return true;
}
