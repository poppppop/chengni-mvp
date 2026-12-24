// 雙軌即時同步層（第 2 期後端）：
// 1. Supabase 雲端模式（設定好 URL + Anon Key 後自動啟用，跨手機免手動傳 link 回覆）
// 2. 本機同步模式（用 npm start 跑本機伺服器時自動啟用 /api/rooms，零設定即刻試玩）
// 3. 離線連結模式（純靜態部署且未接 Supabase 時，無縫退回 #/p/... 連結）

import { S, save } from './store.js';
import { CONFIG } from './config.js';

let localApiAvailable = null;

const getSbUrl = () => (S.cfg.sbUrl || CONFIG.SUPABASE_URL || '').trim();
const getSbKey = () => (S.cfg.sbKey || CONFIG.SUPABASE_ANON_KEY || '').trim();

export function syncMode() {
  if (getSbUrl() && getSbKey()) return 'supabase';
  if (localApiAvailable === true) return 'local';
  return 'link';
}

export function syncLabel() {
  const m = syncMode();
  if (m === 'supabase') return '☁️ Supabase 即時同步中';
  if (m === 'local') return '⚡ 本機即時同步中（免手動傳返 link）';
  return '🔗 純連結模式（未接後端）';
}

export function syncPillLabel() {
  const m = syncMode();
  if (m === 'supabase') return '<span class="pill-dot"></span>雲端同步';
  if (m === 'local') return '<span class="pill-dot"></span>本機同步';
  return '<span class="pill-dot off"></span>離線模式';
}

export async function probeLocalSync() {
  if (getSbUrl() && getSbKey()) return 'supabase';
  const localHost = /^(localhost|127\.0\.0\.1|\[::1\]|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname);
  if (!location.protocol.startsWith('http') || !localHost) { localApiAvailable = false; return 'link'; }
  try {
    const res = await fetch('/api/health', { cache: 'no-store' });
    localApiAvailable = res.ok;
  } catch {
    localApiAvailable = false;
  }
  return syncMode();
}

function sbHeaders() {
  const key = getSbKey();
  const h = { 'Content-Type': 'application/json', apikey: key };
  if (!key.startsWith('sb_publishable_')) h.Authorization = `Bearer ${key}`;
  return h;
}

function sbBase() {
  return getSbUrl().replace(/\/+$/, '');
}

// 建立房間（朋友開啟 #/room/<id> 或 #/p/... 都可以同步回覆返嚟）
export async function publishRoom(payload) {
  const roomId = payload.r;
  const mode = syncMode();
  if (!S.myRooms.includes(roomId)) {
    S.myRooms = [roomId, ...S.myRooms].slice(0, 40);
    save();
  }
  if (mode === 'supabase') {
    try {
      const res = await fetch(`${sbBase()}/rest/v1/rooms`, {
        method: 'POST',
        headers: { ...sbHeaders(), Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({ id: roomId, kind: payload.t, payload }),
      });
      return res.ok;
    } catch { return false; }
  }
  if (mode === 'local') {
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: roomId, kind: payload.t, payload }),
      });
      return res.ok;
    } catch { return false; }
  }
  return false;
}

// 朋友送出回覆（自動推返去主控端，唔使手動 send 返 link！）
export async function submitReply(roomId, replyPayload) {
  const mode = syncMode();
  if (mode === 'supabase') {
    try {
      const res = await fetch(`${sbBase()}/rest/v1/replies`, {
        method: 'POST',
        headers: { ...sbHeaders(), Prefer: 'return=minimal' },
        body: JSON.stringify({ id: replyPayload.r, room_id: roomId, payload: replyPayload }),
      });
      return res.ok;
    } catch { return false; }
  }
  if (mode === 'local') {
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(roomId)}/replies`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(replyPayload),
      });
      return res.ok;
    } catch { return false; }
  }
  return false;
}

// 主控端拉取全部自己房間嘅新回覆
export async function fetchMyReplies() {
  const rooms = S.myRooms;
  if (!rooms.length) return [];
  const mode = syncMode();
  if (mode === 'supabase') {
    try {
      const list = rooms.map((id) => `"${id.replace(/"/g, '')}"`).join(',');
      const res = await fetch(`${sbBase()}/rest/v1/replies?room_id=in.(${encodeURIComponent(list)})&order=created_at.desc&limit=50`, {
        headers: sbHeaders(),
      });
      if (!res.ok) return [];
      const rows = await res.json();
      return rows.map((row) => row.payload).filter(Boolean);
    } catch { return []; }
  }
  if (mode === 'local') {
    try {
      const res = await fetch(`/api/replies?rooms=${encodeURIComponent(rooms.join(','))}`, { cache: 'no-store' });
      if (!res.ok) return [];
      return await res.json();
    } catch { return []; }
  }
  return [];
}

export async function testSupabase(url, key) {
  const base = url.replace(/\/+$/, '');
  const headers = { apikey: key };
  if (!key.startsWith('sb_publishable_')) headers.Authorization = `Bearer ${key}`;
  const res = await fetch(`${base}/rest/v1/rooms?select=id&limit=1`, { headers });
  if (!res.ok) throw new Error(`HTTP ${res.status}（請檢查 URL、Key 同係咪已執行 supabase/schema.sql）`);
  return true;
}
