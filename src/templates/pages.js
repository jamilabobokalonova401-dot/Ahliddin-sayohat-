import { ISLANDS, ISLAND_BY_ID } from '../data/islands.js';
import { SEASONS } from '../data/seasons.js';
import { SITE } from '../data/theme.js';
import {
  renderWaveField,
  renderCancellationStamp,
  renderCompassRose,
  renderPostBoat,
  renderTicketIcon,
} from '../data/artwork.js';
import {
  renderAtlasSpread,
  renderTicketRegistry,
  renderLetterRack,
  renderNewsletterSection,
  renderCompanionNav,
  renderEmptySampleCard,
  renderIslandGallery,
  renderIslandQuiz,
  renderPostcardStudio,
} from './components.js';
import { escapeHtml } from './layout.js';

export function renderHomePage() {
  const coverStamps = [
    { id: 'lornwick', posClass: 'stamp-1', parallax: '-0.06' },
    { id: 'irren', posClass: 'stamp-2', parallax: '0.07' },
    { id: 'corren', posClass: 'stamp-3', parallax: '-0.05' },
    { id: 'vey-fell', posClass: 'stamp-4', parallax: '0.08' },
  ]
    .map(({ id, posClass, parallax }) => {
      const isl = ISLAND_BY_ID[id];
      return `<a class="ticket ${posClass}" href="${isl.file}" aria-label="${escapeHtml(isl.name)} haqida o‘qish" data-parallax="${parallax}">
          <span class="stamp-frame">
            <img src="${isl.image}" alt="${escapeHtml(isl.imageAlt)}" width="508" height="508" decoding="async" referrerpolicy="no-referrer">
            <span class="stamp-label">${escapeHtml(isl.name)}</span>
          </span>
        </a>`;
    })
    .join('\n        ');

  return `<section class="cover">
    <h1 class="masthead" data-parallax="0.04">${escapeHtml(SITE.displayName)}</h1>
    <div class="cover-stage">
      ${renderWaveField('water cover-water-deep')}
      ${renderWaveField('water cover-water')}
      <div class="voyage">
        <figure class="cover-mount" data-parallax="-0.03">
          <img class="cover-photo" src="https://www.gstatic.com/aistudio/starter-apps/assets/travel-and-adventure-blog/sail.jpg" alt="Tumanli tepaliklar ostidagi keng va sokin Shimoliy Atlantika kanalidan o‘tayotgan mitti oq yelkanli qayiq" width="1344" height="756" decoding="sync" fetchpriority="high" referrerpolicy="no-referrer">
          <figcaption class="cover-caption">Sokin suvlar</figcaption>
        </figure>
        ${coverStamps}
        ${renderCancellationStamp()}
      </div>
    </div>
    <div class="opening-line">
      ${renderCompassRose('opening-compass')}
      <p class="opening-copy">Sakkiz shimoliy sohil, bitta ishchi pochta kemasi va dengiz dog‘lari tekkan xatlar bog‘lami.</p>
      <button type="button" class="btn btn-primary under" data-scroll-atlas>Orollarni kashf etish</button>
    </div>
  </section>

  <article class="preface reveal-section">
    <div class="boat-float" data-parallax="-0.025">${renderPostBoat('outbound')}</div>
    <h2 class="preface-heading">Xatlar kema<br>bilan keladi</h2>
    <p class="opening">G‘arbiy shamol necha kundan beri esayotganini parom o‘rindiqlarida qalashib yotgan pochta qoplarini sanab bilishingiz mumkin.</p>
    <div class="folio">
      <p class="folio-left">Biz kemaga chiqqan tongda kichkina paroxodda to‘qqiz nafar orollik, bir qop jez oshiq-moshiq va o‘n bir kunlik saralangan pochta bor edi. Og‘zi bog‘lanmagan bir xalta rul eshigiga suyanib turardi, ustida esa ikkala mushtida yarimta sariyog‘li bulochkani siqib uxlab yotgan eng kichik yo‘lovchining buklangan jun adyoli bor edi.</p>
      <p class="folio-left">Biz aslida shunchaki bo‘g‘ozni o‘rganmoqchi edik — kemaga yetti kun hamrohlik qilib, har bir qirg‘oq chuqurligini yozib olish va uyga sakkizta tartibli sohil chizmasi bilan qaytish. Yonimizda jez sirkul va mumlangan chizma qog‘ozi bor edi, lekin ikkalasi ham tushga yetmasdan g‘oyib bo‘ldi.</p>
      <p class="folio-right">Sumkalarimizni esa buning o‘rniga orol pochtasi to‘ldirdi. Burundagi arxivchi hoshiya eskizini uzatmoqchi edi; novvoy esa ko‘k chiziqli ustritsa chig‘anog‘ini ehtiyotlab yetkazib berishni so‘radi. Har bir bandargohda kimdir narigi sohildagi qo‘shnisini tanirdi.</p>
      <p class="folio-right">Nihoyat o‘z ilk bekatingizni tanlashingiz uchun o‘sha sakkizta orol chizmasini tugatdik. Ular orasidagi haqiqiy masofa uchun esa xatlarni saqlab qoldik.</p>
    </div>
  </article>

  <div class="reveal-section">
    ${renderAtlasSpread({ headingTag: 'h2', standalone: false })}
  </div>

  <div class="reveal-section">
    ${renderIslandGallery()}
  </div>

  <div class="reveal-section">
    ${renderLetterRack({ activeId: 'lornwick', standalone: false })}
  </div>

  <section class="crossings reveal-section">
    <div class="boat-float" data-parallax="-0.025">${renderPostBoat('return')}</div>
    <h2 class="crossings-heading">Ikki xil yo‘l</h2>
    <div class="crossings-copy">
      <p>Agar ikki kun bo‘sh vaqtingiz bo‘lsa, Lornwick’dan boshlang. Tonggi nur hali bo‘g‘oz uzra sirpanib turganida shisha galereyaga chiqing, jez durbindan Corren tomlarini toping va ertasi kuni ertalab uzoqdan ko‘rgan bandargoh devori bo‘ylab sayr qilish uchun suzib o‘ting.</p>
      <p>To‘rt kun qola olsangiz, kengroq yoyni tanlang. Irren’dagi ochiq chig‘anoqli yarim oy sohilida sayr qiling va issiq pechlar tepasida tunang, so‘ng sohilni ortda qoldirib Vey Fell’ning baland tumaniga yo‘l oling — ochiq tushdan keyinlarda u yerdan sayohatingiz boshlangan yorqin qum chizig‘i ko‘rinadi.</p>
    </div>
    <div class="route-links">
      <button type="button" class="btn under" data-add-preset="lornwick,corren">Ikki kunlik yo‘nalishni qo‘shish</button>
      <button type="button" class="btn under" data-add-preset="irren,vey-fell">To‘rt kunlik yo‘nalishni qo‘shish</button>
    </div>
    <p class="preserve">Allaqachon yo‘nalish tuzmoqdamisiz? Mavjud bekatlaringiz va sanalaringiz o‘zgarmaydi, yetishmayotgan orollar esa oxiriga qo‘shiladi.</p>
  </section>

  <div class="reveal-section">
    ${renderIslandQuiz({ headingTag: 'h2', standalone: false })}
  </div>

  <div class="reveal-section">
    ${renderPostcardStudio({ headingTag: 'h2', standalone: false })}
  </div>

  <div class="reveal-section">
    ${renderNewsletterSection({ headingTag: 'h2', standalone: false })}
  </div>`;
}

export function renderAtlasPage() {
  return `${renderAtlasSpread({ headingTag: 'h1', standalone: true })}
  ${renderTicketRegistry()}`;
}

export function renderPassagePage() {
  const selectors = ISLANDS.map(
    (isl, idx) => `<button type="button" class="place ${idx % 2 === 0 ? 'place-tilt-a' : 'place-tilt-b'}" data-toggle-island="${isl.id}" data-place-btn="${isl.id}" aria-pressed="false">
          <img src="${isl.image}" alt="${escapeHtml(isl.imageAlt)}" width="508" height="508" loading="lazy">
          <span class="place-caption"><span class="place-mark" data-place-mark>+</span> ${escapeHtml(isl.name)}</span>
        </button>`
  ).join('\n        ');

  return `<section class="plan plan-passage" data-passage-page>
    <div class="mast">
      <h1 class="plan-heading">Mening yo‘nalishim</h1>
      <p class="mast-lead" data-passage-summary>Dengiz safaringizning ilk orolini tanlang.</p>
      ${renderCompanionNav('itinerary')}
    </div>
    <div class="places" role="group" aria-label="Orollarni tanlang">
      ${selectors}
    </div>
    <div class="passage-content" data-passage-content>
      ${renderEmptySampleCard()}
    </div>
  </section>`;
}

export function renderPackingPage() {
  return `<section class="plan plan-packing" data-packing-page>
    <div class="mast mast-tool">
      <h1 class="plan-heading">Buyumlar ro‘yxati</h1>
      <p class="mast-lead">Ochiq suv uchun zarur buyumlar, tunash sumkasi va har bir sohilga mos kichik narsalar.</p>
      ${renderCompanionNav('packing')}
    </div>
    <div class="tool-content" data-packing-content>
      ${renderEmptySampleCard()}
    </div>
  </section>`;
}

export function renderCostsPage() {
  return `<section class="plan plan-costs" data-costs-page>
    <div class="mast mast-tool">
      <h1 class="plan-heading">Safar xarajatlari</h1>
      <p class="mast-lead">Materikka qaytish safarini ham qo‘shib butun yo‘nalish xarajatlarini hisoblang. Istalgan raqamni butun funtlarda tahrirlang; barcha narxlar to‘qimadir.</p>
      ${renderCompanionNav('costs')}
    </div>
    <div class="tool-content" data-costs-content>
      ${renderEmptySampleCard()}
    </div>
  </section>`;
}

export function renderTipsPage() {
  const islandThumbs = ISLANDS.map(
    (isl, idx) => `<a class="listing-card ${idx % 2 === 0 ? 'listing-tilt-a' : 'listing-tilt-b'}" href="${isl.file}">
        <img src="${isl.detailImage}" alt="${escapeHtml(isl.detailAlt)}" width="508" height="508" loading="lazy">
        <span class="listing-name">${escapeHtml(isl.name)}</span>
      </a>`
  ).join('\n      ');

  const spring = SEASONS[0];
  const pairA = ISLAND_BY_ID[spring.islands[0]];
  const pairB = ISLAND_BY_ID[spring.islands[1]];

  const seasonButtons = SEASONS.map(
    (s, idx) =>
      `<button type="button" class="btn under season-btn${idx === 0 ? ' is-selected' : ''}" data-season-btn="${s.id}" aria-pressed="${
        idx === 0 ? 'true' : 'false'
      }">${escapeHtml(s.label)}</button>`
  ).join('\n        ');

  const wetEntries = ISLANDS.map(
    (isl) => `<article class="wet-entry">
        <h3 class="wet-island">${escapeHtml(isl.name)}</h3>
        <p>${escapeHtml(isl.guide.rainBody)}</p>
        <a class="btn under" href="${isl.file}">${escapeHtml(isl.name)}’ga tashrif</a>
      </article>`
  ).join('\n      ');

  return `<section class="plan travel" data-tips-page>
    <div class="mast">
      <h1 class="plan-heading">Suzishdan avval</h1>
      <p class="mast-lead">Bandargohda nimani yozib qo‘yish kerak, orol xonalari qanday ishlaydi va Atlantika bo‘ronidan qayerda panoh topish mumkin.</p>
      ${renderCompanionNav('tips')}
    </div>

    <div class="listing">
      ${islandThumbs}
    </div>

    <div class="practical practical-tips">
      <h2>Pochta kemasida</h2>
      <p>Parom avtobus aylanish joyidan sal naridagi tashqi granit bandargohdan jo‘naydi. Derazasida otkritka javonlari turgan kichik do‘konchaga kiring; sotuvchi yo‘lovchilar daftarini silliq tosh ostida otkritkalar yonida saqlaydi.</p>
      <p>Birga sayohat qilayotgan hammangizni bitta chiziqli qatorga yozing. Bir necha orolli yo‘nalishlarda to‘xtash joylaringizni chipta orqasiga tartib bilan yozib qo‘ying. Har bir bandargoh o‘z siyoh muhrini bosadi, uyga qaytish esa qirmizi chig‘anoq halqasi bilan yakunlanadi.</p>

      <h3>Suv to‘lqiniga qarab xonalar</h3>
      <p>Byudjet hisobi har bir xonada ikkita yotoq bo‘lishini nazarda tutadi va siz keyingi safargacha har bir bekatda tunaysiz deb olinadi. Bir kunlik qaytish safarlari uchun yotoq kerak emas; agar erta jo‘nasangiz, o‘ralgan nonushta haqida aytib qo‘ying.</p>

      <h3>Yengil paluba sumkasi</h3>
      <p>Chiptangiz va shamol o‘tkazmaydigan kurtkangizni kichkina dastakli sumkada olib yuring, og‘irroq yuklarni esa pastdagi quruq pochta shkafida qoldiring. Tasmasiga yorqin ip bog‘lab qo‘ysangiz, gavjum bandargohlarda qiynalmaysiz.</p>

      <h3>Bo‘g‘oz bo‘ylab fasllar</h3>
      <p>Mart oyida Lornwick’da burun deraza qopqoqlari ochiladi, may esa Irren’ga sokin suvlarni olib keladi. Aprel Dulse’ning quritish to‘sinlariga, iyun Tarra’ning olma gullariga, iyul esa Holm’dagi qamishzor kuzatuv xonasiga tegishli. Uzun avgust oqshomlari Corren bandargohini to‘ldiradi, oktabr nuri Brack’ning yog‘och qolib bosmasini bezaydi, noyabr esa Jun uyida yangi yigirilgan ipni chorlaydi.</p>

      <div class="practical-actions">
        <a class="btn under" href="packing-list.html">Buyumlar ro‘yxatini tuzish</a>
      </div>
    </div>

    <section class="calendar-book" data-season-desk>
      <h2 class="calendar-heading">Bir yillik safarlar</h2>
      <div class="season-tabs" role="group" aria-label="Fasllar">
        ${seasonButtons}
      </div>
      <div class="season-panel" data-season-panel>
        <div class="season-photos">
          <a class="season-card season-card-a" href="${pairA.file}" data-season-card-a>
            <img src="${pairA.image}" alt="${escapeHtml(pairA.imageAlt)}" width="508" height="508" loading="lazy">
            <span class="season-card-name">${escapeHtml(pairA.name)}</span>
          </a>
          <a class="season-card season-card-b" href="${pairB.file}" data-season-card-b>
            <img src="${pairB.image}" alt="${escapeHtml(pairB.imageAlt)}" width="508" height="508" loading="lazy">
            <span class="season-card-name">${escapeHtml(pairB.name)}</span>
          </a>
        </div>
        <h3 class="season-title" data-season-title>${escapeHtml(spring.title)}</h3>
        <p class="season-body" data-season-body>${escapeHtml(spring.body)}</p>
        <div class="season-actions">
          <button type="button" class="btn under" data-season-add data-add-preset="${spring.islands.join(',')}">${escapeHtml(spring.action)}</button>
          <p class="fine">Har bir juftlik faqat yo‘nalishingizda hali bo‘lmagan bekatlarni qo‘shadi, mavjud kunlar va sanalarni saqlab qoladi.</p>
        </div>
      </div>
    </section>

    <div class="wet">
      <h2 class="wet-heading">Yomg‘irli kun uchun sakkizta xona</h2>
      <div class="wet-grid">
        ${wetEntries}
      </div>
    </div>

    <div class="tips-bottom-nav">
      ${renderCompanionNav('tips')}
    </div>
  </section>`;
}

export function renderNewsletterPage() {
  return renderNewsletterSection({ headingTag: 'h1', standalone: true });
}

export function renderIslandPage(island) {
  const g = island.guide;
  const nextIsland = ISLAND_BY_ID[island.nextId];
  const daysWord = `${island.defaultDays} kun`;

  const scheduleDays = island.days
    .slice(0, island.defaultDays)
    .map(
      (text, i) => `<div class="schedule-row">
          <span class="schedule-day">0${i + 1}-kun</span>
          <p>${escapeHtml(text)}</p>
        </div>`
    )
    .join('\n      ');

  const stepsHtml = g.walkSteps
    .map(
      (step, i) => `<li class="ramble-step">
          <span class="step-num" aria-hidden="true">${i + 1}</span>
          <div class="step-copy">
            <h3>${escapeHtml(step.title)}</h3>
            <p>${escapeHtml(step.body)}</p>
          </div>
        </li>`
    )
    .join('\n        ');

  return `<article class="field" data-island-page="${island.id}">
    <div class="landfall-wrap">
      ${renderWaveField('water landfall-water')}
      <section class="landfall">
        <p class="coordinates">Orol ${escapeHtml(island.ordinal)} / ${escapeHtml(island.region)}</p>
        <h1 class="island-title">${escapeHtml(island.name)}</h1>
        <div class="porthole">
          <img class="porthole-img" src="${island.image}" alt="${escapeHtml(island.imageAlt)}" width="508" height="508" decoding="sync" fetchpriority="high">
        </div>
        <div class="landfall-bar">
          <p class="landfall-meta">${escapeHtml(island.topic)} · ${daysWord}</p>
          <button type="button" class="btn btn-toggle" data-toggle-island="${island.id}">+ Yo‘nalishga qo‘shish</button>
        </div>
      </section>
    </div>

    <section class="reading reveal-section">
      <img class="reading-shell" src="images/shell.svg" alt="" width="62" height="53" loading="lazy">
      <h2 class="reading-heading">${escapeHtml(g.headline)}</h2>
      <p class="opening">${escapeHtml(g.standfirst)}</p>
      <div class="story-body">
        ${g.story.map((p) => `<p>${escapeHtml(p)}</p>`).join('\n        ')}
      </div>
    </section>

    <figure class="detail-plate reveal-section">
      <div class="detail-frame">
        <img src="${island.detailImage}" alt="${escapeHtml(island.detailAlt)}" width="508" height="508" loading="lazy">
      </div>
      <figcaption class="detail-caption">${escapeHtml(g.detailCaption)}</figcaption>
    </figure>

    <section class="ramble reveal-section">
      <div class="ramble-medallion" aria-hidden="true">
        ${renderTicketIcon(island.ticketIcon, 'ramble-icon')}
      </div>
      <h2 class="ramble-heading">${escapeHtml(g.walkTitle)}</h2>
      <p class="distance">${escapeHtml(g.walkMeta)}</p>
      <ol class="ramble-steps">
        ${stepsHtml}
      </ol>
      <aside class="lunch-slip">
        <h3 class="lunch-title">${escapeHtml(g.lunchTitle)}</h3>
        <p class="lunch-body">${escapeHtml(g.lunchBody)}</p>
      </aside>
    </section>

    <section class="glimpse reveal-section">
      <h2 class="glimpse-heading">${escapeHtml(g.keepsakeTitle)}</h2>
      <p class="glimpse-body">${escapeHtml(g.keepsakeBody)}</p>
      <a class="btn under" href="${island.letterFile}">${escapeHtml(g.letterLinkLabel)}</a>
    </section>

    <section class="practical reveal-section">
      <h2>${escapeHtml(g.practicalTitle)}</h2>
      <p>${escapeHtml(g.practicalIntro)}</p>
      <h3>${escapeHtml(g.stayHeading)}</h3>
      <p>${escapeHtml(g.stayBody)}</p>
      <h3>${escapeHtml(g.rainHeading)}</h3>
      <p>${escapeHtml(g.rainBody)}</p>
      <div class="practical-facts">
        <p>${escapeHtml(g.practicalFact)}</p>
        <p>${escapeHtml(g.practicalRates)}</p>
        <p class="fine">Bu yerdagi barcha raqamlar va sohillar to‘qimadir.</p>
      </div>
      <div class="practical-actions">
        <a class="btn under" href="travel-tips.html">Safar maslahatlari</a>
        <a class="btn under" href="my-passage.html">Yo‘nalish tuzish</a>
      </div>
    </section>

    <section class="schedule reveal-section">
      <h2 class="schedule-heading">${escapeHtml(g.scheduleHeading)}</h2>
      <div class="schedule-list">
        ${scheduleDays}
      </div>
      <div class="schedule-actions">
        <button type="button" class="btn btn-toggle" data-toggle-island="${island.id}">+ Yo‘nalishga qo‘shish</button>
        <a class="btn under" href="my-passage.html">Mening yo‘nalishim</a>
      </div>
    </section>

    <a class="next-island" href="${nextIsland.file}">
      <img src="${nextIsland.image}" alt="${escapeHtml(nextIsland.imageAlt)}" width="508" height="508" loading="lazy">
      <span class="next-overlay">
        <span class="next-name">${escapeHtml(nextIsland.name)}</span>
        <span class="next-label">Keyingi orolni o‘rganish</span>
      </span>
    </a>
  </article>`;
}

export function renderLetterPage(letter) {
  return `<section class="single-letter">
    <div class="single-letter-head">
      ${renderWaveField('water letter-water')}
      <h1 class="single-letter-title">Orol pochtasi</h1>
    </div>
    ${renderLetterRack({ activeId: letter.id, standalone: true })}
  </section>`;
}

export function renderMemoriesPage() {
  const islandOptions = ISLANDS.map(
    (isl) => `<option value="${isl.id}">${escapeHtml(isl.name)}</option>`
  ).join('\n              ');

  const presetThumbs = ISLANDS.map(
    (isl) => `<button type="button" class="memory-preset-btn" data-memory-preset="${isl.id}" aria-pressed="false" title="${escapeHtml(isl.name)} suratini tanlash">
              <img src="${isl.image}" alt="${escapeHtml(isl.imageAlt)}" width="96" height="96" loading="lazy" referrerpolicy="no-referrer">
              <span>${escapeHtml(isl.name)}</span>
            </button>`
  ).join('\n            ');

  return `<section class="plan plan-memories" data-memories-page>
    <div class="mast mast-tool">
      <h1 class="plan-heading">Xotiralar</h1>
      <p class="mast-lead">Sayohatdagi qisqa eslatmalar va suratlarni shaxsiy albomda saqlang. Hamma narsa faqat shu brauzerda qoladi.</p>
      ${renderCompanionNav('memories')}
    </div>

    <div class="memories-layout">
      <section class="memory-sheet" aria-label="Yangi xotira qo‘shish">
        <h2 class="memory-sheet-heading">Yangi xotira yozish</h2>
        <form class="memory-form" data-memory-form novalidate>
          <div class="memory-field-row">
            <label class="memory-field">
              <span>Sarlavha</span>
              <input class="memory-input" type="text" name="title" maxlength="80" placeholder="Masalan: Lornwick’da tonggi choy" required data-memory-title>
            </label>
            <label class="memory-field">
              <span>Orol</span>
              <select class="memory-input memory-select" name="islandId" data-memory-island>
                <option value="general">Umumiy safar</option>
                ${islandOptions}
              </select>
            </label>
            <label class="memory-field memory-field-date">
              <span>Sana</span>
              <input class="memory-input" type="date" name="date" data-memory-date>
            </label>
          </div>

          <label class="memory-field">
            <span>Qisqa eslatma</span>
            <textarea class="memory-input memory-textarea" name="note" rows="4" maxlength="600" placeholder="O‘sha kungi ob-havo, odamlar yoki esda qolgan kichik lahza haqida yozing…" required data-memory-note></textarea>
          </label>

          <div class="memory-photo-picker">
            <div class="memory-upload-row">
              <label class="btn under memory-upload-label" for="memory-file">Qurilmadan rasm yuklash</label>
              <input class="memory-file-input" id="memory-file" type="file" accept="image/*" data-memory-file>
              <span class="fine">Yoki quyidagi orol suratlaridan birini tanlang</span>
            </div>

            <div class="memory-presets" role="group" aria-label="Orol suratlaridan tanlash">
              ${presetThumbs}
            </div>

            <div class="memory-preview" data-memory-preview hidden>
              <img class="memory-preview-img" src="" alt="Tanlangan surat ko‘rinishi" data-memory-preview-img>
              <div class="memory-preview-meta">
                <span class="fine" data-memory-preview-label></span>
                <button type="button" class="btn under" data-memory-clear-photo>Suratni olib tashlash</button>
              </div>
            </div>
          </div>

          <p class="airmail-error" data-memory-error role="alert" hidden></p>

          <div class="memory-form-actions">
            <button type="submit" class="btn btn-primary under">Xotirani saqlash</button>
            <p class="fine">Rasmlar brauzeringiz xotirasida siqilgan holda mahalliy saqlanadi; tashqi serverga yuborilmaydi.</p>
          </div>
        </form>
      </section>

      <section class="memory-album" aria-label="Saqlangan xotiralar albomi">
        <div class="memory-toolbar" data-memory-toolbar>
          <div class="memory-filters" role="group" aria-label="Orol bo‘yicha filtrlash" data-memory-filters></div>
          <button type="button" class="btn under" data-download-memories hidden>Albomni yuklab olish</button>
        </div>
        <div class="memory-grid" data-memory-grid></div>
      </section>
    </div>

    <div class="memory-lightbox" data-memory-lightbox role="dialog" aria-modal="true" aria-labelledby="lightbox-title" hidden>
      <div class="lightbox-backdrop" data-lightbox-close></div>
      <div class="lightbox-dialog">
        <button type="button" class="icon-btn lightbox-close" data-lightbox-close aria-label="Yopish">×</button>
        <div class="lightbox-media" data-lightbox-media>
          <img class="lightbox-img" src="" alt="" data-lightbox-img>
          <div class="lightbox-fallback" data-lightbox-fallback hidden>
            <span data-lightbox-fallback-text>Surat yuklanmadi</span>
          </div>
        </div>
        <div class="lightbox-body">
          <div class="lightbox-meta-line">
            <a class="lightbox-island-link" href="#" data-lightbox-island-link></a>
            <span aria-hidden="true">·</span>
            <span data-lightbox-date></span>
          </div>
          <h2 class="lightbox-title" id="lightbox-title" data-lightbox-title></h2>
          <p class="lightbox-note" data-lightbox-note></p>
          <div class="lightbox-actions">
            <div class="lightbox-nav">
              <button type="button" class="icon-btn" data-lightbox-prev aria-label="Oldingi xotira">←</button>
              <span class="lightbox-counter" data-lightbox-counter></span>
              <button type="button" class="icon-btn" data-lightbox-next aria-label="Keyingi xotira">→</button>
            </div>
            <button type="button" class="btn under memory-delete-btn" data-memory-delete>O‘chirish</button>
          </div>
        </div>
      </div>
    </div>
  </section>`;
}

export function renderQuizPage() {
  return renderIslandQuiz({ headingTag: 'h1', standalone: true });
}

export function renderPostcardPage() {
  return renderPostcardStudio({ headingTag: 'h1', standalone: true });
}


