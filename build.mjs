// Renders data/*.json into index.html (between <!-- NAME:START/END --> markers)
// and generates one subpage per area (strony.html, landing-page.html, ...).
// Usage: node build.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const read = (f, d) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : d);
const { groups } = read('data/projects.json', { groups: [] });
const { areas } = read('data/areas.json', { areas: [] });
const contact = read('data/contact.json', {});
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const arrow = '<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M6 14L14 6M7.5 6H14v6.5"/></svg>';
const arrowR = '<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 10h13M11 4.5l5.5 5.5-5.5 5.5"/></svg>';
const host = (u) => u.replace(/^https?:\/\//, '').replace(/\/$/, '');
const img = (src, w, h, alt = '') => {
  // long full-page capture, swapped in by JS when the card is near the viewport (scroll-on-hover)
  const full = src.replace(/.jpg$/, '-full.jpg');
  const data = existsSync(full) ? ` data-full="${full}"` : '';
  return `<img src="${src}"${data} alt="${esc(alt)}" width="${w}" height="${h}" loading="lazy" decoding="async">`;
};
const pl = (n, one, few, many) => (n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);
const groupById = Object.fromEntries(groups.map((g) => [g.id, g]));
const areaProjects = (a) => a.groups.flatMap((id) => groupById[id]?.projects || []);
const emTitle = (a) => esc(a.title).replace(esc(a.em), `<em>${esc(a.em)}</em>`);

// ---- portrait
const photo = existsSync('assets/portret.jpg')
  ? `<img src="assets/portret-640.jpg" srcset="assets/portret-640.jpg 640w, assets/portret-912.jpg 912w" sizes="(max-width: 900px) 420px, 520px" alt="Przemysław Borkowski" width="912" height="1172" loading="lazy" decoding="async">`
  : `<div class="portrait__ph">PB</div>`;

// ---- project cards (used on subpages)
const isGame = (p) => groupById.gry?.projects.includes(p);
const card = (p, layout) => `
          <a class="card card--${layout}" href="${p.url}" target="_blank" rel="noopener">
            <span class="card__media${p.phones ? ' card__media--app' : ''}">
              ${p.phones ? p.phones.map((s) => `<span class="phone">${img(`shots/${s}.jpg`, 390, 844, `${p.title}, ekran aplikacji`)}</span>`).join('') : ''}${p.phones ? '' : `<span class="browser"><span class="browser__bar" aria-hidden="true"><i></i><i></i><i></i><b>${esc(host(p.url))}</b></span>${img(`shots/${p.shot}.jpg`, 1440, 900, `${p.title}, widok na komputerze`)}</span>`}
              ${!p.phones && existsSync(`shots/${p.shot}-m.jpg`) ? `<span class="phone phone--sm">${img(`shots/${p.shot}-m.jpg`, 390, 844, `${p.title}, widok na telefonie`)}</span>` : ''}
            </span>
            <span class="card__body">
              <span class="card__title">${esc(p.title)}</span>
              <span class="card__kind${p.kind === 'Realizacja dla klienta' ? ' card__kind--client' : ''}">${esc(p.kind || '')}</span>
              <span class="card__cat">${esc(p.category)}</span>
              <span class="card__desc">${esc(p.desc)}</span>
              <span class="tags">${p.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</span>
              <span class="card__go">${p.phones ? (isGame(p) ? 'Zagraj' : 'Otwórz aplikację') : 'Zobacz stronę na żywo'} ${arrow}</span>
            </span>
          </a>`;
const nb = (s) => esc(s).replace(/(?<=^|[\s(])([aiouwz]) (?=\S)/gi, '$1&nbsp;');
// single showcase project: big screen, copy and a gallery of close-ups
const feature = (p) => `
      <article class="feat">
        <a class="feat__stage" href="${p.url}" target="_blank" rel="noopener" aria-label="${esc(p.title)}, otwórz projekt">
          <span class="browser"><span class="browser__bar" aria-hidden="true"><i></i><i></i><i></i></span><img src="shots/${p.shot}.jpg" alt="${esc(p.title)}, widok na komputerze" width="1440" height="900" fetchpriority="high" decoding="async"></span>
          <span class="phone feat__phone"><img src="shots/${p.shot}-m.jpg" alt="${esc(p.title)}, widok na telefonie" width="390" height="844" decoding="async"></span>
        </a>
        <div class="feat__body">
          <div><h2>${esc(p.title)}</h2><p class="feat__cat">${esc(p.category)} · ${esc(p.kind.toLowerCase())}</p></div>
          <div><p class="feat__desc">${nb(p.desc)}</p><a class="btn btn--wine" href="${p.url}" target="_blank" rel="noopener">${esc(p.go)} ${arrow}</a></div>
        </div>
        <ul class="feat__grid">${p.gallery.map(([s, t, d]) => `
          <li>${img(`shots/${p.shot}-${s}.jpg`, 1000, 667, `${p.title}: ${t.toLowerCase()}`)}<h3>${esc(t)}</h3><p>${nb(d)}</p></li>`).join('')}
        </ul>
      </article>`;
const groupHtml = (g, showHead) => g.projects.length === 1 && g.projects[0].gallery ? feature(g.projects[0]) : `
      <div class="group" id="${g.id}">${showHead ? `
        <div class="group__head">
          <h2>${esc(g.title)}</h2>
          <p>${esc(g.lead)}</p>
        </div>` : ''}
        <div class="grid">${g.projects.map((p, i) => card(p, i === 0 && g.projects.length % 2 ? 'wide' : 'half')).join('')}
        </div>
      </div>`;

// ---- home: showroom of the four areas
const stage = (a) => {
  const s = a.stage;
  if (s.phones) return `<div class="stage stage--phones">${s.phones.map((x) => `<span class="phone">${img(`shots/${x}.jpg`, 390, 844, '')}</span>`).join('')}</div>`;
  return `<div class="stage"><span class="browser"><span class="browser__bar" aria-hidden="true"><i></i><i></i><i></i><b>${esc(s.label)}</b></span>${img(`shots/${s.browser}.jpg`, 1440, 900, '')}</span><span class="phone stage__phone">${img(`shots/${s.phone}.jpg`, 390, 844, '')}</span></div>`;
};
const showroom = `
      <div class="show">
        <div class="show__tabs" role="tablist" aria-label="Obszary">${areas.map((a, i) => {
          const n = areaProjects(a).length;
          return `
          <button class="show__tab" type="button" role="tab" id="tab-${a.id}" aria-controls="area-${a.id}" aria-selected="${i === 0}">
            <span class="show__num">0${i + 1}</span>
            <span class="show__name">${esc(a.tab)}</span>
            <span class="show__count">${n} ${pl(n, 'realizacja', 'realizacje', 'realizacji')}</span>
          </button>`;
        }).join('')}
        </div>
        <div class="show__panels">${areas.map((a, i) => {
          const ps = areaProjects(a);
          const n = ps.length;
          return `
          <article class="show__panel" id="area-${a.id}" role="tabpanel" aria-labelledby="tab-${a.id}">
            <a class="show__stage" href="${a.page}" tabindex="-1" aria-hidden="true">${stage(a)}</a>
            <div class="show__text">
              <div>
                <h3>${esc(a.title)}</h3>
                <p>${esc(a.lead)}</p>
              </div>
              <ul class="show__list">${a.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>
              <p class="show__ex">Np. ${ps.slice(0, 3).map((p) => esc(p.title)).join(', ')}${n > 3 ? ` i ${n - 3} ${pl(n - 3, 'inny', 'inne', 'innych')}` : ''}.</p>
              <a class="btn btn--sand show__cta" href="${a.page}">Zobacz ${n} ${pl(n, 'realizację', 'realizacje', 'realizacji')} ${arrowR}</a>
            </div>
          </article>`;
        }).join('')}
        </div>
      </div>
      `;

// ---- contact pieces
const ic = {
  mail: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5L12 13l8.5-6.5"/></svg>',
  tel: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z"/></svg>',
  in: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7"/></svg>',
  pin: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>',
};
const rows = [];
if (contact.email) rows.push(['E-mail', ic.mail, `<a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a>`]);
if (contact.phone) rows.push(['Telefon', ic.tel, `<a href="tel:${esc(contact.phone.replace(/\s/g, ''))}">${esc(contact.phone)}</a>`]);
if (contact.linkedin) rows.push(['LinkedIn', ic.in, `<a href="${esc(contact.linkedin)}" target="_blank" rel="noopener">${esc(host(contact.linkedin))}</a>`]);
if (contact.city) rows.push(['Lokalizacja', ic.pin, esc(contact.city)]);
const contactHtml = rows.length
  ? rows.map(([k, i, v]) => `\n          <div><dt>${i}${k}</dt><dd>${v}</dd></div>`).join('') + '\n          '
  : `\n          <div class="contact__soon"><dt>${ic.mail}Dane kontaktowe</dt><dd>E-mail i telefon pojawią się tutaj wkrótce.</dd></div>\n          `;
const footHtml = rows.length ? rows.filter(([k]) => k !== 'Lokalizacja').map(([, , v]) => `<p>${v}</p>`).join('') : '<p>Przemysław Borkowski</p>';
const dialogHtml = [
  contact.email && `
      <div class="opt">
        <span class="opt__ic">${ic.mail}</span>
        <span class="opt__label">E-mail</span>
        <strong class="opt__value">${esc(contact.email)}</strong>
        <span class="opt__act">
          <a class="btn btn--wine btn--sm" href="mailto:${esc(contact.email)}">Napisz wiadomość</a>
          <button class="btn btn--line-ink btn--sm" type="button" data-copy="${esc(contact.email)}" data-copied="Skopiowano adres e-mail">Kopiuj adres</button>
        </span>
      </div>`,
  contact.phone && `
      <div class="opt">
        <span class="opt__ic">${ic.tel}</span>
        <span class="opt__label">Telefon</span>
        <strong class="opt__value">${esc(contact.phone)}</strong>
        <span class="opt__act">
          <a class="btn btn--wine btn--sm opt__call" href="tel:${esc(contact.phone.replace(/\s/g, ''))}">Zadzwoń</a>
          <button class="btn btn--line-ink btn--sm" type="button" data-copy="${esc(contact.phone)}" data-copied="Skopiowano numer telefonu">Kopiuj numer</button>
        </span>
      </div>`,
].filter(Boolean).join('') + '\n      ';

// ---- premium home (2026-11-05): hero devices, bento, reel
const allProjects = groups.flatMap((g) => g.projects);
const byShot = Object.fromEntries(allProjects.map((p) => [p.shot, p]));
const areaById = Object.fromEntries(areas.map((a) => [a.id, a]));
const count = (id) => areaProjects(areaById[id]).length;
const realiz = (n) => `${n} ${pl(n, 'realizacja', 'realizacje', 'realizacji')}`;
const pic = (src, w, h, alt = '', eager = false) => `<img src="${src}" alt="${esc(alt)}" width="${w}" height="${h}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;

// hero: laptop + phone cycling through real projects
const cycle = ['AMBRA-RESTAURACJA', 'HORYZONT-NIERUCHOMOSCI', 'TRZASK-PALARNIA', 'PORCELANA-KLINIKA', 'az-250-lat-usa', 'NURT-CRM', 'miastometr'].filter((s) => byShot[s]);
const devicesHtml = `
        <div class="devices" data-cycle>
          <div class="mac">
            <div class="mac__lid"><div class="mac__screen">${cycle.map((s, i) => `<span class="scr${i === 0 ? ' is-on' : ''}" data-title="${esc(byShot[s].title)}" data-url="${byShot[s].url}">${pic(`shots/${s}.jpg`, 1440, 900, i === 0 ? `${byShot[s].title}, strona na komputerze` : '', i === 0)}</span>`).join('')}</div></div>
            <div class="mac__base"><i></i></div>
          </div>
          <div class="iphone"><div class="iphone__screen">${cycle.map((s, i) => `<span class="scr${i === 0 ? ' is-on' : ''}">${pic(`shots/${s}-m.jpg`, 390, 844, '', i === 0)}</span>`).join('')}<i class="iphone__island"></i></div></div>
        </div>
        <p class="devices__cap">Na ekranie: <a data-cap href="${byShot[cycle[0]].url}" target="_blank" rel="noopener">${esc(byShot[cycle[0]].title)}</a></p>
        `;

// bento: what I build (each area tile links to its subpage)
const phones = (list, cls = '') => `<span class="bphones ${cls}">${list.map((s) => `<span class="phone">${pic(`shots/${s}.jpg`, 390, 844)}</span>`).join('')}</span>`;
const go = (a) => `<span class="tile__go">Zobacz ${realiz(count(a))}<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 4.5L13 10l-5.5 5.5"/></svg></span>`;
const nAll = allProjects.length;
const bentoHtml = `
      <div class="bento">
        <a class="tile tile--sites" href="${areaById.strony.page}">
          <span class="tile__txt"><span class="tile__k">Strony i sklepy</span><strong>Strona, która sprzedaje, zanim zadzwonisz.</strong>${go('strony')}</span>
          <span class="tile__shot"><span class="browser"><span class="browser__bar" aria-hidden="true"><i></i><i></i><i></i></span>${pic('shots/AMBRA-RESTAURACJA.jpg', 1440, 900)}</span><span class="phone tile__phone">${pic('shots/salonpieknoscinikola-m.jpg', 390, 844)}</span></span>
        </a>
        <div class="tile tile--num tile--dark"><b data-count>${nAll}</b><span>${pl(nAll, 'projekt działa', 'projekty działają', 'projektów działa')} online. Każdy możesz otworzyć i sprawdzić.</span></div>
        <a class="tile tile--landing" href="${areaById.landing.page}">
          <span class="tile__txt"><span class="tile__k">Landing page</span><strong>Jedna oferta. Jedna droga do zamówienia.</strong>${go('landing')}</span>
          ${phones(['az-250-lat-usa-m'], 'bphones--one')}
        </a>
        <a class="tile tile--apps tile--dark" href="${areaById.aplikacje.page}">
          <span class="tile__txt"><span class="tile__k">Aplikacje</span><strong>Aplikacje, które działają nawet offline.</strong>${go('aplikacje')}</span>
          ${phones(['LEAPY-m2', 'LEAPY-m3', 'SILECZKOMAT-m2'])}
        </a>
        <a class="tile tile--games" href="${areaById.gry.page}">
          <span class="tile__txt"><span class="tile__k">Gry mobilne</span><strong>Od łamigłówek po strategię&nbsp;3D.</strong>${go('gry')}</span>
          ${phones(['MERGE-KINGDOM-m1', 'WATERLIGHT-m2', 'SHADOW-SWITCH-m3'])}
        </a>
        <a class="tile tile--3d" href="${areaById['3d'].page}">
          <span class="tile__txt"><span class="tile__k">Konfigurator 3D</span><strong>Dom, który klient składa sam.</strong><span class="tile__d">Dodaje pokoje, zmienia elewację i&nbsp;od razu widzi cenę.</span><span class="tile__go">Zobacz projekt<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 4.5L13 10l-5.5 5.5"/></svg></span></span>
          <span class="tile__house">${pic('shots/BRZEG-3D-kafel.jpg', 860, 560)}</span>
        </a>
        <div class="tile tile--mini"><svg class="tile__ic" viewBox="0 0 32 32" aria-hidden="true"><rect x="9" y="3" width="14" height="26" rx="3"/><path d="M14 7h4M14 25h4"/></svg><strong>Najpierw telefon.</strong><span>Każdy projekt zaczynam od ekranu, który masz w kieszeni.</span></div>
        <div class="tile tile--mini"><svg class="tile__ic" viewBox="0 0 32 32" aria-hidden="true"><path d="M18 3L6 18h9l-1 11 12-15h-9z"/></svg><strong>Szybkie ładowanie.</strong><span>Lekkie strony, które otwierają się od razu, także w telefonie.</span></div>
        <div class="tile tile--mini tile--me">${pic('assets/portret-avatar.jpg', 160, 160)}<strong>Jedna osoba od A do Z.</strong><span>Projekt, wykonanie i publikacja bez pośredników.</span></div>
      </div>
      `;

const nProjAll = allProjects.length;
// reel: horizontal gallery of live work
const featured = ['AMBRA-RESTAURACJA', 'TRZCINY', 'BALTYK', 'BRZEG-3D', 'NASZE-MIEJSCE', 'salonpieknoscinikola', 'HORYZONT-NIERUCHOMOSCI', 'az-classic-auto', 'az-swiat-kolekcji', 'az-250-lat-usa', 'LEAPY', 'TRZASK-PALARNIA', 'ABYSS', 'NURT-CRM', 'PORCELANA-KLINIKA'].filter((s) => byShot[s]);
const reelHtml = `
      <div class="reel__track">${featured.map((s) => {
        const p = byShot[s];
        const media = p.phones
          ? `<span class="rcard__media rcard__media--app">${p.phones.map((x) => `<span class="phone">${pic(`shots/${x}.jpg`, 390, 844)}</span>`).join('')}</span>`
          : `<span class="rcard__media">${pic(`shots/${s}.jpg`, 1440, 900, `${p.title}, widok strony`)}</span>`;
        return `
        <a class="rcard" href="${p.url}" target="_blank" rel="noopener">
          ${media}
          <span class="rcard__body"><span class="rcard__cat">${esc(p.category)}</span><span class="rcard__title">${esc(p.title)}</span><span class="rcard__go">${p.phones ? (isGame(p) ? 'Zagraj' : 'Otwórz') : 'Otwórz stronę'}<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M6 14L14 6M7.5 6H14v6.5"/></svg></span></span>
        </a>`;
      }).join('')}
        <div class="rcard rcard--all">
          <strong><a href="realizacje.html">Wszystkie realizacje<span>${nProjAll}</span></a></strong>
          <ul>${areas.map((a) => `<li><a href="${a.page}">${esc(a.tab)}<span>${count(a.id)}</span></a></li>`).join('')}</ul>
        </div>
      </div>
      `;


// hero collage: real projects layered at different depths (CSS places .c1..c7)
const collageItems = [
  ['c1', 'browser', 'az-classic-auto', 0.5],
  ['c2', 'browser', 'salonpieknoscinikola', 0.5],
  ['c3', 'browser', 'AMBRA-RESTAURACJA', 0.9],
  ['c4', 'phone', 'LEAPY-m2', 1.4],
  ['c5', 'phone', 'BARBERSHOP-hero-m', 1.3],
  ['c6', 'phone', 'TRZASK-PALARNIA-m', 1.1],
  ['c7', 'browser', 'TRZCINY', 0.7],
];
const collageHtml = '\n' + collageItems.map(([c, kind, s, d], i) => kind === 'browser'
  ? `      <span class="ci ${c}" data-depth="${d}"><span class="browser"><span class="browser__bar" aria-hidden="true"><i></i><i></i><i></i></span>${pic(`shots/small/${s}.jpg`, 1440, 900, byShot[s] ? byShot[s].title : '', c === 'c3')}</span></span>`
  : `      <span class="ci ${c}" data-depth="${d}"><span class="phone">${pic(`shots/small/${s}.jpg`, 390, 844, '')}</span></span>`).join('\n') + '\n      ';

// ---- render index.html
let html = readFileSync('index.html', 'utf8');
const putIn = (src, name, body) => src.replace(new RegExp(`(<!-- ${name}:START -->)[\\s\\S]*?(<!-- ${name}:END -->)`), `$1${body}$2`);
const put = (name, body) => { html = putIn(html, name, body); };
put('PHOTO', `\n          ${photo}\n          `);
put('COLLAGE', collageHtml);
put('BENTO', bentoHtml);
put('REEL', reelHtml);
const nProj = groups.reduce((n, g) => n + g.projects.length, 0);
put('FACTS', `
          <li><b>${nProj}</b><span>${pl(nProj, 'projekt online', 'projekty online', 'projektów online')}</span></li>
          <li><b>${areas.length}</b><span>${pl(areas.length, 'obszar', 'obszary', 'obszarów')}: strony, landing page, aplikacje, gry i 3D</span></li>
          `);
put('CONTACT', contactHtml);
put('DIALOG', dialogHtml);
put('FOOTCONTACT', `\n      ${footHtml}\n      `);
writeFileSync('index.html', html);

// ---- subpages: reuse the home page's head, header, contact, footer and dialog
const cut = (from, to) => html.slice(html.indexOf(from), to ? html.indexOf(to) : undefined);
const head = html.slice(0, html.indexOf('<body>') + '<body>'.length);
const header = cut('<header class="nav"', '<main');
const contactSec = cut('  <section class="contact', '</main>');
const tail = cut('<footer class="foot">');
const toHome = (s) => s.replace(/href="#(?!kontakt")([\w-]+)"/g, 'href="index.html#$1"').replace(/href="#top"/g, 'href="index.html"');
const allChip = (on) => on
  ? `<span class="subnav__item is-on" aria-current="page">Wszystkie <b>${nProj}</b></span>`
  : `<a class="subnav__item" href="realizacje.html">Wszystkie <b>${nProj}</b></a>`;
for (const [i, a] of areas.entries()) {
  const ps = areaProjects(a);
  const gs = a.groups.map((id) => groupById[id]).filter(Boolean);
  const title = `${a.title} — realizacje · PBDesign`;
  const desc = `${a.title}: ${ps.length} ${pl(ps.length, 'realizacja', 'realizacje', 'realizacji')} Przemysława Borkowskiego (PBDesign). ${a.lead}`;
  const pageHead = head
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(desc)}">`)
    .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(a.title)} · PBDesign">`)
    .replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="https://pbdesign.com.pl/${a.page}">`);
  const switcher = allChip(false) + areas.map((b) => b.id === a.id
    ? `<span class="subnav__item is-on" aria-current="page">${esc(b.tab)} <b>${areaProjects(b).length}</b></span>`
    : `<a class="subnav__item" href="${b.page}">${esc(b.tab)} <b>${areaProjects(b).length}</b></a>`).join('');
  const next = areas[(i + 1) % areas.length];
  const page = `${pageHead}
<a class="skip" href="#realizacje">Przejdź do realizacji</a>

${toHome(header)}<main id="top" class="subpage">
  <section class="subhero cases" aria-labelledby="sub-title">
    <div class="wrap">
      <a class="back" href="index.html#co-buduje"><svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M16.5 10h-13M9 4.5L3.5 10 9 15.5"/></svg>Strona główna</a>
      <h1 id="sub-title">${emTitle(a)}</h1>
      <p class="subhero__lead">${nb(a.lead)}</p>
      <nav class="subnav" aria-label="Obszary realizacji">${switcher}</nav>
    </div>
  </section>

  <section class="cases subwork" id="realizacje" aria-label="Realizacje">
    <div class="wrap">${gs.map((g) => groupHtml(g, gs.length > 1)).join('')}
      <a class="next" href="${next.page}"><span>Następny obszar</span><strong>${nb(next.title)}</strong>${arrowR}</a>
    </div>
  </section>

${contactSec}</main>

${toHome(tail)}`;
  writeFileSync(a.page, page);
}

// ---- all projects on one page, grouped by area. Rows are filled exactly (3 per row, 2 when a remainder would leave a hole)
const rowSizes = (n) => { const out = []; while (n > 4) { out.push(3); n -= 3; } if (n === 4) out.push(2, 2); else if (n) out.push(n); return out; };
const mini = (p, cols) => {
  const media = p.phones
    ? `<span class="mini__media mini__media--app">${p.phones.map((s) => `<span class="phone">${pic(`shots/${s}.jpg`, 390, 844)}</span>`).join('')}</span>`
    : `<span class="mini__media">${pic(`shots/${p.shot}.jpg`, 1440, 900, `${p.title}, widok strony`)}</span>`;
  const own = p.gallery ? 'konfigurator-3d.html' : null;
  return `
          <a class="mini mini--${cols}" href="${own || p.url}"${own ? '' : ' target="_blank" rel="noopener"'}>
            ${media}
            <span class="mini__body"><span class="mini__title">${esc(p.title)}</span><span class="mini__cat">${esc(p.category)}</span>${p.kind === 'Realizacja dla klienta' ? '<span class="card__kind card__kind--client">Realizacja dla klienta</span>' : ''}</span>
          </a>`;
};
const allSections = areas.map((a) => {
  const ps = areaProjects(a);
  const cols = rowSizes(ps.length).flatMap((c) => Array(c).fill(c));
  return `
      <section class="all__group" id="${a.id}" aria-labelledby="all-${a.id}">
        <div class="all__head"><h2 id="all-${a.id}">${esc(a.title)}</h2><a class="link-more" href="${a.page}">${ps.length > 1 ? 'Zobacz opisy' : 'Zobacz szczegóły'}<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 4.5L13 10l-5.5 5.5"/></svg></a></div>
        <div class="all__grid">${ps.map((p, i) => mini(p, cols[i])).join('')}
        </div>
      </section>`;
}).join('');
const allDesc = `Wszystkie realizacje Przemysława Borkowskiego (PBDesign): ${nProj} ${pl(nProj, 'projekt', 'projekty', 'projektów')} w ${areas.length} kategoriach. Strony, landing page, aplikacje, gry i konfigurator 3D.`;
const allHead = head
  .replace(/<title>[^<]*<\/title>/, '<title>Wszystkie realizacje · PBDesign</title>')
  .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(allDesc)}">`)
  .replace(/<meta property="og:title" content="[^"]*">/, '<meta property="og:title" content="Wszystkie realizacje · PBDesign">')
  .replace(/<meta property="og:url" content="[^"]*">/, '<meta property="og:url" content="https://pbdesign.com.pl/realizacje.html">');
writeFileSync('realizacje.html', `${allHead}
<a class="skip" href="#realizacje">Przejdź do realizacji</a>

${toHome(header)}<main id="top" class="subpage">
  <section class="subhero cases" aria-labelledby="sub-title">
    <div class="wrap">
      <a class="back" href="index.html"><svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M16.5 10h-13M9 4.5L3.5 10 9 15.5"/></svg>Strona główna</a>
      <h1 id="sub-title">Wszystkie <em>realizacje</em></h1>
      <p class="subhero__lead">${nProj} ${pl(nProj, 'projekt', 'projekty', 'projektów')} w&nbsp;${areas.length} kategoriach. Każdy działa online, więc możesz go otworzyć i&nbsp;sprawdzić.</p>
      <nav class="subnav" aria-label="Kategorie realizacji">${allChip(true)}${areas.map((a) => `<a class="subnav__item" href="#${a.id}">${esc(a.tab)} <b>${areaProjects(a).length}</b></a>`).join('')}</nav>
    </div>
  </section>

  <div class="subwork all" id="realizacje">
    <div class="wrap">${allSections}
    </div>
  </div>

${contactSec}</main>

${toHome(tail)}`);
console.log(`built: index + ${areas.length + 1} subpages, ${nProj} projects, contact rows: ${rows.length}`);
