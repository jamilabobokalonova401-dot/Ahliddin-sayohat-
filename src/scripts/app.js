import { DATA } from './data.js';

const ISLANDS = DATA.islands;
const ISLAND_BY_ID = Object.fromEntries(ISLANDS.map((i) => [i.id, i]));
const LETTERS = DATA.letters;
const LETTER_BY_ID = Object.fromEntries(LETTERS.map((l) => [l.id, l]));
const SEASONS = DATA.seasons;
const SEASON_BY_ID = Object.fromEntries(SEASONS.map((s) => [s.id, s]));
const SAILINGS = DATA.sailings;
const WEATHER_SEASONS = DATA.weatherSeasons || [];
const WEATHER = DATA.weather || {};
const QUIZ_QUESTIONS = DATA.quizQuestions || [];
const QUIZ_REASONS = DATA.quizReasons || {};
const SITE = DATA.site;
const CURRENCIES = SITE.currencies || {
  GBP: { code: 'GBP', symbol: '£', label: '£ GBP', rate: 1, suffix: false },
};
const DEFAULT_CURRENCY = CURRENCIES[SITE.defaultCurrency] ? SITE.defaultCurrency : 'GBP';
const MAINLAND = 'mainland';
const THEME_STORAGE_KEY = 'ahliddin-theme-v1';
const VALID_THEMES = new Set(['dawn', 'dusk', 'night']);

const MONTH_NAMES = [
  'Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun',
  'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr',
];

const SHORT_MONTH_NAMES = [
  'yan', 'fev', 'mar', 'apr', 'may', 'iyun',
  'iyul', 'avg', 'sen', 'okt', 'noy', 'dek',
];

function formatShortDate(utcDate) {
  return `${utcDate.getUTCDate()}-${SHORT_MONTH_NAMES[utcDate.getUTCMonth()]}`;
}

// ---------- Utilities ----------

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function prefersReducedMotion() {
  return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getSailing(from, to) {
  return SAILINGS[`${from}::${to}`] || { minutes: 0, fare: 0 };
}

function formatMinutes(total) {
  const hrs = Math.floor(total / 60);
  const mins = total % 60;
  if (hrs === 0) return `${mins} daq`;
  if (mins === 0) return `${hrs} soat`;
  return `${hrs} soat ${mins} daq`;
}

function plural(n, singular, pluralForm = singular) {
  return `${n} ${n === 1 ? singular : pluralForm}`;
}

function parseIsoDate(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  if (iso > SITE.maxStartDate) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt;
}

function addUtcDays(utcDate, offset) {
  return new Date(utcDate.getTime() + offset * 86400000);
}

function formatStopRange(startDayIndex, days, startUtc) {
  if (startUtc) {
    const first = addUtcDays(startUtc, startDayIndex);
    if (days === 1) return formatShortDate(first);
    const last = addUtcDays(startUtc, startDayIndex + days - 1);
    return `${formatShortDate(first)} – ${formatShortDate(last)}`;
  }
  const firstNum = startDayIndex + 1;
  if (days === 1) return `${firstNum}-kun`;
  return `${firstNum} – ${firstNum + days - 1}-kunlar`;
}

function formatSingleDayLabel(dayIndex, startUtc) {
  if (startUtc) {
    return formatShortDate(addUtcDays(startUtc, dayIndex));
  }
  return `${dayIndex + 1}-kun`;
}

function getStopDayDescriptions(island, days) {
  if (days === 1 && island.singleDay) {
    return [island.singleDay];
  }
  return island.days.slice(0, days);
}

// ---------- Persistent Storage with Memory Fallback ----------

let storageAvailable = false;
try {
  const probe = '__nacre_probe__';
  window.localStorage.setItem(probe, '1');
  window.localStorage.removeItem(probe);
  storageAvailable = true;
} catch {
  storageAvailable = false;
}

const memoryStore = {
  route: { stops: [], startDate: '' },
  tools: { trips: {}, newsletterEmail: '', currency: DEFAULT_CURRENCY, memories: [] },
};

function sanitizeMemories(rawList) {
  if (!Array.isArray(rawList)) return [];
  const out = [];
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const id = typeof item.id === 'string' && item.id ? item.id.slice(0, 64) : '';
    const title = typeof item.title === 'string' ? item.title.trim().slice(0, 80) : '';
    const note = typeof item.note === 'string' ? item.note.trim().slice(0, 600) : '';
    if (!id || !title || !note) continue;
    const islandId = item.islandId === 'general' || ISLAND_BY_ID[item.islandId] ? item.islandId : 'general';
    const date = typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date) ? item.date : '';
    const photoType =
      item.photoType === 'upload' || item.photoType === 'preset' ? item.photoType : 'none';
    const photoKey = typeof item.photoKey === 'string' ? item.photoKey.slice(0, 80) : '';
    const photoSrc = typeof item.photoSrc === 'string' ? item.photoSrc.slice(0, 300) : '';
    const createdAt = Number.isFinite(Number(item.createdAt)) ? Number(item.createdAt) : Date.now();
    out.push({ id, title, note, islandId, date, photoType, photoKey, photoSrc, createdAt });
  }
  return out;
}

function sanitizeRoute(raw) {
  const seen = new Set();
  const stops = [];
  if (raw && Array.isArray(raw.stops)) {
    for (const item of raw.stops) {
      if (!item || !ISLAND_BY_ID[item.id] || seen.has(item.id)) continue;
      seen.add(item.id);
      const rawDays = Number(item.days);
      const days = Number.isFinite(rawDays)
        ? Math.min(SITE.daysMax, Math.max(SITE.daysMin, Math.round(rawDays)))
        : ISLAND_BY_ID[item.id].defaultDays;
      stops.push({ id: item.id, days });
    }
  }
  const startDate = raw && typeof raw.startDate === 'string' && parseIsoDate(raw.startDate)
    ? raw.startDate
    : '';
  return { stops, startDate };
}

function sanitizeTools(raw) {
  const trips = raw && raw.trips && typeof raw.trips === 'object' ? raw.trips : {};
  const newsletterEmail =
    raw && typeof raw.newsletterEmail === 'string' ? raw.newsletterEmail.slice(0, 254) : '';
  const currency =
    raw && typeof raw.currency === 'string' && CURRENCIES[raw.currency]
      ? raw.currency
      : DEFAULT_CURRENCY;
  const memories = raw ? sanitizeMemories(raw.memories) : [];
  return { trips, newsletterEmail, currency, memories };
}

function loadRoute() {
  if (!storageAvailable) return sanitizeRoute(memoryStore.route);
  let raw;
  try {
    raw = window.localStorage.getItem(SITE.storageRouteKey);
  } catch {
    storageAvailable = false;
    return sanitizeRoute(memoryStore.route);
  }
  if (!raw) return { stops: [], startDate: '' };
  try {
    return sanitizeRoute(JSON.parse(raw));
  } catch {
    return sanitizeRoute(memoryStore.route);
  }
}

function saveRoute(route) {
  const clean = sanitizeRoute(route);
  memoryStore.route = clean;
  if (storageAvailable) {
    try {
      window.localStorage.setItem(SITE.storageRouteKey, JSON.stringify(clean));
    } catch {
      storageAvailable = false;
    }
  }
  return clean;
}

function loadTools() {
  if (!storageAvailable) return sanitizeTools(memoryStore.tools);
  let raw;
  try {
    raw = window.localStorage.getItem(SITE.storageToolsKey);
  } catch {
    storageAvailable = false;
    return sanitizeTools(memoryStore.tools);
  }
  if (!raw) return { trips: {}, newsletterEmail: '', currency: DEFAULT_CURRENCY, memories: [] };
  try {
    return sanitizeTools(JSON.parse(raw));
  } catch {
    return sanitizeTools(memoryStore.tools);
  }
}

function saveTools(tools) {
  const clean = sanitizeTools(tools);
  memoryStore.tools = clean;
  if (storageAvailable) {
    try {
      window.localStorage.setItem(SITE.storageToolsKey, JSON.stringify(clean));
    } catch {
      storageAvailable = false;
    }
  }
  return clean;
}

function getTripKey(route) {
  return `${route.stops.map((s) => `${s.id}:${s.days}`).join('|')}@${route.startDate || ''}`;
}

function getTripRecord(tools, route) {
  const key = getTripKey(route);
  if (!tools.trips[key] || typeof tools.trips[key] !== 'object') {
    tools.trips[key] = {
      checked: {},
      customItems: [],
      guests: SITE.guestsDefault,
      rates: {},
    };
  }
  const rec = tools.trips[key];
  if (!rec.checked || typeof rec.checked !== 'object') rec.checked = {};
  if (!Array.isArray(rec.customItems)) rec.customItems = [];
  if (!rec.rates || typeof rec.rates !== 'object') rec.rates = {};
  const g = Number(rec.guests);
  rec.guests = Number.isFinite(g)
    ? Math.min(SITE.guestsMax, Math.max(SITE.guestsMin, Math.round(g)))
    : SITE.guestsDefault;
  return rec;
}

// ---------- App State ----------

let stateRoute = loadRoute();
let stateTools = loadTools();
let selectedIslandId = 'lornwick';
let activeSeasonId = 'spring';
let activeWeatherSeasonId = WEATHER_SEASONS[0]?.id || 'spring';
let pendingMemoryPhoto = null;
let activeMemoryFilter = 'all';
let lightboxMemoryId = null;
let lastFocusedMemoryTrigger = null;
let galleryFilter = 'all';
let galleryView = 'main';
let galleryLightboxId = null;
let galleryLightboxView = 'main';
let lastGalleryTrigger = null;
let scrollRafPending = false;
let liveTimer = null;

// ---------- Currency Helpers ----------

function getCurrencyInfo(code = stateTools.currency) {
  return CURRENCIES[code] || CURRENCIES[DEFAULT_CURRENCY] || CURRENCIES.GBP;
}

function convertFromGbp(gbpAmount, code = stateTools.currency) {
  const info = getCurrencyInfo(code);
  return Math.round(Number(gbpAmount || 0) * info.rate);
}

function convertToGbp(localAmount, code = stateTools.currency) {
  const info = getCurrencyInfo(code);
  const gbp = Math.round(Number(localAmount || 0) / info.rate);
  return Math.min(SITE.priceMax, Math.max(SITE.priceMin, gbp));
}

function formatGroupedInt(value) {
  const rounded = Math.round(Number(value || 0));
  const sign = rounded < 0 ? '-' : '';
  const digits = String(Math.abs(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${sign}${digits}`;
}

function formatMoney(gbpAmount, code = stateTools.currency) {
  const info = getCurrencyInfo(code);
  const converted = convertFromGbp(gbpAmount, info.code);
  const formatted = formatGroupedInt(converted);
  return info.suffix ? `${formatted} ${info.symbol}` : `${info.symbol}${formatted}`;
}

function getCurrencyRateNote() {
  const usdText = CURRENCIES.USD ? String(CURRENCIES.USD.rate).replace('.', ',') : '1,27';
  const uzsText = CURRENCIES.UZS ? formatGroupedInt(CURRENCIES.UZS.rate) : '16 200';
  return `Taxminiy kurs: 1 £ = ${usdText} $ = ${uzsText} so‘m · Asosiy qiymatlar funt (£) da saqlanadi.`;
}

// ---------- IndexedDB Photo Store (with Memory Fallback) ----------

const PHOTO_DB_NAME = 'ahliddin-memories-db';
const PHOTO_STORE_NAME = 'photos';
const photoMemoryFallback = new Map();
const photoCache = new Map();
let photoDbPromise = null;

function openPhotoDb() {
  if (photoDbPromise) return photoDbPromise;
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.resolve(null);
  }
  photoDbPromise = new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(PHOTO_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(PHOTO_STORE_NAME)) {
          db.createObjectStore(PHOTO_STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return photoDbPromise;
}

async function putStoredPhoto(key, dataUrl) {
  photoCache.set(key, dataUrl);
  photoMemoryFallback.set(key, dataUrl);
  const db = await openPhotoDb();
  if (!db) return;
  await new Promise((resolve) => {
    try {
      const tx = db.transaction(PHOTO_STORE_NAME, 'readwrite');
      tx.objectStore(PHOTO_STORE_NAME).put(dataUrl, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function getStoredPhoto(key) {
  if (photoCache.has(key)) return photoCache.get(key);
  const db = await openPhotoDb();
  if (db) {
    const val = await new Promise((resolve) => {
      try {
        const tx = db.transaction(PHOTO_STORE_NAME, 'readonly');
        const req = tx.objectStore(PHOTO_STORE_NAME).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    if (val) {
      photoCache.set(key, val);
      return val;
    }
  }
  return photoMemoryFallback.get(key) || null;
}

async function deleteStoredPhoto(key) {
  photoCache.delete(key);
  photoMemoryFallback.delete(key);
  const db = await openPhotoDb();
  if (!db) return;
  await new Promise((resolve) => {
    try {
      const tx = db.transaction(PHOTO_STORE_NAME, 'readwrite');
      tx.objectStore(PHOTO_STORE_NAME).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type || !file.type.startsWith('image/')) {
      reject(new Error('Faqat rasm faylini tanlang (JPEG, PNG, WebP).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Rasmni o‘qib bo‘lmadi. Boshqa fayl tanlab ko‘ring.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Bu rasm formatini qayta ishlab bo‘lmadi.'));
      img.onload = () => {
        const maxWidth = 1200;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        try {
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        } catch {
          resolve(reader.result);
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function formatUzDate(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return 'Sana kiritilmagan';
  const [y, m, d] = iso.split('-').map(Number);
  const name = SHORT_MONTH_NAMES[m - 1];
  if (!name) return iso;
  return `${d}-${name} ${y}`;
}

function todayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function announce(text, duration = 2300) {
  const el = document.querySelector('[data-live-region]');
  if (!el) return;
  if (liveTimer) clearTimeout(liveTimer);
  el.textContent = '';
  requestAnimationFrame(() => {
    el.textContent = text;
    el.classList.add('is-visible');
  });
  liveTimer = setTimeout(() => {
    el.classList.remove('is-visible');
    el.textContent = '';
  }, duration);
}

function totalRouteDays(route = stateRoute) {
  return route.stops.reduce((sum, s) => sum + s.days, 0);
}

function getRouteLegs(route = stateRoute) {
  if (route.stops.length === 0) return [];
  const legs = [];
  let prev = MAINLAND;
  for (const stop of route.stops) {
    const leg = getSailing(prev, stop.id);
    legs.push({
      key: `leg:${prev}->${stop.id}`,
      from: prev,
      to: stop.id,
      fromName: prev === MAINLAND ? 'Materik' : ISLAND_BY_ID[prev].name,
      toName: ISLAND_BY_ID[stop.id].name,
      minutes: leg.minutes,
      defaultRate: leg.fare,
    });
    prev = stop.id;
  }
  const ret = getSailing(prev, MAINLAND);
  legs.push({
    key: `leg:${prev}->${MAINLAND}`,
    from: prev,
    to: MAINLAND,
    fromName: ISLAND_BY_ID[prev].name,
    toName: 'Materik',
    minutes: ret.minutes,
    defaultRate: ret.fare,
  });
  return legs;
}

function computePackingGroups(route = stateRoute) {
  const n = totalRouteDays(route);
  const startUtc = parseIsoDate(route.startDate);
  const groups = [];

  groups.push({
    id: 'boat',
    title: 'Kemada',
    items: [
      { key: 'boat:ticket', label: 'Parom chiptasi va bandargoh jadvallari' },
      { key: 'boat:coat', label: 'Kapyushonli yomg‘irpo‘sh kurtka' },
      { key: 'boat:bottle', label: 'Issiq choy uchun po‘lat termos' },
      { key: 'boat:pouch', label: 'Xatlar uchun mumlangan g‘ilof' },
    ],
  });

  if (n > 1) {
    const nights = n - 1;
    const socks = Math.min(n, 5);
    const clothes = Math.min(Math.ceil(n / 2), 4);
    const items = [
      { key: 'away:sleepwear', label: 'Tungi kiyim va kichik yuvinish to‘plami' },
      { key: 'away:charger', label: 'Quvvatlagich va sim' },
      { key: 'away:socks', label: `${socks} juft jun paypoq` },
      { key: 'away:clothes', label: `${clothes} to‘plam sohil kiyimi` },
    ];
    if (n > 5) {
      items.push({ key: 'away:soap', label: 'Hafta o‘rtasida yuvish uchun safar sovuni' });
    }
    groups.push({
      id: 'away',
      title: `Safarda ${nights} kecha`,
      items,
    });
  }

  if (startUtc) {
    const monthIdx = startUtc.getUTCMonth(); // 0..11
    const monthName = MONTH_NAMES[monthIdx];
    const isWarm = monthIdx >= 4 && monthIdx <= 7; // May (4) .. August (7)
    groups.push({
      id: 'season',
      title: `${monthName} oyi safari`,
      items: isWarm
        ? [
            { key: 'season:sunhat', label: 'Matoli quyosh shlyapasi' },
            { key: 'season:sunglasses', label: 'Suv shu’lasidan himoya ko‘zoynagi' },
          ]
        : [
            { key: 'season:woolhat', label: 'To‘qilgan shapka va iliq qo‘lqop' },
            { key: 'season:layer', label: 'Issiq tutuvchi jun ichki kiyim' },
          ],
    });
  }

  for (const stop of route.stops) {
    const isl = ISLAND_BY_ID[stop.id];
    groups.push({
      id: `island-${isl.id}`,
      title: isl.name,
      items: isl.pack.map((label, idx) => ({
        key: `isl:${isl.id}:${idx}`,
        label,
      })),
    });
  }

  return groups;
}

function getRate(rec, key, fallback) {
  if (Object.prototype.hasOwnProperty.call(rec.rates, key)) {
    const val = Number(rec.rates[key]);
    if (Number.isFinite(val) && val >= SITE.priceMin && val <= SITE.priceMax) {
      return Math.round(val);
    }
  }
  return fallback;
}

function computeCosts(route = stateRoute, tools = stateTools) {
  const rec = getTripRecord(tools, route);
  const guests = rec.guests;
  const rooms = Math.ceil(guests / 2);
  const totalDays = totalRouteDays(route);
  const totalNights = Math.max(0, totalDays - 1);

  const legs = getRouteLegs(route).map((leg) => {
    const rate = getRate(rec, leg.key, leg.defaultRate);
    return {
      ...leg,
      label: `${leg.fromName} → ${leg.toName}`,
      meta: plural(guests, 'mehmon'),
      rate,
      total: rate * guests,
    };
  });
  const boatSubtotal = legs.reduce((s, l) => s + l.total, 0);

  const roomLines = [];
  route.stops.forEach((stop, idx) => {
    const isl = ISLAND_BY_ID[stop.id];
    const nights = idx === route.stops.length - 1 ? stop.days - 1 : stop.days;
    if (nights <= 0) return;
    const key = `room:${isl.id}`;
    const rate = getRate(rec, key, isl.roomRate);
    roomLines.push({
      key,
      label: isl.roomName,
      islandName: isl.name,
      nights,
      meta: `${plural(rooms, 'xona')} × ${plural(nights, 'kecha')}`,
      rate,
      total: rate * rooms * nights,
    });
  });
  const roomsSubtotal = roomLines.reduce((s, r) => s + r.total, 0);

  const mealRate = getRate(rec, 'meals', SITE.mealRateDefault);
  const mealsLine = {
    key: 'meals',
    label: 'Ovqatlanish',
    meta: `${plural(guests, 'mehmon')} × ${plural(totalDays, 'kun')}`,
    rate: mealRate,
    total: mealRate * guests * totalDays,
  };

  const visitLines = route.stops.map((stop) => {
    const isl = ISLAND_BY_ID[stop.id];
    const key = `visit:${isl.id}`;
    const rate = getRate(rec, key, isl.visitRate);
    return {
      key,
      label: isl.visitName,
      islandName: isl.name,
      meta: plural(guests, 'mehmon'),
      rate,
      total: rate * guests,
    };
  });

  const otherRate = getRate(rec, 'other', 0);
  const otherLine = {
    key: 'other',
    label: 'Boshqa xarajatlar',
    meta: 'Butun safar',
    rate: otherRate,
    total: otherRate,
  };

  const extrasSubtotal =
    mealsLine.total +
    visitLines.reduce((s, v) => s + v.total, 0) +
    otherLine.total;

  const grandTotal = boatSubtotal + roomsSubtotal + extrasSubtotal;
  const perGuest = Math.round(grandTotal / guests);

  return {
    guests,
    rooms,
    totalDays,
    totalNights,
    legs,
    boatSubtotal,
    roomLines,
    roomsSubtotal,
    mealsLine,
    visitLines,
    otherLine,
    extrasSubtotal,
    grandTotal,
    perGuest,
  };
}

// ---------- Downloads (UTF-8 .txt) ----------

function downloadTextFile(filename, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function buildPackingDownloadText() {
  const route = stateRoute;
  const rec = getTripRecord(stateTools, route);
  const groups = computePackingGroups(route);
  const names = route.stops.map((s) => ISLAND_BY_ID[s.id].name).join(', ');
  const totalDays = totalRouteDays(route);
  const lines = [
    'SADAF YO‘LI — BUYUMLAR RO‘YXATI',
    `${names} · ${plural(totalDays, 'kun')}${route.startDate ? ` · Boshlanish sanasi: ${route.startDate}` : ''}`,
    'Barcha joylar, qatnovlar va davomiyliklar to‘qimadir.',
    '',
  ];

  for (const g of groups) {
    lines.push(g.title.toUpperCase());
    for (const item of g.items) {
      const mark = rec.checked[item.key] ? 'x' : ' ';
      lines.push(`  [${mark}] ${item.label}`);
    }
    lines.push('');
  }

  if (rec.customItems.length > 0) {
    lines.push('O‘ZINGIZ QO‘SHGAN BUYUMLAR');
    for (const item of rec.customItems) {
      const mark = rec.checked[item.id] ? 'x' : ' ';
      lines.push(`  [${mark}] ${item.text}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

function buildCostsDownloadText() {
  const route = stateRoute;
  const costs = computeCosts(route, stateTools);
  const cur = getCurrencyInfo();
  const fmt = (gbp) => formatMoney(gbp, cur.code);
  const names = route.stops.map((s) => ISLAND_BY_ID[s.id].name).join(', ');
  const lines = [
    'SADAF YO‘LI — SAFAR XARAJATLARI HISOBI',
    `${names} · ${plural(costs.guests, 'mehmon')} · ${plural(costs.totalDays, 'kun')} · ${plural(costs.totalNights, 'kecha')}`,
    `Valyuta: ${cur.code}${cur.code !== 'GBP' ? ` (${getCurrencyRateNote()})` : ''}`,
    'Barcha chipta narxlari, tariflar va joylar to‘qimadir.',
    '',
    'POCHTA KEMASI',
  ];

  for (const l of costs.legs) {
    lines.push(`  ${l.label} (${l.meta} @ ${fmt(l.rate)}): ${fmt(l.total)}`);
  }
  lines.push(`  Oraliq jami: ${fmt(costs.boatSubtotal)}`, '');

  if (costs.roomLines.length > 0) {
    lines.push('XONALAR');
    for (const r of costs.roomLines) {
      lines.push(`  ${r.label} — ${r.islandName} (${r.meta} @ ${fmt(r.rate)}): ${fmt(r.total)}`);
    }
    lines.push(`  Oraliq jami: ${fmt(costs.roomsSubtotal)}`, '');
  }

  lines.push('OVQATLANISH VA TASHRIFLAR');
  lines.push(`  ${costs.mealsLine.label} (${costs.mealsLine.meta} @ ${fmt(costs.mealsLine.rate)}): ${fmt(costs.mealsLine.total)}`);
  for (const v of costs.visitLines) {
    lines.push(`  ${v.label} — ${v.islandName} (${v.meta} @ ${fmt(v.rate)}): ${fmt(v.total)}`);
  }
  lines.push(`  ${costs.otherLine.label}: ${fmt(costs.otherLine.total)}`);
  lines.push(`  Oraliq jami: ${fmt(costs.extrasSubtotal)}`, '');
  lines.push(`UMUMIY XARAJAT: ${fmt(costs.grandTotal)} (har bir mehmonga ${fmt(costs.perGuest)})`);
  lines.push('');
  return lines.join('\n');
}

function buildMemoriesDownloadText() {
  const lines = [
    'SADAF YO‘LI — SAYOHAT XOTIRALARI',
    `Jami yozuvlar: ${stateTools.memories.length}`,
    'Barcha yozuvlar brauzeringizdan eksport qilingan.',
    '',
  ];
  for (const mem of stateTools.memories) {
    const islandLabel = mem.islandId === 'general' ? 'Umumiy safar' : ISLAND_BY_ID[mem.islandId]?.name || mem.islandId;
    lines.push(`— ${mem.title}`);
    lines.push(`  ${islandLabel} · ${formatUzDate(mem.date)}`);
    lines.push(`  ${mem.note.replace(/\n/g, '\n  ')}`);
    lines.push('');
  }
  return lines.join('\n');
}

function buildFieldGuideDownloadText() {
  const route = stateRoute;
  const startUtc = parseIsoDate(route.startDate);
  const legs = getRouteLegs(route);
  const totalMinutes = legs.reduce((s, l) => s + l.minutes, 0);
  const names = route.stops.map((s) => ISLAND_BY_ID[s.id].name).join(' → ');
  const lines = [
    'SADAF YO‘LI — SAFAR YO‘RIQNOMASI',
    `Yo‘nalish: Materik → ${names} → Materik`,
    `${plural(route.stops.length, 'orol')} · ${plural(totalRouteDays(route), 'kun')} · ${legs.length} ta qatnov (dengizda ${formatMinutes(totalMinutes)})`,
    route.startDate ? `Birinchi kun: ${route.startDate}` : 'Birinchi kun: Moslashuvchan',
    'Barcha joylar, qatnovlar, narxlar va davomiyliklar to‘qimadir.',
    '',
    'QATNOVLAR VA SOHILDAGI KUNLAR',
    '------------------------------',
  ];

  let dayCursor = 0;
  route.stops.forEach((stop, idx) => {
    const isl = ISLAND_BY_ID[stop.id];
    const leg = legs[idx];
    const range = formatStopRange(dayCursor, stop.days, startUtc);
    lines.push('');
    lines.push(`[Qatnov] ${leg.fromName} → ${leg.toName} · ${formatMinutes(leg.minutes)} · £${leg.defaultRate} odatiy chipta`);
    lines.push(`${idx + 1}. ${isl.name} (${range} · ${plural(stop.days, 'kun')})`);
    const descs = getStopDayDescriptions(isl, stop.days);
    descs.forEach((desc, dIdx) => {
      lines.push(`   ${formatSingleDayLabel(dayCursor + dIdx, startUtc)}: ${desc}`);
    });
    lines.push(`   Sayr: ${isl.practical.walkTitle} (${isl.practical.walkMeta})`);
    lines.push(`   Tushlik: ${isl.practical.lunchTitle} — ${isl.practical.lunchBody}`);
    lines.push(`   Turar joy: ${isl.practical.stayHeading} — ${isl.practical.stayBody}`);
    lines.push(`   Amaliy: ${isl.practical.title} — ${isl.practical.intro}`);
    lines.push(`   Agar yomg‘ir yog‘sa: ${isl.practical.rainBody}`);
    dayCursor += stop.days;
  });

  const retLeg = legs[legs.length - 1];
  lines.push('');
  lines.push(`[Qaytish qatnovi] ${retLeg.fromName} → ${retLeg.toName} · ${formatMinutes(retLeg.minutes)} · £${retLeg.defaultRate} odatiy chipta`);
  lines.push('');
  lines.push('========================================');
  lines.push('');
  lines.push(buildPackingDownloadText());
  lines.push('========================================');
  lines.push('');
  lines.push(buildCostsDownloadText());

  return lines.join('\n');
}

// ---------- Route Mutations ----------

function toggleIsland(id, { silent = false } = {}) {
  const isl = ISLAND_BY_ID[id];
  if (!isl) return;
  const idx = stateRoute.stops.findIndex((s) => s.id === id);
  let actionWord = 'qo‘shildi';
  if (idx >= 0) {
    stateRoute.stops.splice(idx, 1);
    actionWord = 'olib tashlandi';
  } else {
    stateRoute.stops.push({ id, days: isl.defaultDays });
    actionWord = 'qo‘shildi';
  }
  stateRoute = saveRoute(stateRoute);
  syncAllUI();
  if (!silent) {
    const d = totalRouteDays(stateRoute);
    announce(
      stateRoute.stops.length === 0
        ? `${isl.name} olib tashlandi · 0 kun`
        : `${isl.name} ${actionWord} · ${plural(d, 'kun')}`
    );
  }
}

function appendMissingIslands(ids) {
  let addedNames = [];
  for (const id of ids) {
    const isl = ISLAND_BY_ID[id];
    if (!isl) continue;
    if (!stateRoute.stops.some((s) => s.id === id)) {
      stateRoute.stops.push({ id, days: isl.defaultDays });
      addedNames.push(isl.name);
    }
  }
  stateRoute = saveRoute(stateRoute);
  syncAllUI();
  const d = totalRouteDays(stateRoute);
  if (addedNames.length > 0) {
    announce(`${addedNames.join(' va ')} qo‘shildi · ${plural(d, 'kun')}`);
  } else {
    announce(`Allaqachon yo‘nalishingizda · ${plural(d, 'kun')}`);
  }
}

function setSampleRoute(ids) {
  const stops = ids
    .filter((id) => Boolean(ISLAND_BY_ID[id]))
    .map((id) => ({ id, days: ISLAND_BY_ID[id].defaultDays }));
  stateRoute = saveRoute({ stops, startDate: stateRoute.startDate });
  syncAllUI();
  const names = stops.map((s) => ISLAND_BY_ID[s.id].name).join(' va ');
  announce(`${names} qo‘shildi · ${plural(totalRouteDays(stateRoute), 'kun')}`);
}

// ---------- UI Synchronizers ----------

function syncGlobalBadgesAndToggles() {
  const count = stateRoute.stops.length;
  document.querySelectorAll('[data-passage-count]').forEach((el) => {
    el.textContent = String(count);
  });

  document.querySelectorAll('[data-toggle-island]').forEach((btn) => {
    const id = btn.getAttribute('data-toggle-island');
    const inRoute = stateRoute.stops.some((s) => s.id === id);
    if (btn.hasAttribute('data-place-btn')) {
      btn.classList.toggle('is-selected', inRoute);
      btn.setAttribute('aria-pressed', inRoute ? 'true' : 'false');
      const mark = btn.querySelector('[data-place-mark]');
      if (mark) mark.textContent = inRoute ? '✓' : '+';
    } else {
      btn.classList.toggle('is-added', inRoute);
      btn.setAttribute('aria-pressed', inRoute ? 'true' : 'false');
      btn.textContent = inRoute ? '✓ Yo‘nalishimda bor' : '+ Yo‘nalishga qo‘shish';
    }
  });
}

function syncAtlas({ animateCard = false, traceLine = false } = {}) {
  const atlas = document.querySelector('[data-atlas]');
  if (!atlas) return;

  const orderMap = new Map(stateRoute.stops.map((s, idx) => [s.id, idx + 1]));

  atlas.querySelectorAll('[data-pin]').forEach((pin) => {
    const id = pin.getAttribute('data-pin');
    const order = orderMap.get(id);
    const isSelected = id === selectedIslandId;
    pin.classList.toggle('is-planned', Boolean(order));
    pin.classList.toggle('is-selected', isSelected);
    pin.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
    const disc = pin.querySelector('[data-pin-disc]');
    if (disc) {
      disc.textContent = order ? String(order) : '✧';
    }
  });

  // Route polyline
  const poly = atlas.querySelector('[data-route-line]');
  if (poly) {
    if (stateRoute.stops.length >= 2) {
      const pts = stateRoute.stops
        .map((s) => {
          const isl = ISLAND_BY_ID[s.id];
          return `${(isl.anchor[0] * 8).toFixed(2)},${(isl.anchor[1] * 5.8).toFixed(2)}`;
        })
        .join(' ');
      poly.setAttribute('points', pts);
      if (traceLine && !prefersReducedMotion() && typeof poly.getTotalLength === 'function') {
        const len = poly.getTotalLength();
        poly.style.transition = 'none';
        poly.style.strokeDasharray = `${len}`;
        poly.style.strokeDashoffset = `${len}`;
        poly.getBoundingClientRect();
        poly.style.transition = 'stroke-dashoffset 1.1s cubic-bezier(.18,.7,.2,1)';
        poly.style.strokeDashoffset = '0';
        setTimeout(() => {
          poly.style.transition = '';
          poly.style.strokeDasharray = '6 5';
          poly.style.strokeDashoffset = '';
        }, 1150);
      } else {
        poly.style.strokeDasharray = '6 5';
        poly.style.strokeDashoffset = '';
      }
    } else {
      poly.setAttribute('points', '');
    }
  }

  // Postcard
  const isl = ISLAND_BY_ID[selectedIslandId] || ISLANDS[0];
  const stopIdx = stateRoute.stops.findIndex((s) => s.id === isl.id);
  const stopEntry = stopIdx >= 0 ? stateRoute.stops[stopIdx] : null;
  const days = stopEntry ? stopEntry.days : isl.defaultDays;

  let prevId = MAINLAND;
  if (stopIdx > 0) {
    prevId = stateRoute.stops[stopIdx - 1].id;
  } else if (stopIdx === -1 && stateRoute.stops.length > 0) {
    prevId = stateRoute.stops[stateRoute.stops.length - 1].id;
  }
  const prevName = prevId === MAINLAND ? 'Materik' : ISLAND_BY_ID[prevId].name;
  const leg = getSailing(prevId, isl.id);

  const inner = atlas.querySelector('[data-postcard-inner]');
  const photoLink = atlas.querySelector('[data-card-photo-link]');
  const img = atlas.querySelector('[data-card-img]');
  const meta = atlas.querySelector('[data-card-meta]');
  const title = atlas.querySelector('[data-card-title]');
  const blurb = atlas.querySelector('[data-card-blurb]');
  const sailing = atlas.querySelector('[data-card-sailing]');
  const explore = atlas.querySelector('[data-card-explore]');
  const toggle = atlas.querySelector('[data-card-toggle]');

  if (photoLink) {
    photoLink.setAttribute('href', isl.file);
    photoLink.setAttribute('aria-label', `${isl.name} sahifasini ochish`);
  }
  if (img) {
    img.src = isl.image;
    img.alt = isl.imageAlt;
  }
  if (meta) meta.textContent = `${isl.region} · ${plural(days, 'kun')}`;
  if (title) title.textContent = isl.name;
  if (blurb) blurb.textContent = isl.postcard;
  if (sailing) {
    sailing.textContent = `${prevName}dan · ${formatMinutes(leg.minutes)} · £${leg.fare} odatiy chipta`;
  }
  if (explore) explore.setAttribute('href', isl.file);
  if (toggle) {
    toggle.setAttribute('data-toggle-island', isl.id);
    const inRoute = stopIdx >= 0;
    toggle.classList.toggle('is-added', inRoute);
    toggle.setAttribute('aria-pressed', inRoute ? 'true' : 'false');
    toggle.textContent = inRoute ? '✓ Yo‘nalishimda bor' : '+ Yo‘nalishga qo‘shish';
  }

  if (animateCard && inner && !prefersReducedMotion()) {
    inner.classList.remove('is-swapping');
    void inner.offsetWidth;
    inner.classList.add('is-swapping');
  }

  // Legend
  const legend = atlas.querySelector('[data-chart-legend]');
  if (legend) {
    if (stateRoute.stops.length === 0) {
      legend.textContent = 'Tasviriy xarita · Navigatsiya uchun emas';
    } else {
      const legs = getRouteLegs(stateRoute);
      const mins = legs.reduce((s, l) => s + l.minutes, 0);
      const fare = legs.reduce((s, l) => s + l.defaultRate, 0);
      legend.textContent = `${plural(stateRoute.stops.length, 'orol')} · ${plural(
        totalRouteDays(stateRoute),
        'kun'
      )} · ${legs.length} ta qatnov · ${formatMinutes(mins)} · £${fare} odatiy chiptalar · Tasviriy xarita · Navigatsiya uchun emas`;
    }
  }

  syncWeatherBoard();
}

function buildWavePath(amplitude, baseY) {
  const a = Math.max(2, Math.min(18, amplitude));
  return `M0 ${baseY} Q 32.5 ${baseY - a}, 65 ${baseY} T 130 ${baseY} T 195 ${baseY} T 260 ${baseY}`;
}

function syncWeatherBoard() {
  const board = document.querySelector('[data-weather-board]');
  if (!board) return;
  const isl = ISLAND_BY_ID[selectedIslandId] || ISLANDS[0];
  const byIsland = WEATHER[isl.id] || WEATHER.lornwick;
  if (!byIsland) return;
  const w = byIsland[activeWeatherSeasonId] || byIsland.spring;
  if (!w) return;

  board.querySelectorAll('[data-weather-season]').forEach((btn) => {
    const active = btn.getAttribute('data-weather-season') === activeWeatherSeasonId;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });

  const formatTemp = (n) => (n > 0 ? `+${n}°C` : `${n}°C`);
  const formatWave = (n) => `${String(Number(n).toFixed(1)).replace('.', ',')} m`;

  const setText = (sel, val) => {
    const el = board.querySelector(sel);
    if (el) el.textContent = val;
  };

  setText('[data-weather-island]', isl.name);
  setText('[data-weather-condition]', w.condition);
  setText('[data-weather-air]', formatTemp(w.airTemp));
  setText('[data-weather-sea]', formatTemp(w.seaTemp));
  setText('[data-weather-wind]', `${w.windSpeed} m/s · ${w.windDir}`);
  setText('[data-weather-wind-short]', `${w.windSpeed} m/s · ${w.windDir}`);
  setText('[data-weather-wave]', formatWave(w.waveHeight));
  setText('[data-weather-vis]', `${w.visibility} km`);
  setText('[data-weather-tide]', w.tide);
  setText('[data-weather-note]', w.sailingNote);

  const arrow = board.querySelector('[data-weather-arrow]');
  if (arrow) {
    arrow.style.transform = `rotate(${w.windDeg}deg)`;
  }

  const mainWave = board.querySelector('[data-weather-wave-path]');
  const subWave = board.querySelector('[data-weather-wave-path-sub]');
  if (mainWave) mainWave.setAttribute('d', buildWavePath(w.waveHeight * 6.5, 28));
  if (subWave) subWave.setAttribute('d', buildWavePath(w.waveHeight * 4.2, 40));
}

function renderEmptySampleHtml() {
  return `<section class="sample-trip" data-empty-sample>
    <h2 class="sample-trip-heading">Qaysi yo‘nalish?</h2>
    <p class="sample-trip-lead">Daftarni sinash uchun tayyor yo‘nalishni yuklang yoki xaritadan bekatlarni tanlang. Buyumlar ro‘yxati va safar byudjeti orollaringiz, sanalar va qolish muddatingizga qarab yangilanadi.</p>
    <div class="sample-trip-actions">
      <button type="button" class="btn btn-primary under" data-sample-trip="lornwick,corren">Lornwick va Corren’da ikki kun</button>
      <button type="button" class="btn under" data-sample-trip="irren,vey-fell">Irren va Vey Fell’da to‘rt kun</button>
      <a class="btn under" href="island-atlas.html">Xaritadan tanlash</a>
    </div>
  </section>`;
}

function renderPassagePage({ restoreFocusSelector = null } = {}) {
  const container = document.querySelector('[data-passage-content]');
  if (!container) return;

  const summary = document.querySelector('[data-passage-summary]');
  const storageLabel = storageAvailable ? 'Ushbu qurilmada saqlangan' : 'Faqat shu tashrif uchun';

  if (stateRoute.stops.length === 0) {
    if (summary) summary.textContent = 'Dengiz safaringizning ilk orolini tanlang.';
    container.innerHTML = renderEmptySampleHtml();
    return;
  }

  const totalDays = totalRouteDays(stateRoute);
  if (summary) {
    summary.textContent = `${plural(stateRoute.stops.length, 'orol')} · ${plural(totalDays, 'kun')} · ${storageLabel}`;
  }

  const startUtc = parseIsoDate(stateRoute.startDate);
  const legs = getRouteLegs(stateRoute);
  const totalMinutes = legs.reduce((s, l) => s + l.minutes, 0);

  let dayCursor = 0;
  const stopRows = stateRoute.stops
    .map((stop, idx) => {
      const isl = ISLAND_BY_ID[stop.id];
      const range = formatStopRange(dayCursor, stop.days, startUtc);
      dayCursor += stop.days;
      return `<li class="stop-row" data-stop-id="${isl.id}">
        <a class="stop-link" href="${isl.file}">
          <span class="stop-dates">${esc(range)}</span>
          <span class="stop-name">${esc(isl.name)}</span>
        </a>
        <div class="stop-stepper">
          <button type="button" class="icon-btn" data-stop-action="dec" data-stop-id="${isl.id}" aria-label="${esc(isl.name)}’da bir kun kamaytirish"${
            stop.days <= SITE.daysMin ? ' disabled' : ''
          }>−</button>
          <span class="stop-days-label">${plural(stop.days, 'kun')}</span>
          <button type="button" class="icon-btn" data-stop-action="inc" data-stop-id="${isl.id}" aria-label="${esc(isl.name)}’da bir kun ko‘paytirish"${
            stop.days >= SITE.daysMax ? ' disabled' : ''
          }>+</button>
        </div>
        <div class="stop-controls">
          <button type="button" class="icon-btn" data-stop-action="up" data-stop-id="${isl.id}" aria-label="${esc(isl.name)}’ni oldinroqqa surish"${
            idx === 0 ? ' disabled' : ''
          }>↑</button>
          <button type="button" class="icon-btn" data-stop-action="down" data-stop-id="${isl.id}" aria-label="${esc(isl.name)}’ni keyinroqqa surish"${
            idx === stateRoute.stops.length - 1 ? ' disabled' : ''
          }>↓</button>
          <button type="button" class="icon-btn icon-btn-remove" data-stop-action="remove" data-stop-id="${isl.id}" aria-label="${esc(isl.name)}’ni olib tashlash">×</button>
        </div>
      </li>`;
    })
    .join('');

  let logCursor = 0;
  const logEntries = stateRoute.stops
    .map((stop, idx) => {
      const isl = ISLAND_BY_ID[stop.id];
      const leg = legs[idx];
      const descs = getStopDayDescriptions(isl, stop.days);
      const dayHtml = descs
        .map((desc, dIdx) => {
          const label =
            stop.days > 1 || startUtc
              ? `<strong>${esc(formatSingleDayLabel(logCursor + dIdx, startUtc))}</strong>`
              : '';
          return `<p class="logbook-day">${label}${esc(desc)}</p>`;
        })
        .join('');
      logCursor += stop.days;
      return `<p class="arrival">${esc(leg.fromName)} → ${esc(leg.toName)} · ${formatMinutes(leg.minutes)} · £${leg.defaultRate} odatiy chipta</p>
        <h3 class="logbook-island">${esc(isl.name)}</h3>
        ${dayHtml}`;
    })
    .join('');

  const retLeg = legs[legs.length - 1];

  container.innerHTML = `<section class="ledger">
      <div class="ledger-head">
        <h2 class="ledger-heading">Qatnovlar</h2>
        <label class="date-field">
          <span>Birinchi kun</span>
          <input class="date-input" type="date" max="${SITE.maxStartDate}" value="${esc(stateRoute.startDate)}" data-start-date>
        </label>
      </div>
      <ol class="stop-list">
        ${stopRows}
      </ol>
      <div class="ledger-footer">
        <a class="btn under" href="island-atlas.html">Yo‘nalishni xaritada ko‘rish</a>
        <button type="button" class="btn btn-primary" data-download-guide>Yo‘riqnomani yuklab olish</button>
      </div>
    </section>

    <section class="logbook">
      <h2 class="logbook-heading">Sohildagi kunlar</h2>
      <p class="fine">${legs.length} ta qatnov, suvda jami ${formatMinutes(totalMinutes)}. Barcha chipta narxlari, qatnovlar va sohillar to‘qimadir.</p>
      ${logEntries}
      <p class="arrival">${esc(retLeg.fromName)} → ${esc(retLeg.toName)} · ${formatMinutes(retLeg.minutes)} · £${retLeg.defaultRate} odatiy chipta</p>
      <div class="logbook-actions">
        <a class="btn under" href="packing-list.html">Ushbu safarga narsa yig‘ish</a>
        <a class="btn under" href="trip-costs.html">Xarajatlarni hisoblash</a>
      </div>
    </section>`;

  if (restoreFocusSelector) {
    const target = container.querySelector(restoreFocusSelector);
    if (target && !target.disabled) {
      target.focus({ preventScroll: true });
      const rect = target.getBoundingClientRect();
      if (rect.top < 0 || rect.bottom > window.innerHeight) {
        target.scrollIntoView({ block: 'nearest' });
      }
    }
  }
}

function renderPackingPage() {
  const container = document.querySelector('[data-packing-content]');
  if (!container) return;

  if (stateRoute.stops.length === 0) {
    container.innerHTML = renderEmptySampleHtml();
    return;
  }

  const rec = getTripRecord(stateTools, stateRoute);
  const groups = computePackingGroups(stateRoute);
  const totalDays = totalRouteDays(stateRoute);
  const startUtc = parseIsoDate(stateRoute.startDate);
  const names = stateRoute.stops.map((s) => ISLAND_BY_ID[s.id].name).join(', ');
  const routeLine = startUtc
    ? `${names} · ${plural(totalDays, 'kun')} · ${MONTH_NAMES[startUtc.getUTCMonth()]}`
    : `${names} · ${plural(totalDays, 'kun')}`;

  const allKeys = [
    ...groups.flatMap((g) => g.items.map((i) => i.key)),
    ...rec.customItems.map((c) => c.id),
  ];
  const checkedCount = allKeys.filter((k) => Boolean(rec.checked[k])).length;

  const groupsHtml = groups
    .map(
      (g) => `<div class="pack-group">
        <h2 class="pack-group-title">${esc(g.title)}</h2>
        <ul class="pack-list">
          ${g.items
            .map((item) => {
              const checked = Boolean(rec.checked[item.key]);
              return `<li class="pack-item${checked ? ' is-checked' : ''}">
                <label class="pack-label">
                  <input class="pack-check" type="checkbox" data-pack-check="${esc(item.key)}"${checked ? ' checked' : ''}>
                  <span class="pack-text">${esc(item.label)}</span>
                </label>
              </li>`;
            })
            .join('')}
        </ul>
      </div>`
    )
    .join('');

  const customListHtml =
    rec.customItems.length > 0
      ? `<ul class="pack-list" style="margin-bottom: 18px;">
          ${rec.customItems
            .map((item) => {
              const checked = Boolean(rec.checked[item.id]);
              return `<li class="pack-item${checked ? ' is-checked' : ''}">
                <label class="pack-label">
                  <input class="pack-check" type="checkbox" data-pack-check="${esc(item.id)}"${checked ? ' checked' : ''}>
                  <span class="pack-text">${esc(item.text)}</span>
                </label>
                <button type="button" class="pack-delete" data-pack-delete="${esc(item.id)}" aria-label="${esc(item.text)} buyumini o‘chirish">×</button>
              </li>`;
            })
            .join('')}
        </ul>`
      : '';

  const persistNote = storageAvailable
    ? 'Ko‘rsatilgan miqdorlarni har bir kishi uchun oling. Belgilangan kataklar va o‘zingiz qo‘shgan buyumlar aynan shu yo‘nalish, muddat va boshlanish sanasi uchun brauzeringizda saqlanadi.'
    : 'Brauzer xotirasi cheklangani sababli faqat shu tashrif davomida saqlanadi.';

  container.innerHTML = `<div class="manifest">
      <div class="manifest-head">
        <p class="manifest-route">${esc(routeLine)}</p>
        <p class="manifest-count" data-pack-count>${allKeys.length} tadan ${checkedCount} tasi solindi</p>
      </div>
      <div class="pack-groups">
        ${groupsHtml}
      </div>
      <div class="pack-custom-section">
        <h2 class="pack-group-title">O‘zingiz qo‘shgan buyumlar</h2>
        ${customListHtml}
        <form class="pack-custom-form" data-pack-form>
          <input class="pack-input" type="text" maxlength="72" placeholder="Safar uchun kitob…" aria-label="Yangi buyum" data-pack-input>
          <button type="submit" class="btn btn-primary under">Qo‘shish</button>
        </form>
      </div>
      <p class="fine">${esc(persistNote)} Shaxsiy yoki maxfiy ma’lumotlarni kiritmang.</p>
      <div class="manifest-actions">
        <button type="button" class="btn btn-primary under" data-download-packing>Ro‘yxatni yuklab olish</button>
        <button type="button" class="btn under" data-uncheck-all>Belgilarni tozalash</button>
        <a class="btn under" href="trip-costs.html">Xarajatlarni hisoblash</a>
      </div>
    </div>`;
}

function updateCostDisplayInPlace() {
  const form = document.querySelector('[data-costs-form]');
  if (!form) return;
  const costs = computeCosts(stateRoute, stateTools);
  const cur = getCurrencyInfo();
  const fmt = (gbp) => formatMoney(gbp, cur.code);
  const isUzs = cur.code === 'UZS';

  const totalEl = form.querySelector('[data-cost-grand]');
  const grandRowEl = form.querySelector('[data-cost-grand-row]');
  const grandWrap = form.querySelector('.cost-grand-total');
  const metaEl = form.querySelector('[data-cost-meta]');
  const noteEl = form.querySelector('[data-cost-note]');
  if (totalEl) {
    totalEl.textContent = fmt(costs.grandTotal);
    totalEl.classList.toggle('is-uzs', isUzs);
  }
  if (grandRowEl) grandRowEl.textContent = fmt(costs.grandTotal);
  if (grandWrap) grandWrap.classList.toggle('is-uzs', isUzs);
  if (metaEl) {
    metaEl.textContent =
      costs.totalNights > 0
        ? `Har bir mehmonga ${fmt(costs.perGuest)} · ${plural(costs.totalDays, 'kun')} · ${plural(costs.totalNights, 'kecha')}`
        : `Har bir mehmonga ${fmt(costs.perGuest)} · ${plural(costs.totalDays, 'kun')} · bir kunlik safar`;
  }
  if (noteEl) {
    noteEl.textContent =
      costs.totalNights > 0
        ? `Har bir xonada ikki kishigacha bo‘lgan holda kechasiga ${plural(costs.rooms, 'xona')} hisoblandi, oxirgi tushdan keyin qaytish bilan. Ovqatlanish barcha kunlarni qamrab oladi; o‘tkazib yuborish uchun istalgan tashrifni 0 ga o‘zgartiring.`
        : 'Shom tushmasdan qaytish bilan bir kunlik safar — tunash kerak emas. Ovqatlanish shu kunni qamrab oladi; o‘tkazib yuborish uchun istalgan tashrifni 0 ga o‘zgartiring.';
  }

  for (const l of costs.legs) {
    const row = form.querySelector(`[data-cost-row="${CSS.escape(l.key)}"]`);
    if (row) {
      row.querySelector('[data-cost-detail]').textContent = l.meta;
      row.querySelector('[data-cost-line-total]').textContent = fmt(l.total);
    }
  }
  const boatSub = form.querySelector('[data-sub-boat]');
  if (boatSub) boatSub.textContent = fmt(costs.boatSubtotal);

  for (const r of costs.roomLines) {
    const row = form.querySelector(`[data-cost-row="${CSS.escape(r.key)}"]`);
    if (row) {
      row.querySelector('[data-cost-detail]').textContent = r.meta;
      row.querySelector('[data-cost-line-total]').textContent = fmt(r.total);
    }
  }
  const roomsSub = form.querySelector('[data-sub-rooms]');
  if (roomsSub) roomsSub.textContent = fmt(costs.roomsSubtotal);

  const mealsRow = form.querySelector('[data-cost-row="meals"]');
  if (mealsRow) {
    mealsRow.querySelector('[data-cost-detail]').textContent = costs.mealsLine.meta;
    mealsRow.querySelector('[data-cost-line-total]').textContent = fmt(costs.mealsLine.total);
  }

  for (const v of costs.visitLines) {
    const row = form.querySelector(`[data-cost-row="${CSS.escape(v.key)}"]`);
    if (row) {
      row.querySelector('[data-cost-detail]').textContent = v.meta;
      row.querySelector('[data-cost-line-total]').textContent = fmt(v.total);
    }
  }

  const otherRow = form.querySelector('[data-cost-row="other"]');
  if (otherRow) {
    otherRow.querySelector('[data-cost-line-total]').textContent = fmt(costs.otherLine.total);
  }
  const extrasSub = form.querySelector('[data-sub-extras]');
  if (extrasSub) extrasSub.textContent = fmt(costs.extrasSubtotal);
}

function renderCostsPage() {
  const container = document.querySelector('[data-costs-content]');
  if (!container) return;

  if (stateRoute.stops.length === 0) {
    container.innerHTML = renderEmptySampleHtml();
    return;
  }

  const costs = computeCosts(stateRoute, stateTools);
  const cur = getCurrencyInfo();
  const fmt = (gbp) => formatMoney(gbp, cur.code);
  const isUzs = cur.code === 'UZS';
  const maxLocalInput = Math.ceil(SITE.priceMax * cur.rate);
  const names = stateRoute.stops.map((s) => ISLAND_BY_ID[s.id].name).join(', ');
  const metaLine =
    costs.totalNights > 0
      ? `Har bir mehmonga ${fmt(costs.perGuest)} · ${plural(costs.totalDays, 'kun')} · ${plural(costs.totalNights, 'kecha')}`
      : `Har bir mehmonga ${fmt(costs.perGuest)} · ${plural(costs.totalDays, 'kun')} · bir kunlik safar`;
  const noteLine =
    costs.totalNights > 0
      ? `Har bir xonada ikki kishigacha bo‘lgan holda kechasiga ${plural(costs.rooms, 'xona')} hisoblandi, oxirgi tushdan keyin qaytish bilan. Ovqatlanish barcha kunlarni qamrab oladi; o‘tkazib yuborish uchun istalgan tashrifni 0 ga o‘zgartiring.`
      : 'Shom tushmasdan qaytish bilan bir kunlik safar — tunash kerak emas. Ovqatlanish shu kunni qamrab oladi; o‘tkazib yuborish uchun istalgan tashrifni 0 ga o‘zgartiring.';
  const persistNote = storageAvailable
    ? 'O‘zgartirilgan raqamlar aynan shu yo‘nalish, muddat va jo‘nash sanasi bilan qurilmangizda saqlanadi. Sana yoki bekat o‘zgarsa, yangi hisob varag‘i ochiladi.'
    : 'Brauzer xotirasi cheklangani sababli faqat shu tashrif davomida saqlanadi. Sana yoki bekat o‘zgarsa, yangi hisob varag‘i ochiladi.';

  const currencyButtons = Object.values(CURRENCIES)
    .map((c) => {
      const active = c.code === cur.code;
      return `<button type="button" class="currency-btn${active ? ' is-active' : ''}" data-currency-btn="${esc(c.code)}" aria-pressed="${
        active ? 'true' : 'false'
      }">${esc(c.label)}</button>`;
    })
    .join('');

  const renderRow = (item) => {
    const localRate = convertFromGbp(item.rate, cur.code);
    const prefix = cur.suffix ? '' : `<span aria-hidden="true">${esc(cur.symbol)}</span>`;
    const suffix = cur.suffix ? `<span aria-hidden="true">${esc(cur.symbol)}</span>` : '';
    return `<div class="cost-row" data-cost-row="${esc(item.key)}">
      <div class="cost-label">
        <span class="cost-name">${esc(item.label)}</span>
        <span class="cost-detail" data-cost-detail>${esc(item.meta)}</span>
      </div>
      <div class="cost-rate-wrap">
        ${prefix}
        <input class="cost-input${isUzs ? ' is-uzs' : ''}" type="number" inputmode="numeric" min="0" max="${maxLocalInput}" step="1" value="${localRate}" aria-label="${esc(item.label)} (${esc(cur.code)})" data-rate-key="${esc(item.key)}">
        ${suffix}
      </div>
      <span class="cost-line-total" data-cost-line-total>${fmt(item.total)}</span>
    </div>`;
  };

  const roomsSection =
    costs.roomLines.length > 0
      ? `<div class="cost-group">
          <h2 class="cost-group-heading">Xonalar</h2>
          ${costs.roomLines.map(renderRow).join('')}
          <div class="cost-subtotal">
            <span>Oraliq jami</span>
            <strong data-sub-rooms>${fmt(costs.roomsSubtotal)}</strong>
          </div>
        </div>`
      : '';

  container.innerHTML = `<form class="manifest receipt" data-costs-form novalidate>
      <div class="receipt-top">
        <div class="receipt-controls-left">
          <label class="guests-control">
            <span>Mehmonlar</span>
            <input class="guests-input" type="number" inputmode="numeric" min="${SITE.guestsMin}" max="${SITE.guestsMax}" step="1" value="${costs.guests}" aria-label="Mehmonlar" data-guests-input>
          </label>
          <div class="currency-switch" role="group" aria-label="Valyutani tanlash">
            ${currencyButtons}
          </div>
        </div>
        <a class="btn under" href="my-passage.html">Yo‘nalish va tunlarni tahrirlash</a>
      </div>

      <div class="receipt-summary">
        <p class="receipt-route">${esc(names)}</p>
        <p class="receipt-total${isUzs ? ' is-uzs' : ''}" data-cost-grand>${fmt(costs.grandTotal)}</p>
        <p class="receipt-meta" data-cost-meta>${esc(metaLine)}</p>
      </div>

      <p class="currency-note">${esc(getCurrencyRateNote())}</p>
      <p class="fine receipt-note" data-cost-note>${esc(noteLine)}</p>

      <div class="cost-group">
        <h2 class="cost-group-heading">Pochta kemasi</h2>
        ${costs.legs.map(renderRow).join('')}
        <div class="cost-subtotal">
          <span>Oraliq jami</span>
          <strong data-sub-boat>${fmt(costs.boatSubtotal)}</strong>
        </div>
      </div>

      ${roomsSection}

      <div class="cost-group">
        <h2 class="cost-group-heading">Ovqatlanish va tashriflar</h2>
        ${renderRow(costs.mealsLine)}
        ${costs.visitLines.map(renderRow).join('')}
        ${renderRow(costs.otherLine)}
        <div class="cost-subtotal">
          <span>Oraliq jami</span>
          <strong data-sub-extras>${fmt(costs.extrasSubtotal)}</strong>
        </div>
      </div>

      <div class="cost-grand-total${isUzs ? ' is-uzs' : ''}">
        <span>Jami xarajat</span>
        <span data-cost-grand-row>${fmt(costs.grandTotal)}</span>
      </div>

      <p class="fine" style="margin-top: 24px; text-align: center;">${esc(persistNote)}</p>

      <div class="manifest-actions">
        <button type="button" class="btn btn-primary under" data-download-costs>Hisobni yuklab olish</button>
        <button type="button" class="btn under" data-reset-rates>Narxlarni tiklash</button>
        <a class="btn under" href="packing-list.html">Buyumlar ro‘yxati</a>
      </div>
    </form>`;
}

// ---------- Memories & Photo Album UI ----------

function getFilteredMemories() {
  if (activeMemoryFilter === 'all') return stateTools.memories;
  return stateTools.memories.filter((m) => m.islandId === activeMemoryFilter);
}

function getMemoryIslandMeta(islandId) {
  if (islandId === 'general' || !ISLAND_BY_ID[islandId]) {
    return { label: 'Umumiy safar', href: 'my-passage.html' };
  }
  const isl = ISLAND_BY_ID[islandId];
  return { label: isl.name, href: isl.file };
}

function syncMemoryPreview() {
  const preview = document.querySelector('[data-memory-preview]');
  const img = document.querySelector('[data-memory-preview-img]');
  const label = document.querySelector('[data-memory-preview-label]');
  document.querySelectorAll('[data-memory-preset]').forEach((btn) => {
    const active =
      pendingMemoryPhoto &&
      pendingMemoryPhoto.type === 'preset' &&
      btn.getAttribute('data-memory-preset') === pendingMemoryPhoto.islandId;
    btn.classList.toggle('is-selected', Boolean(active));
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
  if (!preview || !img || !label) return;
  if (!pendingMemoryPhoto) {
    preview.hidden = true;
    img.removeAttribute('src');
    label.textContent = '';
    return;
  }
  img.src = pendingMemoryPhoto.type === 'upload' ? pendingMemoryPhoto.dataUrl : pendingMemoryPhoto.src;
  label.textContent = pendingMemoryPhoto.label;
  preview.hidden = false;
}

function hydrateMemoryImages(rootEl) {
  if (!rootEl) return;
  rootEl.querySelectorAll('img[data-photo-key]').forEach((img) => {
    const key = img.getAttribute('data-photo-key');
    if (!key) return;
    getStoredPhoto(key).then((dataUrl) => {
      if (!img.isConnected) return;
      if (dataUrl) {
        img.src = dataUrl;
        img.hidden = false;
        const fallback = img.parentElement?.querySelector('[data-photo-fallback]');
        if (fallback) fallback.hidden = true;
      } else {
        img.hidden = true;
        const fallback = img.parentElement?.querySelector('[data-photo-fallback]');
        if (fallback) fallback.hidden = false;
      }
    });
  });
}

function renderMemoriesPageUI() {
  const page = document.querySelector('[data-memories-page]');
  if (!page) return;

  const dateInput = page.querySelector('[data-memory-date]');
  if (dateInput && !dateInput.value) {
    dateInput.value = todayIsoDate();
  }

  syncMemoryPreview();

  const filtersWrap = page.querySelector('[data-memory-filters]');
  const downloadBtn = page.querySelector('[data-download-memories]');
  const grid = page.querySelector('[data-memory-grid]');
  if (!grid) return;

  const all = stateTools.memories;
  if (downloadBtn) downloadBtn.hidden = all.length === 0;

  if (activeMemoryFilter !== 'all' && !all.some((m) => m.islandId === activeMemoryFilter)) {
    activeMemoryFilter = 'all';
  }

  if (filtersWrap) {
    if (all.length === 0) {
      filtersWrap.innerHTML = '';
    } else {
      const counts = new Map();
      for (const m of all) {
        counts.set(m.islandId, (counts.get(m.islandId) || 0) + 1);
      }
      const filterButtons = [
        `<button type="button" class="memory-filter-btn${activeMemoryFilter === 'all' ? ' is-active' : ''}" data-memory-filter="all" aria-pressed="${
          activeMemoryFilter === 'all' ? 'true' : 'false'
        }">Barchasi (${all.length})</button>`,
      ];
      for (const [islandId, count] of counts.entries()) {
        const meta = getMemoryIslandMeta(islandId);
        const active = activeMemoryFilter === islandId;
        filterButtons.push(
          `<button type="button" class="memory-filter-btn${active ? ' is-active' : ''}" data-memory-filter="${esc(islandId)}" aria-pressed="${
            active ? 'true' : 'false'
          }">${esc(meta.label)} (${count})</button>`
        );
      }
      filtersWrap.innerHTML = filterButtons.join('');
    }
  }

  if (all.length === 0) {
    grid.innerHTML = `<div class="memory-empty">
        <h2 class="memory-empty-heading">Albom hali bo‘sh</h2>
        <p class="memory-empty-lead">Yuqoridagi shakl orqali birinchi eslatma va suratingizni qo‘shing yoki namuna xotirani sinab ko‘ring.</p>
        <button type="button" class="btn btn-primary under" data-memory-sample>Namuna xotira qo‘shish</button>
      </div>`;
    return;
  }

  const filtered = getFilteredMemories();
  const tilts = ['tilt-a', 'tilt-b', 'tilt-c'];
  grid.innerHTML = filtered
    .map((mem, idx) => {
      const meta = getMemoryIslandMeta(mem.islandId);
      const tilt = tilts[idx % tilts.length];
      let mediaHtml = `<span class="memory-card-fallback">${esc(meta.label)}</span>`;
      if (mem.photoType === 'preset' && mem.photoSrc) {
        mediaHtml = `<img src="${esc(mem.photoSrc)}" alt="${esc(mem.title)}" loading="lazy" referrerpolicy="no-referrer">`;
      } else if (mem.photoType === 'upload' && mem.photoKey) {
        mediaHtml = `<img src="" alt="${esc(mem.title)}" data-photo-key="${esc(mem.photoKey)}" hidden>
          <span class="memory-card-fallback" data-photo-fallback>${esc(meta.label)}</span>`;
      }
      return `<button type="button" class="memory-card ${tilt}" data-memory-open="${esc(mem.id)}" aria-label="${esc(mem.title)} xotirasini ochish">
          <div class="memory-card-media">${mediaHtml}</div>
          <p class="memory-card-meta">${esc(meta.label)} · ${esc(formatUzDate(mem.date))}</p>
          <h3 class="memory-card-title">${esc(mem.title)}</h3>
          <p class="memory-card-note">${esc(mem.note)}</p>
        </button>`;
    })
    .join('');

  hydrateMemoryImages(grid);
}

function renderLightboxContent() {
  const modal = document.querySelector('[data-memory-lightbox]');
  if (!modal) return;
  const list = getFilteredMemories();
  const idx = list.findIndex((m) => m.id === lightboxMemoryId);
  if (idx < 0) {
    closeMemoryLightbox();
    return;
  }
  const mem = list[idx];
  const meta = getMemoryIslandMeta(mem.islandId);

  const imgEl = modal.querySelector('[data-lightbox-img]');
  const fallbackEl = modal.querySelector('[data-lightbox-fallback]');
  const fallbackText = modal.querySelector('[data-lightbox-fallback-text]');
  const linkEl = modal.querySelector('[data-lightbox-island-link]');
  const dateEl = modal.querySelector('[data-lightbox-date]');
  const titleEl = modal.querySelector('[data-lightbox-title]');
  const noteEl = modal.querySelector('[data-lightbox-note]');
  const counterEl = modal.querySelector('[data-lightbox-counter]');
  const prevBtn = modal.querySelector('[data-lightbox-prev]');
  const nextBtn = modal.querySelector('[data-lightbox-next]');

  if (linkEl) {
    linkEl.textContent = meta.label;
    linkEl.setAttribute('href', meta.href);
  }
  if (dateEl) dateEl.textContent = formatUzDate(mem.date);
  if (titleEl) titleEl.textContent = mem.title;
  if (noteEl) noteEl.textContent = mem.note;
  if (counterEl) counterEl.textContent = `${idx + 1} / ${list.length}`;
  if (prevBtn) prevBtn.disabled = list.length <= 1;
  if (nextBtn) nextBtn.disabled = list.length <= 1;
  if (fallbackText) fallbackText.textContent = meta.label;

  if (imgEl && fallbackEl) {
    if (mem.photoType === 'preset' && mem.photoSrc) {
      imgEl.src = mem.photoSrc;
      imgEl.alt = mem.title;
      imgEl.setAttribute('referrerpolicy', 'no-referrer');
      imgEl.hidden = false;
      fallbackEl.hidden = true;
    } else if (mem.photoType === 'upload' && mem.photoKey) {
      imgEl.hidden = true;
      fallbackEl.hidden = false;
      getStoredPhoto(mem.photoKey).then((dataUrl) => {
        if (lightboxMemoryId !== mem.id || modal.hidden) return;
        if (dataUrl) {
          imgEl.src = dataUrl;
          imgEl.alt = mem.title;
          imgEl.hidden = false;
          fallbackEl.hidden = true;
        }
      });
    } else {
      imgEl.removeAttribute('src');
      imgEl.hidden = true;
      fallbackEl.hidden = false;
    }
  }
}

function openMemoryLightbox(id, triggerEl = null) {
  const modal = document.querySelector('[data-memory-lightbox]');
  if (!modal) return;
  lastFocusedMemoryTrigger = triggerEl || document.activeElement;
  lightboxMemoryId = id;
  modal.hidden = false;
  renderLightboxContent();
  const closeBtn = modal.querySelector('.lightbox-close');
  if (closeBtn) closeBtn.focus();
}

function closeMemoryLightbox() {
  const modal = document.querySelector('[data-memory-lightbox]');
  if (modal) modal.hidden = true;
  lightboxMemoryId = null;
  if (lastFocusedMemoryTrigger && lastFocusedMemoryTrigger.isConnected) {
    lastFocusedMemoryTrigger.focus();
  }
  lastFocusedMemoryTrigger = null;
}

function stepMemoryLightbox(delta) {
  const list = getFilteredMemories();
  if (list.length <= 1 || !lightboxMemoryId) return;
  const idx = list.findIndex((m) => m.id === lightboxMemoryId);
  if (idx < 0) return;
  const nextIdx = (idx + delta + list.length) % list.length;
  lightboxMemoryId = list[nextIdx].id;
  renderLightboxContent();
}

function syncNewsletterBox() {
  const box = document.querySelector('[data-newsletter-box]');
  if (!box) return;
  const saved = stateTools.newsletterEmail;
  if (saved) {
    box.innerHTML = `<div class="airmail-saved">
        <h3 class="airmail-saved-title">Mahalliy ro‘yxatga qo‘shildi</h3>
        <p class="airmail-saved-addr">${esc(saved)}</p>
        <p class="fine">Ko‘rib chiqish maqsadida faqat shu brauzerda saqlangan. Xat yuborilmaydi.</p>
        <div class="airmail-saved-actions">
          <button type="button" class="btn under" data-newsletter-remove>Manzilimni o‘chirish</button>
        </div>
      </div>`;
  } else {
    box.innerHTML = `<form class="airmail-form" data-newsletter-form novalidate>
        <label class="airmail-label" for="newsletter-email">Elektron pochta manzili</label>
        <div class="airmail-row">
          <input class="airmail-input" id="newsletter-email" name="email" type="email" autocomplete="email" maxlength="254" placeholder="oquvchi@misol.uz" required>
          <button type="submit" class="btn btn-primary under">Obuna bo‘lish</button>
        </div>
        <p class="airmail-error" data-newsletter-error role="alert" hidden></p>
        <p class="fine">Faqat mahalliy ko‘rib chiqish uchun. Manzilingiz shu brauzerda saqlanadi va istalgan vaqtda o‘chirilishi mumkin. Xat yuborilmaydi.</p>
      </form>`;
  }
}

function updateDocumentMetaForLetter(letter) {
  const fullTitle = `${letter.pageTitle} — ${SITE.name}`;
  document.title = fullTitle;
  const setMeta = (selector, attr, val) => {
    const el = document.querySelector(selector);
    if (el) el.setAttribute(attr, val);
  };
  setMeta('meta[name="description"]', 'content', letter.description);
  setMeta('meta[property="og:title"]', 'content', fullTitle);
  setMeta('meta[property="og:description"]', 'content', letter.description);
  setMeta('meta[name="twitter:title"]', 'content', fullTitle);
  setMeta('meta[name="twitter:description"]', 'content', letter.description);

  const siteBase = document.documentElement.getAttribute('data-site-base') || '';
  const imgUrl = siteBase ? new URL(letter.detailImage, siteBase).toString() : letter.detailImage;
  setMeta('meta[property="og:image"]', 'content', imgUrl);
  setMeta('meta[name="twitter:image"]', 'content', imgUrl);

  if (siteBase) {
    const pageUrl = `${siteBase}${letter.file}`;
    setMeta('link[rel="canonical"]', 'href', pageUrl);
    setMeta('meta[property="og:url"]', 'content', pageUrl);
  }
}

function selectLetter(id, { animate = true, updateHistory = true } = {}) {
  const rack = document.querySelector('[data-letter-rack]');
  if (!rack) return;
  const letter = LETTER_BY_ID[id] || LETTERS[0];
  const standalone = rack.getAttribute('data-standalone') === 'true';
  rack.setAttribute('data-active-letter', letter.id);

  rack.querySelectorAll('[data-letter-btn]').forEach((btn) => {
    const isOpen = btn.getAttribute('data-letter-btn') === letter.id;
    btn.classList.toggle('is-open', isOpen);
    btn.setAttribute('aria-pressed', isOpen ? 'true' : 'false');
  });

  const heading = rack.querySelector('[data-letter-heading]');
  const place = rack.querySelector('[data-letter-place]');
  const img = rack.querySelector('[data-letter-img]');
  const body = rack.querySelector('[data-letter-body]');
  const visit = rack.querySelector('[data-letter-visit]');
  const paper = rack.querySelector('[data-letter-paper]');

  if (heading) heading.textContent = letter.heading;
  if (place) place.textContent = letter.placeDate;
  if (img) {
    img.src = letter.detailImage;
    img.alt = letter.detailAlt;
  }
  if (body) {
    body.innerHTML = `<p class="paper-salutation">${esc(letter.salutation)}</p>
      ${letter.paragraphs.map((p) => `<p>${esc(p)}</p>`).join('')}
      <p class="signature">${esc(letter.signature)}</p>
      <p class="paper-role">${esc(letter.role)}</p>`;
  }
  if (visit) {
    visit.setAttribute('href', letter.islandFile);
    visit.textContent = letter.visitLabel;
  }

  if (animate && paper && !prefersReducedMotion()) {
    paper.classList.remove('is-fresh');
    void paper.offsetWidth;
    paper.classList.add('is-fresh');
  }

  if (standalone && updateHistory) {
    const targetUrl = new URL(letter.file, window.location.href);
    window.history.replaceState({ file: letter.file }, '', targetUrl.href);
    currentRenderedUrl = new URL(targetUrl.href);
    document.body.setAttribute('data-page', letter.file);
    updateDocumentMetaForLetter(letter);
  }
}

function selectSeason(seasonId, { animate = true, announceChange = false } = {}) {
  const desk = document.querySelector('[data-season-desk]');
  if (!desk) return;
  const season = SEASON_BY_ID[seasonId] || SEASONS[0];
  activeSeasonId = season.id;

  desk.querySelectorAll('[data-season-btn]').forEach((btn) => {
    const isSelected = btn.getAttribute('data-season-btn') === season.id;
    btn.classList.toggle('is-selected', isSelected);
    btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
  });

  const islA = ISLAND_BY_ID[season.islands[0]];
  const islB = ISLAND_BY_ID[season.islands[1]];
  const cardA = desk.querySelector('[data-season-card-a]');
  const cardB = desk.querySelector('[data-season-card-b]');
  const title = desk.querySelector('[data-season-title]');
  const body = desk.querySelector('[data-season-body]');
  const addBtn = desk.querySelector('[data-season-add]');
  const panel = desk.querySelector('[data-season-panel]');

  if (cardA) {
    cardA.setAttribute('href', islA.file);
    cardA.querySelector('img').src = islA.image;
    cardA.querySelector('img').alt = islA.imageAlt;
    cardA.querySelector('.season-card-name').textContent = islA.name;
  }
  if (cardB) {
    cardB.setAttribute('href', islB.file);
    cardB.querySelector('img').src = islB.image;
    cardB.querySelector('img').alt = islB.imageAlt;
    cardB.querySelector('.season-card-name').textContent = islB.name;
  }
  if (title) title.textContent = season.title;
  if (body) body.textContent = season.body;
  if (addBtn) {
    addBtn.setAttribute('data-add-preset', season.islands.join(','));
    addBtn.textContent = season.action;
  }

  if (animate && panel && !prefersReducedMotion()) {
    panel.classList.remove('is-changing');
    void panel.offsetWidth;
    panel.classList.add('is-changing');
  }
  if (announceChange) {
    announce(`${season.label}: ${islA.name} va ${islB.name}`);
  }
}

// ---------- 8-Island Wide Visual Gallery & Parallax ----------

function getVisibleGalleryIds() {
  const gallery = document.querySelector('[data-island-gallery]');
  if (!gallery) return [];
  return Array.from(gallery.querySelectorAll('[data-gallery-card]'))
    .filter((card) => galleryFilter === 'all' || card.getAttribute('data-gallery-cat') === galleryFilter)
    .map((card) => card.getAttribute('data-gallery-card'))
    .filter(Boolean);
}

function syncIslandGallery() {
  const gallery = document.querySelector('[data-island-gallery]');
  if (!gallery) return;

  gallery.querySelectorAll('[data-gallery-filter]').forEach((btn) => {
    const active = btn.getAttribute('data-gallery-filter') === galleryFilter;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });

  gallery.querySelectorAll('[data-gallery-view]').forEach((btn) => {
    const active = btn.getAttribute('data-gallery-view') === galleryView;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });

  const grid = gallery.querySelector('[data-gallery-grid]');
  if (grid) {
    grid.classList.toggle('is-filtered', galleryFilter !== 'all');
    grid.classList.toggle('is-detail-view', galleryView === 'detail');
  }

  gallery.querySelectorAll('[data-gallery-card]').forEach((card) => {
    const match = galleryFilter === 'all' || card.getAttribute('data-gallery-cat') === galleryFilter;
    card.hidden = !match;
  });

  if (galleryLightboxId) {
    renderGalleryLightbox();
  }
}

function renderGalleryLightbox() {
  const modal = document.querySelector('[data-gallery-lightbox]');
  if (!modal) return;
  const visibleIds = getVisibleGalleryIds();
  const idx = visibleIds.indexOf(galleryLightboxId);
  if (idx < 0) {
    closeGalleryLightbox();
    return;
  }
  const isl = ISLAND_BY_ID[galleryLightboxId];
  if (!isl) {
    closeGalleryLightbox();
    return;
  }

  const byIsland = WEATHER[isl.id] || WEATHER.lornwick;
  const w = byIsland ? byIsland[activeWeatherSeasonId] || byIsland.spring : null;
  const imgEl = modal.querySelector('[data-gallery-lb-img]');
  const fallbackEl = modal.querySelector('[data-gallery-lb-fallback]');
  const metaEl = modal.querySelector('[data-gallery-lb-meta]');
  const titleEl = modal.querySelector('[data-gallery-lb-title]');
  const blurbEl = modal.querySelector('[data-gallery-lb-blurb]');
  const weatherEl = modal.querySelector('[data-gallery-lb-weather]');
  const toggleBtn = modal.querySelector('[data-gallery-lb-toggle]');
  const linkEl = modal.querySelector('[data-gallery-lb-link]');
  const counterEl = modal.querySelector('[data-gallery-lb-counter]');
  const prevBtn = modal.querySelector('[data-gallery-lb-prev]');
  const nextBtn = modal.querySelector('[data-gallery-lb-next]');

  modal.querySelectorAll('[data-gallery-lb-view]').forEach((btn) => {
    const active = btn.getAttribute('data-gallery-lb-view') === galleryLightboxView;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });

  if (imgEl) {
    const isDetail = galleryLightboxView === 'detail';
    imgEl.src = isDetail ? isl.detailImage : isl.image;
    imgEl.alt = isDetail ? isl.detailAlt : isl.imageAlt;
    imgEl.setAttribute('referrerpolicy', 'no-referrer');
  }
  if (fallbackEl) fallbackEl.textContent = isl.name;
  if (metaEl) metaEl.textContent = `${isl.ordinal} · ${isl.region} · ${plural(isl.defaultDays, 'kun')}`;
  if (titleEl) titleEl.textContent = isl.name;
  if (blurbEl) blurbEl.textContent = isl.postcard;
  if (weatherEl && w) {
    const fmtTemp = (n) => (n > 0 ? `+${n}°C` : `${n}°C`);
    const fmtWave = (n) => `${String(Number(n).toFixed(1)).replace('.', ',')} m`;
    weatherEl.textContent = `Havo ${fmtTemp(w.airTemp)} · Suv ${fmtTemp(w.seaTemp)} · Shamol ${w.windSpeed} m/s · To‘lqin ${fmtWave(w.waveHeight)}`;
  }
  if (toggleBtn) {
    toggleBtn.setAttribute('data-toggle-island', isl.id);
    const inRoute = stateRoute.stops.some((s) => s.id === isl.id);
    toggleBtn.classList.toggle('is-added', inRoute);
    toggleBtn.setAttribute('aria-pressed', inRoute ? 'true' : 'false');
    toggleBtn.textContent = inRoute ? '✓ Yo‘nalishimda bor' : '+ Yo‘nalishga qo‘shish';
  }
  if (linkEl) linkEl.setAttribute('href', isl.file);
  if (counterEl) counterEl.textContent = `${idx + 1} / ${visibleIds.length}`;
  if (prevBtn) prevBtn.disabled = visibleIds.length <= 1;
  if (nextBtn) nextBtn.disabled = visibleIds.length <= 1;
}

function openGalleryLightbox(islandId, triggerEl = null) {
  const modal = document.querySelector('[data-gallery-lightbox]');
  if (!modal || !ISLAND_BY_ID[islandId]) return;
  lastGalleryTrigger = triggerEl || document.activeElement;
  galleryLightboxId = islandId;
  galleryLightboxView = galleryView;
  modal.hidden = false;
  renderGalleryLightbox();
  const closeBtn = modal.querySelector('.gallery-lb-close');
  if (closeBtn) closeBtn.focus();
}

function closeGalleryLightbox() {
  const modal = document.querySelector('[data-gallery-lightbox]');
  if (modal) modal.hidden = true;
  galleryLightboxId = null;
  if (lastGalleryTrigger && lastGalleryTrigger.isConnected) {
    lastGalleryTrigger.focus();
  }
  lastGalleryTrigger = null;
}

function stepGalleryLightbox(delta) {
  const visibleIds = getVisibleGalleryIds();
  if (visibleIds.length <= 1 || !galleryLightboxId) return;
  const idx = visibleIds.indexOf(galleryLightboxId);
  if (idx < 0) return;
  const nextIdx = (idx + delta + visibleIds.length) % visibleIds.length;
  galleryLightboxId = visibleIds[nextIdx];
  renderGalleryLightbox();
}

function updateScrollEffects() {
  scrollRafPending = false;
  const scrollY = window.scrollY || window.pageYOffset || 0;
  const docHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const progress = Math.min(1, Math.max(0, scrollY / docHeight));

  const bar = document.querySelector('[data-scroll-progress]');
  if (bar) {
    bar.style.setProperty('--scroll-p', progress.toFixed(4));
  }

  const header = document.querySelector('[data-site-header]');
  if (header) {
    header.classList.toggle('is-scrolled', scrollY > 24);
  }

  const reduced = prefersReducedMotion();
  const vh = window.innerHeight || 800;
  document.querySelectorAll('[data-parallax]').forEach((el) => {
    if (reduced) {
      el.style.setProperty('--py', '0px');
      return;
    }
    const factor = Number(el.getAttribute('data-parallax')) || 0;
    const rect = el.getBoundingClientRect();
    const centerOffset = rect.top + rect.height / 2 - vh / 2;
    const clamped = Math.max(-56, Math.min(56, centerOffset * factor));
    el.style.setProperty('--py', `${clamped.toFixed(2)}px`);
  });
}

function scheduleScrollEffects() {
  if (scrollRafPending) return;
  scrollRafPending = true;
  window.requestAnimationFrame(updateScrollEffects);
}

function syncAllUI(opts = {}) {
  syncGlobalBadgesAndToggles();
  syncAtlas({ animateCard: false, traceLine: Boolean(opts.traceLine) });
  syncIslandGallery();
  renderPassagePage({ restoreFocusSelector: opts.restoreFocusSelector || null });
  renderPackingPage();
  renderCostsPage();
  renderMemoriesPageUI();
  syncNewsletterBox();
}

// ---------- Reveal Observer & Cover Loader ----------

let revealObserver = null;

function initReveals() {
  if (revealObserver) revealObserver.disconnect();
  const sections = Array.from(document.querySelectorAll('.reveal-section'));
  if (sections.length === 0 || prefersReducedMotion() || !('IntersectionObserver' in window)) {
    sections.forEach((el) => {
      el.classList.remove('is-pending');
      el.classList.add('is-revealed');
    });
    return;
  }

  document.documentElement.classList.add('js-ready');
  revealObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.remove('is-pending');
          entry.target.classList.add('is-revealed');
          revealObserver.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.06, rootMargin: '0px 0px -40px 0px' }
  );

  for (const el of sections) {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92) {
      el.classList.remove('is-pending');
      el.classList.add('is-revealed');
    } else {
      el.classList.add('is-pending');
      revealObserver.observe(el);
    }
  }
}

function initCoverLoader() {
  const loader = document.querySelector('[data-cover-loader]');
  if (!loader) return;
  if (!document.documentElement.classList.contains('has-loader')) {
    loader.remove();
    return;
  }

  try {
    window.sessionStorage.setItem('nacre-loader-seen', '1');
  } catch {
    // ignore
  }

  let finished = false;
  const dismiss = (fadeMs = 720) => {
    if (finished) return;
    finished = true;
    loader.style.transitionDuration = `${fadeMs}ms`;
    loader.classList.add('is-leaving');
    setTimeout(() => {
      loader.remove();
      document.documentElement.classList.remove('has-loader');
    }, Math.min(fadeMs, 750));
  };

  const onInteract = () => dismiss(260);
  window.addEventListener('pointerdown', onInteract, { once: true });
  window.addEventListener('keydown', onInteract, { once: true });

  const startReadyDismiss = () => setTimeout(() => dismiss(720), 360);
  if (document.readyState === 'complete') {
    startReadyDismiss();
  } else {
    window.addEventListener('load', startReadyDismiss, { once: true });
  }

  // Fallback fade .5s after 1s, hard remove by 1.6s
  setTimeout(() => dismiss(500), 1000);
  setTimeout(() => {
    if (loader.isConnected) loader.remove();
    document.documentElement.classList.remove('has-loader');
  }, 1600);
}

// ---------- History-Enhanced Same-Tab Navigation ----------

let navInFlight = false;
let pendingPopstateUrl = null;

function updateHeaderNavActive(file, navKey) {
  document.querySelectorAll('.site-header a').forEach((a) => {
    a.classList.remove('is-current');
    a.removeAttribute('aria-current');
  });
  const logo = document.querySelector('.site-header .logo');
  if (file === 'index.html' && logo) {
    logo.setAttribute('aria-current', 'page');
  }
  const map = {
    letters: 'letter-from-lornwick.html',
    atlas: 'island-atlas.html',
    tips: 'travel-tips.html',
    passage: 'my-passage.html',
  };
  const hrefTarget = map[navKey];
  if (hrefTarget) {
    const activeLink = document.querySelector(`.site-header .site-nav a[href="${hrefTarget}"]`);
    if (activeLink) {
      activeLink.classList.add('is-current');
      activeLink.setAttribute('aria-current', 'page');
    }
  }
}

let currentRenderedUrl = new URL(window.location.href);

async function navigateTo(url, { push = true } = {}) {
  if (navInFlight) {
    if (!push) pendingPopstateUrl = url;
    return;
  }
  const targetUrl = new URL(url, window.location.href);

  // Clicking a current-page link returns to top
  if (targetUrl.pathname === currentRenderedUrl.pathname && !targetUrl.hash) {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    return;
  }

  navInFlight = true;
  const main = document.getElementById('main');
  try {
    const res = await fetch(targetUrl.href, { credentials: 'same-origin' });
    if (!res.ok) {
      window.location.href = targetUrl.href;
      return;
    }
    const htmlText = await res.text();
    const doc = new DOMParser().parseFromString(htmlText, 'text/html');
    const nextMain = doc.getElementById('main');
    if (!nextMain || !main) {
      window.location.href = targetUrl.href;
      return;
    }

    if (!prefersReducedMotion()) {
      main.classList.remove('is-entering');
      main.classList.add('is-fading-out');
      await new Promise((r) => setTimeout(r, 360));
    }

    main.innerHTML = nextMain.innerHTML;
    currentRenderedUrl = new URL(targetUrl.href);
    document.title = doc.title;

    const copyMeta = (sel, attr) => {
      const next = doc.querySelector(sel);
      const curr = document.querySelector(sel);
      if (next && curr) {
        curr.setAttribute(attr, next.getAttribute(attr) || '');
      } else if (next && !curr) {
        document.head.appendChild(next.cloneNode(true));
      } else if (!next && curr) {
        curr.remove();
      }
    };
    copyMeta('meta[name="description"]', 'content');
    copyMeta('meta[name="robots"]', 'content');
    copyMeta('link[rel="canonical"]', 'href');
    copyMeta('meta[property="og:type"]', 'content');
    copyMeta('meta[property="og:title"]', 'content');
    copyMeta('meta[property="og:description"]', 'content');
    copyMeta('meta[property="og:image"]', 'content');
    copyMeta('meta[property="og:url"]', 'content');
    copyMeta('meta[name="twitter:title"]', 'content');
    copyMeta('meta[name="twitter:description"]', 'content');
    copyMeta('meta[name="twitter:image"]', 'content');

    const nextPage = doc.body.getAttribute('data-page') || '';
    const nextNav = doc.body.getAttribute('data-nav') || '';
    document.body.setAttribute('data-page', nextPage);
    document.body.setAttribute('data-nav', nextNav);
    updateHeaderNavActive(nextPage, nextNav);

    if (push) {
      window.history.pushState({ file: nextPage }, '', targetUrl.href);
    }

    window.scrollTo({ top: 0, behavior: 'auto' });
    main.classList.remove('is-fading-out');
    if (!prefersReducedMotion()) {
      main.classList.add('is-entering');
      setTimeout(() => main.classList.remove('is-entering'), 540);
    }

    hydrateCurrentPage();
    main.focus({ preventScroll: true });
  } catch {
    window.location.href = targetUrl.href;
  } finally {
    navInFlight = false;
    if (pendingPopstateUrl) {
      const nextUrl = pendingPopstateUrl;
      pendingPopstateUrl = null;
      navigateTo(nextUrl, { push: false });
    }
  }
}

// ---------- Event Delegation ----------

function handleDocumentClick(e) {
  // 0a. Theme switcher (Tong / Oqshom / Tun)
  const themeBtn = e.target.closest('[data-theme-btn]');
  if (themeBtn) {
    const mode = themeBtn.getAttribute('data-theme-btn');
    if (mode && VALID_THEMES.has(mode)) {
      applyTheme(mode, { persist: true, announceChange: true });
    }
    return;
  }

  // 0b. Ambient sea audio toggle
  if (e.target.closest('[data-audio-toggle]')) {
    toggleAmbientAudio();
    return;
  }

  // 0c. Island Quiz controls
  const quizOptBtn = e.target.closest('[data-quiz-option]');
  if (quizOptBtn) {
    const idx = Number(quizOptBtn.getAttribute('data-quiz-option'));
    if (Number.isInteger(idx)) handleQuizAnswer(idx);
    return;
  }
  if (e.target.closest('[data-quiz-back]')) {
    if (quizStep > 0) {
      quizStep -= 1;
      renderQuizUI();
    }
    return;
  }
  if (e.target.closest('[data-quiz-restart]')) {
    quizStep = 0;
    quizAnswers = [];
    quizCompleted = false;
    renderQuizUI();
    announce('Test qayta boshlandi', 1600);
    return;
  }

  // 0d. Postcard Studio controls
  const pcThemeBtn = e.target.closest('[data-pc-theme]');
  if (pcThemeBtn) {
    const t = pcThemeBtn.getAttribute('data-pc-theme');
    if (t && VALID_THEMES.has(t)) {
      pcState.theme = t;
      syncPostcardStudio();
    }
    return;
  }
  const pcStampBtn = e.target.closest('[data-pc-stamp]');
  if (pcStampBtn) {
    const s = pcStampBtn.getAttribute('data-pc-stamp');
    if (s === 'shell' || s === 'wave' || s === 'compass') {
      pcState.stamp = s;
      syncPostcardStudio();
    }
    return;
  }
  if (e.target.closest('[data-pc-download]')) {
    downloadPostcardPng();
    return;
  }

  // 1. Scroll to atlas button on index.html
  const scrollBtn = e.target.closest('[data-scroll-atlas]');
  if (scrollBtn) {
    const atlas = document.getElementById('atlas');
    if (atlas) {
      atlas.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    }
    return;
  }

  // 1b. 8-Island gallery filter, view toggle & lightbox
  const galFilterBtn = e.target.closest('[data-gallery-filter]');
  if (galFilterBtn) {
    galleryFilter = galFilterBtn.getAttribute('data-gallery-filter') || 'all';
    syncIslandGallery();
    scheduleScrollEffects();
    return;
  }

  const galViewBtn = e.target.closest('[data-gallery-view]');
  if (galViewBtn) {
    const nextView = galViewBtn.getAttribute('data-gallery-view');
    if (nextView === 'main' || nextView === 'detail') {
      galleryView = nextView;
      syncIslandGallery();
      announce(nextView === 'detail' ? 'Tafsilotlar ko‘rinishi' : 'Asosiy ko‘rinish', 1600);
    }
    return;
  }

  const galOpenBtn = e.target.closest('[data-gallery-open]');
  if (galOpenBtn) {
    const islandId = galOpenBtn.getAttribute('data-gallery-open');
    if (islandId) openGalleryLightbox(islandId, galOpenBtn);
    return;
  }

  const galLbViewBtn = e.target.closest('[data-gallery-lb-view]');
  if (galLbViewBtn) {
    const nextView = galLbViewBtn.getAttribute('data-gallery-lb-view');
    if (nextView === 'main' || nextView === 'detail') {
      galleryLightboxView = nextView;
      renderGalleryLightbox();
    }
    return;
  }

  if (e.target.closest('[data-gallery-lb-close]')) {
    closeGalleryLightbox();
    return;
  }

  if (e.target.closest('[data-gallery-lb-prev]')) {
    stepGalleryLightbox(-1);
    return;
  }

  if (e.target.closest('[data-gallery-lb-next]')) {
    stepGalleryLightbox(1);
    return;
  }

  // 2. Chart pin selection
  const pin = e.target.closest('[data-pin]');
  if (pin) {
    const id = pin.getAttribute('data-pin');
    if (id && ISLAND_BY_ID[id]) {
      selectedIslandId = id;
      syncAtlas({ animateCard: true, traceLine: false });
      announce(`Xaritada ${ISLAND_BY_ID[id].name} tanlandi`, 1800);
    }
    return;
  }

  // 2b. Weather season switch
  const weatherSeasonBtn = e.target.closest('[data-weather-season]');
  if (weatherSeasonBtn) {
    const sId = weatherSeasonBtn.getAttribute('data-weather-season');
    if (sId && WEATHER_SEASONS.some((s) => s.id === sId)) {
      activeWeatherSeasonId = sId;
      syncWeatherBoard();
      const sObj = WEATHER_SEASONS.find((s) => s.id === sId);
      const isl = ISLAND_BY_ID[selectedIslandId] || ISLANDS[0];
      if (sObj) announce(`${isl.name} — ${sObj.label} ob-havosi`, 1800);
    }
    return;
  }

  // 2c. Currency switch on trip costs
  const currencyBtn = e.target.closest('[data-currency-btn]');
  if (currencyBtn) {
    const code = currencyBtn.getAttribute('data-currency-btn');
    if (code && CURRENCIES[code]) {
      stateTools.currency = code;
      stateTools = saveTools(stateTools);
      renderCostsPage();
      announce(`Valyuta ${code} ga o‘zgartirildi`, 1800);
    }
    return;
  }

  // 2d. Memories preset photo selection
  const presetPhotoBtn = e.target.closest('[data-memory-preset]');
  if (presetPhotoBtn) {
    const islId = presetPhotoBtn.getAttribute('data-memory-preset');
    const isl = ISLAND_BY_ID[islId];
    if (isl) {
      pendingMemoryPhoto = {
        type: 'preset',
        islandId: isl.id,
        src: isl.image,
        label: `${isl.name} surati tanlandi`,
      };
      const fileInput = document.querySelector('[data-memory-file]');
      if (fileInput) fileInput.value = '';
      syncMemoryPreview();
    }
    return;
  }

  if (e.target.closest('[data-memory-clear-photo]')) {
    pendingMemoryPhoto = null;
    const fileInput = document.querySelector('[data-memory-file]');
    if (fileInput) fileInput.value = '';
    syncMemoryPreview();
    return;
  }

  if (e.target.closest('[data-memory-sample]')) {
    const sampleIsl = ISLAND_BY_ID.lornwick || ISLANDS[0];
    const sample = {
      id: `mem:${Date.now()}`,
      title: 'Lornwick mayoqida tonggi choy',
      note: 'Tuman tarqalib borayotgan sokin tongda shisha galereyadan Corren tomlarini tomosha qildik. Termosdagi issiq choy va mayin g‘arbiy shabada uzoq esda qoldi.',
      islandId: sampleIsl.id,
      date: todayIsoDate(),
      photoType: 'preset',
      photoKey: '',
      photoSrc: sampleIsl.image,
      createdAt: Date.now(),
    };
    stateTools.memories = [sample, ...stateTools.memories];
    stateTools = saveTools(stateTools);
    activeMemoryFilter = 'all';
    renderMemoriesPageUI();
    announce('Namuna xotira qo‘shildi');
    return;
  }

  const memFilterBtn = e.target.closest('[data-memory-filter]');
  if (memFilterBtn) {
    activeMemoryFilter = memFilterBtn.getAttribute('data-memory-filter') || 'all';
    renderMemoriesPageUI();
    return;
  }

  const memOpenBtn = e.target.closest('[data-memory-open]');
  if (memOpenBtn) {
    const memId = memOpenBtn.getAttribute('data-memory-open');
    if (memId) openMemoryLightbox(memId, memOpenBtn);
    return;
  }

  if (e.target.closest('[data-lightbox-close]')) {
    closeMemoryLightbox();
    return;
  }

  if (e.target.closest('[data-lightbox-prev]')) {
    stepMemoryLightbox(-1);
    return;
  }

  if (e.target.closest('[data-lightbox-next]')) {
    stepMemoryLightbox(1);
    return;
  }

  if (e.target.closest('[data-memory-delete]')) {
    if (!lightboxMemoryId) return;
    const target = stateTools.memories.find((m) => m.id === lightboxMemoryId);
    stateTools.memories = stateTools.memories.filter((m) => m.id !== lightboxMemoryId);
    stateTools = saveTools(stateTools);
    if (target && target.photoType === 'upload' && target.photoKey) {
      deleteStoredPhoto(target.photoKey);
    }
    closeMemoryLightbox();
    renderMemoriesPageUI();
    announce('Xotira o‘chirildi');
    return;
  }

  if (e.target.closest('[data-download-memories]')) {
    downloadTextFile('sadaf-yoli-xotiralar.txt', buildMemoriesDownloadText());
    announce('Xotiralar albomi yuklab olindi');
    return;
  }

  // 3. Toggle island in passage
  const toggleBtn = e.target.closest('[data-toggle-island]');
  if (toggleBtn) {
    const id = toggleBtn.getAttribute('data-toggle-island');
    const prevWasAtlas = Boolean(toggleBtn.closest('[data-atlas]'));
    toggleIsland(id);
    if (prevWasAtlas) {
      syncAtlas({ animateCard: false, traceLine: true });
    }
    return;
  }

  // 4. Letter envelope selection
  const letterBtn = e.target.closest('[data-letter-btn]');
  if (letterBtn) {
    const id = letterBtn.getAttribute('data-letter-btn');
    if (id && LETTER_BY_ID[id]) {
      selectLetter(id, { animate: true, updateHistory: true });
    }
    return;
  }

  // 5. Season selection on Travel Tips
  const seasonBtn = e.target.closest('[data-season-btn]');
  if (seasonBtn) {
    const id = seasonBtn.getAttribute('data-season-btn');
    if (id && SEASON_BY_ID[id]) {
      selectSeason(id, { animate: true, announceChange: true });
    }
    return;
  }

  // 6. Sample trip on empty tool (stays on current tool)
  const sampleBtn = e.target.closest('[data-sample-trip]');
  if (sampleBtn) {
    const ids = (sampleBtn.getAttribute('data-sample-trip') || '').split(',').filter(Boolean);
    setSampleRoute(ids);
    return;
  }

  // 7. Preset route button (cover routes, seasonal add, newsletter spring detour -> adds missing & navigates to my-passage.html)
  const presetBtn = e.target.closest('[data-add-preset]');
  if (presetBtn) {
    const ids = (presetBtn.getAttribute('data-add-preset') || '').split(',').filter(Boolean);
    appendMissingIslands(ids);
    navigateTo('my-passage.html');
    return;
  }

  // 8. Itinerary stop controls (days +/-, move earlier/later, remove)
  const stopBtn = e.target.closest('[data-stop-action]');
  if (stopBtn) {
    const action = stopBtn.getAttribute('data-stop-action');
    const id = stopBtn.getAttribute('data-stop-id');
    const idx = stateRoute.stops.findIndex((s) => s.id === id);
    if (idx < 0) return;
    const isl = ISLAND_BY_ID[id];
    let restoreSelector = `[data-stop-action="${action}"][data-stop-id="${id}"]`;

    if (action === 'dec' && stateRoute.stops[idx].days > SITE.daysMin) {
      stateRoute.stops[idx].days -= 1;
      if (stateRoute.stops[idx].days <= SITE.daysMin) {
        restoreSelector = `[data-stop-action="inc"][data-stop-id="${id}"]`;
      }
      announce(`${isl.name}: ${plural(stateRoute.stops[idx].days, 'kun')} belgilandi`);
    } else if (action === 'inc' && stateRoute.stops[idx].days < SITE.daysMax) {
      stateRoute.stops[idx].days += 1;
      if (stateRoute.stops[idx].days >= SITE.daysMax) {
        restoreSelector = `[data-stop-action="dec"][data-stop-id="${id}"]`;
      }
      announce(`${isl.name}: ${plural(stateRoute.stops[idx].days, 'kun')} belgilandi`);
    } else if (action === 'up' && idx > 0) {
      const [moved] = stateRoute.stops.splice(idx, 1);
      stateRoute.stops.splice(idx - 1, 0, moved);
      if (idx - 1 === 0) {
        restoreSelector = `[data-stop-action="down"][data-stop-id="${id}"]`;
      }
      announce(`${isl.name} oldinroqqa surildi`);
    } else if (action === 'down' && idx < stateRoute.stops.length - 1) {
      const [moved] = stateRoute.stops.splice(idx, 1);
      stateRoute.stops.splice(idx + 1, 0, moved);
      if (idx + 1 === stateRoute.stops.length - 1) {
        restoreSelector = `[data-stop-action="up"][data-stop-id="${id}"]`;
      }
      announce(`${isl.name} keyinroqqa surildi`);
    } else if (action === 'remove') {
      stateRoute.stops.splice(idx, 1);
      restoreSelector = null;
      const d = totalRouteDays(stateRoute);
      announce(`${isl.name} olib tashlandi · ${plural(d, 'kun')}`);
    }

    stateRoute = saveRoute(stateRoute);
    syncAllUI({ restoreFocusSelector: restoreSelector });
    return;
  }

  // 9. Packing list actions
  const delCustom = e.target.closest('[data-pack-delete]');
  if (delCustom) {
    const itemId = delCustom.getAttribute('data-pack-delete');
    const rec = getTripRecord(stateTools, stateRoute);
    rec.customItems = rec.customItems.filter((c) => c.id !== itemId);
    delete rec.checked[itemId];
    stateTools = saveTools(stateTools);
    renderPackingPage();
    announce('Buyum ro‘yxatdan olib tashlandi');
    return;
  }

  if (e.target.closest('[data-uncheck-all]')) {
    const rec = getTripRecord(stateTools, stateRoute);
    rec.checked = {};
    stateTools = saveTools(stateTools);
    renderPackingPage();
    announce('Barcha belgilar tozalandi');
    return;
  }

  if (e.target.closest('[data-download-guide]')) {
    downloadTextFile('sadaf-yoli-yoriqnoma.txt', buildFieldGuideDownloadText());
    announce('Safar yo‘riqnomasi yuklab olindi');
    return;
  }

  if (e.target.closest('[data-download-packing]')) {
    downloadTextFile('sadaf-yoli-buyumlar.txt', buildPackingDownloadText());
    announce('Buyumlar ro‘yxati yuklab olindi');
    return;
  }

  if (e.target.closest('[data-download-costs]')) {
    downloadTextFile('sadaf-yoli-xarajatlar.txt', buildCostsDownloadText());
    announce('Xarajatlar hisobi yuklab olindi');
    return;
  }

  if (e.target.closest('[data-reset-rates]')) {
    const rec = getTripRecord(stateTools, stateRoute);
    rec.rates = {};
    rec.guests = SITE.guestsDefault;
    stateTools = saveTools(stateTools);
    renderCostsPage();
    announce('Dastlabki narxlar tiklandi');
    return;
  }

  // 10. Newsletter remove address
  if (e.target.closest('[data-newsletter-remove]')) {
    stateTools.newsletterEmail = '';
    stateTools = saveTools(stateTools);
    syncNewsletterBox();
    const input = document.getElementById('newsletter-email');
    if (input) input.focus();
    announce('Manzil ushbu brauzerdan o‘chirildi');
    return;
  }

  // 11. History-enhanced internal navigation
  const link = e.target.closest('a[href]');
  if (!link) return;
  if (
    e.defaultPrevented ||
    e.button !== 0 ||
    e.metaKey ||
    e.ctrlKey ||
    e.shiftKey ||
    e.altKey ||
    link.target ||
    link.hasAttribute('download')
  ) {
    return;
  }
  const href = link.getAttribute('href');
  if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) {
    return;
  }
  const resolved = new URL(href, window.location.href);
  if (resolved.origin !== window.location.origin) return;
  if (!resolved.pathname.endsWith('.html') && !resolved.pathname.endsWith('/')) return;

  e.preventDefault();
  navigateTo(resolved.href, { push: true });
}

function handleDocumentChange(e) {
  // First day date input
  const dateInput = e.target.closest('[data-start-date]');
  if (dateInput) {
    const val = dateInput.value.trim();
    if (val === '') {
      stateRoute.startDate = '';
    } else if (parseIsoDate(val)) {
      stateRoute.startDate = val;
    } else {
      dateInput.value = stateRoute.startDate;
      return;
    }
    stateRoute = saveRoute(stateRoute);
    syncAllUI();
    return;
  }

  // Packing checkbox
  const packCheck = e.target.closest('[data-pack-check]');
  if (packCheck) {
    const key = packCheck.getAttribute('data-pack-check');
    const rec = getTripRecord(stateTools, stateRoute);
    rec.checked[key] = packCheck.checked;
    stateTools = saveTools(stateTools);
    const li = packCheck.closest('.pack-item');
    if (li) li.classList.toggle('is-checked', packCheck.checked);
    const allChecks = document.querySelectorAll('[data-pack-check]');
    const checkedNow = Array.from(allChecks).filter((c) => c.checked).length;
    const countEl = document.querySelector('[data-pack-count]');
    if (countEl) countEl.textContent = `${allChecks.length} tadan ${checkedNow} tasi solindi`;
    return;
  }

  // Memory photo upload
  const fileInput = e.target.closest('[data-memory-file]');
  if (fileInput && fileInput.files && fileInput.files[0]) {
    const file = fileInput.files[0];
    const errEl = document.querySelector('[data-memory-error]');
    if (errEl) {
      errEl.hidden = true;
      errEl.textContent = '';
    }
    compressImageFile(file)
      .then((dataUrl) => {
        pendingMemoryPhoto = {
          type: 'upload',
          dataUrl,
          label: `Yuklangan surat: ${file.name}`,
        };
        syncMemoryPreview();
      })
      .catch((err) => {
        fileInput.value = '';
        if (errEl) {
          errEl.textContent = err.message || 'Rasmni yuklab bo‘lmadi.';
          errEl.hidden = false;
        }
      });
    return;
  }

  // Postcard Studio island select
  const pcSelect = e.target.closest('[data-pc-island-select]');
  if (pcSelect && ISLAND_BY_ID[pcSelect.value]) {
    pcState.islandId = pcSelect.value;
    syncPostcardStudio();
    return;
  }
}

function handleDocumentInput(e) {
  // Guests input
  const guestsInput = e.target.closest('[data-guests-input]');
  if (guestsInput) {
    const raw = guestsInput.value.trim();
    if (raw === '') return;
    const n = Number(raw);
    if (!Number.isInteger(n) || n < SITE.guestsMin || n > SITE.guestsMax) return;
    const rec = getTripRecord(stateTools, stateRoute);
    rec.guests = n;
    stateTools = saveTools(stateTools);
    updateCostDisplayInPlace();
    return;
  }

  // Rate override input (converted back to canonical GBP)
  const rateInput = e.target.closest('[data-rate-key]');
  if (rateInput) {
    const raw = rateInput.value.trim();
    if (raw === '') return;
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0) return;
    const key = rateInput.getAttribute('data-rate-key');
    const rec = getTripRecord(stateTools, stateRoute);
    rec.rates[key] = convertToGbp(n, stateTools.currency);
    stateTools = saveTools(stateTools);
    updateCostDisplayInPlace();
    return;
  }

  // Postcard Studio live inputs
  const pcTo = e.target.closest('[data-pc-to]');
  if (pcTo) {
    pcState.to = pcTo.value.slice(0, 40);
    syncPostcardText();
    return;
  }
  const pcFrom = e.target.closest('[data-pc-from]');
  if (pcFrom) {
    pcState.from = pcFrom.value.slice(0, 40);
    syncPostcardText();
    return;
  }
  const pcNote = e.target.closest('[data-pc-note]');
  if (pcNote) {
    pcState.note = pcNote.value.slice(0, 180);
    syncPostcardText();
    return;
  }
}

function handleDocumentSubmit(e) {
  // Packing custom item submit
  const packForm = e.target.closest('[data-pack-form]');
  if (packForm) {
    e.preventDefault();
    const input = packForm.querySelector('[data-pack-input]');
    if (!input) return;
    const text = input.value.trim().slice(0, 72);
    if (!text) {
      input.focus();
      return;
    }
    const rec = getTripRecord(stateTools, stateRoute);
    const id = `custom:${Date.now()}:${Math.random().toString(36).slice(2, 6)}`;
    rec.customItems.push({ id, text });
    stateTools = saveTools(stateTools);
    renderPackingPage();
    const nextInput = document.querySelector('[data-pack-input]');
    if (nextInput) nextInput.focus();
    announce(`«${text}» ro‘yxatga qo‘shildi`);
    return;
  }

  // Newsletter submit
  const newsForm = e.target.closest('[data-newsletter-form]');
  if (newsForm) {
    e.preventDefault();
    const input = newsForm.querySelector('#newsletter-email');
    const errEl = newsForm.querySelector('[data-newsletter-error]');
    if (!input) return;
    const email = input.value.trim();
    const valid = email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!valid) {
      if (errEl) {
        errEl.textContent = 'To‘g‘ri elektron pochta manzilini kiriting, masalan: oquvchi@misol.uz.';
        errEl.hidden = false;
      }
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }
    stateTools.newsletterEmail = email;
    stateTools = saveTools(stateTools);
    syncNewsletterBox();
    announce('Ushbu brauzerdagi mahalliy ro‘yxatga saqlandi');
    return;
  }

  // Memory form submit
  const memoryForm = e.target.closest('[data-memory-form]');
  if (memoryForm) {
    e.preventDefault();
    const titleInput = memoryForm.querySelector('[data-memory-title]');
    const islandSelect = memoryForm.querySelector('[data-memory-island]');
    const dateInput = memoryForm.querySelector('[data-memory-date]');
    const noteInput = memoryForm.querySelector('[data-memory-note]');
    const errEl = memoryForm.querySelector('[data-memory-error]');

    const title = titleInput ? titleInput.value.trim().slice(0, 80) : '';
    const note = noteInput ? noteInput.value.trim().slice(0, 600) : '';
    const islandId = islandSelect ? islandSelect.value : 'general';
    const date = dateInput && /^\d{4}-\d{2}-\d{2}$/.test(dateInput.value) ? dateInput.value : todayIsoDate();

    if (!title || !note) {
      if (errEl) {
        errEl.textContent = 'Iltimos, sarlavha va qisqa eslatma maydonlarini to‘ldiring.';
        errEl.hidden = false;
      }
      if (!title && titleInput) titleInput.focus();
      else if (noteInput) noteInput.focus();
      return;
    }

    if (errEl) {
      errEl.hidden = true;
      errEl.textContent = '';
    }

    const id = `mem:${Date.now()}:${Math.random().toString(36).slice(2, 6)}`;
    let photoType = 'none';
    let photoKey = '';
    let photoSrc = '';

    const finalizeSave = () => {
      const entry = {
        id,
        title,
        note,
        islandId,
        date,
        photoType,
        photoKey,
        photoSrc,
        createdAt: Date.now(),
      };
      stateTools.memories = [entry, ...stateTools.memories];
      stateTools = saveTools(stateTools);
      pendingMemoryPhoto = null;
      memoryForm.reset();
      if (dateInput) dateInput.value = todayIsoDate();
      activeMemoryFilter = 'all';
      renderMemoriesPageUI();
      announce('Xotira albomga saqlandi');
    };

    if (pendingMemoryPhoto && pendingMemoryPhoto.type === 'upload') {
      photoType = 'upload';
      photoKey = `photo:${id}`;
      putStoredPhoto(photoKey, pendingMemoryPhoto.dataUrl).then(finalizeSave);
    } else if (pendingMemoryPhoto && pendingMemoryPhoto.type === 'preset') {
      photoType = 'preset';
      photoSrc = pendingMemoryPhoto.src;
      finalizeSave();
    } else {
      finalizeSave();
    }
    return;
  }

  // Prevent accidental submit on costs receipt form
  if (e.target.closest('[data-costs-form]')) {
    e.preventDefault();
  }
}

function handleDocumentKeydown(e) {
  if (galleryLightboxId) {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeGalleryLightbox();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepGalleryLightbox(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepGalleryLightbox(1);
    }
    return;
  }
  if (!lightboxMemoryId) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    closeMemoryLightbox();
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault();
    stepMemoryLightbox(-1);
  } else if (e.key === 'ArrowRight') {
    e.preventDefault();
    stepMemoryLightbox(1);
  }
}

// ---------- Theme Manager (Tong / Oqshom / Tun) ----------

const THEME_LABELS = {
  dawn: 'Tong',
  dusk: 'Oqshom',
  night: 'Tun',
};

function getCurrentTheme() {
  const domTheme = document.documentElement.dataset.theme;
  if (VALID_THEMES.has(domTheme)) return domTheme;
  if (storageAvailable) {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (VALID_THEMES.has(saved)) return saved;
    } catch {
      // ignore storage errors
    }
  }
  return 'dawn';
}

function syncThemeDock() {
  const current = getCurrentTheme();
  document.querySelectorAll('[data-theme-btn]').forEach((btn) => {
    const isMatch = btn.getAttribute('data-theme-btn') === current;
    btn.classList.toggle('is-active', isMatch);
    btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
  });
}

function applyTheme(mode, { persist = true, announceChange = false } = {}) {
  const safe = VALID_THEMES.has(mode) ? mode : 'dawn';
  document.documentElement.dataset.theme = safe;
  if (persist && storageAvailable) {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, safe);
    } catch {
      // ignore storage errors
    }
  }
  syncThemeDock();
  if (announceChange) {
    announce(`Yorug‘lik rejimi: ${THEME_LABELS[safe]}`, 1600);
  }
}

// ---------- Web Audio API Ambient Sea Sound Synthesizer ----------

let audioCtx = null;
let audioMasterGain = null;
let audioRunning = false;
let audioInitialized = false;

function initAmbientAudioGraph() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return false;
  if (audioInitialized && audioCtx) return true;

  try {
    audioCtx = new AudioCtx();
    const sampleRate = audioCtx.sampleRate;
    const duration = 6;
    const bufferSize = sampleRate * duration;

    // Generate smooth brown-ish ocean noise buffer
    const noiseBuffer = audioCtx.createBuffer(2, bufferSize, sampleRate);
    for (let ch = 0; ch < 2; ch += 1) {
      const out = noiseBuffer.getChannelData(ch);
      let last = 0;
      for (let i = 0; i < bufferSize; i += 1) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.024 * white) / 1.024;
        out[i] = last * 3.1;
      }
    }

    // Layer 1: Rolling surf (low-pass modulated by slow ~0.11 Hz LFO)
    const surfSource = audioCtx.createBufferSource();
    surfSource.buffer = noiseBuffer;
    surfSource.loop = true;

    const surfFilter = audioCtx.createBiquadFilter();
    surfFilter.type = 'lowpass';
    surfFilter.frequency.value = 340;
    surfFilter.Q.value = 0.7;

    const surfLfo = audioCtx.createOscillator();
    surfLfo.type = 'sine';
    surfLfo.frequency.value = 0.11;

    const surfLfoGain = audioCtx.createGain();
    surfLfoGain.gain.value = 210;
    surfLfo.connect(surfLfoGain);
    surfLfoGain.connect(surfFilter.frequency);

    const surfGain = audioCtx.createGain();
    surfGain.gain.value = 0.42;

    const surfAmpLfo = audioCtx.createOscillator();
    surfAmpLfo.type = 'sine';
    surfAmpLfo.frequency.value = 0.095;
    const surfAmpMod = audioCtx.createGain();
    surfAmpMod.gain.value = 0.18;
    surfAmpLfo.connect(surfAmpMod);
    surfAmpMod.connect(surfGain.gain);

    // Layer 2: Soft coastal breeze (gentle high band-pass)
    const breezeSource = audioCtx.createBufferSource();
    breezeSource.buffer = noiseBuffer;
    breezeSource.loop = true;

    const breezeFilter = audioCtx.createBiquadFilter();
    breezeFilter.type = 'bandpass';
    breezeFilter.frequency.value = 780;
    breezeFilter.Q.value = 1.1;

    const breezeGain = audioCtx.createGain();
    breezeGain.gain.value = 0.055;

    audioMasterGain = audioCtx.createGain();
    audioMasterGain.gain.value = 0.0001;

    surfSource.connect(surfFilter);
    surfFilter.connect(surfGain);
    surfGain.connect(audioMasterGain);

    breezeSource.connect(breezeFilter);
    breezeFilter.connect(breezeGain);
    breezeGain.connect(audioMasterGain);

    audioMasterGain.connect(audioCtx.destination);

    surfSource.start();
    breezeSource.start();
    surfLfo.start();
    surfAmpLfo.start();

    audioInitialized = true;
    return true;
  } catch {
    return false;
  }
}

function syncAudioDock() {
  document.querySelectorAll('[data-audio-toggle]').forEach((btn) => {
    btn.classList.toggle('is-playing', audioRunning);
    btn.setAttribute('aria-pressed', audioRunning ? 'true' : 'false');
    const lbl = btn.querySelector('[data-audio-label]');
    if (lbl) lbl.textContent = audioRunning ? 'O‘chirish' : 'Tovush';
  });
}

function toggleAmbientAudio() {
  if (!initAmbientAudioGraph() || !audioCtx || !audioMasterGain) {
    announce('Ushbu brauzerda dengiz tovushlari qo‘llab-quvvatlanmaydi', 2200);
    return;
  }
  const now = audioCtx.currentTime;
  if (!audioRunning) {
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    audioMasterGain.gain.cancelScheduledValues(now);
    audioMasterGain.gain.setValueAtTime(Math.max(audioMasterGain.gain.value, 0.0001), now);
    audioMasterGain.gain.linearRampToValueAtTime(0.32, now + 0.9);
    audioRunning = true;
    syncAudioDock();
    announce('Dengiz tovushlari yoqildi', 1600);
  } else {
    audioMasterGain.gain.cancelScheduledValues(now);
    audioMasterGain.gain.setValueAtTime(Math.max(audioMasterGain.gain.value, 0.0001), now);
    audioMasterGain.gain.linearRampToValueAtTime(0.0001, now + 0.55);
    audioRunning = false;
    syncAudioDock();
    announce('Dengiz tovushlari o‘chirildi', 1600);
  }
}

// ---------- Island Quiz ----------

let quizStep = 0;
let quizAnswers = [];
let quizCompleted = false;

function computeQuizMatches() {
  const scores = {};
  ISLANDS.forEach((isl, idx) => {
    scores[isl.id] = (ISLANDS.length - idx) * 0.01;
  });
  quizAnswers.forEach((optIdx, qIdx) => {
    const q = QUIZ_QUESTIONS[qIdx];
    const opt = q && q.options[optIdx];
    if (!opt || !opt.weights) return;
    Object.entries(opt.weights).forEach(([id, w]) => {
      scores[id] = (scores[id] || 0) + w;
    });
  });
  const sorted = ISLANDS.slice().sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0));
  return {
    primary: sorted[0] || ISLANDS[0],
    alternates: sorted.slice(1, 3),
  };
}

function handleQuizAnswer(optIdx) {
  if (!QUIZ_QUESTIONS.length) return;
  quizAnswers[quizStep] = optIdx;
  if (quizStep < QUIZ_QUESTIONS.length - 1) {
    quizStep += 1;
    renderQuizUI();
  } else {
    quizCompleted = true;
    renderQuizUI();
    const { primary } = computeQuizMatches();
    announce(`Sizga mos orol: ${primary.name}`, 2400);
  }
}

function renderQuizUI() {
  const root = document.querySelector('[data-island-quiz]');
  if (!root || !QUIZ_QUESTIONS.length) return;

  const stage = root.querySelector('[data-quiz-stage]');
  const resultEl = root.querySelector('[data-quiz-result]');
  if (!stage || !resultEl) return;

  if (!quizCompleted) {
    stage.hidden = false;
    resultEl.hidden = true;

    const q = QUIZ_QUESTIONS[quizStep] || QUIZ_QUESTIONS[0];
    const labelEl = root.querySelector('[data-quiz-step-label]');
    const fillEl = root.querySelector('[data-quiz-progress]');
    const qEl = root.querySelector('[data-quiz-question]');
    const optsEl = root.querySelector('[data-quiz-options]');
    const backBtn = root.querySelector('[data-quiz-back]');
    const restartBtn = root.querySelector('[data-quiz-restart]');

    if (labelEl) labelEl.textContent = `${quizStep + 1} / ${QUIZ_QUESTIONS.length}`;
    if (fillEl) fillEl.style.width = `${Math.round(((quizStep + 1) / QUIZ_QUESTIONS.length) * 100)}%`;
    if (qEl) qEl.textContent = q.prompt;
    if (backBtn) backBtn.disabled = quizStep === 0;
    if (restartBtn) restartBtn.hidden = quizAnswers.length === 0;

    if (optsEl) {
      optsEl.innerHTML = q.options
        .map((opt, idx) => {
          const picked = quizAnswers[quizStep] === idx;
          return `<button type="button" class="quiz-option${picked ? ' is-picked' : ''}" data-quiz-option="${idx}">
              <span class="quiz-option-index" aria-hidden="true">0${idx + 1}</span>
              <span class="quiz-option-label">${esc(opt.label)}</span>
            </button>`;
        })
        .join('');
    }
    return;
  }

  stage.hidden = true;
  resultEl.hidden = false;
  const { primary, alternates } = computeQuizMatches();
  const reason = QUIZ_REASONS[primary.id] || primary.postcard;
  const wData = WEATHER[primary.id] && WEATHER[primary.id].spring;
  const weatherLine = wData
    ? `Bahorgi dengiz: Havo ${wData.airTemp > 0 ? '+' : ''}${wData.airTemp}°C · Suv ${wData.seaTemp > 0 ? '+' : ''}${wData.seaTemp}°C · Shamol ${wData.windSpeed} m/s · To‘lqin ${String(wData.waveHeight.toFixed(1)).replace('.', ',')} m`
    : '';
  const isAdded = stateRoute.stops.some((s) => s.id === primary.id);

  resultEl.innerHTML = `
    <div class="quiz-result-main">
      <div class="quiz-result-photo">
        <img src="${esc(primary.image)}" alt="${esc(primary.imageAlt)}" width="508" height="508" referrerpolicy="no-referrer">
      </div>
      <div class="quiz-result-copy">
        <p class="quiz-result-eyebrow">Sizga eng mos orol</p>
        <h3 class="quiz-result-title">${esc(primary.name)}</h3>
        <p class="quiz-result-meta">${esc(primary.ordinal)} · ${esc(primary.region)} · ${esc(primary.topic)} · ${primary.defaultDays} kun</p>
        <p class="quiz-result-reason">${esc(reason)}</p>
        ${weatherLine ? `<p class="quiz-result-weather">${esc(weatherLine)}</p>` : ''}
        <div class="quiz-result-actions">
          <button type="button" class="btn btn-toggle${isAdded ? ' is-added' : ''}" data-toggle-island="${esc(primary.id)}">${isAdded ? '✓ Yo‘nalishda' : '+ Yo‘nalishga qo‘shish'}</button>
          <a class="btn btn-primary under" href="postcard.html?island=${encodeURIComponent(primary.id)}">Otkritka yasash</a>
          <a class="btn under" href="${esc(primary.file)}">Orolni o‘rganish</a>
        </div>
      </div>
    </div>
    <div class="quiz-alternates">
      <p class="quiz-alt-heading">Sizga yana yaqin ikki sohil</p>
      <div class="quiz-alt-grid">
        ${alternates
          .map(
            (isl) => `<a class="quiz-alt-card" href="${esc(isl.file)}">
              <img src="${esc(isl.image)}" alt="${esc(isl.imageAlt)}" width="96" height="96" loading="lazy" referrerpolicy="no-referrer">
              <div>
                <p class="quiz-alt-name">${esc(isl.name)}</p>
                <p class="quiz-alt-meta">${esc(isl.region)} · ${esc(isl.topic)}</p>
              </div>
            </a>`
          )
          .join('')}
      </div>
    </div>
    <div class="quiz-result-foot">
      <button type="button" class="btn under" data-quiz-restart>Testni qayta boshlash</button>
    </div>
  `;
}

// ---------- Postcard Studio & CORS-Safe PNG Export ----------

const STAMP_EMBLEMS = {
  shell: '<svg class="pc-stamp-emblem" viewBox="0 0 72 62" width="30" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M27 54C9 47-1 34 5 24Q3 15 14 14Q15 4 27 7Q36-2 45 7Q57 4 58 14Q69 15 67 24C73 34 63 47 45 54Q49 62 36 56Q23 62 27 54Z"/><path d="M5 24Q8 38 30 52Q15 32 14 14M67 24Q64 38 42 52Q57 32 58 14M36 6v45"/></svg>',
  wave: '<svg class="pc-stamp-emblem" viewBox="0 0 48 36" width="32" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 12q5 -6 10 0t10 0t10 0t10 0"/><path d="M4 20q5 -6 10 0t10 0t10 0t10 0"/><path d="M4 28q5 -6 10 0t10 0t10 0t10 0"/></svg>',
  compass: '<svg class="pc-stamp-emblem" viewBox="0 0 44 44" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M22 4L26 18L40 22L26 26L22 40L18 26L4 22L18 18Z"/><path d="M22 4L26 18L22 22Z" fill="currentColor" stroke="none"/></svg>',
};

const PC_THEMES = {
  dawn: {
    bg: '#fffdf4',
    ink: '#133961',
    muted: '#395570',
    accent: '#a33221',
    rule: 'rgba(19, 57, 97, 0.25)',
    gradTop: '#d3e1e3',
    gradBot: '#9ab7c4',
    wave: 'rgba(19, 57, 97, 0.22)',
  },
  dusk: {
    bg: '#fff5e8',
    ink: '#243344',
    muted: '#5a4b43',
    accent: '#9c3522',
    rule: 'rgba(36, 51, 68, 0.26)',
    gradTop: '#e7c6a9',
    gradBot: '#c69982',
    wave: 'rgba(36, 51, 68, 0.2)',
  },
  night: {
    bg: '#13273b',
    ink: '#edf2f4',
    muted: '#b8c9d6',
    accent: '#eb7a65',
    rule: 'rgba(237, 242, 244, 0.25)',
    gradTop: '#0d2033',
    gradBot: '#1d3c56',
    wave: 'rgba(237, 242, 244, 0.16)',
  },
};

const pcState = {
  islandId: 'lornwick',
  theme: 'dawn',
  stamp: 'shell',
  to: 'Aziz do‘stimga',
  from: 'Ahliddin',
  note: 'Tumanli tongda bo‘g‘oz bo‘ylab suzib, senga ushbu sokin oroldan salom yo‘lladim.',
};

function formatPostcardDate() {
  const now = new Date();
  return `${now.getDate()}-${SHORT_MONTH_NAMES[now.getMonth()]} ${now.getFullYear()}`;
}

function syncPostcardText() {
  const root = document.querySelector('[data-postcard-studio]');
  if (!root) return;
  const toOut = root.querySelector('[data-pc-to-out]');
  const fromOut = root.querySelector('[data-pc-from-out]');
  const noteOut = root.querySelector('[data-pc-note-out]');
  const countEl = root.querySelector('[data-pc-char-count]');
  const dateOut = root.querySelector('[data-pc-date-out]');
  if (toOut) toOut.textContent = pcState.to.trim() || 'Aziz do‘stimga';
  if (fromOut) fromOut.textContent = pcState.from.trim() || 'Ahliddin';
  if (noteOut) noteOut.textContent = pcState.note.trim() || 'Ushbu sokin oroldan salom.';
  if (countEl) countEl.textContent = `${pcState.note.length} / 180`;
  if (dateOut) dateOut.textContent = formatPostcardDate();
}

function syncPostcardStudio({ applyQuery = false } = {}) {
  const root = document.querySelector('[data-postcard-studio]');
  if (!root) return;

  if (applyQuery) {
    try {
      const qIsland = new URLSearchParams(window.location.search).get('island');
      if (qIsland && ISLAND_BY_ID[qIsland]) {
        pcState.islandId = qIsland;
      }
    } catch {
      // ignore query errors
    }
  }

  const isl = ISLAND_BY_ID[pcState.islandId] || ISLANDS[0];
  const selectEl = root.querySelector('[data-pc-island-select]');
  if (selectEl && selectEl.value !== isl.id) selectEl.value = isl.id;

  const preview = root.querySelector('[data-pc-preview]');
  if (preview) {
    preview.classList.remove('pc-theme-dawn', 'pc-theme-dusk', 'pc-theme-night');
    preview.classList.add(`pc-theme-${pcState.theme}`);
  }

  root.querySelectorAll('[data-pc-theme]').forEach((btn) => {
    const active = btn.getAttribute('data-pc-theme') === pcState.theme;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });

  root.querySelectorAll('[data-pc-stamp]').forEach((btn) => {
    const active = btn.getAttribute('data-pc-stamp') === pcState.stamp;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });

  const imgEl = root.querySelector('[data-pc-img]');
  if (imgEl) {
    imgEl.classList.remove('is-broken');
    imgEl.onerror = () => imgEl.classList.add('is-broken');
    if (imgEl.getAttribute('src') !== isl.image) {
      imgEl.setAttribute('src', isl.image);
    }
    imgEl.setAttribute('alt', isl.imageAlt);
  }

  const contourPath = root.querySelector('[data-pc-contour] path');
  if (contourPath && isl.contour) {
    contourPath.setAttribute('d', isl.contour);
  }

  const regionEl = root.querySelector('[data-pc-region]');
  const nameEl = root.querySelector('[data-pc-island]');
  const linkEl = root.querySelector('[data-pc-island-link]');
  if (regionEl) regionEl.textContent = `${isl.ordinal} · ${isl.region}`;
  if (nameEl) nameEl.textContent = isl.name;
  if (linkEl) linkEl.setAttribute('href', isl.file);

  const stampBadge = root.querySelector('[data-pc-stamp-badge]');
  if (stampBadge) {
    const oldEmblem = stampBadge.querySelector('.pc-stamp-emblem');
    if (oldEmblem) oldEmblem.remove();
    stampBadge.insertAdjacentHTML('beforeend', STAMP_EMBLEMS[pcState.stamp] || STAMP_EMBLEMS.shell);
  }

  const toInput = root.querySelector('[data-pc-to]');
  const fromInput = root.querySelector('[data-pc-from]');
  const noteInput = root.querySelector('[data-pc-note]');
  if (toInput && toInput.value !== pcState.to) toInput.value = pcState.to;
  if (fromInput && fromInput.value !== pcState.from) fromInput.value = pcState.from;
  if (noteInput && noteInput.value !== pcState.note) noteInput.value = pcState.note;

  syncPostcardText();
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = String(text || '').replace(/\r/g, '').split(/\s+/);
  let line = '';
  let drawn = 0;
  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + drawn * lineHeight);
      drawn += 1;
      line = word;
      if (drawn >= maxLines - 1) break;
    } else {
      line = test;
    }
  }
  if (line && drawn < maxLines) {
    ctx.fillText(line, x, y + drawn * lineHeight);
  }
}

function loadImageForCanvas(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => resolve(null), 4500);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

function drawCanvasPostcard(ctx, W, H, isl, palette, img, { forceVector = false } = {}) {
  const splitX = 610;

  // Base card fill
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, W, H);

  // Left art pane
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, splitX, H);
  ctx.clip();

  const seaGrad = ctx.createLinearGradient(0, 0, splitX, H);
  seaGrad.addColorStop(0, palette.gradTop);
  seaGrad.addColorStop(1, palette.gradBot);
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, 0, splitX, H);

  let drewPhoto = false;
  if (img && !forceVector) {
    try {
      const iw = img.naturalWidth || img.width;
      const ih = img.naturalHeight || img.height;
      const scale = Math.max(splitX / iw, H / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (splitX - dw) / 2;
      const dy = (H - dh) / 2;
      ctx.drawImage(img, dx, dy, dw, dh);
      drewPhoto = true;
    } catch {
      drewPhoto = false;
    }
  }

  if (!drewPhoto) {
    // Rich vector archival fallback using the island's actual SVG contour path
    ctx.strokeStyle = palette.wave;
    ctx.lineWidth = 2;
    for (let wy = 70; wy < H; wy += 42) {
      ctx.beginPath();
      for (let wx = -20; wx <= splitX + 40; wx += 60) {
        const cy = wy + Math.sin(wx * 0.02 + wy * 0.05) * 9;
        if (wx === -20) ctx.moveTo(wx, cy);
        else ctx.lineTo(wx, cy);
      }
      ctx.stroke();
    }

    if (isl.contour && typeof Path2D !== 'undefined') {
      const contour = new Path2D(isl.contour);
      [1.26, 1.12, 1, 0.84, 0.65].forEach((sc) => {
        ctx.save();
        ctx.translate(splitX / 2, H * 0.44);
        ctx.rotate(((isl.rotation || 0) * Math.PI) / 180);
        ctx.scale(sc * 2.15, sc * 2.15);
        if (sc === 1) {
          ctx.fillStyle = palette.bg;
          ctx.globalAlpha = 0.24;
          ctx.fill(contour);
          ctx.globalAlpha = 0.92;
          ctx.strokeStyle = palette.accent;
          ctx.lineWidth = 1.6;
          ctx.stroke(contour);
        } else {
          ctx.globalAlpha = sc > 1 ? 0.28 : 0.36;
          ctx.strokeStyle = palette.ink;
          ctx.lineWidth = 0.9;
          ctx.stroke(contour);
        }
        ctx.restore();
      });
    }
  }

  // Bottom scrim for crisp caption
  const scrim = ctx.createLinearGradient(0, H * 0.55, 0, H);
  scrim.addColorStop(0, 'rgba(9,20,32,0)');
  scrim.addColorStop(1, 'rgba(9,20,32,0.74)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, H * 0.55, splitX, H * 0.45);

  ctx.fillStyle = '#fffdf4';
  ctx.font = '500 20px "DM Sans", Arial, sans-serif';
  ctx.fillText(`${isl.ordinal} · ${isl.region}`, 44, H - 96);
  ctx.font = '400 62px "Libre Caslon Display", Georgia, serif';
  ctx.fillText(isl.name, 44, H - 38);
  ctx.restore();

  // Dashed divider line
  ctx.save();
  ctx.strokeStyle = palette.rule;
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.moveTo(splitX, 34);
  ctx.lineTo(splitX, H - 34);
  ctx.stroke();
  ctx.restore();

  // Outer fine border
  ctx.strokeStyle = palette.rule;
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, W - 36, H - 36);

  // Right message pane
  const padX = splitX + 54;
  const maxTextW = W - padX - 54;

  ctx.fillStyle = palette.muted;
  ctx.font = '400 28px "Libre Caslon Display", Georgia, serif';
  ctx.fillText('Sadaf Yo‘li', padX, 82);

  // Stamp circle top-right
  const sx = W - 122;
  const sy = 122;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(-0.14);
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([4, 5]);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 45, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Stamp emblem
  ctx.fillStyle = palette.accent;
  if (pcState.stamp === 'wave') {
    ctx.lineWidth = 2.6;
    [-12, 0, 12].forEach((dy) => {
      ctx.beginPath();
      ctx.moveTo(-24, dy);
      ctx.quadraticCurveTo(-12, dy - 9, 0, dy);
      ctx.quadraticCurveTo(12, dy + 9, 24, dy);
      ctx.stroke();
    });
  } else if (pcState.stamp === 'compass') {
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(6, -6);
    ctx.lineTo(24, 0);
    ctx.lineTo(6, 6);
    ctx.lineTo(0, 24);
    ctx.lineTo(-6, 6);
    ctx.lineTo(-24, 0);
    ctx.lineTo(-6, -6);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(6, -6);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
  } else {
    // Shell emblem path
    ctx.beginPath();
    ctx.arc(0, 4, 21, Math.PI, 0);
    ctx.lineTo(0, 24);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(0, 22);
    ctx.moveTo(-11, -13);
    ctx.lineTo(0, 22);
    ctx.moveTo(11, -13);
    ctx.lineTo(0, 22);
    ctx.stroke();
  }
  ctx.restore();

  // Wavy postal cancellation lines
  ctx.save();
  ctx.strokeStyle = palette.accent;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 1.6;
  [92, 108, 124, 140].forEach((wy) => {
    ctx.beginPath();
    ctx.moveTo(sx - 135, wy);
    ctx.quadraticCurveTo(sx - 115, wy - 6, sx - 95, wy);
    ctx.quadraticCurveTo(sx - 75, wy + 6, sx - 55, wy);
    ctx.stroke();
  });
  ctx.restore();

  // Recipient
  ctx.fillStyle = palette.muted;
  ctx.font = '500 22px "DM Sans", Arial, sans-serif';
  ctx.fillText(`Kimga: ${pcState.to.trim() || 'Aziz do‘stimga'}`, padX, 248);

  // Message body
  ctx.fillStyle = palette.ink;
  ctx.font = '400 36px "Libre Caslon Display", Georgia, serif';
  wrapCanvasText(
    ctx,
    pcState.note.trim() || 'Ushbu sokin oroldan salom.',
    padX,
    316,
    maxTextW,
    49,
    6
  );

  // Footer rule, sender, date
  ctx.save();
  ctx.strokeStyle = palette.rule;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([5, 6]);
  ctx.beginPath();
  ctx.moveTo(padX, H - 104);
  ctx.lineTo(W - 54, H - 104);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = palette.muted;
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText(`— ${pcState.from.trim() || 'Ahliddin'}`, padX, H - 62);

  const dateText = formatPostcardDate();
  ctx.font = '500 20px "DM Sans", Arial, sans-serif';
  const dateW = ctx.measureText(dateText).width;
  ctx.fillText(dateText, W - 54 - dateW, H - 62);
}

async function downloadPostcardPng() {
  const root = document.querySelector('[data-postcard-studio]');
  const statusEl = root && root.querySelector('[data-pc-status]');
  const isl = ISLAND_BY_ID[pcState.islandId] || ISLANDS[0];
  const palette = PC_THEMES[pcState.theme] || PC_THEMES.dawn;

  if (statusEl) statusEl.textContent = 'Otkritka tayyorlanmoqda…';

  const W = 1200;
  const H = 760;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    if (statusEl) statusEl.textContent = 'Brauzer PNG yaratishni qo‘llab-quvvatlamaydi.';
    return;
  }

  let dataUrl = '';
  let usedFallback = false;

  const img = await loadImageForCanvas(isl.image);
  drawCanvasPostcard(ctx, W, H, isl, palette, img, { forceVector: false });

  try {
    dataUrl = canvas.toDataURL('image/png');
  } catch {
    // CORS tainted canvas fallback: redraw cleanly with vector island contour
    usedFallback = true;
    const cleanCanvas = document.createElement('canvas');
    cleanCanvas.width = W;
    cleanCanvas.height = H;
    const cleanCtx = cleanCanvas.getContext('2d');
    if (cleanCtx) {
      drawCanvasPostcard(cleanCtx, W, H, isl, palette, null, { forceVector: true });
      dataUrl = cleanCanvas.toDataURL('image/png');
    }
  }

  if (!dataUrl) {
    if (statusEl) statusEl.textContent = 'PNG yaratib bo‘lmadi.';
    return;
  }

  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `sadaf-yoli-${isl.id}-otkritka.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();

  if (statusEl) {
    statusEl.textContent = usedFallback
      ? 'Muhrli kontur otkritka yuklab olindi (1200 × 760 px).'
      : 'Otkritka PNG sifatida yuklab olindi (1200 × 760 px).';
  }
  announce(`${isl.name} otkritkasi yuklab olindi`, 2200);
}

// ---------- Page Hydration ----------

function hydrateCurrentPage() {
  syncThemeDock();
  syncAudioDock();
  syncAllUI({ traceLine: false });
  if (document.querySelector('[data-season-desk]')) {
    selectSeason(activeSeasonId, { animate: false, announceChange: false });
  }
  if (document.querySelector('[data-island-quiz]')) {
    renderQuizUI();
  }
  if (document.querySelector('[data-postcard-studio]')) {
    syncPostcardStudio({ applyQuery: true });
  }
  initReveals();
  scheduleScrollEffects();
}

// ---------- Boot ----------

document.addEventListener('click', handleDocumentClick);
document.addEventListener('change', handleDocumentChange);
document.addEventListener('input', handleDocumentInput);
document.addEventListener('submit', handleDocumentSubmit);
document.addEventListener('keydown', handleDocumentKeydown);
window.addEventListener('scroll', scheduleScrollEffects, { passive: true });
window.addEventListener('resize', scheduleScrollEffects, { passive: true });

window.addEventListener('popstate', () => {
  navigateTo(window.location.href, { push: false });
});

initCoverLoader();
hydrateCurrentPage();
