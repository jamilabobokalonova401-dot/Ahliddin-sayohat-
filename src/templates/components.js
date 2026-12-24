import { ISLANDS, ISLAND_BY_ID } from '../data/islands.js';
import { LETTERS, LETTER_BY_ID } from '../data/letters.js';
import { getSailing, formatMinutes, MAINLAND } from '../data/sailings.js';
import { WEATHER_SEASONS, getWeather } from '../data/weather.js';
import { QUIZ_QUESTIONS } from '../data/quiz.js';
import {
  renderCompassRose,
  renderEnvelopeSvg,
  renderLetterTin,
  renderShellInline,
  renderTicketIcon,
} from '../data/artwork.js';
import { escapeHtml } from './layout.js';

const CONTOUR_SCALES = [1.26, 1.13, 1.04, 1, 0.91, 0.82, 0.72, 0.61, 0.52, 0.4, 0.28, 0.14];

function renderChartSvg() {
  const gridLines = [];
  for (let x = 100; x < 800; x += 100) {
    gridLines.push(`<line x1="${x}" y1="0" x2="${x}" y2="580"/>`);
  }
  for (let y = 100; y < 580; y += 100) {
    gridLines.push(`<line x1="0" y1="${y}" x2="800" y2="${y}"/>`);
  }

  const crosses = [];
  for (let x = 100; x < 800; x += 100) {
    for (let y = 100; y < 580; y += 100) {
      crosses.push(
        `<path d="M${x - 7} ${y}H${x + 7}M${x} ${y - 7}V${y + 7}"/>`
      );
    }
  }

  const islandGroups = ISLANDS.map((isl) => {
    const cx = +(isl.anchor[0] * 8).toFixed(2);
    const cy = +(isl.anchor[1] * 5.8).toFixed(2);
    const rings = CONTOUR_SCALES.map((s) => {
      if (s === 1) {
        return `<path d="${isl.contour}" fill="var(--land, #a9c3cc)" stroke="var(--ink, #133961)" stroke-width="1.8" stroke-opacity="0.95" vector-effect="non-scaling-stroke"/>`;
      }
      const opacity = s > 1 ? '0.22' : '0.37';
      return `<path d="${isl.contour}" transform="scale(${s})" fill="none" stroke="var(--ink, #133961)" stroke-width="1" stroke-opacity="${opacity}" vector-effect="non-scaling-stroke"/>`;
    }).join('');
    return `<g class="chart-island" data-chart-island="${isl.id}" transform="translate(${cx} ${cy}) rotate(${isl.rotation}) scale(0.79)">${rings}</g>`;
  }).join('\n          ');

  return `<svg class="chart-svg" viewBox="0 0 800 580" role="img" aria-label="Sadaf Yo‘lidagi sakkiz orolning tasviriy xaritasi">
        <g class="chart-grid" stroke="var(--ink, #133961)" stroke-width="1" stroke-opacity="0.18">
          ${gridLines.join('')}
        </g>
        <g class="chart-crosses" stroke="var(--ink, #133961)" stroke-width="1" stroke-opacity="0.22" fill="none">
          ${crosses.join('')}
        </g>
        <g class="chart-islands">
          ${islandGroups}
        </g>
        <polyline class="route-line" data-route-line fill="none" stroke="var(--vermilion, #a33221)" stroke-width="2.4" stroke-dasharray="6 5" stroke-linecap="round" stroke-linejoin="round" points=""/>
      </svg>`;
}

export function renderAtlasSpread({ headingTag = 'h2', standalone = false } = {}) {
  const initial = ISLAND_BY_ID.lornwick;
  const leg = getSailing(MAINLAND, initial.id);
  const daysWord = `${initial.defaultDays} kun`;

  const pins = ISLANDS.map((isl) => {
    const isSelected = isl.id === initial.id;
    return `<button type="button" class="chart-pin${isSelected ? ' is-selected' : ''}" data-pin="${isl.id}" aria-pressed="${
      isSelected ? 'true' : 'false'
    }" style="left:${isl.anchor[0]}%;top:${isl.anchor[1]}%">
          <span class="pin-disc" data-pin-disc aria-hidden="true">✧</span>
          <span class="pin-label">${escapeHtml(isl.name)}</span>
        </button>`;
  }).join('\n        ');

  const initialWeather = getWeather(initial.id, 'spring');
  const weatherSeasonButtons = WEATHER_SEASONS.map((s, idx) =>
    `<button type="button" class="weather-season-btn${idx === 0 ? ' is-active' : ''}" data-weather-season="${s.id}" aria-pressed="${
      idx === 0 ? 'true' : 'false'
    }">${escapeHtml(s.label)}</button>`
  ).join('\n          ');

  const formatTemp = (n) => (n > 0 ? `+${n}°C` : `${n}°C`);
  const formatWave = (n) => `${String(n.toFixed(1)).replace('.', ',')} m`;

  return `<section class="atlas${standalone ? ' atlas-standalone' : ''}" id="atlas" data-atlas>
    <div class="mast">
      <${headingTag} class="atlas-heading">Orollar atlasi</${headingTag}>
      <p class="mast-lead">Qaydlarini ko‘rish uchun istalgan sohilni tanlang. Raqamlangan doiralar safar ketma-ketligingizni ko‘rsatadi.</p>
    </div>
    <div class="chart-body">
      <div class="sea-chart">
        ${renderCompassRose('chart-compass')}
        ${renderChartSvg()}
        ${pins}
      </div>
      <section class="postcard" aria-label="Tanlangan orol" data-postcard>
        <div class="postcard-inner" data-postcard-inner>
          <a class="card-print" href="${initial.file}" aria-label="${escapeHtml(initial.name)} sahifasini ochish" data-card-photo-link>
            <img src="${initial.image}" alt="${escapeHtml(initial.imageAlt)}" width="508" height="508" loading="lazy" data-card-img>
            <p class="card-meta" data-card-meta>${escapeHtml(initial.region)} · ${daysWord}</p>
          </a>
          <h3 class="card-title" data-card-title>${escapeHtml(initial.name)}</h3>
          <p class="card-blurb" data-card-blurb>${escapeHtml(initial.postcard)}</p>
          <p class="card-sailing" data-card-sailing>Materikdan · ${formatMinutes(leg.minutes)} · £${leg.fare} odatiy chipta</p>
          <div class="card-actions">
            <a class="btn under" href="${initial.file}" data-card-explore>Orolni o‘rganish</a>
            <button type="button" class="btn btn-toggle" data-toggle-island="${initial.id}" data-card-toggle>+ Yo‘nalishga qo‘shish</button>
          </div>
        </div>
      </section>
    </div>
    <section class="weather-board" aria-label="Dengiz ob-havo oynasi" data-weather-board>
      <div class="weather-head">
        <div class="weather-title-group">
          <h3 class="weather-heading">Dengiz ob-havosi</h3>
          <p class="weather-subtitle"><span data-weather-island>${escapeHtml(initial.name)}</span> · <span data-weather-condition>${escapeHtml(initialWeather.condition)}</span></p>
        </div>
        <div class="weather-seasons" role="group" aria-label="Ob-havo fasli">
          ${weatherSeasonButtons}
        </div>
      </div>
      <div class="weather-body">
        <div class="weather-dial-wrap">
          <svg class="weather-dial" viewBox="0 0 120 120" role="img" aria-label="Shamol yo‘nalishi kompasi">
            <circle cx="60" cy="60" r="46" fill="none" stroke="currentColor" stroke-width="1" stroke-opacity="0.32"/>
            <circle cx="60" cy="60" r="38" fill="none" stroke="currentColor" stroke-width="1" stroke-opacity="0.18" stroke-dasharray="2 5"/>
            <text x="60" y="12" text-anchor="middle" class="weather-cardinal">Sh</text>
            <text x="109" y="64" text-anchor="middle" class="weather-cardinal">Shq</text>
            <text x="60" y="115" text-anchor="middle" class="weather-cardinal">J</text>
            <text x="10" y="64" text-anchor="middle" class="weather-cardinal">G‘</text>
            <g class="weather-arrow" data-weather-arrow style="transform: rotate(${initialWeather.windDeg}deg)">
              <line x1="60" y1="88" x2="60" y2="31" stroke="var(--vermilion, #a33221)" stroke-width="2.2" stroke-linecap="round"/>
              <polygon points="60,24 54,37 66,37" fill="var(--vermilion, #a33221)"/>
              <circle cx="60" cy="60" r="4" fill="var(--ink, #133961)"/>
            </g>
          </svg>
          <p class="weather-wind-caption" data-weather-wind-short>${initialWeather.windSpeed} m/s · ${escapeHtml(initialWeather.windDir)}</p>
        </div>
        <dl class="weather-metrics">
          <div class="weather-metric">
            <dt>Havo harorati</dt>
            <dd data-weather-air>${formatTemp(initialWeather.airTemp)}</dd>
          </div>
          <div class="weather-metric">
            <dt>Suv harorati</dt>
            <dd data-weather-sea>${formatTemp(initialWeather.seaTemp)}</dd>
          </div>
          <div class="weather-metric">
            <dt>Shamol tezligi</dt>
            <dd data-weather-wind>${initialWeather.windSpeed} m/s · ${escapeHtml(initialWeather.windDir)}</dd>
          </div>
          <div class="weather-metric">
            <dt>To‘lqin balandligi</dt>
            <dd data-weather-wave>${formatWave(initialWeather.waveHeight)}</dd>
          </div>
          <div class="weather-metric">
            <dt>Ko‘rish masofasi</dt>
            <dd data-weather-vis>${initialWeather.visibility} km</dd>
          </div>
          <div class="weather-metric">
            <dt>Suv oqimi</dt>
            <dd data-weather-tide>${escapeHtml(initialWeather.tide)}</dd>
          </div>
        </dl>
        <div class="weather-sea-profile" aria-hidden="true">
          <svg class="weather-wave" viewBox="0 0 260 56" preserveAspectRatio="none" data-weather-wave-svg>
            <path d="M0 32 Q 32.5 22, 65 32 T 130 32 T 195 32 T 260 32" fill="none" stroke="var(--ink, #133961)" stroke-width="1.4" stroke-opacity="0.72" data-weather-wave-path/>
            <path d="M0 40 Q 32.5 34, 65 40 T 130 40 T 195 40 T 260 40" fill="none" stroke="var(--ink, #133961)" stroke-width="1" stroke-opacity="0.32" data-weather-wave-path-sub/>
          </svg>
        </div>
      </div>
      <div class="weather-foot">
        <p class="weather-note" data-weather-note>${escapeHtml(initialWeather.sailingNote)}</p>
        <p class="weather-disclaimer">Xayoliy dengiz ob-havo ma’lumotlari · Navigatsiya uchun emas</p>
      </div>
    </section>
    <div class="legend">
      <p class="legend-text" data-chart-legend>Tasviriy xarita · Navigatsiya uchun emas</p>
      <a class="btn under" href="my-passage.html" data-chart-passage-link><span>Mening yo‘nalishim (<span data-passage-count>0</span>)</span></a>
    </div>
  </section>`;
}

export function renderTicketRegistry() {
  const stubs = ISLANDS.map((isl) => {
    const leg = getSailing(MAINLAND, isl.id);
    return `<a class="stub" href="${isl.file}">
        <span class="stub-icon">${renderTicketIcon(isl.ticketIcon, 'stub-svg')}</span>
        <span class="stub-main">
          <span class="stub-name">${escapeHtml(isl.name)}</span>
          <span class="stub-topic">${escapeHtml(isl.topic)}</span>
        </span>
        <span class="stub-tear" aria-hidden="true"></span>
        <span class="stub-fare">
          <span class="stub-time">${formatMinutes(leg.minutes)}</span>
          <span class="stub-price">£${leg.fare}</span>
        </span>
      </a>`;
  }).join('\n      ');

  return `<section class="registry">
    <h2 class="registry-heading">Materikdan</h2>
    <p class="registry-lead">Tashqi bandargohdan to‘g‘ridan-to‘g‘ri bir martalik qatnovlar. Orol daftarini ochish uchun istalgan chiptani tanlang.</p>
    <div class="tickets">
      ${stubs}
    </div>
  </section>`;
}

export function renderLetterRack({ activeId = 'lornwick', standalone = false } = {}) {
  const active = LETTER_BY_ID[activeId] || LETTERS[0];

  const envelopes = LETTERS.map((letter) => {
    const isActive = letter.id === active.id;
    return `<button type="button" class="envelope${isActive ? ' is-open' : ''}" data-letter-btn="${letter.id}" data-letter-file="${letter.file}" aria-pressed="${
      isActive ? 'true' : 'false'
    }">
          ${renderEnvelopeSvg()}
          <span class="env-date">${escapeHtml(letter.date)}</span>
        </button>`;
  }).join('\n        ');

  const headingBlock = standalone
    ? ''
    : `<h2 class="papers-heading">Suv osha<br>yuborilgan xatlar</h2>`;

  return `<section class="papers${standalone ? ' papers-standalone' : ''}" data-letter-rack data-standalone="${
    standalone ? 'true' : 'false'
  }" data-active-letter="${active.id}">
    ${headingBlock}
    <p class="papers-lead">Konvertlarni bahordan kuzgacha ketma-ket o‘qing yoki ixtiyoriy sanani tanlang. Yo‘qolgan kema, do‘kon kuchukchasi va ortib qolgan bo‘yoq qutisi oroldan-orolga kezib yuradi.</p>
    <div class="envelopes" role="group" aria-label="Orol xatlari">
      ${envelopes}
    </div>
    <div class="letter-stage" data-letter-stage>
      <article class="paper" data-letter-paper>
        <div class="paper-head">
          <div class="paper-title-group">
            <h3 class="paper-heading" data-letter-heading>${escapeHtml(active.heading)}</h3>
            <p class="paper-place-date" data-letter-place>${escapeHtml(active.placeDate)}</p>
          </div>
          <img class="paper-detail" src="${active.detailImage}" alt="${escapeHtml(active.detailAlt)}" width="508" height="508" loading="lazy" data-letter-img>
        </div>
        <div class="paper-body" data-letter-body>
          <p class="paper-salutation">${escapeHtml(active.salutation)}</p>
          ${active.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('\n          ')}
          <p class="signature">${escapeHtml(active.signature)}</p>
          <p class="paper-role">${escapeHtml(active.role)}</p>
        </div>
      </article>
      <div class="letter-cta">
        <a class="btn under" href="${active.islandFile}" data-letter-visit>${escapeHtml(active.visitLabel)}</a>
      </div>
    </div>
  </section>`;
}

export function renderNewsletterSection({ headingTag = 'h2', standalone = false } = {}) {
  const springPreview = standalone
    ? `<article class="sample-mail">
      <h2 class="sample-mail-heading">Erta bahor sayohati</h2>
      <p>Kelgusi son uchun ishini tong otmasidan ancha oldin boshlaydigan orolliklar orasida uch sokin kunni xaritaga tushirdik. Irren’dagi iliq g‘isht pechlari yonidan boshlang — u yerda un qoplari yaqinida kanop bilan bog‘langan o‘ram eng erta sharqiy paromni kutmoqda.</p>
      <div class="sample-pair">
        <figure class="sample-shot sample-shot-left">
          <img src="https://www.gstatic.com/aistudio/starter-apps/assets/travel-and-adventure-blog/shell-detail.jpg" alt="Ho‘l toshlar orasidagi tovlanuvchi chig‘anoqlar" width="508" height="508" loading="lazy">
        </figure>
        <figure class="sample-shot sample-shot-right">
          <img src="https://www.gstatic.com/aistudio/starter-apps/assets/travel-and-adventure-blog/hook.jpg" alt="Uylar bilan o‘ralgan kichik tosh bandargohdagi qizil qayiqlar" width="508" height="508" loading="lazy">
        </figure>
      </div>
      <p>Ikkinchi tongni o‘sha o‘ramni Corren’ga olib o‘tishdan avval chig‘anoqlar arxividagi namunalar patnislariga bag‘ishlang. Uchinchi kuni qayiq tushirish joyida tushgach, yozuv ustasini so‘rang — u qobiq shaklidagi pechenye qutisini kutmoqda va har doim bitta pechenyeni ortiqcha saqlab qo‘yadi.</p>
      <div class="sample-mail-actions">
        <button type="button" class="btn under" data-add-preset="irren,corren">Ushbu orollarni qo‘shish</button>
        <p class="fine">Ro‘yxatingizda avvaldan bor bekatlar o‘zgartirilmaydi.</p>
      </div>
    </article>`
    : `<div class="edition-preview">
      <a class="btn under" href="newsletter.html">Bahorgi sonni ko‘rish</a>
    </div>`;

  return `<section class="edition${standalone ? ' edition-standalone' : ''}">
    ${renderLetterTin()}
    <${headingTag} class="edition-heading">Keyingi suzish</${headingTag}>
    <p class="edition-lead">Yiliga to‘rt marta bo‘g‘ozdan olingan plyonka kadrlari va sohildan yangi yuborilgan xat bilan yangi mavsumiy yo‘nalishni qabul qiling.</p>
    <div class="airmail-card" data-newsletter-box>
      <form class="airmail-form" data-newsletter-form novalidate>
        <label class="airmail-label" for="newsletter-email">Elektron pochta manzili</label>
        <div class="airmail-row">
          <input class="airmail-input" id="newsletter-email" name="email" type="email" autocomplete="email" maxlength="254" placeholder="oquvchi@misol.uz" required>
          <button type="submit" class="btn btn-primary under">Obuna bo‘lish</button>
        </div>
        <p class="airmail-error" data-newsletter-error role="alert" hidden></p>
        <p class="fine">Faqat mahalliy ko‘rib chiqish uchun. Manzilingiz shu brauzerda saqlanadi va istalgan vaqtda o‘chirilishi mumkin. Xat yuborilmaydi.</p>
      </form>
    </div>
    ${springPreview}
  </section>`;
}

export function renderCompanionNav(activeKey) {
  const items = [
    { key: 'itinerary', label: 'Yo‘nalish', href: 'my-passage.html' },
    { key: 'packing', label: 'Buyumlar ro‘yxati', href: 'packing-list.html' },
    { key: 'costs', label: 'Xarajatlar', href: 'trip-costs.html' },
    { key: 'tips', label: 'Safar maslahatlari', href: 'travel-tips.html' },
    { key: 'memories', label: 'Xotiralar', href: 'memories.html' },
  ];
  return `<nav class="companion" aria-label="Ushbu safarni rejalashtirish">
      ${items
        .map(
          (item) =>
            `<a class="companion-link${activeKey === item.key ? ' is-active' : ''}" href="${item.href}"${
              activeKey === item.key ? ' aria-current="page"' : ''
            }>${escapeHtml(item.label)}</a>`
        )
        .join('\n      ')}
    </nav>`;
}

export function renderEmptySampleCard() {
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

const GALLERY_CATEGORY_MAP = {
  lornwick: 'craft',
  irren: 'nature',
  corren: 'craft',
  'vey-fell': 'nature',
  dulse: 'craft',
  tarra: 'craft',
  holm: 'nature',
  brack: 'nature',
};

export function renderIslandGallery() {
  const initial = ISLAND_BY_ID.lornwick;
  const initialWeather = getWeather(initial.id, 'spring');
  const natureCount = ISLANDS.filter((i) => GALLERY_CATEGORY_MAP[i.id] === 'nature').length;
  const craftCount = ISLANDS.filter((i) => GALLERY_CATEGORY_MAP[i.id] === 'craft').length;

  const cards = ISLANDS.map((isl) => {
    const cat = GALLERY_CATEGORY_MAP[isl.id] || 'nature';
    const daysLabel = `${isl.defaultDays} kun`;
    const slotClass = `gallery-slot-${isl.id}`;
    return `<article class="gallery-card ${slotClass}" data-gallery-card="${isl.id}" data-gallery-cat="${cat}">
          <button type="button" class="gallery-card-trigger" data-gallery-open="${isl.id}" aria-label="${escapeHtml(isl.name)} suratini katta oynada ochish">
            <div class="gallery-media">
              <span class="gallery-img-fallback" aria-hidden="true">${escapeHtml(isl.name)}</span>
              <img class="gallery-img gallery-img-main" src="${isl.image}" alt="${escapeHtml(isl.imageAlt)}" width="508" height="508" loading="lazy" referrerpolicy="no-referrer">
              <img class="gallery-img gallery-img-detail" src="${isl.detailImage}" alt="${escapeHtml(isl.detailAlt)}" width="508" height="508" loading="lazy" referrerpolicy="no-referrer">
              <div class="gallery-scrim" aria-hidden="true"></div>
            </div>
            <div class="gallery-caption">
              <p class="gallery-meta">${escapeHtml(isl.ordinal)} · ${escapeHtml(isl.region)} · ${daysLabel}</p>
              <h3 class="gallery-card-title">${escapeHtml(isl.name)}</h3>
              <p class="gallery-card-topic">${escapeHtml(isl.topic)}</p>
            </div>
          </button>
        </article>`;
  }).join('\n        ');

  return `<section class="gallery" id="galereya" data-island-gallery>
    <div class="gallery-head">
      <div class="gallery-title-block">
        <h2 class="gallery-heading">Sakkiz orol<br>galereyasi</h2>
        <p class="gallery-lead">Har bir sohilning ikki qiyofasi — uzoqdan ko‘ringan keng manzara va yaqin tafsilotlar arxivi. Katta oynada ko‘rish uchun istalgan suratni tanlang.</p>
      </div>
      <div class="gallery-toolbar">
        <div class="gallery-filters" role="group" aria-label="Galereya bo‘yicha filtrlash">
          <button type="button" class="gallery-filter-btn is-active" data-gallery-filter="all" aria-pressed="true">Barchasi (${ISLANDS.length})</button>
          <button type="button" class="gallery-filter-btn" data-gallery-filter="nature" aria-pressed="false">Tabiat va sohil (${natureCount})</button>
          <button type="button" class="gallery-filter-btn" data-gallery-filter="craft" aria-pressed="false">Hunar va arxiv (${craftCount})</button>
        </div>
        <div class="gallery-view-switch" role="group" aria-label="Surat ko‘rinishi">
          <button type="button" class="gallery-view-btn is-active" data-gallery-view="main" aria-pressed="true">Asosiy</button>
          <button type="button" class="gallery-view-btn" data-gallery-view="detail" aria-pressed="false">Tafsilotlar</button>
        </div>
      </div>
    </div>

    <div class="gallery-grid" data-gallery-grid>
      ${cards}
    </div>

    <div class="gallery-lightbox" data-gallery-lightbox role="dialog" aria-modal="true" aria-labelledby="gallery-lb-title" hidden>
      <div class="gallery-lb-backdrop" data-gallery-lb-close></div>
      <div class="gallery-lb-dialog">
        <button type="button" class="icon-btn gallery-lb-close" data-gallery-lb-close aria-label="Yopish">×</button>
        <div class="gallery-lb-media">
          <span class="gallery-img-fallback" aria-hidden="true" data-gallery-lb-fallback>${escapeHtml(initial.name)}</span>
          <img class="gallery-lb-img" src="${initial.image}" alt="${escapeHtml(initial.imageAlt)}" referrerpolicy="no-referrer" data-gallery-lb-img>
          <div class="gallery-lb-view-switch" role="group" aria-label="Surat turini almashtirish">
            <button type="button" class="gallery-lb-view-btn is-active" data-gallery-lb-view="main" aria-pressed="true">Asosiy</button>
            <button type="button" class="gallery-lb-view-btn" data-gallery-lb-view="detail" aria-pressed="false">Tafsilot</button>
          </div>
        </div>
        <div class="gallery-lb-body">
          <p class="gallery-lb-meta" data-gallery-lb-meta>${escapeHtml(initial.ordinal)} · ${escapeHtml(initial.region)} · ${initial.defaultDays} kun</p>
          <h3 class="gallery-lb-title" id="gallery-lb-title" data-gallery-lb-title>${escapeHtml(initial.name)}</h3>
          <p class="gallery-lb-caption" data-gallery-lb-blurb>${escapeHtml(initial.postcard)}</p>
          <p class="gallery-lb-weather" data-gallery-lb-weather>Havo +${initialWeather.airTemp}°C · Suv +${initialWeather.seaTemp}°C · Shamol ${initialWeather.windSpeed} m/s · To‘lqin ${String(initialWeather.waveHeight.toFixed(1)).replace('.', ',')} m</p>
          <div class="gallery-lb-cta">
            <button type="button" class="btn btn-toggle" data-toggle-island="${initial.id}" data-gallery-lb-toggle>+ Yo‘nalishga qo‘shish</button>
            <a class="btn under" href="${initial.file}" data-gallery-lb-link>Orolni o‘rganish</a>
          </div>
          <div class="gallery-lb-nav">
            <button type="button" class="icon-btn" data-gallery-lb-prev aria-label="Oldingi orol">←</button>
            <span class="gallery-lb-counter" data-gallery-lb-counter>1 / ${ISLANDS.length}</span>
            <button type="button" class="icon-btn" data-gallery-lb-next aria-label="Keyingi orol">→</button>
          </div>
        </div>
      </div>
    </div>
  </section>`;
}

export function renderIslandQuiz({ headingTag = 'h2', standalone = false } = {}) {
  const firstQ = QUIZ_QUESTIONS[0];
  const initialOptions = firstQ.options
    .map(
      (opt, idx) => `<button type="button" class="quiz-option" data-quiz-option="${idx}">
            <span class="quiz-option-index" aria-hidden="true">0${idx + 1}</span>
            <span class="quiz-option-label">${escapeHtml(opt.label)}</span>
          </button>`
    )
    .join('\n          ');

  const standaloneLink = standalone
    ? ''
    : `<a class="btn under" href="island-quiz.html">Alohida sahifada ochish</a>`;

  return `<section class="quiz-section${standalone ? ' quiz-standalone' : ''}" id="orol-testi" data-island-quiz>
    <div class="quiz-head">
      <div class="quiz-title-block">
        <${headingTag} class="quiz-heading">Qaysi orol<br>sizga mos?</${headingTag}>
        <p class="quiz-lead">To‘rtta qisqa savolga javob bering — sizning tonggi ritmingiz, manzara didingiz va ob-havo kayfiyatingizga eng yaqin sohilni topamiz.</p>
      </div>
      ${standaloneLink}
    </div>

    <div class="quiz-card" data-quiz-card>
      <div class="quiz-stage" data-quiz-stage>
        <div class="quiz-progress-row">
          <span class="quiz-step-label" data-quiz-step-label>1 / ${QUIZ_QUESTIONS.length}</span>
          <div class="quiz-progress-track" aria-hidden="true">
            <span class="quiz-progress-fill" data-quiz-progress style="width:${Math.round(100 / QUIZ_QUESTIONS.length)}%"></span>
          </div>
        </div>
        <h3 class="quiz-question" data-quiz-question>${escapeHtml(firstQ.prompt)}</h3>
        <div class="quiz-options" data-quiz-options>
          ${initialOptions}
        </div>
        <div class="quiz-nav-row">
          <button type="button" class="btn under" data-quiz-back disabled>← Oldingi savol</button>
          <button type="button" class="btn under" data-quiz-restart hidden>Qayta boshlash</button>
        </div>
      </div>

      <div class="quiz-result" data-quiz-result hidden></div>
    </div>
  </section>`;
}

export function renderPostcardStudio({ headingTag = 'h2', standalone = false } = {}) {
  const initial = ISLAND_BY_ID.lornwick;
  const islandOptions = ISLANDS.map(
    (isl) => `<option value="${isl.id}">${escapeHtml(isl.ordinal)} · ${escapeHtml(isl.name)} (${escapeHtml(isl.region)})</option>`
  ).join('\n            ');

  const standaloneLink = standalone
    ? ''
    : `<a class="btn under" href="postcard.html">To‘liq studiyada ochish</a>`;

  return `<section class="postcard-studio${standalone ? ' postcard-studio-standalone' : ''}" id="otkritka" data-postcard-studio>
    <div class="pc-head">
      <div class="pc-title-block">
        <${headingTag} class="pc-heading">Muhrli otkritka<br>yasagich</${headingTag}>
        <p class="pc-lead">Orol suratini tanlang, qisqa tilak yozing va qirmizi pochta muhri tushirilgan otkritkani yuqori aniqlikdagi PNG rasm sifatida yuklab oling.</p>
      </div>
      ${standaloneLink}
    </div>

    <div class="pc-layout">
      <div class="pc-preview-wrap">
        <article class="pc-preview pc-theme-dawn" data-pc-preview aria-label="Otkritka jonli ko‘rinishi">
          <div class="pc-preview-photo-pane">
            <img class="pc-preview-img" src="${initial.image}" alt="${escapeHtml(initial.imageAlt)}" width="508" height="508" referrerpolicy="no-referrer" data-pc-img>
            <svg class="pc-preview-contour" viewBox="-100 -85 200 170" aria-hidden="true" data-pc-contour>
              <path d="${initial.contour}" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.6"/>
            </svg>
            <div class="pc-preview-photo-scrim" aria-hidden="true"></div>
            <div class="pc-preview-photo-caption">
              <p class="pc-preview-region" data-pc-region>${escapeHtml(initial.ordinal)} · ${escapeHtml(initial.region)}</p>
              <p class="pc-preview-island" data-pc-island>${escapeHtml(initial.name)}</p>
            </div>
          </div>

          <div class="pc-preview-msg-pane">
            <div class="pc-preview-top">
              <span class="pc-preview-brand">Sadaf Yo‘li</span>
              <div class="pc-preview-stamp" data-pc-stamp-badge data-stamp="shell">
                <svg class="pc-stamp-svg" viewBox="0 0 92 92" width="66" height="66" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">
                  <circle cx="46" cy="46" r="39"/>
                  <circle cx="46" cy="46" r="32" stroke-dasharray="3 3"/>
                </svg>
                ${renderShellInline('pc-stamp-emblem', 32, 28)}
              </div>
            </div>

            <div class="pc-preview-body">
              <p class="pc-preview-to">Kimga: <span data-pc-to-out>Aziz do‘stimga</span></p>
              <p class="pc-preview-note" data-pc-note-out>Tumanli tongda bo‘g‘oz bo‘ylab suzib, senga ushbu sokin oroldan salom yo‘lladim.</p>
            </div>

            <div class="pc-preview-foot">
              <p class="pc-preview-from">— <span data-pc-from-out>Ahliddin</span></p>
              <span class="pc-preview-date" data-pc-date-out></span>
            </div>
          </div>
        </article>
        <p class="fine pc-fallback-hint" data-pc-status role="status" aria-live="polite">PNG o‘lchami: 1200 × 760 px · Brauzerda yaratiladi, serverga yuborilmaydi.</p>
      </div>

      <form class="pc-controls" data-pc-form novalidate>
        <label class="pc-field">
          <span>Orol</span>
          <select class="pc-input pc-select" name="island" data-pc-island-select>
            ${islandOptions}
          </select>
        </label>

        <div class="pc-field">
          <span>Otkritka rangi</span>
          <div class="pc-seg-group" role="group" aria-label="Otkritka rangi">
            <button type="button" class="pc-seg-btn is-active" data-pc-theme="dawn" aria-pressed="true">Tong</button>
            <button type="button" class="pc-seg-btn" data-pc-theme="dusk" aria-pressed="false">Oqshom</button>
            <button type="button" class="pc-seg-btn" data-pc-theme="night" aria-pressed="false">Tun</button>
          </div>
        </div>

        <div class="pc-field">
          <span>Muhr uslubi</span>
          <div class="pc-seg-group" role="group" aria-label="Muhr uslubi">
            <button type="button" class="pc-seg-btn is-active" data-pc-stamp="shell" aria-pressed="true">Chig‘anoq</button>
            <button type="button" class="pc-seg-btn" data-pc-stamp="wave" aria-pressed="false">To‘lqin</button>
            <button type="button" class="pc-seg-btn" data-pc-stamp="compass" aria-pressed="false">Kompas</button>
          </div>
        </div>

        <div class="pc-field-row">
          <label class="pc-field">
            <span>Kimga</span>
            <input class="pc-input" type="text" name="to" maxlength="40" value="Aziz do‘stimga" placeholder="Oluvchi ismi" data-pc-to>
          </label>
          <label class="pc-field">
            <span>Kimdan</span>
            <input class="pc-input" type="text" name="from" maxlength="40" value="Ahliddin" placeholder="Ismingiz" data-pc-from>
          </label>
        </div>

        <label class="pc-field">
          <span class="pc-label-row">
            <span>Qisqa tilak</span>
            <span class="pc-char-count" data-pc-char-count>79 / 180</span>
          </span>
          <textarea class="pc-input pc-textarea" name="note" rows="3" maxlength="180" data-pc-note>Tumanli tongda bo‘g‘oz bo‘ylab suzib, senga ushbu sokin oroldan salom yo‘lladim.</textarea>
        </label>

        <div class="pc-actions">
          <button type="button" class="btn btn-primary under" data-pc-download>PNG yuklab olish</button>
          <a class="btn under" href="${initial.file}" data-pc-island-link>Orol sahifasi</a>
        </div>
      </form>
    </div>
  </section>`;
}


