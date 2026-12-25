// ==UserScript==
// @name         Muse Chat Folders
// @namespace    muse-chat-folders
// @version      1.1.65
// @description  サイドチャットをフォルダ分けする（色・アイコン・折りたたみ・ドラッグ分類）
// @match        https://muse.ai/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(() => {
  'use strict';
  if (window.__museChatFolders) return;
  window.__museChatFolders = true;

  const VERSION = '1.1.65';
  const STORE_KEY = 'muse-chat-folders-v1';
  const PRESET_COLORS = ['#e5e5e5', '#ff5c5c', '#ff8a3d', '#ffc53d', '#3ddc84', '#3da9fc', '#b388ff', '#ff7ac6'];
  const NAV_LABELS = new Set([
    'chat', 'feed', 'ideas', 'goals', 'library', 'search', 'settings', 'new chat',
    'チャット', 'フィード', 'アイデア', 'ゴール', '目標', 'ライブラリ', '検索', '設定',
    '新規チャット', '新しいチャット', 'サイドチャット', 'ピン留め', 'アーカイブ',
    'メインチャット', 'メイン チャット', 'main chat',
  ]);
  const EXCLUDED_PATH = /^\/(feed|ideas|goals|library|settings|artifacts|spaces?|search|login|signup|subscriptions|connectors|wallet|devices)(\/|$)/i;
  const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

  const ICONS = [
    ['folder', 'フォルダ', 'folder project', '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'],
    ['dollar', 'お金', 'money dollar yen 懸賞', '<circle cx="12" cy="12" r="9"/><path d="M12 6v12M15.5 8.2c-.7-1-2-1.4-3.5-1.4-2 0-3.4 1-3.4 2.4 0 3.4 7 1.8 7 4.6 0 1.4-1.5 2.4-3.6 2.4-1.6 0-3-.6-3.7-1.7"/>'],
    ['doc', 'ドキュメント', 'document file doc', '<path d="M6 2h8l4 4v16H6z"/><path d="M14 2v4h4M9 12h6M9 16h6"/>'],
    ['book', '本', 'book read 読書', '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>'],
    ['pencil', '鉛筆', 'pencil edit write', '<path d="M17 3a2.8 2.8 0 1 1 4 4L8 20l-5 1 1-5z"/>'],
    ['briefcase', '仕事', 'briefcase work job', '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2M2 13h20"/>'],
    ['code', 'コード', 'code dev program', '<path d="m8 6-6 6 6 6M16 6l6 6-6 6"/>'],
    ['image', '画像', 'image picture photo 画像 生成', '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>'],
    ['music', '音楽', 'music audio 音楽', '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'],
    ['palette', 'アート', 'palette art paint 塗り', '<circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1" fill="currentColor"/><circle cx="12" cy="7.5" r="1" fill="currentColor"/><circle cx="16" cy="10" r="1" fill="currentColor"/><path d="M12 21c4 0 3-3.5 6-3.5"/>'],
    ['gamepad', 'ゲーム', 'game gamepad ゲーム', '<path d="M6 12h4M8 10v4M15 13h.01M18 11h.01"/><path d="M17.3 5H6.7a4.7 4.7 0 0 0-4.6 5.6l.9 5A3 3 0 0 0 7.6 18l1.7-2h5.4l1.7 2a3 3 0 0 0 4.6-2.4l.9-5A4.7 4.7 0 0 0 17.3 5z"/>'],
    ['card', 'カード', 'card trading ポケカ トレカ', '<rect x="4" y="2" width="16" height="20" rx="2"/><circle cx="12" cy="11" r="3.5"/><path d="M4 11h4.5M15.5 11H20M8 19h8"/>'],
    ['heart', 'ハート', 'heart like favorite', '<path d="M19 14c1.5-1.5 3-3.3 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3.4 1-4.5 2.5C10.9 4 9.3 3 7.5 3A5.5 5.5 0 0 0 2 8.5c0 2.2 1.5 4 3 5.5l7 7z"/>'],
    ['gift', 'ギフト', 'gift present 懸賞 プレゼント', '<rect x="3" y="8" width="18" height="4"/><path d="M12 8v13M5 12v9h14v-9M12 8a3 3 0 1 1 3-3c0 2-3 3-3 3zM12 8a3 3 0 1 0-3-3c0 2 3 3 3 3z"/>'],
    ['globe', '地球', 'globe web world', '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>'],
    ['plane', '旅行', 'plane travel trip 旅行', '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>'],
    ['chart', 'グラフ', 'chart graph stats', '<path d="M3 3v18h18"/><path d="M7 15l4-5 3 3 5-7"/>'],
    ['flask', '実験', 'flask experiment science', '<path d="M9 3h6M10 3v6l-5.5 9.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.5L14 9V3"/><path d="M7.5 15h9"/>'],
    ['wrench', 'ツール', 'wrench tool fix', '<path d="M14.7 6.3a4.5 4.5 0 0 0-6 6L3 18l3 3 5.7-5.7a4.5 4.5 0 0 0 6-6L14 13l-3-3z"/>'],
    ['paw', '肉球', 'paw animal pet', '<circle cx="5" cy="10" r="1.8"/><circle cx="9.5" cy="5.5" r="1.9"/><circle cx="14.5" cy="5.5" r="1.9"/><circle cx="19" cy="10" r="1.8"/><path d="M12 11c3.2 0 5.5 2.6 5.5 5.2 0 1.8-1.4 3-3.3 3-1 0-1.4-.3-2.2-.3s-1.2.3-2.2.3c-1.9 0-3.3-1.2-3.3-3C6.5 13.6 8.8 11 12 11z"/>'],
    ['home', '家', 'home house 家', '<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22v-8h6v8"/>'],
    ['star', '星', 'star favorite', '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21 7 14.2 2 9.3l6.9-1z"/>'],
    ['tag', 'タグ', 'tag label', '<path d="M12 2H2v10l9.3 9.3a2 2 0 0 0 2.8 0l7.2-7.2a2 2 0 0 0 0-2.8z"/><circle cx="7" cy="7" r="1.4" fill="currentColor"/>'],
    ['chat', 'チャット', 'chat message', '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>'],
    ['cpu', 'CPU・AI', 'cpu ai chip ローカルAI', '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="10" y="10" width="4" height="4"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>'],
    ['sparkles', '生成AI', 'sparkles ai generate 生成', '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/>'],
    ['ticket', 'チケット・抽選', 'ticket lottery 抽選 懸賞', '<path d="M3 9V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a3 3 0 0 0 0 6v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a3 3 0 0 0 0-6z"/><path d="M13 5v2M13 11v2M13 17v2"/>'],
    ['calendar', 'カレンダー', 'calendar schedule 日程', '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'],
    ['clock', '時間', 'clock time 履歴', '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'],
    ['bell', '通知', 'bell notification 通知', '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M10.3 21a2 2 0 0 0 3.4 0"/>'],
    ['bookmark', 'ブックマーク', 'bookmark save 保存', '<path d="M6 3h12v18l-6-4-6 4z"/>'],
    ['gear', '設定', 'gear settings 設定', '<circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/>'],
    ['users', '人・グループ', 'users people group', '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5M16 5.2a3.5 3.5 0 0 1 0 5.9M18.5 15.4c1.7.7 2.7 2.2 3 4.6"/>'],
    ['bag', '買い物', 'shopping bag 買い物', '<path d="M5 8h14l-1.2 12.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M8.5 11V6.5a3.5 3.5 0 0 1 7 0V11"/>'],
    ['wallet', '財布・支払い', 'wallet payment 支払い', '<path d="M3 7a2 2 0 0 1 2-2h13v3"/><path d="M3 7v11a2 2 0 0 0 2 2h16a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1H5a2 2 0 0 1-2-2z"/><circle cx="16.5" cy="14.5" r="1" fill="currentColor"/>'],
    ['database', 'データ', 'database data データ', '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>'],
    ['cloud', 'クラウド', 'cloud クラウド', '<path d="M17.5 19a4.5 4.5 0 0 0 .4-9A7 7 0 0 0 4.3 12 4 4 0 0 0 6 19z"/>'],
    ['phone', 'スマホ', 'phone mobile スマホ', '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>'],
    ['monitor', 'PC・モニター', 'monitor pc desktop', '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>'],
    ['camera', 'カメラ', 'camera photo 写真', '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="14" r="3.5"/>'],
    ['video', '動画', 'video movie 動画', '<rect x="2" y="6" width="13" height="12" rx="2"/><path d="m15 10 7-3v10l-7-3"/>'],
    ['headphones', 'オーディオ', 'headphones audio 音', '<path d="M4 15v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="7" rx="1.5"/><rect x="17" y="14" width="4" height="7" rx="1.5"/>'],
    ['graduation', '学習', 'graduation study 学習 学校', '<path d="m12 4 10 5-10 5L2 9z"/><path d="M6 11.5V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-4.5M22 9v5"/>'],
    ['bulb', 'アイデア', 'lightbulb idea アイデア', '<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.4 1 2.3h6c0-.9.4-1.8 1-2.3A7 7 0 0 0 12 2z"/>'],
    ['rocket', 'ロケット', 'rocket launch', '<path d="M5 15c-1.5 1.2-2 5-2 5s3.8-.5 5-2M14 4c3-2 7-2 7-2s0 4-2 7l-8 8H7v-4z"/><circle cx="15" cy="9" r="2"/>'],
    ['target', '目標', 'target goal 目標', '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>'],
    ['trophy', 'トロフィー', 'trophy win 当選', '<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 5H4a1 1 0 0 0-1 1c0 2.8 2 4.5 4.5 4.7M17 5h3a1 1 0 0 1 1 1c0 2.8-2 4.5-4.5 4.7M12 14v4M8.5 21h7M10 18h4l.7 3H9.3z"/>'],
    ['dice', 'サイコロ・ガチャ', 'dice gacha ガチャ', '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.4" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.4" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.4" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.4" fill="currentColor"/>'],
    ['terminal', 'ターミナル', 'terminal shell cli', '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m6 9 3 3-3 3M12 15h6"/>'],
    ['shield', 'セキュリティ', 'shield security 安全', '<path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z"/><path d="m9 12 2 2 4-4"/>'],
    ['mail', 'メール', 'mail email メール', '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'],
    ['archive', 'アーカイブ', 'archive box 保管', '<rect x="2" y="4" width="20" height="5" rx="1"/><path d="M4 9v10a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9M10 13h4"/>'],
    ['pin', '場所', 'map pin location 場所', '<path d="M12 21s-7-5.5-7-11a7 7 0 0 1 14 0c0 5.5-7 11-7 11z"/><circle cx="12" cy="10" r="2.8"/>'],
    ['leaf', '自然', 'leaf nature 自然', '<path d="M5 19C5 10 12 4 20 4c0 8-5 15-14 15"/><path d="M5 19c2-5 5.5-8.5 10-10.5"/>'],
    ['coffee', '飲食', 'coffee food drink 飲食', '<path d="M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17M7 2v3M11 2v3"/>'],
    ['car', '車・移動', 'car drive 車', '<path d="M5 16 6.5 9.5A2 2 0 0 1 8.4 8h7.2a2 2 0 0 1 1.9 1.5L19 16"/><path d="M3 16h18v4h-2.5M3 20h2.5M8.5 20h7"/><circle cx="7" cy="17.5" r=".6" fill="currentColor"/><circle cx="17" cy="17.5" r=".6" fill="currentColor"/>'],
    ['activity', '健康・運動', 'activity health fitness 健康', '<path d="M3 12h4l2.5-6 4 12L16 12h5"/>'],
    ['moon', '夜・睡眠', 'moon night 夜', '<path d="M20 13.5A8.5 8.5 0 1 1 10.5 4a7 7 0 0 0 9.5 9.5z"/>'],
    ['trash', 'ゴミ箱', 'trash delete', '<path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15M10 11v6M14 11v6"/>'],
  ];
  const iconSvg = (id, size = 18) => {
    const found = ICONS.find(([key]) => key === id) || ICONS[0];
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${found[3]}</svg>`;
  };

  // ---------- state ----------
  const loadState = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
      return {
        folders: Array.isArray(raw.folders) ? raw.folders.filter(f => f && f.id && f.name) : [],
        assignments: raw.assignments && typeof raw.assignments === 'object' ? raw.assignments : {},
        order: Array.isArray(raw.order) ? raw.order.filter(k => typeof k === 'string') : [],
      };
    } catch {
      return { folders: [], assignments: {}, order: [] };
    }
  };
  let state = loadState();
  let stateRaw = localStorage.getItem(STORE_KEY) || '';
  const saveState = () => {
    stateRaw = JSON.stringify(state);
    localStorage.setItem(STORE_KEY, stateRaw);
    if (!applyingRemote) {
      localStorage.setItem(STORE_KEY + '-updated', new Date().toISOString());
      queueSyncPush();
    }
  };
  // Split panes each run this script with their own in-memory
  // state; without syncing, folder state differs per pane and a
  // stale pane overwrites newer changes (2026-12-23). Reload
  // from storage whenever another pane/window wrote it.
  const syncStateFromStorage = () => {
    try {
      const raw = localStorage.getItem(STORE_KEY) || '';
      if (raw && raw !== stateRaw) {
        stateRaw = raw;
        state = loadState();
        lastSignature = '';
        return true;
      }
    } catch { /* storage unavailable */ }
    return false;
  };
  const finePointer = () => {
    try { return !matchMedia('(hover:none),(pointer:coarse)').matches; }
    catch { return true; }
  };
  const folderById = id => state.folders.find(f => f.id === id);
  const newId = () => 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const validColor = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c.toLowerCase() : '#3da9fc';
  const hexToRgb = hex => {
    const n = parseInt(validColor(hex).slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const rgbToHex = (r, g, b) => '#' + [r, g, b]
    .map(v => Math.max(0, Math.min(255, Math.round(Number(v) || 0))).toString(16).padStart(2, '0')).join('');
  const hexToHsv = hex => {
    const [r, g, b] = hexToRgb(hex).map(v => v / 255);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    let h = 0;
    if (d) {
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
      if (h < 0) h += 360;
    }
    return { h, s: max ? d / max : 0, v: max };
  };
  const hsvToHex = ({ h, s, v }) => {
    const c = v * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = v - c;
    const seg = Math.floor(h / 60) % 6;
    const rgb = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][seg];
    return rgbToHex(...rgb.map(n => (n + m) * 255));
  };

  // ---------- styles ----------
  const style = document.createElement('style');
  style.id = 'mfo-style';
  style.textContent = `
    /* Design tokens: spacing 4/8/12/16/20/24/32, type 12/14/16/20,
       radius 8/12/16/20, motion 120/160/240ms. Colors are semantic
       tokens sampled from the host UI at runtime (see syncTheme). */
    :root{
      --mfo-surface:#262626; --mfo-raised:#2e2e2e; --mfo-field:#1f1f1f;
      --mfo-text:#f2f2f2; --mfo-text-2:rgba(242,242,242,.68); --mfo-text-3:rgba(242,242,242,.58);
      --mfo-border:rgba(242,242,242,.12); --mfo-hover:rgba(242,242,242,.08);
      --mfo-active:rgba(242,242,242,.13); --mfo-danger:#ff7b72;
      --mfo-shadow:0 4px 8px rgba(0,0,0,.18),0 16px 40px rgba(0,0,0,.32);
      --mfo-ease-out:cubic-bezier(.05,.7,.1,1); --mfo-ease-in:cubic-bezier(.3,0,.8,.15);
      --mfo-ease:cubic-bezier(.2,0,0,1);
    }
    .mfo-hidden{display:none!important}
    .mfo-header,.mfo-pop,.mfo-dialog,.mfo-picker{
      font-family:inherit;color:var(--mfo-text);-webkit-font-smoothing:antialiased}
    .mfo-header :focus-visible,.mfo-pop :focus-visible,.mfo-createbtn:focus-visible,.mfo-transferbtn:focus-visible,
    .mfo-dialog :focus-visible,.mfo-picker :focus-visible,.mfo-classify:focus-visible{
      outline:2px solid color-mix(in srgb,var(--mfo-text) 55%,transparent);outline-offset:1px}

    .mfo-folded{max-height:180px!important;overflow:hidden!important;position:relative;
      -webkit-mask-image:linear-gradient(to bottom,#000 62%,transparent 100%);
      mask-image:linear-gradient(to bottom,#000 62%,transparent 100%)}
    .mfo-fold-toggle{display:block;margin:6px 0 0 auto;border:0;background:transparent;
      color:var(--mfo-text-2);font-size:12px;cursor:pointer;padding:2px 4px}
    .mfo-fold-toggle:hover{color:var(--mfo-text)}

    .mfo-split-root{position:fixed;inset:0;z-index:2147482990;background:var(--mfo-surface);overflow:hidden}
    .mfo-pane{position:absolute;display:flex;flex-direction:column;box-sizing:border-box;
      border:1px solid var(--mfo-border);background:var(--mfo-surface);overflow:hidden}
    .mfo-pane-head{flex:none;height:34px;display:flex;align-items:center;gap:2px;
      padding:0 6px 0 12px;background:var(--mfo-raised);color:var(--mfo-text);
      font-size:13px;user-select:none}
    .mfo-pane-title{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;
      white-space:nowrap;cursor:grab;font-weight:600}
    .mfo-pane-title:active{cursor:grabbing}
    .mfo-pane-btn{flex:none;width:28px;height:28px;border:0;border-radius:8px;
      background:transparent;color:var(--mfo-text-2);cursor:pointer;font-size:14px}
    .mfo-pane-btn:hover{background:var(--mfo-hover);color:var(--mfo-text)}
    .mfo-pane-frame{flex:1;width:100%;border:0;background:var(--mfo-surface)}
    .mfo-split-root.mfo-dragging .mfo-pane-frame{pointer-events:none}
    .mfo-pane-divider{position:absolute;z-index:5;background:transparent}
    .mfo-pane-divider:hover{background:var(--mfo-hover)}
    .mfo-pane-zone{position:absolute;z-index:6;display:none;pointer-events:none;
      background:color-mix(in srgb,var(--mfo-text) 18%,transparent);
      border:2px solid color-mix(in srgb,var(--mfo-text) 45%,transparent);box-sizing:border-box}
    .mfo-pane-ghost{position:fixed;z-index:2147483006;pointer-events:none;
      background:var(--mfo-raised);color:var(--mfo-text);border-radius:10px;
      padding:6px 12px;font-size:13px;box-shadow:var(--mfo-shadow);opacity:.92}

    /* The one creation entry: folder icon left of the native new-chat + */
    .mfo-createbtn{flex:none;width:28px;height:28px;border:0;border-radius:8px;background:transparent;
      color:var(--mfo-text-2);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;
      padding:0;margin-right:4px;vertical-align:middle;
      transition:background 120ms var(--mfo-ease),color 120ms var(--mfo-ease)}
    .mfo-createbtn:hover{background:var(--mfo-hover);color:var(--mfo-text)}
    .mfo-transferbtn{flex:none;width:28px;height:28px;border:0;border-radius:8px;background:transparent;
      color:var(--mfo-text-2);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;
      padding:0;margin-right:2px;vertical-align:middle;
      transition:background 120ms var(--mfo-ease),color 120ms var(--mfo-ease)}
    .mfo-transferbtn:hover{background:var(--mfo-hover);color:var(--mfo-text)}
    .mfo-label-clone{display:flex;align-items:center;min-height:36px;padding:0 8px;
      font-size:13px;font-weight:600;color:var(--mfo-text-2)}
    .mfo-label-clone .mfo-label-text{flex:1}
    .mfo-plus-clone{flex:none;width:28px;height:28px;border:0;border-radius:8px;
      background:transparent;color:var(--mfo-text-2);cursor:pointer;font-size:18px}
    .mfo-plus-clone:hover{background:var(--mfo-hover);color:var(--mfo-text)}

    /* Folder header: neutral text, color lives on the icon tile only */
    .mfo-folder-rows{margin-left:12px;padding-left:4px;transition:opacity 140ms var(--mfo-ease);
      border-left:1px solid color-mix(in srgb,var(--mfo-folder-color,#888) 35%,transparent)}
    .mfo-folder-rows.mfo-fading{opacity:0}
    .mfo-ghost{position:fixed!important;z-index:2147483005;pointer-events:none;opacity:.88;
      background:var(--mfo-raised);border-radius:12px;box-shadow:var(--mfo-shadow);margin:0!important}
    /* Drop indicator is a boundary line between rows, not a row outline */
    .mfo-drop-before,.mfo-drop-after{position:relative}
    .mfo-drop-before::after,.mfo-drop-after::after{content:"";position:absolute;left:0;right:0;
      height:2px;border-radius:2px;background:var(--mfo-text-2);pointer-events:none;z-index:6}
    .mfo-drop-before::after{top:-1px}
    .mfo-drop-after::after{bottom:-1px}
    .mfo-header{display:flex;align-items:center;gap:6px;margin:0;padding:0 8px;width:100%;
      border-radius:12px;cursor:pointer;user-select:none;min-height:34px;box-sizing:border-box;
      transition:background 120ms var(--mfo-ease)}
    .mfo-header:hover{background:var(--mfo-hover)}
    .mfo-header.mfo-drop{background:color-mix(in srgb,var(--mfo-folder-color,#888) 16%,transparent);
      box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--mfo-folder-color,#888) 65%,transparent)}
    .mfo-chev{flex:none;width:11px;text-align:center;color:var(--mfo-text-3);font-size:12px;line-height:1;
      transform:rotate(90deg);transition:transform 160ms var(--mfo-ease)}
    .mfo-header.mfo-collapsed .mfo-chev{transform:rotate(0deg)}
    .mfo-icon-tile{flex:none;width:20px;height:20px;border-radius:8px;display:inline-flex;
      align-items:center;justify-content:center;
      color:var(--mfo-folder-color,#9a9a9a);
      background:color-mix(in srgb,var(--mfo-folder-color,#9a9a9a) 16%,transparent)}
    .mfo-header .mfo-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
      font-size:13px;font-weight:500;line-height:18px;color:var(--mfo-text)}
    .mfo-header .mfo-count{flex:none;margin-left:auto;font-size:11px;font-weight:500;color:var(--mfo-text-3);
      font-variant-numeric:tabular-nums;padding-right:4px}
    .mfo-header .mfo-menu-btn{flex:none;border:0;background:transparent;color:var(--mfo-text-2);cursor:pointer;
      width:24px;height:24px;border-radius:8px;opacity:0;font-size:14px;line-height:1;padding:0;
      transition:opacity 120ms var(--mfo-ease),background 120ms var(--mfo-ease)}
    .mfo-header:hover .mfo-menu-btn,.mfo-header:focus-within .mfo-menu-btn{opacity:1}
    .mfo-header .mfo-menu-btn:hover{background:var(--mfo-active);color:var(--mfo-text)}

    /* Chat rows inside a folder are indented under its header */
    .mfo-row{position:relative!important;transition:opacity 160ms var(--mfo-ease),transform 160ms var(--mfo-ease)}
    .mfo-row.mfo-leaving{opacity:0;transform:translateY(-4px)}
    .mfo-row.mfo-enter{animation:mfo-row-in 200ms var(--mfo-ease-out)}
    @keyframes mfo-row-in{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
    .mfo-classify{flex:none;width:0;height:28px;border:0;border-radius:8px;background:transparent;
      color:var(--mfo-text-2);cursor:pointer;padding:0;margin-left:0;overflow:hidden;
      display:inline-flex;align-items:center;justify-content:center;
      opacity:0;visibility:hidden;
      transition:width 120ms var(--mfo-ease),margin 120ms var(--mfo-ease),opacity 120ms var(--mfo-ease),visibility 120ms}
    .mfo-row:hover .mfo-classify{width:28px;margin-left:4px;opacity:1;visibility:visible}
    .mfo-classify:hover{background:var(--mfo-hover);color:var(--mfo-text)}


    /* Popover menus */
    .mfo-pop{position:fixed;z-index:2147483001;width:232px;padding:6px;border-radius:16px;
      background:var(--mfo-raised);border:1px solid var(--mfo-border);box-shadow:var(--mfo-shadow);
      font-size:13px;opacity:0;transform:scale(.97) translateY(-4px);
      transition:opacity 160ms var(--mfo-ease-out),transform 160ms var(--mfo-ease-out)}
    .mfo-pop.mfo-above{transform:scale(.97) translateY(4px)}
    .mfo-pop.mfo-open{opacity:1;transform:none}
    .mfo-pop.mfo-closing{opacity:0;transform:scale(.98);transition-duration:120ms;
      transition-timing-function:var(--mfo-ease-in)}
    .mfo-pop-title{padding:8px 12px 4px;font-size:12px;font-weight:600;letter-spacing:.04em;color:var(--mfo-text-3);
      overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .mfo-pop-item{display:flex;align-items:center;gap:8px;width:100%;min-height:34px;box-sizing:border-box;
      padding:4px 12px 4px 8px;border:0;border-radius:8px;background:transparent;color:var(--mfo-text);
      cursor:pointer;text-align:left;font-size:13px;line-height:18px;font-family:inherit;
      transition:background 120ms var(--mfo-ease)}
    .mfo-pop-item:hover{background:var(--mfo-hover)}
    .mfo-pop-item .mfo-pop-label{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .mfo-pop-item .mfo-check{flex:none;color:var(--mfo-text-2);font-size:14px}
    .mfo-pop-item.mfo-danger{color:var(--mfo-danger)}
    .mfo-pop-item.mfo-plain{padding-left:12px}
    .mfo-pop-sep{height:1px;background:var(--mfo-border);margin:8px 12px}

    /* Dialog */
    .mfo-overlay{position:fixed;inset:0;z-index:2147483002;background:rgba(0,0,0,.48);
      backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);
      display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box;
      opacity:0;transition:opacity 200ms var(--mfo-ease-out)}
    .mfo-overlay.mfo-open{opacity:1}
    .mfo-overlay.mfo-closing{opacity:0;transition-duration:160ms;transition-timing-function:var(--mfo-ease-in)}
    .mfo-dialog{width:min(400px,100%);max-height:calc(100vh - 48px);overflow:auto;border-radius:20px;
      padding:20px;background:var(--mfo-surface);border:1px solid var(--mfo-border);
      box-shadow:var(--mfo-shadow);box-sizing:border-box;
      transform:translateY(8px) scale(.98);transition:transform 240ms var(--mfo-ease-out)}
    .mfo-overlay.mfo-open .mfo-dialog{transform:none}
    .mfo-overlay.mfo-closing .mfo-dialog{transform:translateY(4px) scale(.99);
      transition-duration:160ms;transition-timing-function:var(--mfo-ease-in)}
    .mfo-dialog-head{display:flex;align-items:flex-start;gap:16px}
    .mfo-dialog-headings{flex:1;min-width:0}
    .mfo-dialog-title{font-size:17px;font-weight:600;line-height:24px;letter-spacing:-.01em}
    .mfo-dialog-sub{margin-top:2px;font-size:13px;line-height:18px;color:var(--mfo-text-2)}
    .mfo-x{flex:none;border:0;background:transparent;color:var(--mfo-text-2);cursor:pointer;
      font-size:20px;width:32px;height:32px;border-radius:8px;padding:0;line-height:1;
      transition:background 120ms var(--mfo-ease),color 120ms var(--mfo-ease)}
    .mfo-x:hover{background:var(--mfo-hover);color:var(--mfo-text)}
    .mfo-label{font-size:13px;font-weight:500;line-height:18px;margin:16px 0 6px}
    .mfo-namewrap{display:flex;align-items:stretch;height:40px;
      border:1px solid color-mix(in srgb,var(--mfo-text) 16%,transparent);
      border-radius:12px;overflow:hidden;background:var(--mfo-field)}
    /* Name field: no glow, no divider, no focus outline inside. */
    .mfo-nameinput:focus-visible,.mfo-iconbtn:focus-visible,
    .mfo-iconsearch:focus-visible,.mfo-hex:focus-visible,
    .mfo-rgb-row input:focus-visible{outline:none}
    .mfo-iconbtn{flex:none;width:40px;border:0;
      background:transparent;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;
      transition:background 120ms var(--mfo-ease)}
    .mfo-iconbtn:hover{background:var(--mfo-hover)}
    .mfo-iconbtn .mfo-icon-tile{width:24px;height:24px;border-radius:8px;background:transparent}
    .mfo-nameinput{flex:1;min-width:0;border:0;outline:0;background:transparent;color:var(--mfo-text);
      padding:0 12px 0 2px;font-size:15px;font-family:inherit}
    .mfo-nameinput::placeholder{color:var(--mfo-text-3)}
    .mfo-dialog-foot{display:flex;align-items:center;justify-content:flex-end;gap:8px;margin-top:24px}
    .mfo-btn{border:0;border-radius:999px;height:36px;padding:0 16px;font-size:13px;font-weight:600;
      cursor:pointer;font-family:inherit;transition:background 120ms var(--mfo-ease),opacity 120ms var(--mfo-ease)}
    .mfo-btn-cancel{background:transparent;color:var(--mfo-text-2)}
    .mfo-btn-cancel:hover{background:var(--mfo-hover);color:var(--mfo-text)}
    .mfo-btn-primary{background:var(--mfo-text);color:var(--mfo-surface)}
    .mfo-btn-primary:hover:not(:disabled){opacity:.88}
    .mfo-btn-primary:disabled{opacity:.32;cursor:default}

    /* Icon / color picker: wide popover below the name field.
       Left is a free-color surface (hue x saturation area, value
       slider, RGB/Hex fields, new/current preview), right is icons. */
    .mfo-picker{position:fixed;z-index:2147483003;width:min(680px,calc(100vw - 32px));box-sizing:border-box;
      padding:14px;border-radius:16px;background:var(--mfo-raised);border:1px solid var(--mfo-border);
      box-shadow:var(--mfo-shadow);opacity:0;transform:translateY(-4px) scale(.99);transform-origin:top center;
      transition:opacity 160ms var(--mfo-ease-out),transform 160ms var(--mfo-ease-out)}
    .mfo-picker.mfo-open{opacity:1;transform:none}
    .mfo-picker-grid{display:grid;grid-template-columns:304px minmax(0,1fr);gap:20px}
    @media (max-width:720px){.mfo-picker-grid{grid-template-columns:minmax(0,1fr)}.mfo-picker{max-height:calc(100vh - 32px);overflow:auto}.mfo-icons{grid-template-columns:repeat(6,1fr)}}
    .mfo-picker-label{font-size:11px;font-weight:600;letter-spacing:.04em;color:var(--mfo-text-3);margin:0 0 8px}
    .mfo-swatches{display:flex;gap:8px;margin-bottom:8px}
    .mfo-swatch{width:20px;height:20px;border-radius:50%;border:0;cursor:pointer;padding:0;flex:none;
      box-shadow:inset 0 0 0 1px rgba(127,127,127,.28);
      transition:transform 120ms var(--mfo-ease),box-shadow 120ms var(--mfo-ease)}
    .mfo-swatch:hover{transform:scale(1.12)}
    .mfo-swatch.mfo-sel{box-shadow:0 0 0 2px var(--mfo-raised),0 0 0 4px var(--mfo-text)}
    .mfo-colorrow{display:flex;gap:12px}
    .mfo-colorarea{position:relative;flex:1;height:110px;border-radius:8px;cursor:crosshair;
      touch-action:none;outline-offset:2px;
      background:
        linear-gradient(to top,rgba(128,128,128,.92),rgba(128,128,128,0) 72%),
        linear-gradient(to right,#f00 0%,#ff0 17%,#0f0 33%,#0ff 50%,#00f 67%,#f0f 83%,#f00 100%)}
    .mfo-colorarea-shade{position:absolute;inset:0;border-radius:8px;background:#000;pointer-events:none}
    .mfo-colorcursor{position:absolute;width:14px;height:14px;border-radius:50%;pointer-events:none;
      border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.45),0 1px 4px rgba(0,0,0,.4);
      transform:translate(-50%,-50%)}
    .mfo-valueslider{position:relative;flex:none;width:22px;height:110px;border-radius:8px;cursor:pointer;
      touch-action:none;outline-offset:2px;
      background:linear-gradient(to bottom,#fff,var(--mfo-slider-color,#3da9fc) 52%,#000)}
    .mfo-valuethumb{position:absolute;left:50%;width:28px;height:10px;border-radius:999px;pointer-events:none;
      border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.45),0 1px 4px rgba(0,0,0,.4);
      transform:translate(-50%,-50%)}
    .mfo-colorfields{display:grid;grid-template-columns:minmax(0,1fr) 72px;gap:12px;margin-top:12px}
    .mfo-rgb{display:grid;gap:6px}
    .mfo-rgb-row{display:grid;grid-template-columns:52px 88px;align-items:center;gap:12px;
      font-size:14px;color:var(--mfo-text-2)}
    .mfo-rgb-row input[type=number],.mfo-hex{height:28px;box-sizing:border-box;background:var(--mfo-field);
      color:var(--mfo-text);border:1px solid var(--mfo-border);border-radius:8px;padding:0 8px;
      font-size:14px;font-variant-numeric:tabular-nums;outline:0;width:100%}
    .mfo-hex{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px}
    .mfo-preview{display:grid;gap:6px;align-content:start;text-align:center}
    .mfo-preview-label{font-size:12px;color:var(--mfo-text-2)}
    .mfo-preview-box{height:28px;border-radius:8px;box-shadow:inset 0 0 0 1px var(--mfo-border)}
    .mfo-iconsearch{width:100%;height:32px;box-sizing:border-box;border:1px solid var(--mfo-border);
      border-radius:8px;background:var(--mfo-field);color:var(--mfo-text);padding:0 12px;
      font-size:14px;outline:0;font-family:inherit}
    .mfo-iconsearch::placeholder{color:var(--mfo-text-3)}
    .mfo-icons{display:grid;grid-template-columns:repeat(8,1fr);gap:4px;margin-top:8px}
    .mfo-iconchoice{height:34px;border:0;border-radius:8px;background:transparent;color:var(--mfo-text-2);
      cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;
      transition:background 120ms var(--mfo-ease),color 120ms var(--mfo-ease)}
    .mfo-iconchoice:hover{background:var(--mfo-hover);color:var(--mfo-text)}
    .mfo-iconchoice.mfo-sel{background:var(--mfo-active);color:var(--mfo-text);
      box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--mfo-text) 45%,transparent)}
    .mfo-icons-empty{grid-column:1/-1;padding:16px 0;text-align:center;font-size:14px;color:var(--mfo-text-3)}

    .mfo-transfer-text{width:100%;height:180px;box-sizing:border-box;resize:vertical;
      border:1px solid color-mix(in srgb,var(--mfo-text) 16%,transparent);border-radius:12px;
      background:var(--mfo-field);color:var(--mfo-text);padding:12px;margin-top:16px;
      font:16px/1.45 ui-monospace,SFMono-Regular,Menlo,monospace;outline:0}
    .mfo-sync-row{display:flex;gap:8px;margin-top:16px}
    .mfo-sync-profile{flex:1;min-width:0;height:40px;box-sizing:border-box;
      border:1px solid color-mix(in srgb,var(--mfo-text) 16%,transparent);border-radius:12px;
      background:var(--mfo-field);color:var(--mfo-text);padding:0 12px;font-size:16px;outline:0}
    .mfo-transfer-status{min-height:20px;margin-top:10px;font-size:13px;line-height:20px;color:var(--mfo-text-2)}
    .mfo-transfer-foot{flex-wrap:wrap}
    .mfo-transfer-foot .mfo-btn{height:40px}

    /* Touch devices have no hover: classification and folder menus
       must be visible and tappable without a pointer hovering first.
       Drag stays mouse/pen-only; tap the folder button and pick. */
    @media (hover:none),(pointer:coarse){
      .mfo-classify{width:36px;height:36px;margin-left:2px;opacity:1;visibility:visible}
      .mfo-header{min-height:40px}
      .mfo-header .mfo-menu-btn{width:36px;height:36px;opacity:1}
      .mfo-createbtn,.mfo-transferbtn,.mfo-plus-clone{width:36px;height:36px}
      .mfo-label-clone{min-height:40px}
      .mfo-pop{width:min(300px,calc(100vw - 24px))}
      .mfo-pop-item{min-height:44px;font-size:15px}
      .mfo-overlay{padding:12px}
      .mfo-dialog{padding:16px}
      .mfo-btn{height:44px;padding:0 18px}
      .mfo-x{width:40px;height:40px}
    }

    @media (prefers-reduced-motion:reduce){
      .mfo-pop,.mfo-overlay,.mfo-dialog,.mfo-picker,.mfo-row,.mfo-chev,.mfo-classify,
      .mfo-swatch{transition:none!important;animation:none!important}
    }
  `;
  document.head.appendChild(style);

  const el = (tag, className, html) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (html != null) node.innerHTML = html;
    return node;
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- theme: sample the host UI, derive semantic tokens ----------
  const parseColor = value => {
    const m = String(value || '').match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const parts = m[1].split(/[,\s/]+/).filter(Boolean).map(Number);
    if (parts.length < 3 || parts.some(Number.isNaN)) return null;
    if (parts.length > 3 && parts[3] === 0) return null;
    return parts.slice(0, 3);
  };
  const luminance = ([r, g, b]) => {
    const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const rgbStr = ([r, g, b], alpha) => alpha == null
    ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha})`;

  const pinnedPanels = new WeakSet();
  function pinPanelBackgrounds() {
    const dark = document.documentElement.dataset.mfoTheme !== 'light';
    const want = dark ? 'rgb(24, 24, 25)' : 'rgb(247, 247, 247)';
    const pin = start => {
      let node = start;
      while (node && node !== document.body) {
        if (pinnedPanels.has(node)) return;
        const bg = getComputedStyle(node).backgroundColor;
        if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') {
          if (node.style.backgroundColor !== want) node.style.backgroundColor = want;
          pinnedPanels.add(node);
          return;
        }
        node = node.parentElement;
      }
    };
    const label = [...document.querySelectorAll('h3')]
      .find(h => /サイドチャット|Side chats/.test(h.textContent));
    if (label) pin(label);
    pin(document.elementFromPoint(35, Math.floor(innerHeight / 2)));
  }

  function syncTheme(container) {
    const root = document.documentElement;
    // Fixed palette per declared theme. Sampling the host background
    // made our colors shift with the sidebar panel state.
    const declared = (root.className + ' ' + (root.dataset.theme || '')).toLowerCase();
    let dark;
    if (/(^|[^a-z])dark([^a-z]|$)/.test(declared)) dark = true;
    else if (/(^|[^a-z])light([^a-z]|$)/.test(declared)) dark = false;
    else dark = matchMedia('(prefers-color-scheme: dark)').matches;
    const bg = dark ? [23, 23, 23] : [247, 247, 247];

    const text = dark ? [242, 242, 242] : [28, 28, 28];
    const white = [255, 255, 255];
    const black = [0, 0, 0];
    const surface = dark ? mix(bg, white, 0.055) : mix(bg, white, 0.65);
    const raised = dark ? mix(bg, white, 0.10) : white;
    const field = dark ? mix(surface, black, 0.28) : mix(surface, black, 0.045);

    const vars = {
      '--mfo-surface': rgbStr(surface),
      '--mfo-raised': rgbStr(raised),
      '--mfo-field': rgbStr(field),
      '--mfo-text': rgbStr(text),
      '--mfo-text-2': rgbStr(text, dark ? 0.68 : 0.66),
      '--mfo-text-3': rgbStr(text, dark ? 0.58 : 0.62),
      '--mfo-border': rgbStr(text, dark ? 0.12 : 0.11),
      '--mfo-hover': rgbStr(text, dark ? 0.08 : 0.055),
      '--mfo-active': rgbStr(text, dark ? 0.13 : 0.09),
      '--mfo-danger': dark ? '#ff7b72' : '#d92d20',
      '--mfo-shadow': dark
        ? '0 4px 8px rgba(0,0,0,.20),0 16px 40px rgba(0,0,0,.36)'
        : '0 4px 8px rgba(0,0,0,.06),0 16px 40px rgba(0,0,0,.14)',
    };
    for (const [key, value] of Object.entries(vars)) {
      if (root.style.getPropertyValue(key) !== value) root.style.setProperty(key, value);
    }
    const themeName = dark ? 'dark' : 'light';
    if (root.dataset.mfoTheme !== themeName) root.dataset.mfoTheme = themeName;
    // Pin the sidebar panel background to the page background so the
    // pinned and unpinned states look identical.
    const label = [...document.querySelectorAll('h3')]
      .find(h => /サイドチャット|Side chats/.test(h.textContent));
    const want = dark ? 'rgb(24, 24, 25)' : 'rgb(247, 247, 247)';
    const pinBg = start => {
      let node = start;
      while (node && node !== document.body) {
        const panelBg = getComputedStyle(node).backgroundColor;
        if (panelBg && panelBg !== 'rgba(0, 0, 0, 0)' && panelBg !== 'transparent') {
          if (node.style.backgroundColor !== want) node.style.backgroundColor = want;
          return;
        }
        node = node.parentElement;
      }
    };
    if (label) pinBg(label);
    // The left icon rail has its own lighter background; pin it too.
    pinBg(document.elementFromPoint(35, Math.floor(innerHeight / 2)));
  }

  // ---------- popover ----------
  let pop = null;
  const closePop = animate => {
    if (!pop) return;
    const node = pop;
    pop = null;
    if (animate) {
      node.classList.remove('mfo-open');
      node.classList.add('mfo-closing');
      setTimeout(() => node.remove(), 130);
    } else {
      node.remove();
    }
  };
  const openPop = (anchorRect, build) => {
    closePop(false);
    syncTheme(null);
    pop = el('div', 'mfo-pop');
    pop.dataset.mfoUi = '1';
    pop.setAttribute('role', 'menu');
    build(pop);
    document.body.appendChild(pop);
    const r = pop.getBoundingClientRect();
    const left = Math.max(12, Math.min(anchorRect.left, innerWidth - r.width - 12));
    const above = anchorRect.bottom + r.height + 16 > innerHeight && anchorRect.top > r.height + 16;
    pop.style.left = left + 'px';
    pop.style.top = (above ? anchorRect.top - r.height - 6 : anchorRect.bottom + 6) + 'px';
    if (above) pop.classList.add('mfo-above');
    const originX = Math.max(16, Math.min(anchorRect.left + 16 - left, r.width - 16));
    pop.style.transformOrigin = `${originX}px ${above ? 'bottom' : 'top'}`;
    requestAnimationFrame(() => pop && pop.classList.add('mfo-open'));
    return pop;
  };
  document.addEventListener('pointerdown', e => {
    if (pop && !pop.contains(e.target)) closePop(true);
  }, true);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closePop(true);
  });

  // ---------- chat row detection ----------
  const isVisible = node => {
    const r = node.getBoundingClientRect();
    if (r.width < 40 || r.height < 18 || r.height > 110) return false;
    const cs = getComputedStyle(node);
    return cs.display !== 'none' && cs.visibility !== 'hidden';
  };
  const firstLine = text => (text || '').split('\n').map(s => s.trim()).filter(Boolean)[0] || '';
  const rowTitle = node =>
    firstLine(node.querySelector('span.truncate, .truncate')?.textContent || node.textContent);

  function detectRows() {
    const anchors = [...document.querySelectorAll('a[href]')].filter(a => {
      // Classified rows live inside our folder section; they are still
      // chat rows and must stay detectable, or a rebuild would drop them.
      if (a.closest('[data-mfo-ui]') && !a.closest('.mfo-folders')) return false;
      let url;
      try { url = new URL(a.getAttribute('href'), location.href); } catch { return false; }
      if (url.origin !== location.origin) return false;
      if (EXCLUDED_PATH.test(url.pathname)) return false;
      if (url.pathname === '/' || url.pathname === '/chat') return false;
      const title = firstLine(a.textContent);
      if (!title || title.length > 110) return false;
      if (NAV_LABELS.has(title.toLowerCase())) return false;
      if (a.closest('main, header, form')) return false;
      if (a.closest('.mfo-row.mfo-hidden')) return true;
      const r = a.getBoundingClientRect();
      if (r.left > 360 || r.width < 90 || r.width > 520) return false;
      return isVisible(a);
    });

    // UUID を含むリンクがあれば、それだけをチャットとみなす（誤検出防止）
    const uuidAnchors = anchors.filter(a => UUID_RE.test(a.getAttribute('href') || ''));
    const chosen = uuidAnchors.length >= 1 ? uuidAnchors : anchors;

    const rows = [];
    const seen = new Set();
    for (const a of chosen) {
      const url = new URL(a.getAttribute('href'), location.href);
      const key = url.pathname + url.search;
      if (seen.has(key)) continue;
      seen.add(key);
      // 行らしい祖先まで登る（高さが跳ね上がる手前で止める）
      let unit = a;
      for (let i = 0; i < 5; i++) {
        const parent = unit.parentElement;
        if (!parent || parent === document.body) break;
        // Never climb into our own folder section: the row unit is the
        // native row, not the folder block containing it.
        if (parent.dataset.mfoUi || parent.dataset.mfoFolderRows ||
            parent.classList.contains('mfo-folder-block')) break;
        const pr = parent.getBoundingClientRect();
        if (pr.height > 92 || pr.width > 560 || pr.left > 560) break;
        const linksInside = [...parent.querySelectorAll('a[href]')]
          .filter(x => chosen.includes(x)).length;
        if (linksInside > 1) break;
        unit = parent;
      }
      rows.push({ unit, anchor: a, key, title: firstLine(a.textContent) });
    }

    if (rows.length >= 1) return rows;

    // フォールバック: リンクでない行。実DOMのチャット行は
    // div.group/nav-row。広いセレクタはスペース／ゴール等の
    // 無関係な行まで拾って並び替えを壊すので、nav-row が
    // 1件も無いときだけ使う。
    // No broad fallback: with the sidebar closed there are no
    // nav-rows, and a role=button sweep adopts conversation
    // elements, dragging the folder headers into the chat column
    // (2026-12-23: headers at left317 w490, rows=0).
    const navRows = [...document.querySelectorAll('div[class*="group/nav-row"]')];
    const fallback = navRows
      .filter(node => {
        // Our own headers/menus are role=button too; never treat them as
        // chat rows. Classified native rows inside the folder section
        // carry .mfo-row and stay detectable.
        if (node.dataset.mfoUi || node.closest('.mfo-header, .mfo-pop, .mfo-dialog, .mfo-picker')) return false;
        if (node.closest('[data-mfo-ui]') && !node.classList.contains('mfo-row') &&
            !(node.closest('.mfo-folders') &&
              (node.className || '').includes('group/nav-row'))) return false;
        if (node.closest('main, header, form')) return false;
        const title = rowTitle(node);
        if (!title || title.length > 110 || NAV_LABELS.has(title.toLowerCase())) return false;
        if (node.classList.contains('mfo-row') &&
            node.classList.contains('mfo-hidden')) return true;
        const r = node.getBoundingClientRect();
        return r.left <= 360 && r.width >= 140 && r.width <= 520 &&
          r.height >= 26 && r.height <= 80 && r.top >= 48 && isVisible(node);
      })
      // 入れ子で二重に拾ったら外側だけ残す
      .filter((node, _i, all) => !all.some(other => other !== node && other.contains(node)));
    const seenTitle = new Set();
    for (const node of fallback) {
      const title = rowTitle(node);
      if (seenTitle.has(title)) continue;
      seenTitle.add(title);
      rows.push({ unit: node, anchor: node, key: 'title:' + title, title });
    }
    return rows;
  }

  function listContainer(rows) {
    if (!rows.length) return null;
    let container = rows[0].unit.parentElement;
    if (!container) return null;
    // 全行を含む最小の祖先まで登る
    while (container && container !== document.body &&
           !rows.every(r => container.contains(r.unit))) {
      container = container.parentElement;
    }
    if (!container || container === document.body) return rows[0].unit.parentElement;
    // 全行を含む子があればそこまで降りる（リスト本体に寄せる）
    for (;;) {
      const child = [...container.children].find(c =>
        !c.dataset.mfoUi && rows.every(r => c.contains(r.unit)) &&
        !rows.some(r => r.unit === c));
      if (!child) break;
      container = child;
    }
    return container;
  }

  const assignedFolderId = row => {
    const exact = state.assignments[row.key] || state.assignments['title:' + row.title];
    if (exact) return exact;
    for (const [key, fid] of Object.entries(state.assignments)) {
      if (!key.startsWith('title:')) continue;
      const stored = key.slice(6);
      if (stored.startsWith(row.title) &&
          /^(\d+[mhdw]|\d+分|\d+時間|\d+日|[月火水木金土日]|\d+月\d+日)$/.test(stored.slice(row.title.length))) {
        return fid;
      }
    }
    return null;
  };

  // Pointer-based dragging (HTML5 drag is unreliable on native rows:
  // React re-renders reset draggable and handlers swallow dragstart).
  // ---------- drag and drop (pointer-based) ----------
  let dragState = null;
  function clearDropMarks() {
    document.querySelectorAll('.mfo-drop-before, .mfo-drop-after, .mfo-drop')
      .forEach(n => n.classList.remove('mfo-drop-before', 'mfo-drop-after', 'mfo-drop'));
  }
  function performChatDrop(key, title, target, after) {
    if (!key || !target) return;
    if (target.classList.contains('mfo-header')) {
      const fid = target.dataset.mfoHeader;
      if (fid) assign(key, title, fid);
      return;
    }
    if (target.classList.contains('mfo-row')) {
      const targetKey = target.dataset.mfoKey;
      if (!targetKey || targetKey === key) return;
      if (!state.order.length) {
        state.order = [...document.querySelectorAll('.mfo-row')]
          .map(n => n.dataset.mfoKey).filter(Boolean);
      }
      state.order = state.order.filter(k => k !== key);
      let to = state.order.indexOf(targetKey);
      if (to < 0) { state.order.push(targetKey); to = state.order.length - 1; }
      state.order.splice(after ? to + 1 : to, 0, key);
      assign(key, title, assignedFolderId({ key: targetKey, title: target.dataset.mfoTitle }));
      return;
    }
    // Side-chat label row: back to the native list.
    assign(key, title, null);
  }
  function performFolderDrop(folderId, targetHeader, after) {
    if (!folderId || !targetHeader) return;
    const targetId = targetHeader.dataset.mfoHeader;
    if (!targetId || targetId === folderId) return;
    const from = state.folders.findIndex(f => f.id === folderId);
    if (from < 0) return;
    const [moved] = state.folders.splice(from, 1);
    let to = state.folders.findIndex(f => f.id === targetId);
    if (after) to += 1;
    state.folders.splice(to, 0, moved);
    saveState();
    lastSignature = '';
    apply();
  }
  function isValidDropTarget(kind, payload, target) {
    if (kind === 'folder') {
      return target.classList.contains('mfo-header') &&
        target.dataset.mfoHeader !== payload.id;
    }
    if (target.classList.contains('mfo-header')) {
      return assignedFolderId({ key: payload.key, title: payload.title }) !==
        target.dataset.mfoHeader;
    }
    if (target.classList.contains('mfo-row')) {
      return !!target.dataset.mfoKey && target.dataset.mfoKey !== payload.key &&
        !/^(メイン\s*チャット|Main chat)$/i.test(target.dataset.mfoTitle || '');
    }
    return assignedFolderId({ key: payload.key, title: payload.title }) !== null;
  }
  function bindPointerDrag(node, kind, getPayload) {
    node.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.pointerType === 'touch') return;
      if (e.target.closest('.mfo-classify, .mfo-menu-btn, button')) return;
      const startX = e.clientX;
      const startY = e.clientY;
      const payload = getPayload();
      let ghost = null;
      let target = null;
      let after = false;
      const move = ev => {
        if (!ghost) {
          if (Math.hypot(ev.clientX - startX, ev.clientY - startY) < 6) return;
          const r = node.getBoundingClientRect();
          ghost = node.cloneNode(true);
          ghost.classList.remove('mfo-row', 'mfo-header', 'mfo-drop', 'mfo-drop-before', 'mfo-drop-after');
          ghost.classList.add('mfo-ghost');
          ghost.style.width = r.width + 'px';
          ghost.style.height = r.height + 'px';
          ghost.style.left = r.left + 'px';
          ghost.style.top = r.top + 'px';
          document.body.appendChild(ghost);
          dragState = { kind, payload };
        }
        ghost.style.transform = `translate(${ev.clientX - startX}px, ${ev.clientY - startY}px)`;
        clearDropMarks();
        const under = document.elementFromPoint(ev.clientX, ev.clientY);
        target = under?.closest(kind === 'folder' ? '.mfo-header' : '.mfo-header, .mfo-row') || null;
        if (!target && kind === 'chat') {
          const label = findSideLabelRow();
          if (label && under && label.contains(under)) target = label;
        }
        if (target && target !== node && isValidDropTarget(kind, payload, target)) {
          const r = target.getBoundingClientRect();
          after = ev.clientY > r.top + r.height / 2;
          if (kind === 'chat' && target.classList.contains('mfo-header')) {
            target.classList.add('mfo-drop');
          } else {
            target.classList.toggle('mfo-drop-before', !after);
            target.classList.toggle('mfo-drop-after', after);
          }
        } else {
          target = null;
        }
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        if (!ghost) return;
        ghost.remove();
        clearDropMarks();
        dragState = null;
        const suppress = ev => { ev.preventDefault(); ev.stopPropagation(); };
        window.addEventListener('click', suppress, { capture: true, once: true });
        setTimeout(() => window.removeEventListener('click', suppress, { capture: true }), 50);
        if (!target) return;
        if (kind === 'folder') performFolderDrop(payload.id, target, after);
        else performChatDrop(payload.key, payload.title, target, after);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    });
  }

  // ---------- rendering ----------
  let lastSignature = '';
  let lastParts = null;
  let applying = false;

  function headerNode(folder, count) {
    const header = el('div', 'mfo-header' + (folder.collapsed ? ' mfo-collapsed' : ''));
    header.dataset.mfoUi = '1';
    header.dataset.mfoHeader = folder.id;
    const color = validColor(folder.color);
    header.style.setProperty('--mfo-folder-color', color);
    header.setAttribute('role', 'button');
    header.setAttribute('aria-expanded', String(!folder.collapsed));
    header.innerHTML =
      `<span class="mfo-chev">›</span>` +
      `<span class="mfo-icon-tile" data-mfo-icon="${esc(folder.icon)}">${iconSvg(folder.icon, 15)}</span>` +
      `<span class="mfo-name">${esc(folder.name)}</span>` +
      `<span class="mfo-count">${count}</span>` +
      `<button class="mfo-menu-btn" title="フォルダメニュー" aria-label="フォルダメニュー">⋯</button>`;
    header.addEventListener('click', e => {
      if (e.target.closest('.mfo-menu-btn')) return;
      folder.collapsed = !folder.collapsed;
      saveState();
      lastSignature = '';
      apply();
    });
    const menuBtn = header.querySelector('.mfo-menu-btn');
    if (menuBtn) menuBtn.addEventListener('click', e => {
      e.stopPropagation();
      openFolderMenu(folder, menuBtn.getBoundingClientRect());
    });
    header.addEventListener('contextmenu', e => {
      e.preventDefault();
      openFolderMenu(folder, { left: e.clientX, top: e.clientY, bottom: e.clientY });
    });
    header.draggable = finePointer();
    bindPointerDrag(header, 'folder', () => ({ id: folder.id }));
    header.addEventListener('dragstart', e => {
      if (e.target.closest('.mfo-menu-btn')) { e.preventDefault(); return; }
      e.dataTransfer.setData('text/mfo-folder', folder.id);
      e.dataTransfer.effectAllowed = 'move';
    });
    header.addEventListener('dragover', e => {
      const types = [...(e.dataTransfer?.types || [])];
      if (types.includes('text/mfo-folder')) {
        e.preventDefault();
        const r = header.getBoundingClientRect();
        const after = e.clientY > r.top + r.height / 2;
        header.classList.toggle('mfo-drop-before', !after);
        header.classList.toggle('mfo-drop-after', after);
      } else if (types.includes('text/mfo-chat')) {
        e.preventDefault();
        header.classList.add('mfo-drop');
      }
    });
    header.addEventListener('dragleave', () =>
      header.classList.remove('mfo-drop', 'mfo-drop-before', 'mfo-drop-after'));
    header.addEventListener('drop', e => {
      e.preventDefault();
      const after = header.classList.contains('mfo-drop-after');
      header.classList.remove('mfo-drop', 'mfo-drop-before', 'mfo-drop-after');
      const folderId = e.dataTransfer.getData('text/mfo-folder');
      if (folderId && folderId !== folder.id) {
        const from = state.folders.findIndex(f => f.id === folderId);
        if (from < 0) return;
        const [moved] = state.folders.splice(from, 1);
        let to = state.folders.findIndex(f => f.id === folder.id);
        if (after) to += 1;
        state.folders.splice(to, 0, moved);
        saveState();
        lastSignature = '';
        apply();
        return;
      }
      const key = e.dataTransfer.getData('text/mfo-chat') || e.dataTransfer.getData('text/plain');
      const title = e.dataTransfer.getData('text/mfo-title');
      if (!key) return;
      assign(key, title, folder.id);
    });
    return header;
  }

  function assign(key, title, folderId) {
    if (folderId) {
      state.assignments[key] = folderId;
      if (title) state.assignments['title:' + title] = folderId;
    } else {
      delete state.assignments[key];
      if (title) delete state.assignments['title:' + title];
    }
    saveState();
    lastSignature = '';
    apply();
  }

  function openClassifyMenu(row, rect) {
    const current = assignedFolderId(row);
    openPop(rect, popNode => {
      popNode.appendChild(el('div', 'mfo-pop-title', 'フォルダへ移動'));
      for (const folder of state.folders) {
        const item = el('button', 'mfo-pop-item');
        item.innerHTML = `<span class="mfo-icon-tile" style="--mfo-folder-color:${validColor(folder.color)}">${iconSvg(folder.icon, 15)}</span>` +
          `<span class="mfo-pop-label">${esc(folder.name)}</span>` +
          (current === folder.id ? '<span class="mfo-check">✓</span>' : '');
        item.addEventListener('click', () => { closePop(); assign(row.key, row.title, folder.id); });
        popNode.appendChild(item);
      }
      if (state.folders.length) popNode.appendChild(el('div', 'mfo-pop-sep'));
      const none = el('button', 'mfo-pop-item');
      none.innerHTML = `<span class="mfo-icon-tile" style="--mfo-folder-color:#9a9a9a">${iconSvg('chat', 15)}</span><span class="mfo-pop-label">サイドチャットへ戻す</span>` +
        (!current ? '<span class="mfo-check">✓</span>' : '');
      none.addEventListener('click', () => { closePop(); assign(row.key, row.title, null); });
      popNode.appendChild(none);
      if (!inIframe) {
        popNode.appendChild(el('div', 'mfo-pop-sep'));
        const split = el('button', 'mfo-pop-item mfo-plain',
          '<span class="mfo-pop-label">分割で開く</span>');
        split.addEventListener('click', () => { closePop(); openSplit(row); });
        popNode.appendChild(split);
        const win = el('button', 'mfo-pop-item mfo-plain',
          '<span class="mfo-pop-label">新規ウィンドウで開く</span>');
        win.addEventListener('click', () => { closePop(); openInNewWindow(row); });
        popNode.appendChild(win);
      }
    });
  }

  function openFolderMenu(folder, rect) {
    openPop(rect, popNode => {
      const add = (label, fn, danger) => {
        const item = el('button', 'mfo-pop-item mfo-plain' + (danger ? ' mfo-danger' : ''), `<span class="mfo-pop-label">${esc(label)}</span>`);
        item.addEventListener('click', () => { closePop(); fn(); });
        popNode.appendChild(item);
      };
      add('編集', () => openFolderDialog(folder, null));
      add('上へ移動', () => moveFolder(folder.id, -1));
      add('下へ移動', () => moveFolder(folder.id, 1));
      popNode.appendChild(el('div', 'mfo-pop-sep'));
      add('削除', () => {
        if (!confirm(`フォルダ「${folder.name}」を削除する？\n中のチャットはサイドチャット一覧に戻る。`)) return;
        state.folders = state.folders.filter(f => f.id !== folder.id);
        for (const k of Object.keys(state.assignments)) {
          if (state.assignments[k] === folder.id) delete state.assignments[k];
        }
        saveState(); lastSignature = ''; apply();
      }, true);
    });
  }

  function moveFolder(id, dir) {
    const i = state.folders.findIndex(f => f.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= state.folders.length) return;
    [state.folders[i], state.folders[j]] = [state.folders[j], state.folders[i]];
    saveState(); lastSignature = ''; apply();
  }

  // ---------- data transfer (Windows <-> iOS, staged sync) ----------
  // The same userscript runs in Tampermonkey (Windows) and Safari +
  // Userscripts (iOS), but localStorage does not cross devices.
  // Export/import is a JSON copy-paste; automatic sync is a later
  // stage only if classifying on iOS becomes frequent.
  function sanitizeState(raw) {
    const src = raw && typeof raw === 'object'
      ? (raw.state && typeof raw.state === 'object' ? raw.state : raw)
      : null;
    if (!src || !Array.isArray(src.folders)) return null;
    const iconIds = new Set(ICONS.map(([id]) => id));
    const seenIds = new Set();
    const folders = [];
    for (const f of src.folders) {
      if (!f || typeof f !== 'object') continue;
      const id = String(f.id || '').trim().slice(0, 80);
      const name = String(f.name || '').trim().slice(0, 60);
      if (!id || !name || seenIds.has(id)) continue;
      seenIds.add(id);
      folders.push({
        id,
        name,
        color: validColor(f.color),
        icon: iconIds.has(f.icon) ? f.icon : 'folder',
        collapsed: !!f.collapsed,
      });
    }
    const assignments = {};
    if (src.assignments && typeof src.assignments === 'object') {
      for (const [key, folderId] of Object.entries(src.assignments)) {
        if (typeof key === 'string' && key && seenIds.has(folderId)) {
          assignments[key.slice(0, 300)] = folderId;
        }
      }
    }
    const order = [];
    if (Array.isArray(src.order)) {
      for (const key of src.order) {
        if (typeof key === 'string' && key && !order.includes(key)) {
          order.push(key.slice(0, 300));
        }
      }
    }
    return { folders, assignments, order };
  }


  // ---------- automatic sync (tailnet server) ----------
  // Config: window.__folderSync (injected by WebProfiles) or
  // localStorage 'muse-folder-sync' {url, profile} set in the
  // transfer dialog. Last-write-wins by updatedAt; an empty state
  // never overwrites a non-empty one (server enforces too).
  let applyingRemote = false;
  let syncTimer = null;
  const syncConfig = () => {
    try {
      const c = window.__folderSync
        || JSON.parse(localStorage.getItem('muse-folder-sync') || 'null');
      if (c && c.url && c.profile) return c;
    } catch { /* no config */ }
    return null;
  };
  const syncEndpoint = () => {
    const c = syncConfig();
    return c ? c.url.replace(/\/$/, '') + '/folders/' + encodeURIComponent(c.profile) : null;
  };
  async function syncPull() {
    const url = syncEndpoint();
    if (!url) return;
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) return;
      const remote = await res.json();
      const localUpdated = localStorage.getItem(STORE_KEY + '-updated') || '';
      if (!remote.updatedAt || remote.updatedAt <= localUpdated) return;
      const next = sanitizeState(remote);
      if (!next || (!next.folders.length && state.folders.length)) return;
      applyingRemote = true;
      state = next;
      saveState();
      applyingRemote = false;
      localStorage.setItem(STORE_KEY + '-updated', remote.updatedAt);
      lastSignature = '';
      apply();
    } catch { /* offline / not on tailnet */ }
  }
  async function syncPush() {
    const url = syncEndpoint();
    if (!url || !state.folders.length) return;
    const updatedAt = localStorage.getItem(STORE_KEY + '-updated')
      || new Date().toISOString();
    try {
      const res = await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ updatedAt, state }),
      });
      if (res.status === 409) syncPull();
    } catch { /* offline / not on tailnet */ }
  }
  function queueSyncPush() {
    if (!syncConfig()) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(syncPush, 2000);
  }

  function exportText() {
    return JSON.stringify({
      app: 'muse-chat-folders',
      version: 1,
      exportedAt: new Date().toISOString(),
      state,
    }, null, 2);
  }

  function openTransferDialog() {
    document.querySelector('.mfo-overlay')?.remove();
    syncTheme(null);
    const returnFocus = document.activeElement;
    const overlay = el('div', 'mfo-overlay');
    overlay.dataset.mfoUi = '1';
    const dialog = el('div', 'mfo-dialog');
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-label', 'フォルダデータ移行');
    dialog.innerHTML = `
      <div class="mfo-dialog-head">
        <div class="mfo-dialog-headings">
          <div class="mfo-dialog-title">フォルダデータ移行</div>
          <div class="mfo-dialog-sub">WindowsとiOSで同じフォルダを使うためのJSON。チャット名を含むので、送り先に注意。</div>
        </div>
        <button class="mfo-x" aria-label="閉じる">×</button>
      </div>
      <div class="mfo-sync-row">
        <input class="mfo-sync-profile" type="text" placeholder="同期プロファイル名（例: みゅー）" aria-label="同期プロファイル名">
        <button class="mfo-btn mfo-btn-cancel mfo-sync-save">自動同期を設定</button>
      </div>
      <textarea class="mfo-transfer-text" spellcheck="false" aria-label="フォルダデータJSON"></textarea>
      <div class="mfo-transfer-status" role="status"></div>
      <div class="mfo-dialog-foot mfo-transfer-foot">
        <button class="mfo-btn mfo-btn-cancel mfo-transfer-reset">現在のデータ</button>
        <button class="mfo-btn mfo-btn-cancel mfo-transfer-copy">コピー</button>
        <button class="mfo-btn mfo-btn-primary mfo-transfer-import">読み込む</button>
      </div>`;
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add('mfo-open'));

    const text = dialog.querySelector('.mfo-transfer-text');
    const status = dialog.querySelector('.mfo-transfer-status');
    const showCurrent = () => {
      text.value = exportText();
      status.textContent = `現在：フォルダ${state.folders.length}件・分類${Object.keys(state.assignments).length}件。コピーして、もう一方で貼り付けて読み込む。`;
    };
    showCurrent();

    let closing = false;
    const close = () => {
      if (closing) return;
      closing = true;
      overlay.classList.remove('mfo-open');
      overlay.classList.add('mfo-closing');
      setTimeout(() => overlay.remove(), 170);
      if (returnFocus && returnFocus.focus) returnFocus.focus();
    };
    dialog.querySelector('.mfo-x').addEventListener('click', close);
    overlay.addEventListener('pointerdown', e => {
      if (e.target === overlay) close();
    });
    overlay.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      close();
    });
    const syncInput = dialog.querySelector('.mfo-sync-profile');
    const existingSync = syncConfig();
    if (existingSync) syncInput.value = existingSync.profile;
    dialog.querySelector('.mfo-sync-save')
      .addEventListener('click', () => {
        const profile = syncInput.value.trim();
        if (!profile) {
          status.textContent = '同期プロファイル名を入れて。';
          return;
        }
        localStorage.setItem('muse-folder-sync', JSON.stringify({
          url: 'https://9800x3d-4070tis.tailbd3cd2.ts.net',
          profile,
        }));
        status.textContent = `自動同期を設定した（${profile}）。今すぐ同期する。`;
        syncPull().then(() => syncPush());
      });
    dialog.querySelector('.mfo-transfer-reset')
      .addEventListener('click', showCurrent);
    dialog.querySelector('.mfo-transfer-copy')
      .addEventListener('click', async () => {
        text.focus();
        text.select();
        try {
          await navigator.clipboard.writeText(text.value);
          status.textContent = 'コピーした。もう一方のブラウザで貼り付けて「読み込む」。';
        } catch {
          let copied = false;
          try { copied = document.execCommand('copy'); } catch { copied = false; }
          status.textContent = copied
            ? 'コピーした。もう一方のブラウザで貼り付けて「読み込む」。'
            : '自動コピーできなかった。選択済みのJSONを手動でコピーして。';
        }
      });
    dialog.querySelector('.mfo-transfer-import')
      .addEventListener('click', () => {
        let parsed;
        try {
          parsed = JSON.parse(text.value);
        } catch {
          status.textContent = 'JSONとして読めなかった。貼り付けが途中で切れていないか確認して。';
          return;
        }
        const next = sanitizeState(parsed);
        if (!next) {
          status.textContent = 'フォルダデータの形になっていない。移行用JSONをそのまま貼り付けて。';
          return;
        }
        if (!confirm(`現在のフォルダ${state.folders.length}件を、読み込むフォルダ${next.folders.length}件で置き換える？\n置き換え前のデータはこのブラウザ内にバックアップされる。`)) {
          status.textContent = '読み込みをやめた。現在のデータはそのまま。';
          return;
        }
        try {
          localStorage.setItem(STORE_KEY + '-backup', JSON.stringify({
            savedAt: new Date().toISOString(),
            state,
          }));
        } catch { /* backup is best-effort; import still proceeds */ }
        state = next;
        saveState();
        lastSignature = '';
        apply();
        status.textContent = `読み込んだ。フォルダ${state.folders.length}件・分類${Object.keys(state.assignments).length}件。`;
        text.value = exportText();
      });
  }

  // ---------- create / edit dialog ----------
  function openFolderDialog(existing, assignRow) {
    document.querySelector('.mfo-overlay')?.remove();
    syncTheme(null);
    const returnFocus = document.activeElement;
    const draft = existing
      ? { name: existing.name, color: validColor(existing.color), icon: existing.icon || 'folder' }
      : { name: '', color: '#3da9fc', icon: 'folder' };

    const overlay = el('div', 'mfo-overlay');
    overlay.dataset.mfoUi = '1';
    const dialog = el('div', 'mfo-dialog');
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-label', existing ? 'フォルダを編集' : 'フォルダを作成');
    dialog.innerHTML = `
      <div class="mfo-dialog-head">
        <div class="mfo-dialog-headings">
          <div class="mfo-dialog-title">${existing ? 'フォルダを編集' : 'フォルダを作成'}</div>
          <div class="mfo-dialog-sub">サイドチャットをまとめて整理します。</div>
        </div>
        <button class="mfo-x" aria-label="閉じる">×</button>
      </div>
      <p class="mfo-label">フォルダ名</p>
      <div class="mfo-namewrap">
        <button class="mfo-iconbtn" title="アイコンと色を選ぶ" aria-label="アイコンと色を選ぶ" aria-haspopup="true" aria-expanded="false"></button>
        <input class="mfo-nameinput" type="text" maxlength="60">
      </div>
      <div class="mfo-dialog-foot">
        <button class="mfo-btn mfo-btn-cancel">キャンセル</button>
        <button class="mfo-btn mfo-btn-primary" disabled>${existing ? '保存する' : 'フォルダを作成'}</button>
      </div>`;
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add('mfo-open'));

    const nameInput = dialog.querySelector('.mfo-nameinput');
    const iconBtn = dialog.querySelector('.mfo-iconbtn');
    const primary = dialog.querySelector('.mfo-btn-primary');
    nameInput.value = draft.name;

    let picker = null;
    const originalColor = draft.color;
    let hsv = hexToHsv(draft.color);
    const closePicker = () => {
      if (!picker) return;
      const node = picker;
      picker = null;
      iconBtn.setAttribute('aria-expanded', 'false');
      node.classList.remove('mfo-open');
      setTimeout(() => node.remove(), 140);
    };

    const renderDraft = () => {
      iconBtn.innerHTML = `<span class="mfo-icon-tile" style="--mfo-folder-color:${draft.color}">${iconSvg(draft.icon, 20)}</span>`;
      primary.disabled = !nameInput.value.trim();
      if (!picker) return;
      const cursor = picker.querySelector('.mfo-colorcursor');
      cursor.style.left = (hsv.h / 360 * 100) + '%';
      cursor.style.top = ((1 - hsv.s) * 100) + '%';
      cursor.style.background = draft.color;
      picker.querySelector('.mfo-colorarea-shade').style.opacity = String(1 - hsv.v);
      const slider = picker.querySelector('.mfo-valueslider');
      slider.style.setProperty('--mfo-slider-color', hsvToHex({ h: hsv.h, s: hsv.s, v: 1 }));
      picker.querySelector('.mfo-valuethumb').style.top = ((1 - hsv.v) * 100) + '%';
      picker.querySelector('.mfo-preview-new').style.background = draft.color;
      picker.querySelector('.mfo-preview-current').style.background = originalColor;
      const hexInput = picker.querySelector('.mfo-hex');
      if (document.activeElement !== hexInput) hexInput.value = draft.color;
      const rgb = hexToRgb(draft.color);
      picker.querySelectorAll('.mfo-rgb-row input[type=number]').forEach((input, i) => {
        if (document.activeElement !== input) input.value = rgb[i];
      });
      picker.querySelectorAll('.mfo-swatch').forEach(s =>
        s.classList.toggle('mfo-sel', s.dataset.color === draft.color));
      picker.querySelectorAll('.mfo-iconchoice').forEach(b =>
        b.classList.toggle('mfo-sel', b.dataset.icon === draft.icon));
    };
    const setColorFromHex = hex => {
      draft.color = validColor(hex);
      hsv = hexToHsv(draft.color);
      renderDraft();
    };
    const setColorFromHsv = () => {
      draft.color = hsvToHex(hsv);
      renderDraft();
    };

    const openPicker = () => {
      if (picker) { closePicker(); return; }
      picker = el('div', 'mfo-picker');
      picker.dataset.mfoUi = '1';
      picker.setAttribute('role', 'dialog');
      picker.setAttribute('aria-label', 'アイコンと色');
      picker.innerHTML = `
        <div class="mfo-picker-grid">
          <section>
            <p class="mfo-picker-label">色</p>
            <div class="mfo-swatches"></div>
            <div class="mfo-colorrow">
              <div class="mfo-colorarea" tabindex="0" role="slider" aria-label="色相と彩度">
                <div class="mfo-colorarea-shade"></div>
                <div class="mfo-colorcursor"></div>
              </div>
              <div class="mfo-valueslider" tabindex="0" role="slider" aria-label="明度">
                <div class="mfo-valuethumb"></div>
              </div>
            </div>
            <div class="mfo-colorfields">
              <div class="mfo-rgb">
                <label class="mfo-rgb-row"><span>赤(R)</span><input type="number" min="0" max="255"></label>
                <label class="mfo-rgb-row"><span>緑(G)</span><input type="number" min="0" max="255"></label>
                <label class="mfo-rgb-row"><span>青(B)</span><input type="number" min="0" max="255"></label>
                <label class="mfo-rgb-row"><span>Hex(H)</span><input type="text" class="mfo-hex" maxlength="7" spellcheck="false"></label>
              </div>
              <div class="mfo-preview">
                <div>
                  <div class="mfo-preview-label">新規</div>
                  <div class="mfo-preview-box mfo-preview-new"></div>
                </div>
                <div>
                  <div class="mfo-preview-label">現在の色</div>
                  <div class="mfo-preview-box mfo-preview-current"></div>
                </div>
              </div>
            </div>
          </section>
          <section>
            <p class="mfo-picker-label">アイコン</p>
            <input class="mfo-iconsearch" type="text" placeholder="アイコンを検索">
            <div class="mfo-icons"></div>
          </section>
        </div>`;
      overlay.appendChild(picker);
      iconBtn.setAttribute('aria-expanded', 'true');

      const swatches = picker.querySelector('.mfo-swatches');
      for (const color of PRESET_COLORS) {
        const s = el('button', 'mfo-swatch');
        s.dataset.color = color;
        s.style.background = color;
        s.title = color;
        s.setAttribute('aria-label', '色 ' + color);
        s.addEventListener('click', () => setColorFromHex(color));
        swatches.appendChild(s);
      }

      const area = picker.querySelector('.mfo-colorarea');
      const slider = picker.querySelector('.mfo-valueslider');
      const clamp01 = n => Math.max(0, Math.min(1, n));
      const drag = (node, update) => {
        node.addEventListener('pointerdown', e => {
          e.preventDefault();
          try { node.setPointerCapture?.(e.pointerId); } catch { /* synthetic events */ }
          update(e);
          const move = ev => { if (ev.buttons) update(ev); };
          const up = () => {
            node.removeEventListener('pointermove', move);
            node.removeEventListener('pointerup', up);
          };
          node.addEventListener('pointermove', move);
          node.addEventListener('pointerup', up);
        });
      };
      drag(area, e => {
        const r = area.getBoundingClientRect();
        hsv.h = clamp01((e.clientX - r.left) / r.width) * 360;
        hsv.s = 1 - clamp01((e.clientY - r.top) / r.height);
        setColorFromHsv();
      });
      drag(slider, e => {
        const r = slider.getBoundingClientRect();
        hsv.v = 1 - clamp01((e.clientY - r.top) / r.height);
        setColorFromHsv();
      });
      area.addEventListener('keydown', e => {
        const step = e.shiftKey ? 10 : 2;
        if (e.key === 'ArrowLeft') hsv.h = (hsv.h - step + 360) % 360;
        else if (e.key === 'ArrowRight') hsv.h = (hsv.h + step) % 360;
        else if (e.key === 'ArrowUp') hsv.s = clamp01(hsv.s + step / 100);
        else if (e.key === 'ArrowDown') hsv.s = clamp01(hsv.s - step / 100);
        else return;
        e.preventDefault();
        setColorFromHsv();
      });
      slider.addEventListener('keydown', e => {
        if (e.key === 'ArrowUp') hsv.v = clamp01(hsv.v + 0.02);
        else if (e.key === 'ArrowDown') hsv.v = clamp01(hsv.v - 0.02);
        else return;
        e.preventDefault();
        setColorFromHsv();
      });

      const hexInput = picker.querySelector('.mfo-hex');
      hexInput.addEventListener('input', () => {
        const v = hexInput.value.trim();
        if (/^#[0-9a-f]{6}$/i.test(v)) setColorFromHex(v);
      });
      picker.querySelectorAll('.mfo-rgb-row input[type=number]').forEach(input => {
        input.addEventListener('input', () => {
          const values = [...picker.querySelectorAll('.mfo-rgb-row input[type=number]')]
            .map(n => n.value);
          setColorFromHex(rgbToHex(values[0], values[1], values[2]));
        });
      });

      const iconsBox = picker.querySelector('.mfo-icons');
      const renderIcons = query => {
        iconsBox.innerHTML = '';
        const q = (query || '').trim().toLowerCase();
        let shown = 0;
        for (const [id, label, keywords] of ICONS) {
          if (q && !(label + ' ' + keywords + ' ' + id).toLowerCase().includes(q)) continue;
          shown++;
          const b = el('button', 'mfo-iconchoice', iconSvg(id, 20));
          b.dataset.icon = id;
          b.title = label;
          b.setAttribute('aria-label', label);
          b.addEventListener('click', () => { draft.icon = id; renderDraft(); });
          iconsBox.appendChild(b);
        }
        if (!shown) iconsBox.appendChild(el('div', 'mfo-icons-empty', '見つからない'));
        renderDraft();
      };
      renderIcons('');
      picker.querySelector('.mfo-iconsearch')
        .addEventListener('input', e => renderIcons(e.target.value));

      // Always below the name field, centered on the dialog, wide.
      const wrapRect = dialog.querySelector('.mfo-namewrap').getBoundingClientRect();
      const dialogRect = dialog.getBoundingClientRect();
      const width = Math.min(680, innerWidth - 32);
      const left = Math.max(16, Math.min(
        dialogRect.left + dialogRect.width / 2 - width / 2, innerWidth - width - 16));
      picker.style.left = left + 'px';
      picker.style.top = (wrapRect.bottom + 8) + 'px';
      // No scroll, never cut off at the bottom: shift up just enough
      // to fit the whole picker inside the viewport.
      const height = picker.offsetHeight;
      const top = Math.max(16, Math.min(wrapRect.bottom + 8, innerHeight - height - 16));
      picker.style.top = top + 'px';
      renderDraft();
      requestAnimationFrame(() => picker && picker.classList.add('mfo-open'));
    };

    iconBtn.addEventListener('click', openPicker);
    nameInput.addEventListener('input', renderDraft);
    nameInput.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !primary.disabled) primary.click();
    });

    let closing = false;
    const close = () => {
      if (closing) return;
      closing = true;
      overlay.classList.remove('mfo-open');
      overlay.classList.add('mfo-closing');
      setTimeout(() => overlay.remove(), 170);
      if (returnFocus && returnFocus.focus) returnFocus.focus();
    };
    dialog.querySelector('.mfo-x').addEventListener('click', close);
    dialog.querySelector('.mfo-btn-cancel').addEventListener('click', close);
    overlay.addEventListener('pointerdown', e => {
      if (e.target === overlay) { close(); return; }
      if (picker && !picker.contains(e.target) && !iconBtn.contains(e.target)) closePicker();
    });
    overlay.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      if (picker) { closePicker(); iconBtn.focus(); } else close();
    });
    primary.addEventListener('click', () => {
      const name = nameInput.value.trim();
      if (!name) return;
      if (existing) {
        existing.name = name;
        existing.color = draft.color;
        existing.icon = draft.icon;
      } else {
        const folder = { id: newId(), name, color: draft.color, icon: draft.icon, collapsed: false };
        state.folders.push(folder);
        if (assignRow) {
          state.assignments[assignRow.key] = folder.id;
          state.assignments['title:' + assignRow.title] = folder.id;
        }
      }
      saveState();
      close();
      lastSignature = '';
      apply();
    });
    renderDraft();
    setTimeout(() => { nameInput.focus(); nameInput.select(); }, 60);
  }

  // ---------- the one creation entry ----------
  // Folder icon immediately left of the native new-chat (+) button.
  let nativePlusBtn = null;
  function findNewChatButton() {
    if (nativePlusBtn && nativePlusBtn.isConnected) return nativePlusBtn;
    let best = null;
    let bestScore = 5;
    for (const node of document.querySelectorAll('button, [role="button"], a[href]')) {
      if (node.closest('[data-mfo-ui]')) continue;
      const label = [node.getAttribute('aria-label'), node.title, node.textContent]
        .filter(Boolean).join(' ').trim();
      if (/設定|settings|検索|search|メニュー|menu|閉じる|close|戻る|back/i.test(label)) continue;
      const r = node.getBoundingClientRect();
      if (r.left > 560 || r.top > 280 || r.width < 22 || r.width > 64 ||
          r.height < 22 || r.height > 64) continue;
      const cs = getComputedStyle(node);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      let score = 0;
      if (/new chat|新規|新しい|サイドチャットを作成|チャットを作成/i.test(label)) score += 10;
      if (/^[+＋]$/.test((node.textContent || '').trim())) score += 6;
      if (node.querySelector('svg')) score += 2;
      if (r.top < 180) score += 2;
      if (r.left > 160) score += 2;
      if (r.left > 560 || r.top > 300) continue;
      if (score > bestScore) { bestScore = score; best = node; }
    }
    if (best) nativePlusBtn = best;
    return best;
  }

  function ensureCreateButton() {
    let btn = document.querySelector('.mfo-createbtn');
    if (btn && btn.isConnected) {
      if (btn.closest('.mfo-label-clone')) return true;
      const r = btn.getBoundingClientRect();
      if (r.left <= 560 && r.top < 300) return true;
      btn.remove();
      btn = null;
    }
    const target = findNewChatButton();
    if (!target) return !!btn;
    if (btn && btn.nextElementSibling === target) return true;
    btn?.remove();
    btn = el('button', 'mfo-createbtn', iconSvg('folder', 18));
    btn.dataset.mfoUi = '1';
    btn.title = `フォルダを作成 (v${VERSION})`;
    btn.setAttribute('aria-label', 'フォルダを作成');
    btn.addEventListener('click', e => {
      e.preventDefault();
      e.stopPropagation();
      openFolderDialog(null, null);
    });
    target.parentElement.insertBefore(btn, target);
    return true;
  }

  // ---------- apply ----------
  function findSideLabelRow() {
    let best = null;
    for (const node of document.querySelectorAll('div, span, h2, h3, p')) {
      if (node.closest('[data-mfo-ui]')) continue;
      if (firstLine(node.textContent) !== 'サイドチャット' &&
          firstLine(node.textContent) !== 'Side chats') continue;
      if (node.querySelector('a[href]')) continue;
      const r = node.getBoundingClientRect();
      if (r.left > 560 || r.width > 560 || r.height > 40) continue;
      if (!best || r.width < best.getBoundingClientRect().width) best = node;
    }
    if (!best) return null;
    // Climb to the label row (the one holding the + button), but never
    // into an ancestor that also contains chat rows.
    let row = best;
    for (let i = 0; i < 4; i++) {
      const parent = row.parentElement;
      if (!parent || parent === document.body) break;
      const pr = parent.getBoundingClientRect();
      if (pr.height > 64 || pr.width > 600) break;
      if ([...parent.querySelectorAll('a[href]')]
        .some(a => UUID_RE.test(a.getAttribute('href') || ''))) break;
      row = parent;
    }
    return row;
  }

  function findMainUnits() {
    return [...document.querySelectorAll('div[class*="group/nav-row"], a[href], [role="button"]')]
      .filter(node => !node.classList.contains('mfo-main-clone') &&
        /^(メイン\s*チャット|Main chat)$/i.test(rowTitle(node)));
  }
  function findMainUnit() {
    return findMainUnits()[0] || null;
  }

  const debug = { version: VERSION, applies: 0, rebuilds: 0, earlyReturns: 0, reasons: [] };
  const publishDebug = () => {
    document.documentElement.dataset.mfoDebug = JSON.stringify(debug);
  };
  // Long user messages fold by default; toggle expands them.
  // Real DOM (verified 2026-12-23): in a narrow window (858px)
  // the user bubble is w=520 h=990 left=302, bg saturated
  // rgb(150,46,57). Absolute size caps (height<=900, left>=360,
  // width<=820) excluded exactly the long messages in exactly
  // the narrow windows, so there are none. A user bubble is a
  // coloured block of >=12 lines that is either right-aligned
  // inside its column or saturated in colour; assistant code
  // blocks and cards are neutral grey and flush with the
  // column's left edge.
  // Fold state lives here, not only in the DOM: a React
  // re-render rewrites className and drops unknown siblings,
  // which used to kill the fold and its toggle permanently
  // (dataset survived, so the bubble was never re-folded).
  // Every pass reconciles tracked bubbles back to their state.
  const foldRecords = new Map(); // node -> { expanded, toggle }
  function makeFoldToggle(node, rec) {
    const toggle = el('button', 'mfo-fold-toggle',
      rec.expanded ? '折り畳む' : '展開する');
    toggle.addEventListener('click', e => {
      e.stopPropagation();
      // Keep the message top at the same screen position.
      const beforeTop = node.getBoundingClientRect().top;
      rec.expanded = !rec.expanded;
      node.classList.toggle('mfo-folded', !rec.expanded);
      toggle.textContent = rec.expanded ? '折り畳む' : '展開する';
      requestAnimationFrame(() => {
        const delta = node.getBoundingClientRect().top - beforeTop;
        if (!delta) return;
        let scroller = node.parentElement;
        while (scroller && scroller !== document.body) {
          const cs = getComputedStyle(scroller);
          if (/(auto|scroll)/.test(cs.overflowY) &&
              scroller.scrollHeight > scroller.clientHeight) break;
          scroller = scroller.parentElement;
        }
        if (scroller && scroller !== document.body) scroller.scrollTop += delta;
        else scrollBy(0, delta);
      });
    });
    // Align the toggle with the bubble's right edge, not the
    // parent column's (which clipped it at the screen edge).
    const nr = node.getBoundingClientRect();
    const pr = node.parentElement?.getBoundingClientRect();
    if (pr) toggle.style.marginRight =
      Math.max(0, Math.round(pr.right - nr.right)) + 'px';
    node.after(toggle);
    rec.toggle = toggle;
  }
  function reconcileFolds() {
    for (const [node, rec] of foldRecords) {
      if (!node.isConnected) { foldRecords.delete(node); continue; }
      node.dataset.mfoFold = '1';
      node.classList.toggle('mfo-folded', !rec.expanded);
      if (!rec.toggle || !rec.toggle.isConnected) makeFoldToggle(node, rec);
    }
  }
  function foldLongUserMessages() {
    reconcileFolds();
    const candidates = [...document.querySelectorAll('div, article')]
      .filter(node => {
        if (foldRecords.has(node) || node.dataset.mfoFold ||
            node.closest('[data-mfo-ui]')) return false;
        // A container holding an already-folded bubble is not a
        // bubble; without this it passes on the next pass, once
        // the bubble itself is excluded as already folded.
        if (node.querySelector('[data-mfo-fold]')) return false;
        // A message bubble never contains the sidebar, the
        // composer, or page chrome. The app shell itself passed
        // every size/colour test before its contents rendered
        // and got folded whole (2026-12-23: w735 left72).
        if (node.querySelector('form, textarea, input, select, header, nav, ' +
            '[contenteditable="true"], div[class*="group/nav-row"]')) return false;
        if (node.querySelectorAll('button').length > 4) return false;
        if (node.closest('form') || node.querySelector('textarea')) return false;
        if (node.querySelector('form, textarea, [contenteditable="true"]')) return false;
        const r = node.getBoundingClientRect();
        if (r.width < 200 || r.width > innerWidth * 0.96) return false;
        // Judge by rendered line count, not character count.
        const lineHeight = parseFloat(getComputedStyle(node).lineHeight) || 24;
        if (r.height / lineHeight < 12) return false;
        const bg = getComputedStyle(node).backgroundColor;
        const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
        if (!m || (m[4] !== undefined && Number(m[4]) === 0)) return false;
        const [cr, cg, cb] = [Number(m[1]), Number(m[2]), Number(m[3])];
        // Saturated background only. The real user bubble is
        // rgb(150,46,57); the shell, conversation column and
        // assistant code blocks are all neutral. The previous
        // right-alignment path let the shell qualify before its
        // contents rendered (2026-12-23).
        return Math.max(cr, cg, cb) - Math.min(cr, cg, cb) > 25;
      })
      // Innermost only: the conversation column itself is a
      // coloured block of many lines and passes every test
      // above; folding it folds the whole chat (2026-12-23).
      // A container that holds a passing candidate is not
      // itself a bubble.
      .filter((node, _i, all) => !all.some(o => o !== node && node.contains(o)));
    for (const node of candidates) {
      node.dataset.mfoFold = '1';
      node.classList.add('mfo-folded');
      const rec = { expanded: false, toggle: null };
      foldRecords.set(node, rec);
      makeFoldToggle(node, rec);
    }
  }

  let applyTimes = [];
  // Last seen row snapshot, for rename migration: row keys are
  // title-based, so a rename looks like one title vanishing and a
  // new one appearing at the same position.
  let lastRowSnapshot = [];
  function apply() {
    syncStateFromStorage();
    debug.applies++;
    if (applying) return;
    const now = Date.now();
    applyTimes = applyTimes.filter(t => now - t < 1000);
    applyTimes.push(now);
    if (applyTimes.length > 24) {
      applyTimes = [];
      setTimeout(schedule, 1000);
      return;
    }
    applying = true;
    try {
      // Dismiss known Muse promo dialogs via their own close
      // button so React removes the backdrop too. Real DOM
      // (verified 2026-12-22): no role="dialog" / aria-modal;
      // heading is an H2, CTAs are a mix of BUTTON and A, close
      // is a BUTTON with aria-label "閉じる". So anchor on the
      // heading element and climb to the smallest ancestor that
      // holds every CTA and the close button. A file preview of
      // this script has the strings as code text, never as an
      // H2 plus CTA clickables, so it is not touched.
      try {
        const PROMOS = [
          [/MuseのGoogle Chrome拡張機能を入手/, [/Chromeに追加/]],
          [/Museでどこからでも作業/, [/モバイルアプリ/, /Windowsアプリ/]],
        ];
        for (const [headRe, ctaRes] of PROMOS) {
          const heading = [...document.querySelectorAll('h1, h2, h3, h4')]
            .find(h => headRe.test(h.textContent || '') &&
              !h.closest('[data-mfo-ui]'));
          if (!heading) continue;
          let box = heading;
          for (let i = 0; i < 7 && box.parentElement; i++) {
            box = box.parentElement;
            const clickables = [...box.querySelectorAll('button, a, [role="button"]')];
            const hasCtas = ctaRes.every(re =>
              clickables.some(b => re.test(b.textContent || '')));
            const closeBtn = clickables.find(b =>
              /^(閉じる|close)$/i.test((b.getAttribute('aria-label') || '').trim()) ||
              /^[×✕]$/.test((b.textContent || '').trim()));
            if (hasCtas && closeBtn) { closeBtn.click(); break; }
          }
        }
      } catch (e) { console.warn('[Muse Chat Folders] promo', e); }
      try { foldLongUserMessages(); } catch (e) { console.warn('[Muse Chat Folders] fold', e); }
      try { pinPanelBackgrounds(); } catch (e) { console.warn('[Muse Chat Folders] pin', e); }
      // v1.1.28: native rows are never moved, hidden, or cloned.
      // React owns them; moving/cloning broke rename and the native
      // hover menu. Grouping is CSS `order` inside the sidebar's
      // flex column only, so every native behavior stays native.
      document.querySelectorAll('.mfo-main-clone, .mfo-clone-row, .mfo-folders')
        .forEach(n => n.remove());
      document.querySelectorAll('.mfo-main-hidden, .mfo-classified-hidden')
        .forEach(n => n.classList.remove('mfo-main-hidden', 'mfo-classified-hidden'));
      document.querySelectorAll('section.mfo-hidden')
        .forEach(n => n.classList.remove('mfo-hidden'));
      const labelRow = findSideLabelRow();
      if (!labelRow) return;
      const labelRect = labelRow.getBoundingClientRect();
      if (labelRect.left > 360 || labelRect.width > 560) return;
      const rows = detectRows();
      // Real DOM (verified 2026-12-22): chat rows are direct
      // children of one flex column. Headers join that column and
      // grouping is CSS order among those siblings only. The
      // container is the parent holding the most chat rows, not
      // the first row's parent: a stray detected row elsewhere
      // must not move the whole folder block.
      const parentCounts = new Map();
      for (const r of rows) {
        if (/^(メイン\s*チャット|Main chat)$/i.test(r.title)) continue;
        const p = r.unit.parentElement;
        if (p) parentCounts.set(p, (parentCounts.get(p) || 0) + 1);
      }
      const topEntry = [...parentCounts.entries()]
        .sort((a, b) => b[1] - a[1])[0] || null;
      const container = topEntry?.[0] || null;
      const containerRect = container?.getBoundingClientRect();
      if (!container || topEntry[1] < 2 || !containerRect ||
          containerRect.left > 360 || containerRect.width > 600 ||
          container.closest('main, header, form')) {
        // Sidebar closed or rows not rendered: our headers must
        // not linger in whatever column they were last placed in.
        document.querySelectorAll('.mfo-header, .mfo-label-clone')
          .forEach(n => n.remove());
        return;
      }
      // Freeze while a rename input is open in the sidebar.
      const editor = container.querySelector('input, textarea, [contenteditable="true"]');
      if (editor) {
        let node = editor;
        while (node && node.parentElement !== container) node = node.parentElement;
        if (node && !node.style.order) {
          const val = editor.value || editor.textContent || '';
          const prev = lastRowSnapshot.find(x =>
            val && (x.title.includes(val) || val.includes(x.title))) ||
            [...lastRowSnapshot].sort((a, b) =>
              Math.abs(a.top - node.getBoundingClientRect().top) -
              Math.abs(b.top - node.getBoundingClientRect().top))[0];
          if (prev?.slot) node.style.order = prev.slot;
        }
        return;
      }
      ensureCreateButton();
      if (!rows.length) return;
      syncTheme(container);

      const mainUnit = findMainUnit();
      const chatRows = rows.filter(r =>
        !/^(メイン\s*チャット|Main chat)$/i.test(r.title));

      // Rename migration by element identity: same DOM unit,
      // changed title. Transfer assignment and order slot.
      for (const row of chatRows) {
        const prev = lastRowSnapshot.find(x => x.unit === row.unit);
        if (prev && prev.title !== row.title) {
          if (prev.folderId) {
            state.assignments[row.key] = prev.folderId;
          }
          delete state.assignments['title:' + prev.title];
          state.order = state.order.map(k =>
            k === 'title:' + prev.title ? row.key : k);
          if (!state.order.includes(row.key)) state.order.push(row.key);
          saveState();
        }
      }
      // Rename migration (see lastRowSnapshot above).
      const currentTitles = new Set(chatRows.map(r => r.title));
      const vanished = lastRowSnapshot.filter(x =>
        !currentTitles.has(x.title));
      const appeared = chatRows
        .map((r, i) => ({ row: r, index: i }))
        .filter(x => !lastRowSnapshot.some(y => y.title === x.row.title) &&
          !assignedFolderId(x.row));
      const renamePair = (() => {
        const folderVanished = vanished.filter(x => x.folderId);
        if (!appeared.length) return null;
        const v = folderVanished.length === 1 ? folderVanished[0]
          : vanished.length === 1 ? vanished[0] : null;
        if (!v) return null;
        const cand = appeared
          .map(x => ({ x, d: Math.abs(x.row.unit.getBoundingClientRect().top - v.top) }))
          .sort((a, b) => a.d - b.d)[0];
        return cand && cand.d < 80 ? { v, row: cand.x.row } : null;
      })();
      if (renamePair) {
        const vanished0 = renamePair.v;
        const appeared0 = renamePair.row;
        if (vanished0.slot) { appeared0.unit.dataset.mfoSlot = vanished0.slot; appeared0.unit.style.order = vanished0.slot; }
        if (vanished0.folderId) {
          state.assignments[appeared0.key] = vanished0.folderId;
          state.assignments['title:' + appeared0.title] = vanished0.folderId;
        }
        delete state.assignments['title:' + vanished0.title];
        state.order = state.order.map(k =>
          k === 'title:' + vanished0.title ? appeared0.key : k);
        saveState();
      }

      // Wrapper = the direct child of the flex column that holds the
      // row. `order` only works between flex siblings.
      const mainWrapper = null;
      for (const row of chatRows) {
        row.wrapper = row.unit.parentElement === container ? row.unit : null;
      }
      // Only rows that are direct children of the container can be
      // ordered. Rows detected elsewhere (spaces, goals, other nav)
      // are ignored for grouping instead of disabling it: the old
      // all-or-nothing gate left headers appended with no order at
      // all whenever enough stray rows were detected.
      const groupedRows = chatRows.filter(r => r.wrapper);
      debug.rows = chatRows.length;
      debug.groupedRows = groupedRows.length;

      // Expected `order` for every native child. Base slots keep
      // non-chat elements (nav above, profile below) where they are;
      // the chat band sits inside the label's slot.
      const nativeChildren = [...container.children].filter(c =>
        !c.dataset.mfoHeader && !c.classList.contains('mfo-main-clone') &&
        !c.classList.contains('mfo-label-clone'));
      const labelBase = 500000;
      const expectedOrder = new Map();
      nativeChildren.forEach((c, i) => expectedOrder.set(c, (i + 1) * 100000));
      if (!state.order.length) {
        state.order = [...chatRows]
          .sort((a, b) => a.unit.getBoundingClientRect().top -
            b.unit.getBoundingClientRect().top)
          .map(r => r.key);
        saveState();
      }
      const orderIndex = new Map(state.order.map((k, i) => [k, i]));
      const byOrder = (a, b) =>
        (orderIndex.get(a.key) ?? 1e9) - (orderIndex.get(b.key) ?? 1e9);
      const folderRows = new Map(state.folders.map(f => [f.id, []]));
      const unclassified = [];
      for (const row of groupedRows) {
        const fid = assignedFolderId(row);
        if (fid && folderRows.has(fid)) folderRows.get(fid).push(row);
        else unclassified.push(row);
      }
      {
        if (mainWrapper) expectedOrder.set(mainWrapper, labelBase - 90000);
        const block = state.folders.length
          ? Math.floor(80000 / state.folders.length) : 0;
        state.folders.forEach((folder, fi) => {
          const headerOrder = labelBase - 80000 + fi * block;
          folder._order = headerOrder;
          const list = folderRows.get(folder.id).sort(byOrder);
          const step = Math.max(1, Math.floor(block / (list.length + 2)));
          list.forEach((row, i) => {
            if (row.wrapper) {
              const prevSlot = Number(row.unit.dataset.mfoSlot || 0);
              const slot = prevSlot > headerOrder && prevSlot < headerOrder + block
                ? prevSlot : headerOrder + step * (i + 1);
              row.unit.dataset.mfoSlot = String(slot); row.wrapper.dataset.mfoSlot = String(slot);
              expectedOrder.set(row.wrapper, slot);
            }
          });
        });
        unclassified.sort(byOrder).forEach((row, i) => {
          if (row.wrapper) {
            const prevSlot = Number(row.unit.dataset.mfoSlot || 0);
            const slot = prevSlot > labelBase
              ? prevSlot : labelBase + 1000 + i * 10;
            row.unit.dataset.mfoSlot = String(slot); row.wrapper.dataset.mfoSlot = String(slot);
            expectedOrder.set(row.wrapper, slot);
          }
        });
      }

      const signatureParts = {
        keys: groupedRows.map(r => r.key + '|' + r.title),
        folders: state.folders.map(f => [f.id, f.name, f.color, f.icon, !!f.collapsed]),
        order: state.order,
        assignments: Object.entries(state.assignments).sort(),
      };
      const signature = JSON.stringify(signatureParts);
      const placementOk = (() => {
        const headers = [...container.querySelectorAll(':scope > .mfo-header')];
        if (headers.length !== state.folders.length) return false;
        if (!container.querySelector(':scope > .mfo-label-clone')) return false;
        if (!document.querySelector('.mfo-createbtn')) return false;
        for (const [node, order] of expectedOrder) {
          if (node.style.order !== String(order)) return false;
        }
        for (const folder of state.folders) {
          const header = headers.find(h => h.dataset.mfoHeader === folder.id);
          if (!header || header.style.order !== String(folder._order)) return false;
          for (const row of folderRows.get(folder.id)) {
            if (row.wrapper &&
                row.wrapper.classList.contains('mfo-hidden') !== !!folder.collapsed) {
              return false;
            }
          }
        }
        return true;
      })();
      if (signature === lastSignature && placementOk) { debug.earlyReturns++; return; }
      debug.rebuilds++;
      const changedParts = Object.keys(signatureParts).filter(k =>
        JSON.stringify(signatureParts[k]) !== JSON.stringify(lastParts?.[k]));
      debug.reasons.push({ at: new Date().toISOString(), placementOk, changedParts });
      if (debug.reasons.length > 20) debug.reasons.shift();
      publishDebug();
      lastSignature = signature;
      lastParts = signatureParts;
      lastRowSnapshot = groupedRows.map((r, i) => ({
        title: r.title, index: i, folderId: assignedFolderId(r), unit: r.unit,
        top: r.unit.getBoundingClientRect().top, slot: r.unit.dataset.mfoSlot || r.unit.style.order,
      }));

      // Folder headers: our own nodes, direct children of the column.
      const existingHeaders = new Map(
        [...document.querySelectorAll('.mfo-header')]
          .map(h => [h.dataset.mfoHeader, h]));
      for (const folder of state.folders) {
        let header = existingHeaders.get(folder.id);
        existingHeaders.delete(folder.id);
        if (header) {
          const nameEl = header.querySelector('.mfo-name');
          if (nameEl.textContent !== folder.name) nameEl.textContent = folder.name;
          const countEl = header.querySelector('.mfo-count');
          const count = String(folderRows.get(folder.id).length);
          if (countEl.textContent !== count) countEl.textContent = count;
          const tileEl = header.querySelector('.mfo-icon-tile');
          if (tileEl.dataset.mfoIcon !== folder.icon) {
            tileEl.dataset.mfoIcon = folder.icon;
            tileEl.innerHTML = iconSvg(folder.icon, 15);
          }
          header.style.setProperty('--mfo-folder-color', validColor(folder.color));
          header.classList.toggle('mfo-collapsed', !!folder.collapsed);
          header.setAttribute('aria-expanded', String(!folder.collapsed));
        } else {
          header = headerNode(folder, folderRows.get(folder.id).length);
        }
        if (header.parentElement !== container) container.appendChild(header);
        header.style.order = String(folder._order);
      }
      existingHeaders.forEach(h => h.remove());

      {
        labelRow.style.order = '';
        // Clone label between folders and unclassified; native
        // label row is only hidden, never moved.
        const labelInner = [...labelRow.children].find(c =>
          /サイドチャット|Side chats/.test(c.textContent) &&
          !c.querySelector('div[class*="group/nav-row"]')) || labelRow;
        labelInner.style.display = 'none';
        // If the native section is collapsed, expand it via its
        // own toggle instead of forcing grid/pointer styles.
        const grid = labelRow.querySelector(':scope > div.grid, :scope > .grid');
        if (grid && grid.getBoundingClientRect().height === 0) {
          const toggle = labelInner.querySelector('button');
          if (toggle && !labelInner.dataset.mfoExpanded) {
            labelInner.dataset.mfoExpanded = '1';
            labelInner.style.display = '';
            toggle.click();
            labelInner.style.display = 'none';
          }
        }
        let labelClone = container.querySelector(':scope > .mfo-label-clone');
        if (!labelClone) {
          labelClone = el('div', 'mfo-label-clone',
            '<span class="mfo-label-text">サイドチャット</span>' +
            '<button class="mfo-plus-clone" aria-label="新規サイドチャット">+</button>');
          labelClone.dataset.mfoUi = '1';
          labelClone.querySelector('.mfo-plus-clone')
            .addEventListener('click', () => findNewChatButton()?.click());
          container.appendChild(labelClone);
        }
        labelClone.style.order = String(labelBase);
        // Native + stays in the DOM for the clone to forward clicks
        // to, but must not show alongside the clone's +.
        const nativePlus = findNewChatButton();
        if (nativePlus && !nativePlus.closest('.mfo-label-clone')) {
          nativePlus.style.display = 'none';
        }
        const createBtn = document.querySelector('.mfo-createbtn');
        const plusClone = labelClone.querySelector('.mfo-plus-clone');
        if (createBtn && createBtn.parentElement !== labelClone) {
          labelClone.insertBefore(createBtn, plusClone);
        }
        let transferBtn = labelClone.querySelector('.mfo-transferbtn');
        if (!transferBtn) {
          transferBtn = el('button', 'mfo-transferbtn', iconSvg('database', 17));
          transferBtn.dataset.mfoUi = '1';
          transferBtn.title = 'フォルダデータ移行（Windows / iOS）';
          transferBtn.setAttribute('aria-label', 'フォルダデータ移行');
          transferBtn.addEventListener('click', e => {
            e.preventDefault();
            e.stopPropagation();
            openTransferDialog();
          });
        }
        const transferAnchor = createBtn && createBtn.parentElement === labelClone
          ? createBtn : plusClone;
        if (transferBtn.nextElementSibling !== transferAnchor) {
          labelClone.insertBefore(transferBtn, transferAnchor);
        }
        const cs = getComputedStyle(container);
        if (!/flex/.test(cs.display)) {
          container.style.display = 'flex';
          container.style.flexDirection = 'column';
        }
        for (const [node, order] of expectedOrder) {
          if (node.style.order !== String(order)) node.style.order = String(order);
        }
      }

      for (const row of groupedRows) {
        const unit = row.unit;
        const fid = assignedFolderId(row);
        const folder = fid ? folderById(fid) : null;
        unit.classList.add('mfo-row');
        unit.classList.toggle('mfo-in-folder', !!folder);
        unit.style.setProperty('--mfo-folder-color',
          folder ? validColor(folder.color) : 'transparent');
        unit.dataset.mfoKey = row.key;
        unit.dataset.mfoTitle = row.title;
        unit.draggable = finePointer();
        if (row.anchor && row.anchor !== unit) row.anchor.draggable = false;
        if (row.wrapper) {
          row.wrapper.classList.toggle('mfo-hidden',
            !!(folder && folder.collapsed));
        } else if (row.wrapper) {
          row.wrapper.classList.remove('mfo-hidden');
        }
        // Indent classified rows under their header; native hover
        // menu, time, and rename stay untouched.
        if (folder && row.wrapper) {
          unit.style.marginLeft = '16px';
          unit.style.width = 'calc(100% - 16px)';
        } else {
          unit.style.marginLeft = '';
          unit.style.width = '';
        }
        unit.style.transform = '';
        unit.style.borderLeft = '';
        unit.style.paddingLeft = '';

        if (!unit.dataset.mfoBound) {
          unit.dataset.mfoBound = '1';
          bindPointerDrag(unit, 'chat', () => ({
            key: unit.dataset.mfoKey, title: unit.dataset.mfoTitle,
          }));
          unit.addEventListener('dragstart', e => {
            e.dataTransfer.setData('text/mfo-chat', unit.dataset.mfoKey || '');
            e.dataTransfer.setData('text/mfo-title', unit.dataset.mfoTitle || '');
            e.dataTransfer.setData('text/plain', unit.dataset.mfoKey || '');
            e.dataTransfer.effectAllowed = 'move';
          });
          unit.addEventListener('dragover', e => {
            if (![...(e.dataTransfer?.types || [])].includes('text/mfo-chat')) return;
            e.preventDefault();
            const r = unit.getBoundingClientRect();
            const after = e.clientY > r.top + r.height / 2;
            unit.classList.toggle('mfo-drop-before', !after);
            unit.classList.toggle('mfo-drop-after', after);
          });
          unit.addEventListener('dragleave', () =>
            unit.classList.remove('mfo-drop-before', 'mfo-drop-after'));
          unit.addEventListener('drop', e => {
            if (![...(e.dataTransfer?.types || [])].includes('text/mfo-chat')) return;
            e.preventDefault();
            e.stopPropagation();
            const after = unit.classList.contains('mfo-drop-after');
            unit.classList.remove('mfo-drop-before', 'mfo-drop-after');
            const key = e.dataTransfer.getData('text/mfo-chat');
            const title = e.dataTransfer.getData('text/mfo-title');
            const targetKey = unit.dataset.mfoKey;
            if (!key || key === targetKey) return;
            if (!state.order.length) {
              state.order = [...document.querySelectorAll('.mfo-row')]
                .map(n => n.dataset.mfoKey).filter(Boolean);
            }
            state.order = state.order.filter(k => k !== key);
            let to = state.order.indexOf(targetKey);
            if (to < 0) { state.order.push(targetKey); to = state.order.length - 1; }
            state.order.splice(after ? to + 1 : to, 0, key);
            const targetFolder = assignedFolderId(
              { key: targetKey, title: unit.dataset.mfoTitle });
            assign(key, title, targetFolder);
          });
          unit.addEventListener('contextmenu', e => {
            e.preventDefault();
            e.stopPropagation();
            openClassifyMenu(
              { key: unit.dataset.mfoKey, title: unit.dataset.mfoTitle, unit },
              { left: e.clientX, top: e.clientY, bottom: e.clientY });
          });
        }

        let classifyBtn = unit.querySelector(':scope > .mfo-classify');
        if (!classifyBtn) {
          classifyBtn = el('button', 'mfo-classify', iconSvg('folder', 14));
          classifyBtn.dataset.mfoUi = '1';
          classifyBtn.title = 'フォルダへ移動（右クリックでも可）';
          classifyBtn.setAttribute('aria-label', 'フォルダへ移動');
          classifyBtn.addEventListener('click', e => {
            e.preventDefault();
            e.stopPropagation();
            classifyBtn.blur();
            openClassifyMenu(
              { key: unit.dataset.mfoKey, title: unit.dataset.mfoTitle, unit },
              classifyBtn.getBoundingClientRect());
          });
        }
        const lastChild = [...unit.children].reverse().find(c =>
          !c.classList.contains('mfo-classify'));
        const overflow = lastChild && !lastChild.classList.contains('flex-1')
          ? lastChild : null;
        if (classifyBtn.nextElementSibling !== overflow) {
          unit.insertBefore(classifyBtn, overflow);
        }
      }
    } catch (e) {
      debug.error = String(e && e.message || e);
      console.warn('[Muse Chat Folders] apply', e);
    } finally {
      applying = false;
      publishDebug();
    }
  }

  // ---------- split panes / new window ----------
  // Verified 2026-12-23: muse.ai/thread/<uuid> loads in a
  // same-origin iframe. Panes are absolutely positioned leaves
  // of a split tree; rearranging only changes styles, so iframes
  // never move in the DOM and never reload. Grab a pane header
  // title and drop it on another pane's edge to split that way.
  const inIframe = window.self !== window.top;
  let splitRootEl = null;
  let splitTree = null;
  let paneSeq = 0;
  const paneEls = new Map();

  function resolveChatUrl(row) {
    const unit = row && row.unit;
    if (unit) {
      const nodes = [unit, ...unit.querySelectorAll('*')];
      for (const n of nodes) {
        for (const k of Object.keys(n)) {
          if (!k.startsWith('__reactProps$') && !k.startsWith('__reactFiber$')) continue;
          try {
            const seen = new Set();
            const text = JSON.stringify(n[k], (key, v) => {
              if (v && typeof v === 'object') {
                if (seen.has(v)) return undefined;
                seen.add(v);
              }
              return typeof v === 'function' ? undefined : v;
            });
            const m = text && text.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
            if (m) return location.origin + '/thread/' + m[0];
          } catch { /* props not serialisable */ }
        }
        for (const v of Object.values(n.dataset || {})) {
          const m = String(v).match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
          if (m) return location.origin + '/thread/' + m[0];
        }
      }
    }
    return null;
  }

  function clickChatByTitle(doc, title) {
    let tries = 0;
    const timer = setInterval(() => {
      tries++;
      try {
        const rows = [...doc.querySelectorAll('div[class*="group/nav-row"]')];
        const hit = rows.find(r =>
          firstLine(r.querySelector('span.truncate, .truncate')?.textContent || r.textContent) === title);
        if (hit) { hit.click(); clearInterval(timer); return; }
      } catch { /* not ready */ }
      if (tries > 40) clearInterval(timer);
    }, 300);
  }

  function chatTitleOf(doc) {
    // document.title is generic ("チャット — みゅー"); the real
    // chat name is in the header button's aria-label:
    // "<name>チャットとサイドチャットを開く". TextContent matching
    // picked up stray containers and fixed every header to
    // "スレッド" (2026-12-23).
    for (const n of doc.querySelectorAll('[aria-label]')) {
      const m = (n.getAttribute('aria-label') || '')
        .match(/^(.{1,60}?)チャットとサイドチャットを開く$/);
      if (m && m[1] !== 'スレッド' && m[1] !== 'チャット') return m[1];
    }
    for (const n of doc.querySelectorAll('button')) {
      const r = n.getBoundingClientRect();
      if (r.top > 80 || r.width < 60) continue;
      const m = (n.textContent || '').trim()
        .match(/^(.{1,60}?)チャットとサイドチャットを開く$/);
      if (m && m[1] !== 'スレッド' && m[1] !== 'チャット') return m[1];
    }
    // Visible header pill: hamburger + chat name, top-left.
    let pill = null;
    for (const n of doc.querySelectorAll('button')) {
      const r = n.getBoundingClientRect();
      const t = (n.textContent || '').trim()
        .replace(/チャットとサイドチャットを開く$/, '').trim();
      if (r.top > 80 || r.left > 420 || r.width < 80 || r.height < 28 || r.height > 48) continue;
      if (!t || t.length > 60 || ['通話', 'チャット', 'スレッド', 'Muse'].includes(t)) continue;
      if (!pill || r.width > pill.w) pill = { t, w: r.width };
    }
    if (pill) return pill.t;
    const dt = (doc.title || '').replace(/\s*[—-].*$/, '').trim();
    return dt && !['チャット', 'スレッド', 'Muse'].includes(dt) ? dt : null;
  }
  const GENERIC_TITLES = new Set(['チャット', 'スレッド', 'Muse', '現在のチャット', '']);
  const isGenericTitle = t => GENERIC_TITLES.has((t || '').trim());
  // A split saved by v1.1.57-59 already has the generic iframe
  // header ("スレッド") persisted as the leaf title. Excluding
  // generic names in chatTitleOf cannot repair that: the iframe
  // then yields null and the saved name stays forever
  // (2026-12-23, reproduced in split-restore-test). Resolve a
  // generic leaf only from sources that know the real name:
  // the row it was opened from, the main document header when
  // the leaf is this page, or a sidebar row with the same URL.
  function resolveLeafTitle(leaf) {
    if (leaf.clickTitle && !isGenericTitle(leaf.clickTitle)) return leaf.clickTitle;
    if (leaf.url === location.href) {
      const t = chatTitleOf(document);
      if (t) return t;
    }
    try {
      for (const row of detectRows()) {
        if (resolveChatUrl(row) === leaf.url && !isGenericTitle(row.title)) {
          return row.title;
        }
      }
    } catch { /* sidebar not rendered yet */ }
    return null;
  }
  function repairLeafTitle(leaf) {
    if (!isGenericTitle(leaf.title)) return false;
    const t = resolveLeafTitle(leaf);
    if (!t) return false;
    leaf.title = t;
    return true;
  }
  function makeLeaf(title, url, clickTitle) {
    return { type: 'leaf', id: 'p' + (++paneSeq), title, url, clickTitle: clickTitle || null };
  }
  function leavesOf(node, out = []) {
    if (!node) return out;
    if (node.type === 'leaf') out.push(node);
    else { leavesOf(node.a, out); leavesOf(node.b, out); }
    return out;
  }
  function removeLeaf(node, id) {
    if (!node || node.type === 'leaf') return null;
    if (node.a.type === 'leaf' && node.a.id === id) return node.b;
    if (node.b.type === 'leaf' && node.b.id === id) return node.a;
    node.a = removeLeaf(node.a, id) || node.a;
    node.b = removeLeaf(node.b, id) || node.b;
    return node;
  }
  function insertAtLeaf(node, targetId, leaf, edge) {
    if (node.type === 'leaf') {
      if (node.id !== targetId) return node;
      const dir = (edge === 'left' || edge === 'right') ? 'row' : 'col';
      const first = (edge === 'left' || edge === 'top') ? leaf : node;
      const second = first === leaf ? node : leaf;
      return { type: 'split', dir, ratio: 0.5, a: first, b: second };
    }
    node.a = insertAtLeaf(node.a, targetId, leaf, edge);
    node.b = insertAtLeaf(node.b, targetId, leaf, edge);
    return node;
  }
  function moveLeaf(dragId, targetId, edge) {
    if (dragId === targetId || !splitTree) return;
    const leaf = leavesOf(splitTree).find(l => l.id === dragId);
    if (!leaf) return;
    splitTree = removeLeaf(splitTree, dragId);
    if (!splitTree) { splitTree = leaf; layoutSplit(); return; }
    splitTree = insertAtLeaf(splitTree, targetId, leaf, edge);
    layoutSplit();
  }
  function closeLeaf(id) {
    const elx = paneEls.get(id);
    if (elx) { elx.remove(); paneEls.delete(id); }
    splitTree = splitTree && splitTree.type === 'leaf' && splitTree.id === id
      ? null : removeLeaf(splitTree, id);
    if (!splitTree || leavesOf(splitTree).length < 2) exitSplit();
    else layoutSplit();
  }
  function saveSplit() {
    try {
      if (splitTree && leavesOf(splitTree).length >= 2) {
        for (const leaf of leavesOf(splitTree)) {
          if (isGenericTitle(leaf.title) && leaf.clickTitle &&
              !isGenericTitle(leaf.clickTitle)) leaf.title = leaf.clickTitle;
        }
        localStorage.setItem('muse-split-v1', JSON.stringify(splitTree));
      } else {
        localStorage.removeItem('muse-split-v1');
      }
    } catch { /* storage unavailable */ }
  }
  function exitSplit() {
    splitTree = null;
    saveSplit();
    paneEls.clear();
    if (splitRootEl) { splitRootEl.remove(); splitRootEl = null; }
  }

  function paneElement(leaf) {
    let pane = paneEls.get(leaf.id);
    if (pane) return pane;
    pane = el('div', 'mfo-pane');
    pane.dataset.mfoUi = '1';
    pane.dataset.paneId = leaf.id;
    const head = el('div', 'mfo-pane-head');
    const title = el('span', 'mfo-pane-title', esc(leaf.title));
    title.title = 'つかんで上下左右へ落とすと分割配置が変わる';
    head.appendChild(title);
    const mkBtn = (label, tip, fn) => {
      const b = el('button', 'mfo-pane-btn', label);
      b.title = tip;
      b.addEventListener('click', e => { e.stopPropagation(); fn(); });
      head.appendChild(b);
    };
    mkBtn('⧉', '新規ウィンドウで開く', () =>
      window.open(leaf.url, '_blank', 'width=1100,height=900'));
    mkBtn('◫', '右に分割', () => {
      const copy = makeLeaf(leaf.title, leaf.url, leaf.clickTitle);
      splitTree = insertAtLeaf(splitTree, leaf.id, copy, 'right');
      layoutSplit();
    });
    mkBtn('⬓', '下に分割', () => {
      const copy = makeLeaf(leaf.title, leaf.url, leaf.clickTitle);
      splitTree = insertAtLeaf(splitTree, leaf.id, copy, 'bottom');
      layoutSplit();
    });
    mkBtn('×', 'ペインを閉じる', () => closeLeaf(leaf.id));
    const frame = document.createElement('iframe');
    frame.className = 'mfo-pane-frame';
    frame.src = leaf.url;
    frame.addEventListener('load', () => {
      if (leaf.clickTitle) {
        try { clickChatByTitle(frame.contentDocument, leaf.clickTitle); } catch { /* ignore */ }
      }
      let tries = 0;
      const timer = setInterval(() => {
        tries++;
        try {
          if (isGenericTitle(leaf.title)) {
            const t = chatTitleOf(frame.contentDocument) ||
              resolveLeafTitle(leaf);
            if (t) {
              leaf.title = t;
              title.textContent = t;
              saveSplit();
              clearInterval(timer);
              return;
            }
          } else if (!leaf.clickTitle) {
            const t = chatTitleOf(frame.contentDocument);
            if (t && t !== leaf.title) {
              leaf.title = t;
              title.textContent = t;
              saveSplit();
              clearInterval(timer);
              return;
            }
            if (t) { clearInterval(timer); return; }
          } else {
            clearInterval(timer);
            return;
          }
        } catch { /* not ready */ }
        if (tries > 60) clearInterval(timer);
      }, 500);
    });
    pane.appendChild(head);
    pane.appendChild(frame);
    bindPaneDrag(head, title, leaf);
    paneEls.set(leaf.id, pane);
    splitRootEl.appendChild(pane);
    return pane;
  }

  function bindPaneDrag(head, title, leaf) {
    title.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      e.preventDefault();
      const ghost = el('div', 'mfo-pane-ghost', esc(leaf.title));
      ghost.dataset.mfoUi = '1';
      document.body.appendChild(ghost);
      const zone = el('div', 'mfo-pane-zone');
      zone.dataset.mfoUi = '1';
      splitRootEl.appendChild(zone);
      splitRootEl.classList.add('mfo-dragging');
      let drop = null;
      const move = ev => {
        ghost.style.left = (ev.clientX + 12) + 'px';
        ghost.style.top = (ev.clientY + 12) + 'px';
        drop = null;
        for (const other of leavesOf(splitTree)) {
          if (other.id === leaf.id) continue;
          const r = paneEls.get(other.id)?.getBoundingClientRect();
          if (!r || ev.clientX < r.left || ev.clientX > r.right ||
              ev.clientY < r.top || ev.clientY > r.bottom) continue;
          const fx = (ev.clientX - r.left) / r.width;
          const fy = (ev.clientY - r.top) / r.height;
          const dist = { left: fx, right: 1 - fx, top: fy, bottom: 1 - fy };
          const edge = Object.entries(dist).sort((a, b) => a[1] - b[1])[0][0];
          drop = { targetId: other.id, edge };
          const zr = splitRootEl.getBoundingClientRect();
          const zw = edge === 'left' || edge === 'right' ? r.width / 2 : r.width;
          const zh = edge === 'top' || edge === 'bottom' ? r.height / 2 : r.height;
          zone.style.display = 'block';
          zone.style.left = ((edge === 'right' ? r.left + r.width / 2 : r.left) - zr.left) + 'px';
          zone.style.top = ((edge === 'bottom' ? r.top + r.height / 2 : r.top) - zr.top) + 'px';
          zone.style.width = zw + 'px';
          zone.style.height = zh + 'px';
          break;
        }
        if (!drop) zone.style.display = 'none';
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        ghost.remove();
        zone.remove();
        splitRootEl.classList.remove('mfo-dragging');
        if (drop) moveLeaf(leaf.id, drop.targetId, drop.edge);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    });
  }

  let lastSplitSize = '';
  function layoutSplit() {
    if (!splitTree) return;
    if (!splitRootEl) {
      splitRootEl = el('div', 'mfo-split-root');
      splitRootEl.dataset.mfoUi = '1';
      document.body.appendChild(splitRootEl);
    }
    const W = splitRootEl.clientWidth || innerWidth;
    const H = splitRootEl.clientHeight || innerHeight;
    lastSplitSize = W + 'x' + H;
    saveSplit();
    const rects = new Map();
    const dividers = [];
    const walk = (node, x, y, w, h) => {
      if (node.type === 'leaf') { rects.set(node.id, { x, y, w, h }); return; }
      if (node.dir === 'row') {
        const w1 = Math.round(w * node.ratio);
        dividers.push({ node, x: x + w1 - 3, y, w: 6, h, vertical: true, bx: x, bw: w });
        walk(node.a, x, y, w1, h);
        walk(node.b, x + w1, y, w - w1, h);
      } else {
        const h1 = Math.round(h * node.ratio);
        dividers.push({ node, x, y: y + h1 - 3, w, h: 6, vertical: false, by: y, bh: h });
        walk(node.a, x, y, w, h1);
        walk(node.b, x, y + h1, w, h - h1);
      }
    };
    walk(splitTree, 0, 0, W, H);
    for (const leaf of leavesOf(splitTree)) {
      const pane = paneElement(leaf);
      const r = rects.get(leaf.id);
      pane.style.left = r.x + 'px';
      pane.style.top = r.y + 'px';
      pane.style.width = r.w + 'px';
      pane.style.height = r.h + 'px';
    }
    splitRootEl.querySelectorAll('.mfo-pane-divider').forEach(d => d.remove());
    for (const d of dividers) {
      const div = el('div', 'mfo-pane-divider');
      div.dataset.mfoUi = '1';
      div.style.left = d.x + 'px';
      div.style.top = d.y + 'px';
      div.style.width = d.w + 'px';
      div.style.height = d.h + 'px';
      div.style.cursor = d.vertical ? 'col-resize' : 'row-resize';
      div.addEventListener('pointerdown', e => {
        e.preventDefault();
        splitRootEl.classList.add('mfo-dragging');
        const move = ev => {
          const zr = splitRootEl.getBoundingClientRect();
          d.node.ratio = d.vertical
            ? Math.min(0.85, Math.max(0.15, (ev.clientX - zr.left - d.bx) / d.bw))
            : Math.min(0.85, Math.max(0.15, (ev.clientY - zr.top - d.by) / d.bh));
          layoutSplit();
        };
        const up = () => {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
          splitRootEl.classList.remove('mfo-dragging');
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
      });
      splitRootEl.appendChild(div);
    }
  }

  function openSplit(row) {
    if (inIframe) return;
    const url = resolveChatUrl(row);
    const leaf = makeLeaf(row.title, url || location.origin + '/',
      url ? null : row.title);
    if (!splitTree) {
      const current = makeLeaf(chatTitleOf(document) || '現在のチャット',
        location.href, null);
      splitTree = { type: 'split', dir: 'row', ratio: 0.5, a: current, b: leaf };
    } else {
      splitTree = { type: 'split', dir: 'row', ratio: 0.65, a: splitTree, b: leaf };
    }
    layoutSplit();
  }
  function openInNewWindow(row) {
    const url = resolveChatUrl(row);
    const win = window.open(url || location.origin + '/', '_blank',
      'width=1100,height=900');
    if (!url && win) {
      let tries = 0;
      const timer = setInterval(() => {
        tries++;
        try {
          if (win.document && win.document.querySelector('div[class*="group/nav-row"]')) {
            clickChatByTitle(win.document, row.title);
            clearInterval(timer);
          }
        } catch { /* not ready */ }
        if (tries > 40) clearInterval(timer);
      }, 300);
    }
  }
  const healSplit = () => {
    if (inIframe || !splitTree) return;
    if (!splitRootEl || !splitRootEl.isConnected) {
      splitRootEl = null;
      paneEls.clear();
      layoutSplit();
    }
  };
  addEventListener('resize', () => {
    if (!splitTree || !splitRootEl) return;
    const size = splitRootEl.clientWidth + 'x' + splitRootEl.clientHeight;
    if (size === lastSplitSize) return;
    lastSplitSize = size;
    layoutSplit();
  }, { passive: true });
  if (!inIframe) {
    try {
      const saved = JSON.parse(localStorage.getItem('muse-split-v1') || 'null');
      if (saved && leavesOf(saved).length >= 2) {
        splitTree = saved;
        for (const leaf of leavesOf(splitTree)) repairLeafTitle(leaf);
        paneSeq = leavesOf(saved).length + 100;
        layoutSplit();
      }
    } catch { /* corrupted saved state */ }
    // The host rerender can drop our overlay root from the body;
    // heal it instead of losing the arranged split (2026-12-24).
    setInterval(healSplit, 2000);
    addEventListener('beforeunload', saveSplit);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') saveSplit();
      else healSplit();
    });
  }
  window.__mfoSplit = { openSplit, moveLeaf, closeLeaf, exitSplit, healSplit,
    getTree: () => splitTree, leaves: () => leavesOf(splitTree) };

  // Repair synchronously in the MutationObserver microtask, before
  // the browser paints the remounted sidebar without our folders.
  let scheduled = false;
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    scheduled = false;
    apply();
  };
  addEventListener('storage', e => {
    if (e.key === STORE_KEY && syncStateFromStorage()) schedule();
  });
  setInterval(schedule, 2000);
  new MutationObserver(mutations => {
    const relevant = mutations.some(m => {
      const target = m.target.nodeType === 1 ? m.target : m.target.parentElement;
      return target && !target.closest('[data-mfo-ui]');
    });
    if (relevant) schedule();
  }).observe(document.body, { childList: true, subtree: true });

  let resizeTimer = null;
  addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(schedule, 300);
  }, { passive: true });
  setInterval(apply, 10000);
  syncPull();
  setInterval(syncPull, 60000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') syncPull();
  });
  apply();
  console.info(`[Muse Chat Folders] v${VERSION} loaded.`);
})();
