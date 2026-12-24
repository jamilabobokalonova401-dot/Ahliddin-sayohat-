import { SITE } from '../data/theme.js';
import { renderShellInline } from '../data/artwork.js';

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeBaseUrl(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    return parsed.href.endsWith('/') ? parsed.href : `${parsed.href}/`;
  } catch {
    return '';
  }
}

function buildJsonLd(page, pageUrl, imageUrl) {
  if (page.private) return '';
  const fullTitle = `${page.title} — ${SITE.name}`;
  const data = {
    '@context': 'https://schema.org',
    '@type': page.type || 'WebPage',
    name: fullTitle,
    description: page.description,
    inLanguage: 'uz',
  };
  if (page.type === 'Article' || page.type === 'BlogPosting') {
    data.headline = page.title;
  }
  if (pageUrl) {
    data.url = pageUrl;
  }
  if (imageUrl) {
    data.image = imageUrl;
  }
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

export function renderDocument({ page, bodyHtml, baseUrl = '', isHome = false }) {
  const publishedBase = normalizeBaseUrl(baseUrl);
  const fullTitle = `${page.title} — ${SITE.name}`;
  const pageUrl = publishedBase ? (page.file === 'index.html' ? publishedBase : `${publishedBase}${page.file}`) : '';
  const imageUrl = publishedBase ? new URL(page.shareImage, publishedBase).toString() : page.shareImage;
  const robotsMeta = page.private
    ? '<meta name="robots" content="noindex,follow">'
    : '<meta name="robots" content="index,follow">';

  const canonicalTag = pageUrl ? `\n  <link rel="canonical" href="${escapeHtml(pageUrl)}">` : '';
  const ogUrlTag = pageUrl ? `\n  <meta property="og:url" content="${escapeHtml(pageUrl)}">` : '';
  const ogType = page.type === 'Article' || page.type === 'BlogPosting' ? 'article' : 'website';
  const jsonLd = buildJsonLd(page, pageUrl, publishedBase ? imageUrl : '');

  const navLinks = [
    { label: 'Xatlar', href: 'letter-from-lornwick.html', key: 'letters' },
    { label: 'Atlas', href: 'island-atlas.html', key: 'atlas' },
    { label: 'Maslahatlar', href: 'travel-tips.html', key: 'tips' },
  ];

  const footerLinks = [
    { label: 'Xatlar', href: 'letter-from-lornwick.html' },
    { label: 'Orollar atlasi', href: 'island-atlas.html' },
    { label: 'Orol testi', href: 'island-quiz.html' },
    { label: 'Otkritka', href: 'postcard.html' },
    { label: 'Mening yo‘nalishim', href: 'my-passage.html' },
    { label: 'Buyumlar ro‘yxati', href: 'packing-list.html' },
    { label: 'Safar xarajatlari', href: 'trip-costs.html' },
    { label: 'Safar maslahatlari', href: 'travel-tips.html' },
    { label: 'Xotiralar', href: 'memories.html' },
    { label: 'Yangiliklar', href: 'newsletter.html' },
  ];

  const loaderMarkup = isHome
    ? `<div class="cover-loader" data-cover-loader aria-hidden="true">
    <div class="loader-emblem">
      <span class="loader-ring loader-ring-outer"></span>
      <span class="loader-ring loader-ring-inner"></span>
      <img class="loader-shell" src="images/shell-vermilion.svg" alt="" width="110" height="95">
    </div>
  </div>`
    : '';

  const themeInlineBoot = `<script>(function(){try{var t=localStorage.getItem('ahliddin-theme-v1');if(t==='dawn'||t==='dusk'||t==='night'){document.documentElement.dataset.theme=t;}else{document.documentElement.dataset.theme='dawn';}}catch(e){document.documentElement.dataset.theme='dawn';}})();</script>`;

  const loaderInlineBoot = isHome
    ? `<script>(function(){try{if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;if(sessionStorage.getItem('nacre-loader-seen'))return;document.documentElement.classList.add('has-loader');}catch(e){}})();</script>`
    : '';

  return `<!DOCTYPE html>
<html lang="uz" data-theme="dawn"${publishedBase ? ` data-site-base="${escapeHtml(publishedBase)}"` : ''}>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(fullTitle)}</title>
  <meta name="description" content="${escapeHtml(page.description)}">
  ${robotsMeta}${canonicalTag}
  <meta property="og:site_name" content="${escapeHtml(SITE.name)}">
  <meta property="og:type" content="${ogType}">
  <meta property="og:title" content="${escapeHtml(fullTitle)}">
  <meta property="og:description" content="${escapeHtml(page.description)}">
  <meta property="og:image" content="${escapeHtml(imageUrl)}">${ogUrlTag}
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(fullTitle)}">
  <meta name="twitter:description" content="${escapeHtml(page.description)}">
  <meta name="twitter:image" content="${escapeHtml(imageUrl)}">
  <link rel="icon" type="image/svg+xml" href="images/shell.svg">
  <link rel="preload" href="fonts/libre-caslon-display-400-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="fonts/dm-sans-500-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="styles.css">
  ${jsonLd}
  ${themeInlineBoot}
  ${loaderInlineBoot}
</head>
<body data-page="${escapeHtml(page.file)}" data-nav="${escapeHtml(page.nav)}">
  <a class="skip-link" href="#main">Asosiy mazmunga o‘tish</a>
  <div class="scroll-progress" aria-hidden="true"><span class="scroll-progress-bar" data-scroll-progress></span></div>
  <div class="atmosphere" aria-hidden="true">
    <div class="mist-layer mist-layer-1"></div>
    <div class="mist-layer mist-layer-2"></div>
    <div class="mist-layer mist-layer-3"></div>
  </div>
  ${loaderMarkup}
  <header class="site-header" data-site-header>
    <a class="logo" href="index.html"${page.file === 'index.html' ? ' aria-current="page"' : ''}>
      ${renderShellInline('logo-shell', 32, 28)}
      <span class="logo-name">${escapeHtml(SITE.displayName)}</span>
    </a>
    <nav class="site-nav" aria-label="Asosiy menyu">
      ${navLinks
        .map(
          (item) =>
            `<a class="nav-link${page.nav === item.key ? ' is-current' : ''}" href="${item.href}"${
              page.nav === item.key ? ' aria-current="page"' : ''
            }>${escapeHtml(item.label)}</a>`
        )
        .join('\n      ')}
      <a class="nav-link nav-passage${page.nav === 'passage' ? ' is-current' : ''}" href="my-passage.html"${
    page.file === 'my-passage.html' ? ' aria-current="page"' : ''
  }><span>Mening yo‘nalishim</span><span class="passage-badge" data-passage-count>0</span></a>
    </nav>
  </header>
  <main id="main" class="page-main" tabindex="-1">
${bodyHtml}
  </main>
  <footer class="site-footer">
    <div class="footer-inner">
      <div class="footer-brand">
        <a class="footer-logo" href="index.html">${escapeHtml(SITE.displayName)}</a>
        <p class="footer-notice">${escapeHtml(SITE.noticeLine1)}<br>${escapeHtml(SITE.noticeLine2)}</p>
      </div>
      <nav class="footer-nav" aria-label="Quyi menyu">
        ${footerLinks
          .map((item) => `<a class="footer-link" href="${item.href}">${escapeHtml(item.label)}</a>`)
          .join('\n        ')}
      </nav>
    </div>
  </footer>
  <aside class="ambient-dock" aria-label="Atmosfera va tovush boshqaruvi" data-ambient-dock>
    <button type="button" class="dock-audio-btn" data-audio-toggle aria-pressed="false" aria-label="Dengiz tovushlarini yoqish yoki o‘chirish" title="Dengiz tovushlari">
      <svg class="dock-audio-icon" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M3 8h3.2L10 4.5v11L6.2 12H3z"/>
        <path class="dock-wave-on" d="M13 7.2a4 4 0 0 1 0 5.6M15.4 4.8a7.4 7.4 0 0 1 0 10.4"/>
        <path class="dock-wave-off" d="M13.2 7.5l4.2 5M17.4 7.5l-4.2 5"/>
      </svg>
      <span class="dock-audio-label" data-audio-label>Tovush</span>
    </button>
    <span class="dock-sep" aria-hidden="true"></span>
    <div class="dock-theme-group" role="group" aria-label="Yorug‘lik rejimi">
      <button type="button" class="dock-theme-btn is-active" data-theme-btn="dawn" aria-pressed="true" title="Tong rejimi">Tong</button>
      <button type="button" class="dock-theme-btn" data-theme-btn="dusk" aria-pressed="false" title="Oqshom rejimi">Oqshom</button>
      <button type="button" class="dock-theme-btn" data-theme-btn="night" aria-pressed="false" title="Tun rejimi">Tun</button>
    </div>
  </aside>
  <div class="live-region" role="status" aria-live="polite" aria-atomic="true" data-live-region></div>
  <script type="module" src="app.js"></script>
</body>
</html>
`;
}
