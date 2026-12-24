// 本機儲存：紀錄 + 個人設定（🌶️ 語氣模式、Supabase 雲端設定、本機 Qwen3.5 設定）
const KEY = 'chengni:v1';
const defaultZh = () => {
  try {
    const lang = (navigator.language || '').toLowerCase();
    return /^zh-(cn|sg|hans)/.test(lang) ? 'cn' : 'hk';
  } catch { return 'hk'; }
};

const DEFAULT = () => ({
  me: { name: '' },
  today: null, // { date, energy, type, id }
  collected: [],
  inbox: {},
  johari: {},
  wingman: {}, // id -> { id, target, charId, by, why, pros, warns, care, cta, endorsements:[{from,note}], created }
  scores: {},
  guessOffset: {},
  pickedQ: null,
  played: {},
  myRooms: [], // 已發佈嘅房間 id（用嚟自動拉取朋友即時回覆）
  leadSubmitted: false,
  leadInfo: null,
  cfg: {
    spicy: true, // 預設開啟 🌶️ 港式串嘴 Mode
    zh: defaultZh(), // 自動偵測簡繁體：zh-CN 預設简体，zh-HK/TW 預設繁體
    sbUrl: '',
    sbKey: '',
  },
});

let state;
try {
  const parsed = JSON.parse(localStorage.getItem(KEY) || '{}');
  state = Object.assign(DEFAULT(), parsed);
  state.cfg = Object.assign(DEFAULT().cfg, parsed.cfg || {});
  if (!Array.isArray(state.myRooms)) state.myRooms = [];
} catch {
  state = DEFAULT();
}

export const S = state;

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* 私隱模式 */ }
}

export function collect(id) {
  if (state.collected.includes(id)) return false;
  state.collected.push(id);
  save();
  return true;
}

export function addInbox(p, kind) {
  if (state.inbox[p.r]) return false;
  state.inbox[p.r] = { r: p.r, kind, p, at: Date.now(), read: false };
  save();
  return true;
}

export function markRead(r) {
  if (state.inbox[r] && !state.inbox[r].read) { state.inbox[r].read = true; save(); }
}

export function unreadCount() {
  return Object.values(state.inbox).filter((i) => !i.read).length;
}

export function bumpScore(friend, field, correct) {
  const s = (state.scores[friend] ||= { theyGotMe: { c: 0, t: 0 }, iGotThem: { c: 0, t: 0 } });
  s[field].t += 1;
  if (correct) s[field].c += 1;
  save();
}

export function markPlayed(key) {
  if (state.played[key]) return false;
  state.played[key] = 1;
  save();
  return true;
}

export function resetAll() {
  localStorage.removeItem(KEY);
  location.hash = '#/';
  location.reload();
}
