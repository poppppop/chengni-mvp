import { encode, decode } from './codec.js';
import { S, save, collect, addInbox, markRead, unreadCount, bumpScore, markPlayed, resetAll } from './store.js?v=18';
import { ENERGY, TYPES, RESPONSES, CHARACTERS, SPICY_REVEAL, CAT_LINES, getChar, charView } from './data/characters.js';
import { stickerHtml, uiIcon } from './data/stickers.js?v=18';
import { QUESTIONS, CATEGORIES } from './data/questions.js';
import { WORDS, JOHARI_TITLES, PICK_COUNT } from './data/words.js';
import { WHY_SINGLE, PROS, DISCLAIMERS, CARE_TIPS, CTA_PRESETS, ENDORSEMENTS, WINGMAN_PRO_COUNT, WINGMAN_WARN_COUNT } from './data/wingman.js';
import { SLANG } from './data/slang.js';
import { characterCardCanvas, johariCardCanvas, wingmanCardCanvas, saveCanvas } from './cards.js?v=18';
import { attachFoil, confetti, haptic } from './fx.js';
import { syncMode, syncLabel, syncPillLabel, probeLocalSync, publishRoom, submitReply, fetchMyReplies, testSupabase } from './sync.js?v=18';
import { captureUtm, track, submitLead } from './analytics.js?v=18';
import { convertHtml, tText } from './zh.js?v=18';

/* ───────── helpers ───────── */
const $app = document.getElementById('app');
const by = (arr, k = 'id') => Object.fromEntries(arr.map((x) => [x[k], x]));
const ENERGY_BY = by(ENERGY);
const TYPE_BY = by(TYPES);
const RESP_BY = by(RESPONSES);
const Q_BY = by(QUESTIONS);
const CAT_BY = by(CATEGORIES);
const LETTERS = 'ABCD';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
const pad = (n) => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const dateLabel = () => { const d = new Date(); return `${d.getMonth() + 1}月${d.getDate()}日 星期${'日一二三四五六'[d.getDay()]}`; };
const cleanName = (s) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 12);
const hash = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.codePointAt(0)) >>> 0; return h; };
const baseUrl = () => location.href.split('#')[0];
const linkFor = (p) => `${baseUrl()}#/p/${encode(p)}`;
const isLocal = () => location.protocol === 'file:' || /^(localhost|127\.|\[::1\]|0\.0\.0\.0)/.test(location.hostname);
const todayState = () => (S.today && S.today.date === today() ? S.today : null);
const validIdx = (i, max) => Number.isInteger(i) && i >= 0 && i < max;
const isSpicy = () => Boolean(S.cfg.spicy);
const isSimp = () => S.cfg.zh === 'cn';
const isWeChat = () => /MicroMessenger/i.test(navigator.userAgent || '');
const tr = (s) => tText(s, isSimp());
const energyDesc = (e) => (isSpicy() && e.spicyDesc ? e.spicyDesc : e.desc);
const typeMotto = (t) => (isSpicy() && t.spicyMotto ? t.spicyMotto : t.motto);
const respLabel = (r) => (isSpicy() && r.spicyLabel ? r.spicyLabel : r.label);
const revealLine = (ok, seed) => {
  if (!isSpicy()) return ok ? '🎯 估中！你真係懂佢' : '🙈 估錯咗～';
  const list = ok ? SPICY_REVEAL.hit : SPICY_REVEAL.miss;
  return list[hash(seed) % list.length];
};

function batteryBar(pct) {
  const cls = pct > 50 ? '' : pct > 20 ? 'mid' : 'low';
  return `<span class="batt"><span class="batt-fill ${cls}" style="width:calc(${pct}% - 4px)"></span></span>`;
}

function page(titleHtml, body, { back = true, keepCantonese = false } = {}) {
  const n = unreadCount();
  const raw = `
    <header class="top">
      ${back ? `<a href="#/" class="icon-btn" aria-label="返主頁">${uiIcon('back', 'hdr-svg')}</a>` : `<a href="#/me" class="icon-btn" aria-label="設定">${uiIcon('menu', 'hdr-svg')}</a>`}
      <h1>${titleHtml}</h1>
      <a href="#/inbox" class="icon-btn" aria-label="收件箱">${uiIcon('inbox', 'hdr-svg')}${n ? `<span class="badge">${n}</span>` : ''}</a>
    </header>
    <main>${body}</main>`;
  $app.innerHTML = keepCantonese ? raw : convertHtml(raw, isSimp());
  document.documentElement.lang = isSimp() ? 'zh-CN' : 'zh-HK';
  attachFoil($app);
}

function bind(acts) {
  $app.onclick = (e) => {
    const el = e.target.closest('[data-act]');
    if (!el || !$app.contains(el)) return;
    if (el.dataset.act === 'openLead') {
      e.preventDefault();
      haptic(10);
      openLeadModal(el.dataset.src || 'home');
      return;
    }
    const fn = acts[el.dataset.act];
    if (fn) { e.preventDefault(); haptic(10); fn(el, e); }
  };
}

function toast(msg) {
  document.querySelector('.toast')?.remove();
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = tr(msg);
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2600);
}

function modal(html, onMount) {
  closeModal();
  const m = document.createElement('div');
  m.id = 'modal';
  m.className = 'modal';
  m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${convertHtml(html, isSimp())}</div>`;
  document.body.appendChild(m);
  m.addEventListener('click', (e) => {
    if (e.target === m || e.target.closest('[data-close]')) closeModal();
  });
  onMount?.(m);
  return m;
}
const closeModal = () => document.getElementById('modal')?.remove();

const LEAD_TYPES = [
  { id: 'wechat', label: '💬 微信', ph: '輸入你的微信號' },
  { id: 'instagram', label: '📸 IG', ph: '例如：@your_ig' },
  { id: 'xiaohongshu', label: '📕 小紅書', ph: '輸入小紅書號或暱稱' },
  { id: 'phone', label: '📱 手機 / WA', ph: '輸入手機號碼或 WhatsApp' },
  { id: 'email', label: '✉️ 電郵', ph: 'name@example.com' },
];
const LEAD_INTERESTS = [
  '港漂搵搭子／交友',
  '幫 FD 脫單／入脫單池',
  '解鎖完整報告＋新題庫',
  '港式潮語／線下聚會',
  '商務／活動合作',
];

function leadBannerHTML(sourceModule = 'home', { title, sub, btn } = {}) {
  if (S.leadSubmitted) {
    return `
      <div class="lead-card done">
        <div class="lead-card-body">
          <b>🎉 已加入「撐你」內測福利名單</b>
          <small>有新玩法、線下局或隱藏報告會第一時間通知你</small>
        </div>
        <button class="chip-btn" data-act="openLead" data-src="${esc(sourceModule)}">更新資料</button>
      </div>`;
  }
  const t = title || '🎁 加入「撐你」港式同頻社群／領完整報告';
  const s = sub || '留低聯繫方式，搶先收新題庫、搵同城飯腳／脫單搭子！';
  const b = btn || '立即留名 →';
  return `
    <div class="lead-card">
      <div class="lead-card-body">
        <b>${esc(t)}</b>
        <small>${esc(s)}</small>
      </div>
      <button class="btn btn-primary lead-cta-btn" data-act="openLead" data-src="${esc(sourceModule)}">${esc(b)}</button>
    </div>`;
}

function openLeadModal(sourceModule = 'home') {
  track('lead_prompt_open', { module: sourceModule });
  let ctype = isSimp() ? 'wechat' : 'wechat';
  let interest = LEAD_INTERESTS[0];

  const renderModal = () => {
    const curType = LEAD_TYPES.find((x) => x.id === ctype) || LEAD_TYPES[0];
    modal(`
      <h3>🎁 加入「撐你」內測名單</h3>
      <p class="muted">留低聯繫方式，搶先解鎖隱藏題庫、同頻交友／幫 FD 脫單精選推薦，以及線下活動通知。</p>
      <div>
        <small class="lead-label">1. 你最常用邊種聯繫方式？</small>
        <div class="chips" style="margin-top:6px">
          ${LEAD_TYPES.map((t) => `<button type="button" class="word ${ctype === t.id ? 'on' : ''}" data-lt="${t.id}">${t.label}</button>`).join('')}
        </div>
        <input id="ld-val" maxlength="120" placeholder="${esc(curType.ph)}" autocomplete="off">
      </div>
      <div>
        <small class="lead-label">2. 你最想玩／收邊類福利？</small>
        <div class="chips" style="margin-top:6px">
          ${LEAD_INTERESTS.map((it) => `<button type="button" class="word ${interest === it ? 'on' : ''}" data-li="${esc(it)}">${esc(it)}</button>`).join('')}
        </div>
      </div>
      <input id="ld-name" maxlength="12" value="${esc(S.me.name)}" placeholder="點稱呼你？（例如：阿晴）">
      <input id="ld-note" maxlength="200" placeholder="備註／想搵咩類朋友或想睇咩新功能（可選）">
      <button class="btn btn-primary btn-block" id="ld-ok">✨ 提交領取資格</button>
      <p class="hint" style="margin:0">資料僅用於社群與活動通知，絕不公開展示。</p>
      <button class="btn btn-ghost btn-block" data-close>遲啲先</button>`, (m) => {
      const valEl = m.querySelector('#ld-val');
      const nameEl = m.querySelector('#ld-name');
      const noteEl = m.querySelector('#ld-note');
      const okBtn = m.querySelector('#ld-ok');
      setTimeout(() => valEl?.focus(), 60);

      m.querySelectorAll('[data-lt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          ctype = btn.dataset.lt;
          const prevVal = valEl.value;
          const prevNote = noteEl.value;
          const prevName = nameEl.value;
          renderModal();
          const nm = document.getElementById('modal');
          if (nm) {
            nm.querySelector('#ld-val').value = prevVal;
            nm.querySelector('#ld-note').value = prevNote;
            nm.querySelector('#ld-name').value = prevName;
          }
        });
      });
      m.querySelectorAll('[data-li]').forEach((btn) => {
        btn.addEventListener('click', () => {
          interest = btn.dataset.li;
          m.querySelectorAll('[data-li]').forEach((x) => x.classList.toggle('on', x === btn));
        });
      });

      const doSubmit = async () => {
        const contactValue = valEl.value.trim();
        if (contactValue.length < 2) { toast('請填寫你的聯繫方式先'); valEl.focus(); return; }
        const nm = cleanName(nameEl.value);
        if (nm && nm !== S.me.name) { S.me.name = nm; save(); }
        okBtn.disabled = true;
        okBtn.textContent = tr('提交緊…');
        try {
          await submitLead({
            contactType: ctype,
            contactValue,
            interest,
            note: noteEl.value.trim(),
            sourceModule,
          });
          closeModal();
          confetti(32);
          toast('🎉 已登記成功！有新福利會第一時間通知你');
          route(false);
        } catch (err) {
          okBtn.disabled = false;
          okBtn.textContent = tr('✨ 提交領取資格');
          toast(err.message || '提交失敗，請稍後再試');
        }
      };
      okBtn.addEventListener('click', doSubmit);
      valEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') doSubmit(); });
    });
  };
  renderModal();
}

function maybePromptLead(sourceModule) {
  if (S.leadSubmitted) return;
  try {
    if (sessionStorage.getItem('chengni:lead_nudged')) return;
    sessionStorage.setItem('chengni:lead_nudged', '1');
  } catch { /* ignore */ }
  setTimeout(() => {
    if (!document.getElementById('modal') && !S.leadSubmitted && !location.hash.startsWith('#/admin')) {
      openLeadModal(sourceModule);
    }
  }, 950);
}

function askName(cb, first = false) {
  modal(`
    <h3>${first ? '👋 嗨！叫你做咩名？' : '先話俾朋友知你係邊個'}</h3>
    <p class="muted">朋友收到 link 會見到呢個名。</p>
    <input id="nm" maxlength="12" placeholder="例如：阿晴" value="${esc(S.me.name)}" autocomplete="nickname">
    <button class="btn btn-primary btn-block" id="nm-ok">確定</button>`, (m) => {
    const input = m.querySelector('#nm');
    setTimeout(() => input.focus(), 50);
    const ok = () => {
      const v = cleanName(input.value);
      if (!v) { toast('寫個名先'); return; }
      S.me.name = v;
      save();
      track('name_set', { module: 'home', meta: { first } });
      closeModal();
      cb?.();
    };
    m.querySelector('#nm-ok').addEventListener('click', ok);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') ok(); });
  });
}
const ensureName = (cb) => (S.me.name ? cb() : askName(cb));

function shareSheet({ title = 'send 俾朋友', text, url, liveSynced = false, onPoster = null, module = null }) {
  track('share_open', { module });
  const full = `${tr(text)}\n${url}`;
  const mode = syncMode();
  const cn = isSimp();
  const wx = isWeChat();
  const primaryBtns = cn
    ? `
      <button class="btn btn-wx" data-s="copyWx">💬 复制发给微信好友 / 群聊</button>
      ${onPoster ? '<button class="btn btn-primary" data-s="poster">⭕ 生成朋友圈带码海报（长按扫码玩）</button>' : ''}
      ${navigator.share ? '<button class="btn" data-s="native">📤 系统分享（微信 / 小红书…）</button>' : ''}
      <a class="btn btn-ghost" data-s="wa" href="https://wa.me/?text=${encodeURIComponent(full)}" target="_blank" rel="noopener">WhatsApp</a>`
    : `
      <a class="btn btn-wa" data-s="wa" href="https://wa.me/?text=${encodeURIComponent(full)}" target="_blank" rel="noopener">💬 WhatsApp</a>
      ${onPoster ? '<button class="btn btn-primary" data-s="poster">⭕ 儲存帶 QR Code 海報（放 IG / 朋友圈）</button>' : ''}
      <button class="btn" data-s="copy">🔗 複製連結（貼去微信 / TG）</button>
      ${navigator.share ? '<button class="btn" data-s="native">📤 其他分享方式（IG／微信…）</button>' : ''}`;

  modal(`
    <h3>${esc(title)}</h3>
    ${wx ? '<p class="warn" style="margin-top:0">👉 你正在微信內瀏覽：亦可以直接點右上角「<b>•••</b>」轉發給好友或分享到朋友圈！</p>' : ''}
    <p class="muted">${liveSynced && mode !== 'link'
      ? '⚡ 已開啟即時同步：朋友撳 link 揀完，你呢邊會自動彈出結果，佢唔使再手動 send 返 link！'
      : (cn ? '好友点开链接或长按海报二维码 3 秒就能玩，无需下载 App。' : '朋友撳 link 或掃海報 QR Code 就玩得，唔使下載 App。')}</p>
    <div class="share-btns">
      ${primaryBtns}
      ${isLocal() ? `<a class="btn" href="${esc(url)}" target="_blank" rel="noopener">🧪 扮朋友即刻試玩（開新分頁）</a>` : ''}
    </div>
    <details class="link-preview"><summary>睇條 link</summary><textarea readonly rows="3">${esc(url)}</textarea></details>
    ${isLocal() ? '<p class="warn">⚠️ 你而家用緊本機網址。按「扮朋友即刻試玩」開新分頁揀完答案，返嚟呢個分頁會自動彈出結果！</p>' : ''}
    <button class="btn btn-ghost btn-block" data-close>完成</button>`, (m) => {
    const doCopy = async (okMsg, channel) => {
      try {
        await navigator.clipboard.writeText(full);
      } catch {
        const d = m.querySelector('details');
        d.open = true;
        const ta = d.querySelector('textarea');
        ta.select();
        document.execCommand('copy');
      }
      track('share_action', { module, meta: { channel } });
      toast(okMsg);
    };
    m.querySelector('[data-s="wa"]')?.addEventListener('click', () => track('share_action', { module, meta: { channel: 'whatsapp' } }));
    m.querySelector('[data-s="native"]')?.addEventListener('click', async () => {
      track('share_action', { module, meta: { channel: 'native' } });
      try { await navigator.share({ title: tr('撐你'), text: tr(text), url }); } catch { /* 用戶取消 */ }
    });
    m.querySelector('[data-s="copy"]')?.addEventListener('click', () => doCopy('已複製 ✅ 貼去對話就得', 'copy'));
    m.querySelector('[data-s="copyWx"]')?.addEventListener('click', () => doCopy('已复制 ✅ 打开微信粘贴发给好友即可', 'wechat_copy'));
    m.querySelector('[data-s="poster"]')?.addEventListener('click', async () => {
      closeModal();
      await onPoster?.(url);
      track('poster_save', { module });
      toast(cn ? '海报已保存 ✅ 直接发微信朋友圈，好友长按扫码来猜！' : '海報已儲存 ✅ 直接放 IG Story / 朋友圈，朋友長按掃碼即玩！');
      maybePromptLead(module || 'home');
    });
  });
}

function charBlock(rawCh, { details = true } = {}) {
  const ch = charView(rawCh, isSpicy());
  const ty = TYPE_BY[ch.type];
  const en = ENERGY_BY[ch.energy];
  const moodCls = `${ch.type === 'space' ? 'is-space' : ''} ${ch.energy === 'empty' ? 'is-empty' : ''}`.trim();
  return `
    <div class="char-card ${moodCls}" style="--c:${ty.color}">
      <div class="char-inner">
        ${stickerHtml(ch.id, esc(ch.displayName), 'char-sticker')}
        <div class="char-tags"><span class="chip">${ty.emoji} ${ty.label}</span><span class="chip">${batteryBar(en.pct)} ${en.label}</span></div>
        <h3 class="char-name">${esc(ch.displayName)}</h3>
        <p class="char-line">「${esc(ch.displayLine)}」</p>
        ${details ? `<dl class="char-dl"><dt>✅ 今日可以</dt><dd>${esc(ch.need)}</dd><dt>🙅 今日唔好</dt><dd>${esc(ch.avoid)}</dd></dl>` : ''}
        <span class="sticker">${esc(ch.sticker)}</span>
      </div>
    </div>`;
}

const typeOptions = (sel, act) => TYPES.map((t) => `
  <button class="opt opt-row ${sel === t.id ? 'on' : ''}" style="--c:${t.color}" data-act="${act}" data-id="${t.id}">
    <span class="opt-emoji">${t.emoji}</span><span><b>${t.label}</b><small>${typeMotto(t)}</small></span>
  </button>`).join('');

function composerHTML(presets, placeholder = '寫一句…') {
  return `
    <div class="chips">${presets.map((s) => `<button class="chip-btn" data-act="quick" data-m="${esc(s)}">${esc(s)}</button>`).join('')}</div>
    <textarea id="msg" maxlength="80" rows="2" placeholder="${esc(placeholder)}"></textarea>
    <button class="btn btn-primary btn-block" data-act="reply">💌 send 俾佢</button>`;
}
function composerActs(to) {
  return {
    quick: (el) => { document.getElementById('msg').value = el.dataset.m; },
    reply: () => {
      const m = document.getElementById('msg').value.trim().slice(0, 80);
      if (!m) { toast('寫低一句先'); return; }
      ensureName(() => {
        const np = { v: 1, t: 'n', r: uid(), from: S.me.name, to, m };
        shareSheet({ title: `send 俾 ${to}`, text: `💌 ${S.me.name} 有句說話想同你講：`, url: linkFor(np) });
      });
    },
  };
}

/* ───────── 同步入站處理（收到朋友自動推返嚟嘅回覆） ───────── */
function ingestReply(p) {
  if (!p || !p.r || !p.t) return false;
  if (p.t === 'br' && RESP_BY[p.resp] && TYPE_BY[p.k] && TYPE_BY[p.g]) {
    if (addInbox(p, 'br')) { bumpScore(p.from, 'theyGotMe', p.g === p.k); return true; }
  }
  if (p.t === 'gr' && Q_BY[p.q] && validIdx(p.a, 4) && validIdx(p.g, 4) && validIdx(p.b, 4)) {
    if (addInbox(p, 'gr')) { bumpScore(p.from, 'theyGotMe', p.g === p.a); return true; }
  }
  if (p.t === 'jr' && p.ref && S.johari[p.ref] && Array.isArray(p.w)) {
    const w = [...new Set(p.w)].filter((i) => validIdx(i, WORDS.length)).slice(0, PICK_COUNT);
    if (w.length && addInbox(p, 'jr')) {
      S.johari[p.ref].friends[p.from] = w;
      save();
      return true;
    }
  }
  if (p.t === 'wr' && p.ref && S.wingman[p.ref] && p.m) {
    if (addInbox(p, 'wr')) {
      S.wingman[p.ref].endorsements ||= [];
      S.wingman[p.ref].endorsements.push({ from: p.from, note: p.m });
      save();
      return true;
    }
  }
  return false;
}

let syncTimer = null;
async function pollReplies() {
  if (document.hidden || syncMode() === 'link' || !S.myRooms.length) return;
  const list = await fetchMyReplies();
  let added = 0;
  let lastFrom = '';
  for (const p of list) {
    if (ingestReply(p)) { added++; lastFrom = p.from; }
  }
  if (added > 0) {
    confetti(34);
    toast(`⚡ 收到 ${lastFrom} 嘅即時回覆！`);
    const seg = location.hash.replace(/^#\/?/, '').split('/')[0];
    if (['', 'inbox', 'johari', 'wingman'].includes(seg)) route(false);
    else {
      // 只更新頂部角標，唔打斷填表中畫面
      const n = unreadCount();
      const icon = document.querySelector('.top a[href="#/inbox"]');
      if (icon) icon.innerHTML = `${uiIcon('inbox', 'hdr-svg')}${n ? `<span class="badge">${n}</span>` : ''}`;
    }
  }
}

function startSyncLoop() {
  if (syncTimer) clearInterval(syncTimer);
  syncTimer = setInterval(pollReplies, 2500);
}

/* ───────── HOME ───────── */
function home() {
  const t = todayState();
  const raw = t ? getChar(t.type, t.energy) : null;
  const ch = raw ? charView(raw, isSpicy()) : null;
  const unread = unreadCount();
  page('<span class="brand-wordmark">撐你<span class="brand-dot">。</span></span>', `
    <section class="hero">
      <div class="status-bar">
        <button class="mode-pill ${isSpicy() ? 'spicy' : ''}" data-act="toggleSpicy">${isSpicy() ? '🌶️ 港式串嘴' : '🍵 正常暖心'}</button>
        <button class="mode-pill" data-act="toggleZh"><span class="pill-tag">${isSimp() ? '简' : '繁'}</span>${isSimp() ? '简体中文' : '繁體粵語'}</button>
        <a class="mode-pill ${syncMode() !== 'link' ? 'sync-on' : ''}" href="#/me">${syncPillLabel()}</a>
      </div>
      <div class="hero-row">
        <div class="hero-copy">
          <p class="kicker">${S.me.name ? `嗨 ${esc(S.me.name)}，` : ''}今日係 ${dateLabel()}</p>
          <h2>有冇人<em>真係懂你</em>？<br>${isSpicy() ? '定係全部點頭之交？' : '試吓就知。'}</h2>
        </div>
        <div class="hero-mascot" aria-hidden="true">${stickerHtml(ch ? ch.id : 'eat-low', '')}</div>
      </div>
    </section>
    ${unread ? `<a class="banner" href="#/inbox">📬 你有 ${unread} 個新回覆，快啲睇！</a>` : ''}
    ${ch ? `
      <a class="today" href="#/battery" style="--c:${TYPE_BY[ch.type].color}">
        ${stickerHtml(ch.id, esc(ch.displayName), 'today-sticker')}
        <span class="today-body"><small class="today-kicker">今日嘅你係</small><b>${esc(ch.displayName)}</b><small>${TYPE_BY[ch.type].label}・${ENERGY_BY[ch.energy].label}｜撳入去叫朋友估</small></span>
        <span class="today-arrow" aria-hidden="true">→</span>
      </a>` : `
      <a class="today today-cta" href="#/battery">
        ${stickerHtml('eat-half', '今日幾多電', 'today-sticker')}
        <span class="today-body"><small class="today-kicker">每日 3 秒</small><b>今日幾多電？</b><small>抽隻今日潮玩貼紙，叫朋友估</small></span>
        <span class="today-arrow" aria-hidden="true">→</span>
      </a>`}
    <div class="grid2">
      <a class="tile t1" href="#/battery">${uiIcon('battery', 'tile-badge')}<b>今日幾多電</b><small>16 隻原創貼紙角色，閃卡＋即時同步</small></a>
      <a class="tile t2" href="#/guess">${uiIcon('guess', 'tile-badge')}<b>你估我揀</b><small>${QUESTIONS.length} 題含死黨互串、曖昧、港漂潮語</small></a>
      <a class="tile t3" href="#/johari">${uiIcon('johari', 'tile-badge')}<b>人設盲區</b><small>5 個朋友眼中嘅你，有咩反差萌？</small></a>
      <a class="tile t4" href="#/dex">${uiIcon('dex', 'tile-badge')}<b>角色圖鑑</b><small>已收集 ${S.collected.length}/16 張原創貼紙</small></a>
    </div>
    <a class="tile-wide" href="#/wingman">
      ${uiIcon('wingman', 'tile-badge tile-badge-lg')}
      <span><b>幫 FD 脫單・出賣朋友說明書 <span class="hot-pill">NEW</span></b><small>揀 3 個優點＋2 個免責聲明，直出 Threads／IG Story／小紅書招親海報！</small></span>
    </a>
    <a class="tile-wide tile-slang" href="#/slang">
      ${uiIcon('slang', 'tile-badge tile-badge-lg')}
      <span><b>港漂學香港話・24 個連登潮語 <span class="hot-pill" style="background:#1B1B1F;color:#FFD23F">🔊 真人粵語</span></b><small>氹／Kam／Firm／射波／蛇王／摺埋… 邊玩邊學真・香港廣東話！</small></span>
    </a>
    ${leadBannerHTML('home')}
    <p class="foot">冇排名 · 冇斷 streak 懲罰 · 免費雲端即時同步 · v1.1<br><a href="#/me">⚙️ 設定（語氣／繁簡／後台）</a></p>`, { back: false });
  bind({
    toggleSpicy: () => {
      S.cfg.spicy = !S.cfg.spicy;
      save();
      toast(S.cfg.spicy ? '🌶️ 已切換：港式串嘴 Mode' : '🍵 已切換：正常暖心 Mode');
      home();
    },
    toggleZh: () => {
      S.cfg.zh = isSimp() ? 'hk' : 'cn';
      save();
      toast(isSimp() ? '已切换：简体中文' : '已切換：繁體（香港廣東話）');
      home();
    },
  });
  if (!S.me.name) askName(home, true);
}

/* ───────── 今日幾多電 ───────── */
const BATTERY_CLUES = [
  '今日見完工好散，唔好問結果',
  '開咗六個會，講足九個鐘嘢',
  '被老細 Chur 爆，救命',
  '做到件小事，其實好想炫耀',
  '冇特別事，純粹想搵人 9up',
];

function battery() {
  const t = todayState();
  const sel = { energy: t?.energy || null, type: t?.type || null, clue: t?.clue || '' };
  let editing = !t;

  const draw = () => {
    if (!editing && sel.energy && sel.type) {
      const ch = charView(getChar(sel.type, sel.energy), isSpicy());
      page('今日幾多電', `
        <p class="lead">今日嘅你係（郁吓張卡有閃卡反光 ✨）：</p>
        ${charBlock(ch)}
        ${sel.clue ? `<div class="card"><small class="muted">💡 你留俾朋友嘅線索</small><p style="font-weight:800;margin-top:4px">「${esc(sel.clue)}」</p></div>` : ''}
        <div class="stack">
          <button class="btn btn-primary btn-block" data-act="share">🔮 叫朋友估我今日係咩派</button>
          <button class="btn btn-block" data-act="img">🖼️ 儲存原創角色卡（放 IG Story）</button>
          <button class="btn btn-ghost btn-block" data-act="edit">重新揀／改線索</button>
        </div>
        ${leadBannerHTML('battery', { title: `🎁 想要「${ch.displayName}」深度解析＋搵同頻搭子？`, sub: '留低聯繫方式，加入撐你同頻社群＋領新題庫！' })}
        <p class="hint">朋友會見到你嘅電量${sel.clue ? '同呢句線索' : ''}，要估你係咩派，再揀點陪你。<br>偏好只限今日，聽日重新揀。</p>`);
      bind({
        share: () => ensureName(async () => {
          const p = { v: 1, t: 'b', r: S.today.id, n: S.me.name, e: sel.energy, k: sel.type, h: sel.clue || '', d: today() };
          const liveSynced = await publishRoom(p);
          track('room_create', { module: 'battery', meta: { roomId: p.r, energy: sel.energy, type: sel.type, charId: ch.id } });
          const en = ENERGY_BY[sel.energy];
          const u = linkFor(p);
          shareSheet({
            title: '叫朋友估你',
            text: `我今日${en.label}${en.emoji}${sel.clue ? `（${sel.clue}）` : ''}，你估我今日想點被陪？撳入嚟估 👇`,
            url: u,
            liveSynced,
            module: 'battery',
            onPoster: async (shareUrl) => {
              const cvs = await characterCardCanvas(ch, TYPE_BY[ch.type], ENERGY_BY[ch.energy], S.me.name, isSimp(), shareUrl);
              await saveCanvas(cvs, `chengni-${ch.id}.png`);
            },
          });
        }),
        img: () => ensureName(async () => {
          const p = { v: 1, t: 'b', r: S.today.id, n: S.me.name, e: sel.energy, k: sel.type, h: sel.clue || '', d: today() };
          const cvs = await characterCardCanvas(ch, TYPE_BY[ch.type], ENERGY_BY[ch.energy], S.me.name, isSimp(), linkFor(p));
          await saveCanvas(cvs, `chengni-${ch.id}.png`);
          track('poster_save', { module: 'battery', meta: { charId: ch.id } });
          maybePromptLead('battery');
        }),
        edit: () => { editing = true; draw(); },
      });
      return;
    }
    const keepClue = document.getElementById('b-clue')?.value ?? sel.clue;
    sel.clue = keepClue;
    page('今日幾多電', `
      <section class="step">
        <h2 class="step-title"><span class="num">1</span>而家幾多電？</h2>
        <div class="opt-grid">${ENERGY.map((e) => `
          <button class="opt ${sel.energy === e.id ? 'on' : ''}" data-act="energy" data-id="${e.id}">
            <b>${e.label}</b>${batteryBar(e.pct)}<small>${energyDesc(e)}</small>
          </button>`).join('')}</div>
      </section>
      <section class="step">
        <h2 class="step-title"><span class="num">2</span>今日想點被陪？</h2>
        <div class="opt-list">${typeOptions(sel.type, 'type')}</div>
      </section>
      <section class="step">
        <h2 class="step-title"><span class="num">3</span>留一句今日線索（可選，俾朋友有得推）</h2>
        <div class="chips">${BATTERY_CLUES.map((c) => `<button class="chip-btn" data-act="clue" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div>
        <input id="b-clue" maxlength="32" value="${esc(sel.clue)}" placeholder="例如：今日見完工，唔好問結果…">
      </section>
      <button class="btn btn-primary btn-block" data-act="done" ${sel.energy && sel.type ? '' : 'disabled'}>抽今日嘅原創角色卡 →</button>`);
    bind({
      energy: (el) => { sel.clue = document.getElementById('b-clue')?.value.trim().slice(0, 32) || ''; sel.energy = el.dataset.id; draw(); },
      type: (el) => { sel.clue = document.getElementById('b-clue')?.value.trim().slice(0, 32) || ''; sel.type = el.dataset.id; draw(); },
      clue: (el) => { sel.clue = el.dataset.v; document.getElementById('b-clue').value = tr(sel.clue); },
      done: () => {
        if (!sel.energy || !sel.type) return;
        sel.clue = document.getElementById('b-clue')?.value.trim().slice(0, 32) || '';
        const same = t && t.energy === sel.energy && t.type === sel.type;
        S.today = { date: today(), energy: sel.energy, type: sel.type, clue: sel.clue, id: same ? t.id : uid() };
        save();
        const ch = charView(getChar(sel.type, sel.energy), isSpicy());
        const isNew = collect(ch.id);
        track('game_complete', { module: 'battery', meta: { charId: ch.id, charName: ch.displayName, energy: sel.energy, type: sel.type } });
        editing = false;
        draw();
        window.scrollTo(0, 0);
        if (isNew) { confetti(); toast(`📖 新貼紙解鎖：${ch.displayName}`); }
      },
    });
  };
  draw();
}

/* friend opens: 估朋友今日係咩派 */
function viewB(p) {
  const en = ENERGY_BY[p.e];
  const ty = TYPE_BY[p.k];
  if (!en || !ty) return broken();
  track('friend_open', { module: 'battery', meta: { roomId: p.r, host: p.n } });
  const ch = charView(getChar(p.k, p.e), isSpicy());
  let guess = null;
  let resp = null;
  let syncedReply = null;

  const draw = () => {
    if (!guess) {
      page(`估吓 ${esc(p.n)}`, `
        <div class="friend-head">
          <div class="avatar">${esc([...p.n][0])}</div>
          <div><b>${esc(p.n)}</b> 今日電量<div class="energy-line">${batteryBar(en.pct)} ${en.label}・${energyDesc(en)}</div></div>
        </div>
        ${p.h ? `<div class="card"><small class="muted">💡 ${esc(p.n)} 留低嘅今日線索</small><p style="font-size:18px;font-weight:900;margin-top:4px">「${esc(p.h)}」</p></div>` : ''}
        ${p.d !== today() ? `<p class="hint">（呢個係 ${esc(p.d)} 嘅狀態）</p>` : ''}
        <h2 class="q">你估 ${esc(p.n)} 今日想點被陪？</h2>
        <div class="opt-list">${typeOptions(null, 'guess')}</div>
        <p class="hint">估完先睇到答案 🤫</p>`);
      bind({
        guess: (el) => {
          guess = el.dataset.id;
          if (markPlayed(`b:${p.r}`)) bumpScore(p.n, 'iGotThem', guess === p.k);
          if (guess === p.k) confetti();
          draw();
          window.scrollTo(0, 0);
        },
      });
      return;
    }
    const ok = guess === p.k;
    if (syncedReply) {
      page('⚡ 已送達', `
        <div class="reveal ok">⚡ 已自動傳返俾 ${esc(p.n)}！<small>佢部機（或分頁）會即刻彈出你嘅回覆，唔使手動傳返 link。</small></div>
        <button class="btn btn-block" data-act="alsoShare">💬 亦可以順手 WhatsApp 提佢</button>
        <a class="btn btn-primary btn-block" href="#/battery">我都要抽今日角色 →</a>
        ${leadBannerHTML('battery')}`);
      bind({
        alsoShare: () => shareSheet({ title: `再提吓 ${p.n}`, text: `${RESP_BY[resp].emoji} 我估咗你今日係咩派，撳入嚟睇我點覆你：`, url: linkFor(syncedReply), module: 'battery' }),
      });
      return;
    }
    const keep = document.getElementById('msg')?.value || '';
    page(`估吓 ${esc(p.n)}`, `
      <div class="reveal ${ok ? 'ok' : 'no'}">${revealLine(ok, p.r + guess)}
        <small>你估：${TYPE_BY[guess].label}　｜　${esc(p.n)} 今日係：${ty.label}</small></div>
      ${charBlock(ch)}
      ${p.k === 'space' ? '<p class="warn">⚠️ 避雷提示：佢今日係<b>留白派</b>，唔好突然打電話突襲！建議揀「靜音結界」或者「空投貓相」。</p>' : ''}
      <section class="step">
        <h2 class="step-title">你想點回應 ${esc(p.n)}？</h2>
        <div class="opt-grid opt-grid-3">${RESPONSES.map((r) => `
          <button class="opt opt-sm ${resp === r.id ? 'on' : ''}" data-act="resp" data-id="${r.id}"><span class="opt-emoji">${r.emoji}</span><b>${respLabel(r)}</b></button>`).join('')}</div>
        <textarea id="msg" maxlength="80" rows="2" placeholder="加一句（可以唔寫）例如：七點老地方？你揀餸，我霸位。">${esc(keep)}</textarea>
      </section>
      <button class="btn btn-primary btn-block" data-act="send" ${resp ? '' : 'disabled'}>${syncMode() !== 'link' ? `⚡ 即時傳返俾 ${esc(p.n)}` : `send 返俾 ${esc(p.n)}`}</button>
      <a class="btn btn-ghost btn-block" href="#/battery">我都要抽今日角色 →</a>`);
    bind({
      resp: (el) => { resp = el.dataset.id; draw(); },
      send: () => ensureName(async () => {
        const m = document.getElementById('msg').value.trim().slice(0, 80);
        const rp = { v: 1, t: 'br', r: uid(), ref: p.r, from: S.me.name, to: p.n, g: guess, k: p.k, e: p.e, resp, m, d: p.d };
        const pushed = await submitReply(p.r, rp);
        track('friend_reply', { module: 'battery', meta: { roomId: p.r, hit: ok, resp } });
        if (pushed) {
          syncedReply = rp;
          confetti(28);
          draw();
          maybePromptLead('battery');
        } else {
          shareSheet({ title: `send 返俾 ${p.n}`, text: `${RESP_BY[resp].emoji} 我估咗你今日想點被陪，撳入嚟睇我點回應你：`, url: linkFor(rp), module: 'battery' });
        }
      }),
    });
  };
  draw();
}

/* owner opens friend's battery reply */
function viewBR(p) {
  const r = RESP_BY[p.resp];
  if (!r || !TYPE_BY[p.k] || !TYPE_BY[p.g] || !ENERGY_BY[p.e]) return broken();
  if (addInbox(p, 'br')) bumpScore(p.from, 'theyGotMe', p.g === p.k);
  markRead(p.r);
  const ok = p.g === p.k;
  const catLine = CAT_LINES[hash(p.r) % CAT_LINES.length];
  page('📬 收到回覆', `
    ${notMine(p)}
    <div class="friend-head">
      <div class="avatar">${esc([...p.from][0])}</div>
      <div><b>${esc(p.from)}</b> 估咗你 ${p.d === today() ? '今日' : esc(p.d)} 想點被陪</div>
    </div>
    <div class="reveal ${ok ? 'ok' : 'no'}">${ok ? `🎯 佢估中你係${TYPE_BY[p.k].label}！` : revealLine(false, p.r)}
      <small>${ok ? '呢個朋友真係懂你' : `佢估你係${TYPE_BY[p.g].label}，其實你係${TYPE_BY[p.k].label}`}</small></div>
    <div class="resp-card">
      <span class="resp-emoji">${r.emoji}</span><b>${esc(p.from)}：${respLabel(r)}</b>
      ${p.resp === 'cat' ? `<div class="cat">🐱<p>${esc(catLine)}</p></div>` : ''}
      ${p.m ? `<p class="bubble">${esc(p.m)}</p>` : ''}
    </div>
    <h3 class="sub">回佢一句</h3>
    ${composerHTML(p.resp === 'space' ? ['多謝你明白 🥹', '聽日搵你', '❤️'] : ['好呀！😆', '多謝你 🥹', '今晚見', '改天先，多謝你記得我'], '例如：七點老地方，你霸位我揀餸')}
    <a class="btn btn-ghost btn-block" href="#/inbox">睇默契紀錄</a>`);
  bind(composerActs(p.from));
}

/* ───────── 你估我揀 ───────── */
function dailyQid(d, off) {
  return QUESTIONS[(hash(d) + off * 37) % QUESTIONS.length].id;
}

function guess(args = []) {
  if (args[0] === 'bank') return guessBank();
  const d = today();
  const off = S.guessOffset[d] || 0;
  const qid = S.pickedQ && S.pickedQ.date === d ? S.pickedQ.id : dailyQid(d, off);
  const q = Q_BY[qid] || QUESTIONS[0];
  const cat = CAT_BY[q.c];
  let ans = null;

  const draw = () => {
    page('你估我揀', `
      <div class="qcard">
        <div class="qmeta"><span class="chip">${cat.emoji} ${cat.label}</span><span class="muted">#${q.id} / ${QUESTIONS.length}</span></div>
        <h2 class="q">${esc(q.q)}</h2>
        <p class="muted">先揀你自己嘅答案，再叫朋友估。</p>
        <div class="opt-list">${q.o.map((o, i) => `
          <button class="opt opt-row ${ans === i ? 'on' : ''}" data-act="ans" data-i="${i}"><span class="opt-letter">${LETTERS[i]}</span><b>${esc(o)}</b></button>`).join('')}</div>
      </div>
      <button class="btn btn-primary btn-block" data-act="share" ${ans === null ? 'disabled' : ''}>🔮 叫朋友估我揀咩</button>
      <div class="row">
        <button class="btn" data-act="next">🔀 換一題</button>
        <a class="btn" href="#/guess/bank">📚 ${QUESTIONS.length} 題題庫</a>
      </div>
      <div class="row">
        <button class="chip-btn" style="flex:1" data-act="pickCat" data-c="roast">🌶️ 死黨互串</button>
        <button class="chip-btn" style="flex:1" data-act="pickCat" data-c="crush">💘 曖昧試探</button>
        <button class="chip-btn" style="flex:1" data-act="pickCat" data-c="hkslang">🇭🇰 學廣東話</button>
      </div>
      <p class="hint">唔識香港潮語？<a href="#/slang"><b>入去查 24 個港漂詞典（附發音）→</b></a></p>`);
    bind({
      ans: (el) => { ans = Number(el.dataset.i); draw(); },
      next: () => { S.pickedQ = null; S.guessOffset[d] = off + 1; save(); guess(); },
      pickCat: (el) => {
        const list = QUESTIONS.filter((x) => x.c === el.dataset.c && x.id !== q.id);
        const pick = list[(Math.random() * list.length) | 0] || QUESTIONS[0];
        S.pickedQ = { date: d, id: pick.id };
        save();
        guess();
      },
      share: () => ensureName(async () => {
        const p = { v: 1, t: 'g', r: uid(), n: S.me.name, q: q.id, a: ans };
        const liveSynced = await publishRoom(p);
        track('game_complete', { module: 'guess', meta: { qid: q.id, cat: q.c } });
        track('room_create', { module: 'guess', meta: { roomId: p.r, qid: q.id, cat: q.c } });
        shareSheet({ title: '叫朋友估', text: `🤔 「${q.q}」我揀咗一個答案，你估我揀咩？`, url: linkFor(p), liveSynced, module: 'guess' });
      }),
    });
  };
  draw();
}

function guessBank() {
  page(`📚 題庫（${QUESTIONS.length} 題）`, `
    <p class="muted">撳一條題目就用佢。推薦試吓最底嘅 🌶️ 港式死黨互串 同 💘 曖昧試探！</p>
    ${CATEGORIES.map((c) => {
      const qs = QUESTIONS.filter((q) => q.c === c.id);
      const open = ['roast', 'crush', 'hkslang'].includes(c.id) ? 'open' : '';
      return `<details class="cat-block" ${open}><summary><span>${c.emoji} ${c.label}</span><span class="muted">${qs.length} 題</span></summary>
        ${qs.map((q) => `<button class="qrow" data-act="pick" data-id="${q.id}"><span>#${q.id}</span>${esc(q.q)}</button>`).join('')}
      </details>`;
    }).join('')}`);
  bind({
    pick: (el) => {
      S.pickedQ = { date: today(), id: Number(el.dataset.id) };
      save();
      location.hash = '#/guess';
    },
  });
}

function answerList(q, { act, mark = {}, sel = null }) {
  return q.o.map((o, i) => {
    let cls = '';
    let tag = '';
    if (mark.correct === i) cls = 'correct';
    if (mark.wrong === i) cls = 'wrong';
    if (mark.correct !== undefined && cls === '') cls = 'dim';
    if (sel === i) cls += ' on';
    if (mark.tags?.[i]) tag = `<span class="tag">${esc(mark.tags[i])}</span>`;
    return `<button class="opt opt-row ${cls}" ${act ? `data-act="${act}" data-i="${i}"` : 'disabled'}><span class="opt-letter">${LETTERS[i]}</span><b>${esc(o)}</b>${tag}</button>`;
  }).join('');
}

/* friend opens: 估朋友揀咩 */
function viewG(p) {
  const q = Q_BY[p.q];
  if (!q || !validIdx(p.a, 4)) return broken();
  track('friend_open', { module: 'guess', meta: { roomId: p.r, qid: q.id, host: p.n } });
  let g = null;
  let b = null;
  let syncedReply = null;
  const draw = () => {
    if (g === null) {
      page(`估吓 ${esc(p.n)}`, `
        <div class="qcard">
          <div class="qmeta"><span class="chip">${CAT_BY[q.c].emoji} ${CAT_BY[q.c].label}</span><span class="muted">${esc(p.n)} 已經揀咗</span></div>
          <h2 class="q">${esc(q.q)}</h2>
          <p class="muted">你估 ${esc(p.n)} 揀咗邊個？</p>
          <div class="opt-list">${answerList(q, { act: 'guess' })}</div>
        </div>`);
      bind({
        guess: (el) => {
          g = Number(el.dataset.i);
          if (markPlayed(`g:${p.r}`)) bumpScore(p.n, 'iGotThem', g === p.a);
          if (g === p.a) confetti();
          draw();
        },
      });
      return;
    }
    const ok = g === p.a;
    if (syncedReply) {
      page('⚡ 已送達', `
        <div class="reveal ok">⚡ 已自動傳返俾 ${esc(p.n)}！<small>佢嗰邊會即刻收到，輪到佢估你揀咩！</small></div>
        <button class="btn btn-block" data-act="alsoShare">💬 亦可以順手 WhatsApp 提佢</button>
        <a class="btn btn-primary btn-block" href="#/guess">我都想出一題 →</a>
        ${leadBannerHTML('guess')}`);
      bind({
        alsoShare: () => shareSheet({ title: `提吓 ${p.n}`, text: `${ok ? '🎯 我估中你！' : '🙈 我估錯咗…'} 到你估我揀咩：`, url: linkFor(syncedReply), module: 'guess' }),
      });
      return;
    }
    const tags = {};
    tags[p.a] = `${p.n} 揀`;
    if (!ok) tags[g] = '你估';
    page(`估吓 ${esc(p.n)}`, `
      <div class="reveal ${ok ? 'ok' : 'no'}">${revealLine(ok, p.r + g)}<small>${esc(p.n)} 揀咗「${esc(q.o[p.a])}」</small></div>
      <div class="qcard">
        <h2 class="q">${esc(q.q)}</h2>
        <div class="opt-list">${answerList(q, { mark: { correct: p.a, wrong: ok ? undefined : g, tags } })}</div>
      </div>
      <section class="qcard">
        <h2 class="sub">到你答：你自己會揀咩？</h2>
        <p class="muted">${syncMode() !== 'link' ? `揀完會即時推返俾 ${esc(p.n)} 估你！` : `send 返俾 ${esc(p.n)}，等佢估你。`}</p>
        <div class="opt-list">${answerList(q, { act: 'mine', sel: b })}</div>
      </section>
      <button class="btn btn-primary btn-block" data-act="send" ${b === null ? 'disabled' : ''}>${syncMode() !== 'link' ? `⚡ 即時傳返俾 ${esc(p.n)}，到佢估我` : `send 返俾 ${esc(p.n)}，到佢估我`}</button>
      <a class="btn btn-ghost btn-block" href="#/guess">我都想出題 →</a>`);
    bind({
      mine: (el) => { b = Number(el.dataset.i); draw(); },
      send: () => ensureName(async () => {
        const rp = { v: 1, t: 'gr', r: uid(), ref: p.r, from: S.me.name, to: p.n, q: q.id, a: p.a, g, b };
        const pushed = await submitReply(p.r, rp);
        track('friend_reply', { module: 'guess', meta: { roomId: p.r, qid: q.id, hit: ok } });
        if (pushed) {
          syncedReply = rp;
          confetti(28);
          draw();
          maybePromptLead('guess');
        } else {
          shareSheet({ title: `send 返俾 ${p.n}`, text: `${ok ? '🎯 我估中你！' : '🙈 我估錯咗…'} 而家到你估我揀咩：`, url: linkFor(rp), module: 'guess' });
        }
      }),
    });
  };
  draw();
}

/* owner opens friend's guess reply → owner guesses friend */
function viewGR(p) {
  const q = Q_BY[p.q];
  if (!q || !validIdx(p.a, 4) || !validIdx(p.g, 4) || !validIdx(p.b, 4)) return broken();
  if (addInbox(p, 'gr')) bumpScore(p.from, 'theyGotMe', p.g === p.a);
  markRead(p.r);
  const item = S.inbox[p.r];
  const ok1 = p.g === p.a;

  const draw = () => {
    const mine = item.myGuess;
    const done = mine !== undefined;
    const ok2 = mine === p.b;
    const tags = {};
    if (done) { tags[p.b] = `${p.from} 揀`; if (!ok2) tags[mine] = '你估'; }
    page('📬 你估我揀', `
      ${notMine(p)}
      <div class="friend-head"><div class="avatar">${esc([...p.from][0])}</div><div><b>${esc(p.from)}</b> 估咗你嘅題目</div></div>
      <div class="reveal ${ok1 ? 'ok' : 'no'}">${ok1 ? '🎯 佢估中你！' : revealLine(false, p.r)}
        <small>你揀「${esc(q.o[p.a])}」${ok1 ? '' : `，佢估「${esc(q.o[p.g])}」`}</small></div>
      ${p.m ? `<div class="ai-box"><small>💬 ${esc(p.from)} 嘅理由</small>「${esc(p.m)}」</div>` : ''}
      <div class="qcard">
        <h2 class="q">${esc(q.q)}</h2>
        <p class="muted">${done ? '結果：' : `到你估：${esc(p.from)} 自己揀咗咩？`}</p>
        <div class="opt-list">${done ? answerList(q, { mark: { correct: p.b, wrong: ok2 ? undefined : mine, tags } }) : answerList(q, { act: 'guess' })}</div>
      </div>
      ${done ? `
        <div class="reveal ${ok1 && ok2 ? 'ok' : 'no'}">今題默契 ${(ok1 ? 1 : 0) + (ok2 ? 1 : 0)} / 2 ${ok1 && ok2 ? '🫶' : ok1 || ok2 ? '👀' : '💀'}</div>
        <button class="btn btn-primary btn-block" data-act="tell">話俾 ${esc(p.from)} 知結果</button>
        <a class="btn btn-block" href="#/guess">再出一題 →</a>` : ''}`);
    bind({
      guess: (el) => {
        item.myGuess = Number(el.dataset.i);
        save();
        bumpScore(p.from, 'iGotThem', item.myGuess === p.b);
        if (item.myGuess === p.b) confetti();
        draw();
      },
      tell: () => ensureName(() => {
        const m = `「${q.q}」我估你揀「${q.o[mine]}」，${ok2 ? '估中咗 😎' : `原來你揀「${q.o[p.b]}」🙈`} 今題默契 ${(ok1 ? 1 : 0) + (ok2 ? 1 : 0)}/2`;
        const np = { v: 1, t: 'n', r: uid(), from: S.me.name, to: p.from, m };
        shareSheet({ title: `send 俾 ${p.from}`, text: `🤔 你估我揀・結果出咗：`, url: linkFor(np), module: 'guess' });
      }),
    });
  };
  draw();
}

/* ───────── 人設盲區 ───────── */
function wordPicker(picks) {
  return `<div class="chips">${WORDS.map((w, i) => `<button class="word ${picks.includes(i) ? 'on' : ''}" data-act="word" data-i="${i}">${esc(w.w)}</button>`).join('')}</div>`;
}
function togglePick(picks, i) {
  const at = picks.indexOf(i);
  if (at >= 0) picks.splice(at, 1);
  else if (picks.length < PICK_COUNT) picks.push(i);
  else toast(`最多揀 ${PICK_COUNT} 個`);
}

function shareJohari(id) {
  ensureName(async () => {
    const p = { v: 1, t: 'j', r: id, n: S.me.name };
    const liveSynced = await publishRoom(p);
    track('room_create', { module: 'johari', meta: { roomId: id } });
    shareSheet({ title: '請朋友幫你揀', text: `🪞 幫我揀 ${PICK_COUNT} 個最似我嘅詞！我想知自己喺你眼中係點嘅人：`, url: linkFor(p), liveSynced, module: 'johari' });
  });
}

function johari(args = []) {
  if (args[0]) return johariResult(args[0]);
  const games = Object.values(S.johari).sort((a, b) => b.created - a.created);
  let creating = games.length === 0;
  const picks = [];

  const draw = () => {
    if (!creating) {
      page('人設盲區', `
        <p class="lead">你嘅人設局</p>
        <div class="list">${games.map((g) => `
          <a class="list-item" href="#/johari/${g.id}">
            <span class="tile-emoji">🪞</span>
            <span class="grow"><b>${new Date(g.created).getMonth() + 1}月${new Date(g.created).getDate()}日 開局</b><small>${Object.keys(g.friends).length} 個朋友揀咗・你揀咗：${g.self.filter((i) => WORDS[i]).map((i) => WORDS[i].w).join('、')}</small></span>
            <span>›</span>
          </a>`).join('')}</div>
        <button class="btn btn-primary btn-block" data-act="new">＋ 開新一局</button>`);
      bind({ new: () => { creating = true; draw(); } });
      return;
    }
    page('人設盲區', `
      <div class="card">
        <p class="lead">第一步：揀 ${PICK_COUNT} 個你覺得最似自己嘅詞</p>
        <p class="muted">已加入港式反差萌標籤！朋友唔會見到你揀咗咩。</p>
      </div>
      ${wordPicker(picks)}
      <div class="counter"><button class="btn btn-primary btn-block" data-act="create" ${picks.length === PICK_COUNT ? '' : 'disabled'}>${picks.length === PICK_COUNT ? '完成，叫朋友幫我揀 →' : `已揀 ${picks.length} / ${PICK_COUNT}`}</button></div>`);
    bind({
      word: (el) => { togglePick(picks, Number(el.dataset.i)); draw(); },
      create: () => ensureName(() => {
        const id = uid();
        S.johari[id] = { id, self: [...picks], friends: {}, created: Date.now() };
        save();
        track('game_complete', { module: 'johari', meta: { roomId: id, words: picks.map((i) => WORDS[i]?.w).filter(Boolean) } });
        sessionStorage.setItem('autoshare', id);
        location.hash = `#/johari/${id}`;
      }),
    });
  };
  draw();
}

function johariData(g) {
  const fr = Object.entries(g.friends);
  const freq = new Map();
  fr.forEach(([, ws]) => ws.filter((w) => WORDS[w]).forEach((w) => freq.set(w, (freq.get(w) || 0) + 1)));
  const self = new Set(g.self.filter((w) => WORDS[w]));
  const byFreq = (a, b) => freq.get(b) - freq.get(a);
  const pub = [...self].filter((w) => freq.has(w)).sort(byFreq);
  const blind = [...freq.keys()].filter((w) => !self.has(w)).sort(byFreq);
  const hidden = [...self].filter((w) => !freq.has(w));
  const tally = { eat: 0, space: 0, advice: 0, cheer: 0 };
  fr.forEach(([, ws]) => ws.filter((w) => WORDS[w]).forEach((w) => { tally[WORDS[w].k] += 1; }));
  const domK = fr.length ? Object.entries(tally).sort((a, b) => b[1] - a[1])[0][0] : null;
  const top = [...freq.keys()].sort(byFreq)[0];
  return { fr, freq, pub, blind, hidden, domK, top };
}

function johariResult(id) {
  const g = S.johari[id];
  if (!g) {
    page('人設盲區', '<div class="empty">搵唔到呢一局（可能清咗資料或者換咗手機）。</div><a class="btn btn-block" href="#/johari">返去</a>');
    bind({});
    return;
  }
  const { fr, freq, pub, blind, hidden, domK, top } = johariData(g);
  const n = fr.length;
  const chips = (ws, showCount = true) => (ws.length
    ? `<div class="chips">${ws.map((w) => `<span class="word on">${esc(WORDS[w].w)}${showCount && freq.get(w) ? `<i>×${freq.get(w)}</i>` : ''}</span>`).join('')}</div>`
    : '<p class="muted">（暫時冇）</p>');

  if (n === 0) {
    page('人設盲區', `
      <div class="card">
        <p class="lead">⏳ 等緊朋友幫你揀…</p>
        <p class="muted">${syncMode() !== 'link' ? '⚡ 即時同步已開：朋友揀完，呢個畫面會自動彈出結果！' : 'send 俾 3 至 5 個朋友，佢哋揀完 send 返條 link 俾你，你先睇到結果。'}</p>
      </div>
      <div class="card"><p class="sub">你揀咗</p>${chips(g.self.filter((i) => WORDS[i]), false)}</div>
      <button class="btn btn-primary btn-block" data-act="share">🪞 send 俾朋友揀</button>
      ${leadBannerHTML('johari')}`);
    bind({ share: () => shareJohari(id) });
  } else {
    const ty = TYPE_BY[domK];
    page('人設盲區結果', `
      <div class="jtitle"><small>${n} 個朋友眼中，你係</small><b>「${JOHARI_TITLES[domK]}」</b><small>${ty.emoji} 最接近${ty.label}・最多人揀：${esc(WORDS[top].w)}（${freq.get(top)} 人）</small></div>
      <div class="jgrid">
        <div class="jcell" style="background:#C9F2DE"><h4>✅ 公開區</h4><p>你知，朋友都見到</p>${chips(pub)}</div>
        <div class="jcell" style="background:#FFE7A8"><h4>👀 盲區</h4><p>朋友見到，你冇揀</p>${chips(blind)}</div>
        <div class="jcell" style="background:#E3DBFF"><h4>🤫 隱藏區</h4><p>你覺得，朋友未見到</p>${chips(hidden, false)}</div>
        <div class="jcell" style="background:#fff"><h4>❓ 未知區</h4><p>等更多朋友嚟發掘</p><p class="muted">${n < 5 ? `再多 ${5 - n} 個朋友會更準` : '已經好準 👍'}</p></div>
      </div>
      ${blind.length ? `<div class="card"><p class="sub">💡 你嘅最大盲區：「${esc(WORDS[blind[0]].w)}」</p><p class="muted">${freq.get(blind[0])} 個朋友覺得你係咁，但你自己冇揀。</p></div>` : ''}
      <div class="stack">
        <button class="btn btn-primary btn-block" data-act="img">🖼️ 儲存結果卡（放 IG Story）</button>
        <button class="btn btn-block" data-act="share">🪞 邀請更多朋友</button>
      </div>
      ${leadBannerHTML('johari', { title: '🎁 想領取深度「人設反差」分析？', sub: '留低聯繫方式，加入撐你同頻社群＋搶先體驗新版本！' })}
      <div class="card"><p class="sub">邊個揀咗</p><p class="muted">${fr.map(([name]) => esc(name)).join('、')}</p></div>`);
    bind({
      share: () => shareJohari(id),
      img: () => ensureName(async () => {
        await saveCanvas(johariCardCanvas({
          who: S.me.name, n, title: JOHARI_TITLES[domK], typeLabel: ty.label,
          quads: [
            { title: '✅ 公開區', sub: '你知，朋友都見到', color: '#C9F2DE', words: pub.map((w) => WORDS[w].w) },
            { title: '👀 盲區', sub: '朋友見到，你冇揀', color: '#FFE7A8', words: blind.map((w) => WORDS[w].w) },
            { title: '🤫 隱藏區', sub: '你覺得，朋友未見到', color: '#E3DBFF', words: hidden.map((w) => WORDS[w].w) },
            { title: '❓ 未知區', sub: '等更多朋友嚟發掘', color: '#FFFFFF', words: [n < 5 ? `再多 ${5 - n} 個朋友` : '已經好準'] },
          ],
        }, isSimp(), linkFor({ v: 1, t: 'j', r: id, n: S.me.name })), 'chengni-johari.png');
        track('poster_save', { module: 'johari' });
        maybePromptLead('johari');
      }),
    });
  }
  if (sessionStorage.getItem('autoshare') === id) {
    sessionStorage.removeItem('autoshare');
    shareJohari(id);
  }
}

/* friend opens: 幫朋友揀詞 */
function viewJ(p) {
  track('friend_open', { module: 'johari', meta: { roomId: p.r, host: p.n } });
  const picks = [];
  let sent = false;
  let pushedLive = false;
  let lastRp = null;
  const draw = () => {
    if (sent) {
      page('多謝你 🫶', `
        <div class="reveal ok">${pushedLive ? `⚡ 已自動送俾 ${esc(p.n)}！` : `記得 send 返條 link 俾 ${esc(p.n)}`}
          <small>${pushedLive ? '佢嗰邊嘅人設盲區已經即刻更新咗，唔使再傳 link。' : '佢唔會知你每個詞係點揀，只會見到總結。'}</small></div>
        ${!pushedLive ? '<button class="btn btn-block" data-act="again">再開 send 選單</button>' : ''}
        <a class="btn btn-primary btn-block" href="#/johari">🪞 我都想知朋友點睇我</a>
        ${leadBannerHTML('johari')}`);
      bind({
        again: () => lastRp && shareSheet({ title: `send 返俾 ${p.n}`, text: `🪞 我幫你揀好咗 ${PICK_COUNT} 個詞，撳入嚟睇你嘅人設盲區：`, url: linkFor(lastRp), module: 'johari' }),
      });
      return;
    }
    page(`幫 ${esc(p.n)} 揀`, `
      <div class="friend-head"><div class="avatar">${esc([...p.n][0])}</div><div><b>${esc(p.n)}</b> 想知自己喺你眼中係點嘅人</div></div>
      <p class="lead">揀 ${PICK_COUNT} 個最似 ${esc(p.n)} 嘅詞</p>
      ${wordPicker(picks)}
      <div class="counter"><button class="btn btn-primary btn-block" data-act="submit" ${picks.length === PICK_COUNT ? '' : 'disabled'}>${picks.length === PICK_COUNT ? (syncMode() !== 'link' ? `⚡ 完成，即時送俾 ${esc(p.n)} →` : `完成，send 返俾 ${esc(p.n)} →`) : `已揀 ${picks.length} / ${PICK_COUNT}`}</button></div>`);
    bind({
      word: (el) => { togglePick(picks, Number(el.dataset.i)); draw(); },
      submit: () => ensureName(async () => {
        const rp = { v: 1, t: 'jr', r: uid(), ref: p.r, from: S.me.name, to: p.n, w: [...picks] };
        lastRp = rp;
        pushedLive = await submitReply(p.r, rp);
        track('friend_reply', { module: 'johari', meta: { roomId: p.r } });
        sent = true;
        if (pushedLive) {
          confetti(28);
          draw();
          maybePromptLead('johari');
        } else {
          draw();
          shareSheet({ title: `send 返俾 ${p.n}`, text: `🪞 我幫你揀好咗 ${PICK_COUNT} 個詞，撳入嚟睇你嘅人設盲區：`, url: linkFor(rp), module: 'johari' });
        }
      }),
    });
  };
  draw();
}

/* owner opens friend's johari reply */
function viewJR(p) {
  const g = S.johari[p.ref];
  const w = Array.isArray(p.w) ? [...new Set(p.w)].filter((i) => validIdx(i, WORDS.length)).slice(0, PICK_COUNT) : [];
  if (!w.length) return broken();
  if (!g) {
    page('人設盲區', `<div class="empty">呢個答案係俾「${esc(p.to)}」嘅一局，<br>但呢部機搵唔到嗰局。<br><br>要喺開局嗰部手機打開先得。</div><a class="btn btn-block" href="#/johari">去人設盲區</a>`);
    bind({});
    return;
  }
  g.friends[p.from] = w;
  save();
  addInbox(p, 'jr');
  markRead(p.r);
  confetti(30);
  toast(`收到 ${p.from} 嘅答案 🪞`);
  location.replace(`#/johari/${p.ref}`);
}

/* generic note */
function viewN(p) {
  if (!p.m) return broken();
  addInbox(p, 'n');
  markRead(p.r);
  page('💌 收到說話', `
    ${notMine(p)}
    <div class="friend-head"><div class="avatar">${esc([...p.from][0])}</div><div><b>${esc(p.from)}</b> 同你講：</div></div>
    <div class="resp-card"><p class="bubble">${esc(p.m)}</p></div>
    <h3 class="sub">回佢一句</h3>
    ${composerHTML(['😆', '多謝你 🥹', '收到！', '今晚見'])}
    <a class="btn btn-ghost btn-block" href="#/">返主頁</a>`);
  bind(composerActs(p.from));
}

function notMine(p) {
  return S.me.name && p.to && p.to !== S.me.name
    ? `<p class="warn">呢個係 ${esc(p.from)} send 俾「${esc(p.to)}」嘅。如果你唔係 ${esc(p.to)}，可以喺設定改名。</p>`
    : '';
}

/* ───────── 幫 FD 脫單／出賣朋友說明書 ───────── */
function wingmanPosterHTML(w) {
  const ends = w.endorsements || [];
  return `
    <div class="char-card wm-poster">
      <div class="wm-banner">🚨 幫 FD 脫單・出賣朋友說明書 🚨</div>
      <div class="char-inner">
        <div class="wm-head">
          ${stickerHtml(w.charId, esc(w.target), 'wm-sticker')}
          <div>
            <small class="muted">死黨 ${esc(w.by)} 實名出賣</small>
            <h3>【${esc(w.target)}】</h3>
            <p class="wm-why">單身原因：${esc(w.why)}</p>
          </div>
        </div>
        <div class="wm-box" style="background:#C9F2DE">
          <h4>✅ 死黨實測優點（絕無誇大）</h4>
          <ul>${w.pros.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
        </div>
        <div class="wm-box" style="background:#FFE7A8">
          <h4>⚠️ 免責聲明（領養前須知）</h4>
          <ul>${w.warns.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        </div>
        <div class="wm-box" style="background:#E3DBFF">
          <h4>🥣 飼養須知（點樣追到佢）</h4>
          <p style="font-size:14px;font-weight:700">${esc(w.care)}</p>
        </div>
        ${ends.length ? `
          <div class="wm-box" style="background:#FFF">
            <h4>🗣️ 死黨團補刀推薦（${ends.length} 位證人）</h4>
            <ul>${ends.map((e) => `<li><b>${esc(e.from)}</b>：「${esc(e.note)}」</li>`).join('')}</ul>
          </div>` : ''}
        <div class="wm-cta">${esc(w.cta)}</div>
      </div>
    </div>`;
}

function wingman(args = []) {
  if (args[0]) return wingmanResult(args[0]);
  const list = Object.values(S.wingman || {}).sort((a, b) => b.created - a.created);
  let creating = list.length === 0;
  const form = {
    target: '',
    charId: 'eat-low',
    why: WHY_SINGLE[1],
    pros: [],
    warns: [],
    care: CARE_TIPS[0],
    cta: CTA_PRESETS[0],
  };

  const syncInputs = () => {
    const t = document.getElementById('wm-target');
    const w = document.getElementById('wm-why');
    const c = document.getElementById('wm-care');
    const ct = document.getElementById('wm-cta');
    if (t) form.target = cleanName(t.value);
    if (w) form.why = w.value.trim().slice(0, 40);
    if (c) form.care = c.value.trim().slice(0, 50);
    if (ct) form.cta = ct.value.trim().slice(0, 36);
  };

  const toggleArr = (arr, val, max) => {
    const i = arr.indexOf(val);
    if (i >= 0) arr.splice(i, 1);
    else if (arr.length < max) arr.push(val);
    else toast(`最多揀 ${max} 個`);
  };

  const draw = () => {
    if (!creating) {
      page('幫 FD 脫單', `
        <p class="lead">你出賣過嘅朋友說明書</p>
        <div class="list">${list.map((w) => `
          <a class="list-item" href="#/wingman/${w.id}">
            ${stickerHtml(w.charId, '', 'dex-sticker')}
            <span class="grow"><b>【${esc(w.target)}】使用說明書</b><small>${esc(w.why)}・${(w.endorsements || []).length} 位證人補刀</small></span>
            <span>›</span>
          </a>`).join('')}</div>
        <button class="btn btn-primary btn-block" data-act="new">🚨 出賣多一個朋友</button>`);
      bind({ new: () => { creating = true; draw(); } });
      return;
    }

    const ready = form.pros.length === WINGMAN_PRO_COUNT && form.warns.length === WINGMAN_WARN_COUNT;
    page('幫 FD 脫單', `
      <div class="card">
        <p class="sub">1. 出賣邊個單身 FD？</p>
        <input id="wm-target" maxlength="12" value="${esc(form.target)}" placeholder="朋友花名，例如：阿謙">
        <p class="muted" style="margin-top:10px">揀一隻最似佢嘅原創貼紙：</p>
        <div class="sticker-grid" style="margin-top:8px">${CHARACTERS.map((raw) => {
          const c = charView(raw, isSpicy());
          return `<button class="sticker-pick ${form.charId === c.id ? 'on' : ''}" data-act="char" data-id="${c.id}">${stickerHtml(c.id, '')}<small>${esc(c.displayName)}</small></button>`;
        }).join('')}</div>
      </div>

      <div class="card">
        <p class="sub">2. 點解佢仲未有人要？</p>
        <div class="chips" style="margin-top:8px">${WHY_SINGLE.map((s) => `<button class="chip-btn" data-act="why" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div>
        <input id="wm-why" maxlength="40" value="${esc(form.why)}" placeholder="自由改寫單身原因…">
      </div>

      <div class="card">
        <p class="sub">3. 揀 ${WINGMAN_PRO_COUNT} 個「死黨實測優點」（${form.pros.length}/${WINGMAN_PRO_COUNT}）</p>
        <div class="chips" style="margin-top:8px">${PROS.map((s) => `<button class="word ${form.pros.includes(s) ? 'on' : ''}" data-act="pro" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div>
      </div>

      <div class="card">
        <p class="sub">4. 揀 ${WINGMAN_WARN_COUNT} 個「免責聲明（搞笑反差萌）」（${form.warns.length}/${WINGMAN_WARN_COUNT}）</p>
        <div class="chips" style="margin-top:8px">${DISCLAIMERS.map((s) => `<button class="word ${form.warns.includes(s) ? 'on' : ''}" data-act="warn" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div>
      </div>

      <div class="card">
        <p class="sub">5. 飼養須知 & 招親暗號</p>
        <div class="chips" style="margin-top:8px">${CARE_TIPS.map((s) => `<button class="chip-btn" data-act="care" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div>
        <input id="wm-care" maxlength="50" value="${esc(form.care)}" placeholder="點樣追到佢…">
        <div class="chips" style="margin-top:10px">${CTA_PRESETS.map((s) => `<button class="chip-btn" data-act="cta" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div>
        <input id="wm-cta" maxlength="36" value="${esc(form.cta)}" placeholder="覆 Story / DM 提示…">
      </div>

      <div class="counter">
        <button class="btn btn-primary btn-block" data-act="create" ${ready ? '' : 'disabled'}>${ready ? '🚨 生成出賣朋友說明書！' : `仲差 ${WINGMAN_PRO_COUNT - form.pros.length} 個優點、${WINGMAN_WARN_COUNT - form.warns.length} 個免責聲明`}</button>
      </div>`);

    bind({
      char: (el) => { syncInputs(); form.charId = el.dataset.id; draw(); },
      why: (el) => { syncInputs(); form.why = el.dataset.v; document.getElementById('wm-why').value = form.why; },
      pro: (el) => { syncInputs(); toggleArr(form.pros, el.dataset.v, WINGMAN_PRO_COUNT); draw(); },
      warn: (el) => { syncInputs(); toggleArr(form.warns, el.dataset.v, WINGMAN_WARN_COUNT); draw(); },
      care: (el) => { syncInputs(); form.care = el.dataset.v; document.getElementById('wm-care').value = form.care; },
      cta: (el) => { syncInputs(); form.cta = el.dataset.v; document.getElementById('wm-cta').value = form.cta; },
      create: () => {
        syncInputs();
        if (!form.target) { toast('寫低朋友個花名先！'); document.getElementById('wm-target')?.focus(); return; }
        ensureName(() => {
          const id = uid();
          S.wingman ||= {};
          S.wingman[id] = {
            id,
            target: form.target,
            charId: form.charId,
            by: S.me.name,
            why: form.why || WHY_SINGLE[0],
            pros: [...form.pros],
            warns: [...form.warns],
            care: form.care || CARE_TIPS[0],
            cta: form.cta || CTA_PRESETS[0],
            endorsements: [],
            created: Date.now(),
          };
          save();
          track('game_complete', { module: 'wingman', meta: { roomId: id, target: form.target, charId: form.charId, why: form.why || WHY_SINGLE[0] } });
          confetti(44);
          location.hash = `#/wingman/${id}`;
        });
      },
    });
  };
  draw();
}

function wingmanResult(id) {
  const w = S.wingman?.[id];
  if (!w) {
    page('幫 FD 脫單', '<div class="empty">搵唔到呢份說明書。</div><a class="btn btn-block" href="#/wingman">返去開新一份</a>');
    bind({});
    return;
  }
  const draw = () => {
    page(`出賣【${esc(w.target)}】`, `
      <p class="lead">郁吓張海報有閃卡反光 ✨，直接出圖放 Threads / IG Story！</p>
      ${wingmanPosterHTML(w)}
      <div class="stack">
        <button class="btn btn-primary btn-block" data-act="img">🖼️ 儲存招親海報 PNG（放 IG Story / Threads / 小紅書）</button>
        <button class="btn btn-block" data-act="copyThreads">📋 複製 Threads / 小紅書招親文案</button>
        <button class="btn btn-block" data-act="pickEndorse">🎲 加一條「神助攻推薦語」上張海報</button>
        <button class="btn btn-block" data-act="share">🗣️ 叫死黨團補刀加料／俾 ${esc(w.target)} 審批</button>
        <a class="btn btn-ghost btn-block" href="#/wingman">睇全部說明書</a>
      </div>
      ${leadBannerHTML('wingman', { title: `💘 想幫【${w.target}】登上精選脫單池／搵線下活動？`, sub: '留低聯繫方式，優先入「撐你」脫單社群同精選推薦！' })}`);
    bind({
      img: async () => {
        const cvs = await wingmanCardCanvas(w, isSimp(), baseUrl());
        await saveCanvas(cvs, `chengni-wingman-${w.id}.png`);
        track('poster_save', { module: 'wingman', meta: { target: w.target } });
        maybePromptLead('wingman');
      },
      copyThreads: async () => {
        const ends = (w.endorsements || []).map((e) => `🗣️ ${e.from}：「${e.note}」`).join('\n');
        const txt = tr(`🚨 實名出賣我個單身 FD【${w.target}】🚨\n\n點解仲單身：${w.why}\n\n✅ 死黨實測優點：\n${w.pros.map((p) => `・${p}`).join('\n')}\n\n⚠️ 免責聲明（領養前須知）：\n${w.warns.map((x) => `・${x}`).join('\n')}\n\n🥣 飼養須知：${w.care}${ends ? `\n\n${ends}` : ''}\n\n${w.cta} #撐你 #幫FD脫單`);
        track('share_action', { module: 'wingman', meta: { channel: 'copy_threads' } });
        try { await navigator.clipboard.writeText(txt); toast('已複製招親文案 ✅ 直接貼上去！'); }
        catch { modal(`<h3>📋 複製招親文案</h3><textarea readonly rows="10">${esc(txt)}</textarea><button class="btn btn-block" data-close>完成</button>`); }
      },
      pickEndorse: () => {
        modal(`
          <h3>🎲 揀一條神助攻推薦語</h3>
          <p class="muted">直接加落你份招親海報，唔使自己諗到頭爆：</p>
          <div class="chips">${ENDORSEMENTS.map((s) => `<button class="chip-btn" data-e="${esc(s)}">${esc(s)}</button>`).join('')}</div>
          <button class="btn btn-ghost btn-block" data-close>取消</button>`, (m) => {
          m.querySelectorAll('[data-e]').forEach((btn) => {
            btn.addEventListener('click', () => {
              w.endorsements ||= [];
              w.endorsements.push({ from: S.me.name || '死黨', note: btn.dataset.e });
              save();
              closeModal();
              confetti(24);
              toast('✅ 已加上神助攻推薦語！');
              draw();
            });
          });
        });
      },
      share: () => ensureName(async () => {
        const p = { v: 1, t: 'w', r: w.id, by: w.by, tg: w.target, ch: w.charId, why: w.why, pr: w.pros, wn: w.warns, cr: w.care, ct: w.cta };
        const liveSynced = await publishRoom(p);
        track('room_create', { module: 'wingman', meta: { roomId: w.id, target: w.target } });
        shareSheet({
          title: `叫死黨一齊出賣 ${w.target}`,
          text: `🚨 我寫咗份【${w.target}】脫單說明書，快啲入嚟幫手補刀加料（或者審批）👇`,
          url: linkFor(p),
          liveSynced,
          module: 'wingman',
          onPoster: async () => {
            const cvs = await wingmanCardCanvas(w, isSimp(), baseUrl());
            await saveCanvas(cvs, `chengni-wingman-${w.id}.png`);
          },
        });
      }),
    });
  };
  draw();
}

/* friend opens wingman poster to add witness endorsement */
function viewW(p) {
  if (!p.tg || !Array.isArray(p.pr)) return broken();
  track('friend_open', { module: 'wingman', meta: { roomId: p.r, target: p.tg, host: p.by } });
  const w = {
    id: p.r,
    target: cleanName(p.tg),
    charId: p.ch || 'eat-low',
    by: cleanName(p.by || '死黨'),
    why: String(p.why || '').slice(0, 40),
    pros: p.pr.slice(0, 3),
    warns: (p.wn || []).slice(0, 2),
    care: String(p.cr || '').slice(0, 50),
    cta: String(p.ct || CTA_PRESETS[0]).slice(0, 36),
    endorsements: [],
  };
  let pushedLive = false;
  let lastRp = null;
  let role = 'friend'; // 'friend' = 死黨補刀 | 'target' = 當事人反擊批准

  const TARGET_CLAPBACKS = [
    '當事人睇完笑到 O 嘴，正式批准上架！',
    '我邊有咁難氹，一杯凍檸茶就搞掂啦！',
    '太宅？我係等緊一個值得我洗頭出街嘅人！',
    '喂！好似寫得幾中，唔准刪！',
  ];

  const draw = () => {
    if (pushedLive) {
      page('⚡ 補刀成功', `
        <div class="reveal ok">⚡ 你嘅${role === 'target' ? '當事人反擊' : '推薦語'}已經自動貼上去【${esc(w.target)}】份說明書！<small>${esc(w.by)} 嗰邊會即刻收到，出海報會有你個名！</small></div>
        <a class="btn btn-primary btn-block" href="#/wingman">🚨 我都要出賣我個 FD →</a>
        ${leadBannerHTML('wingman')}`);
      bind({});
      return;
    }
    const chips = role === 'target' ? TARGET_CLAPBACKS : ENDORSEMENTS.slice(0, 6);
    page(`幫【${esc(w.target)}】加料`, `
      ${wingmanPosterHTML(w)}
      <div class="card">
        <div class="row" style="margin-bottom:10px">
          <button class="btn ${role === 'friend' ? 'btn-primary' : ''}" data-act="role" data-r="friend">🗣️ 死黨補刀</button>
          <button class="btn ${role === 'target' ? 'btn-primary' : ''}" data-act="role" data-r="target">😤 我係當事人</button>
        </div>
        <p class="sub">${role === 'target' ? '😤 當事人審批：批准上架＋留一句反擊！' : '🗣️ 幫手補一句證人推薦／爆多條料'}</p>
        <p class="muted">${role === 'target' ? '你嘅反擊彈幕會以「當事人」名義直接印上招親海報！' : '你嘅一句會直接印上招親海報。'}</p>
        <div class="chips" style="margin-top:8px">${chips.map((s) => `<button class="chip-btn" data-act="quick" data-m="${esc(s)}">${esc(s)}</button>`).join('')}</div>
        <textarea id="wm-note" maxlength="60" rows="2" placeholder="${role === 'target' ? '寫低你嘅當事人反擊或免責聲明…' : '寫低你對佢嘅神助攻評語…'}"></textarea>
        <button class="btn btn-primary btn-block" style="margin-top:10px" data-act="send">${syncMode() !== 'link' ? `⚡ 即時貼上 ${esc(w.by)} 份海報` : `send 返俾 ${esc(w.by)} 貼上海報`}</button>
      </div>
      <a class="btn btn-block" href="#/wingman">🚨 我都要出賣我個 FD →</a>`);
    bind({
      role: (el) => { role = el.dataset.r; draw(); },
      quick: (el) => { document.getElementById('wm-note').value = tr(el.dataset.m); },
      send: () => {
        const m = document.getElementById('wm-note').value.trim().slice(0, 60);
        if (!m) { toast('寫低一句先！'); return; }
        ensureName(async () => {
          const sender = role === 'target' ? `😤當事人 ${w.target}` : S.me.name;
          const rp = { v: 1, t: 'wr', r: uid(), ref: p.r, from: sender, to: w.by, tg: w.target, m };
          lastRp = rp;
          const ok = await submitReply(p.r, rp);
          track('friend_reply', { module: 'wingman', meta: { roomId: p.r, role, target: w.target } });
          if (ok) { pushedLive = true; confetti(28); draw(); maybePromptLead('wingman'); }
          else shareSheet({ title: `send 返俾 ${w.by}`, text: `🗣️ 我幫【${w.target}】補咗句${role === 'target' ? '當事人反擊' : '招親推薦語'}，撳入嚟貼上海報：`, url: linkFor(rp), module: 'wingman' });
        });
      },
    });
  };
  draw();
}

function viewWR(p) {
  const w = S.wingman?.[p.ref];
  if (!p.m) return broken();
  if (!w) {
    page('幫 FD 脫單', `<div class="empty">呢句補刀係俾「${esc(p.to)}」份說明書，但呢部機搵唔到嗰份。</div><a class="btn btn-block" href="#/wingman">去開新一份</a>`);
    bind({});
    return;
  }
  if (ingestReply(p)) { confetti(30); }
  markRead(p.r);
  toast(`🗣️ 收到 ${p.from} 嘅神助攻推薦！`);
  location.replace(`#/wingman/${p.ref}`);
}

/* ───────── 港漂學香港話・連登／Threads 潮語詞典（真人級香港粵語 MP3 發音） ───────── */
let currentAudio = null;
let currentBtn = null;

function stopAudio() {
  if (currentAudio) { try { currentAudio.pause(); currentAudio.currentTime = 0; } catch {} currentAudio = null; }
  if (currentBtn) { currentBtn.classList.remove('playing'); currentBtn.textContent = '🔊 聽發音'; currentBtn = null; }
}

function speakCantonese(audioPath, fallbackText, btn) {
  const wasSame = currentBtn === btn && currentAudio && !currentAudio.paused;
  stopAudio();
  if (wasSame) return;

  if (audioPath) {
    const a = new Audio(audioPath);
    currentAudio = a;
    currentBtn = btn;
    if (btn) { btn.classList.add('playing'); btn.textContent = '🔊 播放中…'; }
    a.onended = () => { if (currentAudio === a) stopAudio(); };
    a.onerror = () => {
      if (currentAudio === a) stopAudio();
      speakFallback(fallbackText);
    };
    a.play().catch(() => {
      if (currentAudio === a) stopAudio();
      speakFallback(fallbackText);
    });
    return;
  }
  speakFallback(fallbackText);
}

function speakFallback(text) {
  if (!('speechSynthesis' in window)) { toast('呢部瀏覽器唔支援語音朗讀'); return; }
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();
  const hk = voices.find((v) => /zh[-_]HK|yue/i.test(v.lang)) || voices.find((v) => /zh/i.test(v.lang));
  if (hk) u.voice = hk;
  u.lang = 'zh-HK';
  u.rate = 0.95;
  window.speechSynthesis.speak(u);
}

function slang() {
  const tags = ['全部', ...new Set(SLANG.map((s) => s.tag))];
  let active = '全部';
  const draw = () => {
    stopAudio();
    const list = active === '全部' ? SLANG.map((s, idx) => ({ ...s, num: pad(idx + 1) })) : SLANG.map((s, idx) => ({ ...s, num: pad(idx + 1) })).filter((s) => s.tag === active);
    page(tr('🇭🇰 港漂學香港話'), `
      <div class="card">
        <p class="lead">${tr('24 個真・香港人／連登／Threads 必用潮語')}</p>
        <p class="muted">${tr('保留原汁原味廣東話字同粵拼，配普通話解釋——撳 🔊 即聽真人級香港粵語發音，學完即去玩《你估我揀》！')}</p>
        <div class="chips" style="margin-top:10px">${tags.map((t) => `<button class="word ${active === t ? 'on' : ''}" data-act="tag" data-t="${esc(t)}">${esc(tr(t))}</button>`).join('')}</div>
      </div>
      <div class="stack">${list.map((s) => `
        <article class="slang-card">
          <div class="slang-top">
            <div><span class="slang-term">${esc(s.term)}</span> <span class="slang-jyut">${esc(s.jyut)}</span></div>
            <button class="speak-btn" data-act="speak" data-term="${esc(s.term)}" data-src="audio/slang/${s.num}.mp3" data-txt="${esc(s.term)}。${esc(s.eg)}">🔊 聽發音</button>
          </div>
          <div class="slang-cn">普通話：${esc(tr(s.cn))}</div>
          <div class="slang-eg">「${esc(s.eg)}」</div>
          <small class="muted">💡 ${esc(tr(s.note))}</small>
        </article>`).join('')}</div>
      <button class="btn btn-primary btn-block" data-act="playSlang">${tr('🇭🇰 學完即刻玩「港漂潮語互猜題」→')}</button>
      ${convertHtml(leadBannerHTML('slang', { title: '🇭🇰 想學更多港式粵語＋入港漂交流群？', sub: '留低聯繫方式，免費收最新潮語詞卡同港漂線下聚會通知！' }), isSimp())}`, { keepCantonese: true });
    bind({
      tag: (el) => { active = el.dataset.t; draw(); },
      speak: (el) => {
        track('slang_audio', { module: 'slang', meta: { term: el.dataset.term || '' } });
        speakCantonese(el.dataset.src, el.dataset.txt, el);
      },
      playSlang: () => {
        stopAudio();
        const qs = QUESTIONS.filter((x) => x.c === 'hkslang');
        S.pickedQ = { date: today(), id: qs[(Math.random() * qs.length) | 0].id };
        save();
        location.hash = '#/guess';
      },
    });
  };
  draw();
}

/* ───────── 圖鑑 ───────── */
function dex() {
  const got = new Set(S.collected);
  page('角色圖鑑', `
    <p class="lead">已收集 ${got.size} / ${CHARACTERS.length} 張原創貼紙</p>
    <p class="muted">每日揀唔同電量同陪伴派就會解鎖新角色。撳一個睇閃卡詳情！</p>
    <div class="dex">
      <span></span>${ENERGY.map((e) => `<span class="dex-h">${e.label}</span>`).join('')}
      ${TYPES.map((t) => `
        <span class="dex-r">${t.emoji}<br>${t.label}</span>
        ${ENERGY.map((e) => {
          const c = charView(getChar(t.id, e.id), isSpicy());
          const on = got.has(c.id);
          return `<button class="dex-cell ${on ? '' : 'locked'}" style="--c:${t.color}" data-act="open" data-id="${c.id}">${stickerHtml(c.id, '', 'dex-sticker')}<small>${on ? esc(c.displayName) : '？？？'}</small></button>`;
        }).join('')}`).join('')}
    </div>
    <a class="btn btn-primary btn-block" href="#/battery">🔋 揀今日電量</a>`);
  bind({
    open: (el) => {
      const c = CHARACTERS.find((x) => x.id === el.dataset.id);
      const on = got.has(c.id);
      const m = modal(`${charBlock(c)}<p class="hint">${on ? '✅ 已解鎖' : `🔒 揀「${ENERGY_BY[c.energy].label} × ${TYPE_BY[c.type].label}」就會解鎖`}</p><button class="btn btn-block" data-close>關閉</button>`);
      attachFoil(m);
    },
  });
}

/* ───────── 收件箱 + 默契紀錄 ───────── */
function inboxSummary(it) {
  const p = it.p;
  switch (it.kind) {
    case 'br': return { icon: RESP_BY[p.resp]?.emoji || '🔋', title: `${p.from}：${respLabel(RESP_BY[p.resp] || { label: '' })}`, sub: `${p.g === p.k ? '🎯 估中你嘅陪伴派' : '💀 估錯你嘅陪伴派'}${p.m ? `・「${p.m}」` : ''}`, href: `#/p/${encode(p)}` };
    case 'gr': return { icon: '🤔', title: `${p.from} 估咗你嘅題目`, sub: `${p.g === p.a ? '🎯 估中' : '💀 估錯'}・${it.myGuess === undefined ? '到你估佢！' : '已完成'}`, href: `#/p/${encode(p)}` };
    case 'jr': return { icon: '🪞', title: `${p.from} 幫你揀咗人設詞`, sub: '撳入去睇人設盲區', href: `#/johari/${p.ref}` };
    case 'wr': return { icon: '🚨', title: `${p.from} 幫【${p.tg || '朋友'}】補刀推薦`, sub: p.m, href: `#/wingman/${p.ref}` };
    case 'n': return { icon: '💌', title: `${p.from}`, sub: p.m, href: `#/p/${encode(p)}` };
    default: return null;
  }
}

function inbox() {
  const items = Object.values(S.inbox).sort((a, b) => b.at - a.at);
  const unreadIds = new Set(items.filter((i) => !i.read).map((i) => i.r));
  items.forEach((i) => { i.read = true; });
  save();
  const friends = Object.entries(S.scores).sort((a, b) => a[0].localeCompare(b[0], 'zh-Hant'));
  page('收件箱', `
    <section class="step">
      <h2 class="step-title">📬 收到嘅回覆</h2>
      ${items.length ? `<div class="list">${items.map((it) => {
        const s = inboxSummary(it);
        if (!s) return '';
        return `<a class="list-item ${unreadIds.has(it.r) ? 'unread' : ''}" href="${s.href}"><span class="tile-emoji">${s.icon}</span><span class="grow"><b>${esc(s.title)}</b><small>${esc(s.sub)}</small></span><span>›</span></a>`;
      }).join('')}</div>` : '<div class="empty">未有回覆。<br>去玩一局，send 俾朋友啦！</div>'}
    </section>
    <section class="step">
      <h2 class="step-title">🫶 默契紀錄</h2>
      <p class="muted">只有你見到。冇排名，只係記低邊個懂你、你懂邊個。</p>
      ${friends.length ? `<div class="card score">${friends.map(([name, s]) => `
        <b>${esc(name)}</b>
        <span class="pill">佢估中你 ${s.theyGotMe.c}/${s.theyGotMe.t}</span>
        <span class="pill">你估中佢 ${s.iGotThem.c}/${s.iGotThem.t}</span>`).join('')}</div>` : '<div class="empty">同朋友玩完就會出現。</div>'}
    </section>`);
  bind({});
}

/* ───────── 設定（語氣＋Supabase＋管理後台入口） ───────── */
function settings() {
  page('設定', `
    <div class="card">
      <p class="sub">你嘅名、語氣同文字</p>
      <input id="nm" maxlength="12" value="${esc(S.me.name)}" placeholder="例如：阿晴">
      <div class="row" style="margin-top:12px">
        <button class="btn ${isSpicy() ? 'btn-primary' : ''}" data-act="mode" data-v="1">🌶️ 港式串嘴</button>
        <button class="btn ${!isSpicy() ? 'btn-primary' : ''}" data-act="mode" data-v="0">🍵 正常暖心</button>
      </div>
      <div class="row" style="margin-top:10px">
        <button class="btn ${!isSimp() ? 'btn-primary' : ''}" data-act="zh" data-v="hk">🇭🇰 繁體（港式）</button>
        <button class="btn ${isSimp() ? 'btn-primary' : ''}" data-act="zh" data-v="cn">🇨🇳 简体（内地版）</button>
      </div>
      <button class="btn btn-block" style="margin-top:10px" data-act="saveName">儲存名字</button>
    </div>

    <div class="card">
      <p class="sub">⚡ 即時同步（Supabase 雲端）</p>
      <p class="muted">目前狀態：<b>${syncLabel()}</b><br>系統已內置雲端即時同步。如需切換至你自己的 Supabase 專案，可於下方自訂 URL 與 Key。</p>
      <input id="sb-url" value="${esc(S.cfg.sbUrl)}" placeholder="https://xxxx.supabase.co">
      <input id="sb-key" value="${esc(S.cfg.sbKey)}" placeholder="Supabase publishable / anon key">
      <div class="row" style="margin-top:10px">
        <button class="btn btn-primary" data-act="saveSb">儲存</button>
        <button class="btn" data-act="testSb">測試連線</button>
      </div>
    </div>

    <div class="card">
      <p class="sub">📊 營運與數據後台</p>
      <p class="muted">查看獨立訪客（UV）、各玩法遊玩熱度、UTM 渠道轉化及已收集用戶留資名單（需管理員登入）。</p>
      <a class="btn btn-block" style="margin-top:10px" href="#/admin">🔐 進入數據管理後台 →</a>
    </div>

    <div class="card">
      <p class="sub">私隱同加到主畫面</p>
      <p class="muted">・iPhone：Safari 分享 → 加入主畫面；Android：Chrome 選單 → 安裝應用程式。<br>・匿名遊玩統計僅用於改善體驗；主動提交的聯繫方式受資料庫權限保護。</p>
    </div>

    <button class="btn btn-block" data-act="reset" style="background:#FFD9CF">清除所有本機資料</button>
    <p class="foot">撐你 MVP v1.1 · 原創貼紙，與 MBTI 無關</p>`);

  bind({
    mode: (el) => { S.cfg.spicy = el.dataset.v === '1'; save(); toast(S.cfg.spicy ? '🌶️ 港式串嘴 Mode' : '🍵 正常暖心 Mode'); settings(); },
    zh: (el) => { S.cfg.zh = el.dataset.v; save(); toast(isSimp() ? '已切换：简体中文' : '已切換：繁體中文'); settings(); },
    saveName: () => {
      const v = cleanName(document.getElementById('nm').value);
      if (!v) { toast('寫個名先'); return; }
      S.me.name = v; save(); track('name_set', { module: 'me' }); toast('已儲存 ✅');
    },
    saveSb: () => {
      S.cfg.sbUrl = document.getElementById('sb-url').value.trim();
      S.cfg.sbKey = document.getElementById('sb-key').value.trim();
      save();
      probeLocalSync().then(() => { toast('已更新同步設定 ✅'); settings(); });
    },
    testSb: async () => {
      const u = document.getElementById('sb-url').value.trim();
      const k = document.getElementById('sb-key').value.trim();
      if (!u || !k) { toast('請先填 URL 同 Key'); return; }
      try {
        await testSupabase(u, k);
        toast('☁️ Supabase 連線成功！');
      } catch (e) { toast(`❌ ${e.message}`); }
    },
    reset: () => { if (confirm('確定清除所有本機紀錄？清咗就冇得返轉頭。')) resetAll(); },
  });
}

/* ───────── 管理後台（懶載入 admin.js） ───────── */
async function adminPage() {
  $app.innerHTML = '<p class="boot">載入數據後台中…</p>';
  try {
    const mod = await import('./admin.js?v=18');
    mod.renderAdmin($app, { toast });
  } catch (err) {
    $app.innerHTML = `<div class="card" style="margin-top:24px"><h3>載入後台失敗</h3><p class="muted">${esc(err?.message || err)}</p><a class="btn btn-block" href="#/" style="margin-top:12px">返回主頁</a></div>`;
  }
}

/* ───────── router ───────── */
function broken() {
  page('呀，條 link 壞咗', '<div class="empty">🙈 呢條 link 好似唔完整。<br>叫朋友再 send 一次，或者直接複製成條 link。</div><a class="btn btn-primary btn-block" href="#/">返主頁</a>');
  bind({});
}

function payloadView(str) {
  let p;
  try { p = decode(str); } catch { return broken(); }
  if (!p || typeof p !== 'object' || typeof p.t !== 'string' || typeof p.r !== 'string') return broken();
  for (const k of ['n', 'from', 'to']) if (k in p) p[k] = cleanName(p[k]) || '朋友';
  if ('m' in p) p.m = String(p.m ?? '').slice(0, 160);
  const h = { b: viewB, br: viewBR, g: viewG, gr: viewGR, j: viewJ, jr: viewJR, w: viewW, wr: viewWR, n: viewN }[p.t];
  if (!h) return broken();
  try { h(p); } catch (e) { console.error(e); broken(); }
}

const routes = { '': home, battery, guess, johari, wingman, slang, dex, inbox, me: settings, admin: adminPage };

function route(scrollTop = true) {
  closeModal();
  captureUtm();
  const [rawPath] = location.hash.replace(/^#\/?/, '').split('?');
  const [seg, ...rest] = rawPath.split('/');
  document.body.classList.toggle('is-admin', seg === 'admin');
  if (seg === 'p') {
    track('page_view', { module: 'payload' });
    payloadView(rest.join('/'));
  } else if (seg === 'admin') {
    adminPage();
  } else {
    track('page_view', { module: seg || 'home' });
    (routes[seg] || home)(rest);
  }
  if (scrollTop) window.scrollTo(0, 0);
}

window.addEventListener('hashchange', () => route(true));
captureUtm();
probeLocalSync().then(() => {
  route(true);
  startSyncLoop();
  pollReplies();
});

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
