import { SITE } from './config.mjs';
import { photoForGuide } from './photo-guides.mjs';

export const money = (n) =>
  new Intl.NumberFormat('pl-PL', { maximumFractionDigits: n < 100 ? 2 : 0 }).format(n);

// Tytul dluzszy niz mniej wiecej 62 znaki wyszukiwarka i tak utnie w polowie zdania.
// Doklejamy wiec ogon tylko wtedy, gdy sie miesci, a jesli nie, zostaje sam rdzen.
export const tytul = (rdzen, ...ogony) => {
  let out = rdzen;
  for (const o of ogony) {
    if ((out + o).length <= 62) out += o;
  }
  return out;
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* ---------- szkielet strony ---------- */

export const ZNAK = (rozmiar = 30) => `<svg class="znak" width="${rozmiar}" height="${rozmiar}" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
<rect width="48" height="48" rx="9" fill="currentColor"/>
<rect class="s-tlo" x="11" y="27" width="7" height="11" rx="2"/>
<rect class="s-akcent" x="20.5" y="20" width="7" height="18" rx="2"/>
<rect class="s-tlo" x="30" y="13" width="7" height="25" rx="2"/>
</svg>`;

// Polska liczba mnoga: 1 pozycja, 2-4 pozycje, 5+ pozycji, ale 12-14 pozycji.
// Bez tego karty z licznikami pisza "34 pozycji" zamiast "34 pozycje".
export const odmien = (n, jedna, dwie, piec) => {
  if (n === 1) return jedna;
  const ost = n % 10;
  const setki = n % 100;
  return ost >= 2 && ost <= 4 && !(setki >= 12 && setki <= 14) ? dwie : piec;
};

export let CSS_V = '';
export const ustawWersjeStylow = (v) => { CSS_V = v; };
export let JS_V = '';
export const ustawWersjeSkryptu = (v) => { JS_V = v; };

// Obraz udostepnien dobierany do dzialu: bez tego kalkulator lazienki
// udostepnia sie z haslem o cenach w dziesieciu miastach.
const obrazDlaSciezki = (path) => {
  // Dostępne zdjęcie WebP ma pierwszeństwo w udostępnianiu konkretnego
  // poradnika. Bez pliku używamy sprawdzonego obrazu PNG, nie SVG.
  const match = path.match(/^\/poradnik\/([a-z0-9-]+)\/$/);
  if (match) {
    const photo = photoForGuide(match[1]);
    if (photo) return { path: '/' + photo, width: 1600, height: 900, type: 'image/webp' };
  }
  let fallback = 'og-image.png';
  if (path.startsWith('/kalkulator')) fallback = 'og-kalkulatory.png';
  else if (path.startsWith('/poradnik') || path.startsWith('/porownanie')) fallback = 'og-poradniki.png';
  else if (path.startsWith('/ceny/')) fallback = 'og-miasta.png';
  return { path: '/' + fallback, width: 1200, height: 630, type: 'image/png' };
};

export function layout({ title, description, path, body, jsonLd = null, script = '', breadcrumb = null }) {
  const url = SITE.url(path);
  const R = SITE.root;
  const social = obrazDlaSciezki(path);
  // Wersja testowa w Hostinger: zadna strona nie moze trafic do indeksu.
  const indexable = process.env.SITE_PREVIEW !== '1' && path !== '/404.html' && path !== '/szukaj/' && path !== '/moje-kosztorysy/';
  const crumbs = breadcrumb?.map((item) => ({ ...item, path: item.path || path }));
  const inServices = path.startsWith('/uslugi/') || crumbs?.some((item) => item.path.startsWith('/uslugi/'));
  const pageClass = path === '/' ? 'home' : path.startsWith('/kalkulator/') ? 'page-inner page-calculator' : 'page-inner';
  const printClass = path === '/cennik/' ? ' print-pricelist'
    : path.startsWith('/kalkulator/') || path.startsWith('/koszt-remontu/') ? ' print-estimate' : '';
  const navState = (target, active = target !== '/' && path.startsWith(target)) =>
    path === target ? ' aria-current="page"' : active ? ' class="is-active"' : '';
  const schemas = jsonLd ? (Array.isArray(jsonLd) ? [...jsonLd] : [jsonLd]) : [];
  if (path !== '/404.html') schemas.push({
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name: title,
    description,
    inLanguage: 'pl-PL',
    isPartOf: { '@id': `${SITE.url('/')}#website` },
    ...(crumbs?.length ? { breadcrumb: { '@id': `${url}#breadcrumb` } } : {}),
  });
  if (crumbs?.length) schemas.push({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    '@id': `${url}#breadcrumb`,
    itemListElement: crumbs.map((item, i) => ({
      '@type': 'ListItem', position: i + 1, name: item.name, item: SITE.url(item.path),
    })),
  });
  return `<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="${indexable ? 'index, follow, max-image-preview:large' : 'noindex, follow'}">
<meta name="theme-color" content="#17242B">
${path === '/404.html' ? '' : `<link rel="canonical" href="${esc(url)}">`}
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="pl_PL">
<meta property="og:site_name" content="uslugiceny.pl">
<meta property="og:image" content="${esc(SITE.url(social.path))}">
<meta property="og:image:type" content="${social.type}">
<meta property="og:image:width" content="${social.width}">
<meta property="og:image:height" content="${social.height}">
<meta property="og:image:alt" content="${esc(social.type === 'image/webp' ? title + ' — ilustracja redakcyjna' : 'uslugiceny.pl — ceny robót remontowych w Polsce')}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://www.googletagmanager.com">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@700&family=Inter:wght@400;600&family=JetBrains+Mono:wght@400&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
<noscript><link href="https://fonts.googleapis.com/css2?family=Archivo:wght@700&family=Inter:wght@400;600&family=JetBrains+Mono:wght@400&display=swap" rel="stylesheet"></noscript>
<link rel="icon" href="${R}favicon.ico" sizes="32x32">
<link rel="icon" href="${R}favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${R}apple-touch-icon.png">
<link rel="manifest" href="${R}site.webmanifest">
<link rel="stylesheet" href="${R}assets/style.css?v=${CSS_V}">
${schemas.map((s) => `<script type="application/ld+json">${JSON.stringify(s).replace(/</g, '\\u003c')}</script>`).join('\n')}
<!-- Zgoda: stan domyslny musi byc ustawiony przed kontenerem GTM -->
<script>
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
(function(){
  var zapisana = null;
  try { zapisana = JSON.parse(localStorage.getItem('zgoda-cookies') || 'null'); } catch (e) {}
  var stan = {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied',
    functionality_storage: 'granted',
    security_storage: 'granted',
    wait_for_update: 500
  };
  if (zapisana && zapisana.analytics === true) {
    stan.analytics_storage = 'granted';
    stan.ad_storage = zapisana.reklama ? 'granted' : 'denied';
    stan.ad_user_data = zapisana.reklama ? 'granted' : 'denied';
    stan.ad_personalization = zapisana.reklama ? 'granted' : 'denied';
  }
  gtag('consent', 'default', stan);
})();
</script>
<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-K6J2NCM9');</script>
<!-- End Google Tag Manager -->
</head>
<body class="${pageClass}${printClass}">
<a class="skip-link" href="#main">Przejdź do treści</a>
<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-K6J2NCM9"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->
<header class="site-head">
  <div class="wrap">
    <a class="brand" href="${R}">${ZNAK(30)}<span class="brand-tekst">uslugiceny<span>.pl</span></span></a>
    <details class="menu">
      <summary aria-label="Menu"><span class="menu-kreski"></span><span class="menu-napis">Menu</span></summary>
      <nav class="nav" aria-label="Nawigacja główna">
        <a href="${R}"${navState('/')}>Cennik</a>
        <a href="${R}uslugi/"${navState('/uslugi/', inServices)}>Usługi</a>
        <a href="${R}kalkulatory/"${navState('/kalkulatory/', path.startsWith('/kalkulator/'))}>Kalkulatory</a>
        <a href="${R}poradnik/"${navState('/poradnik/')}>Poradniki</a>
        <a href="${R}sprawdz-oferte/"${navState('/sprawdz-oferte/')}>Sprawdź ofertę</a>
        <a href="${R}szukaj/"${navState('/szukaj/')}>Szukaj</a>
      </nav>
    </details>
  </div>
</header>
${crumbs?.length ? `<div class="wrap"><nav class="crumbs" aria-label="Ścieżka nawigacji"><ol>${crumbs.map((item, i) => `<li>${i === crumbs.length - 1 ? `<span aria-current="page">${esc(item.name)}</span>` : `<a href="${esc(new URL(SITE.url(item.path)).pathname)}">${esc(item.name)}</a>`}</li>`).join('')}</ol></nav></div>` : ''}
<main id="main" tabindex="-1">
${body}
</main>
<footer class="site-foot">
  <div class="wrap">
    <div class="foot-siatka">
      <div class="foot-marka">
        <a class="brand" href="${R}">${ZNAK(30)}<span class="brand-tekst">uslugiceny<span>.pl</span></span></a>
        <p>Stawki robót remontowych i budowlanych z podziałem na robociznę i materiał. Bez pośrednictwa w zleceniach i bez płatnych miejsc w rankingach.</p>
      </div>
      <div>
        <p class="foot-h">Policz koszt</p>
        <ul>
          <li><a href="${R}kalkulatory/">Wszystkie kalkulatory</a></li>
          <li><a href="${R}koszty/">Gotowe wyliczenia</a></li>
          <li><a href="${R}cennik/">Pełny cennik</a></li>
          <li><a href="${R}kalkulator/materialy/">Ile materiału kupić</a></li>
        </ul>
      </div>
      <div>
        <p class="foot-h">Zanim zamówisz</p>
        <ul>
          <li><a href="${R}sprawdz-oferte/">Sprawdź ofertę wykonawcy</a></li>
          <li><a href="${R}wybor-ekipy/">Jak wybrać ekipę</a></li>
          <li><a href="${R}jak-czytac-kosztorys/">Jak czytać kosztorys</a></li>
          <li><a href="${R}umowa-z-ekipa/">Umowa i odbiór prac</a></li>
        </ul>
      </div>
      <div>
        <p class="foot-h">Wiedza</p>
        <ul>
          <li><a href="${R}poradnik/">Poradniki krok po kroku</a></li>
          <li><a href="${R}porownanie/">Porównania rozwiązań</a></li>
          <li><a href="${R}slownik/">Słownik pojęć</a></li>
          <li><a href="${R}kiedy-remontowac/">Kiedy remontować taniej</a></li>
        </ul>
      </div>
      <div>
        <p class="foot-h">Serwis</p>
        <ul>
          <li><a href="${R}jak-liczymy/">Jak liczymy</a></li>
          <li><a href="${R}aktualizacje/">Historia zmian</a></li>
          <li><a href="${R}o-nas/">O serwisie</a></li>
          <li><a href="${R}kontakt/">Kontakt</a></li>
          <li><a href="${R}polityka-prywatnosci/">Polityka prywatności</a></li>
          <li><a href="#" id="zmien-zgode">Zmień zgodę na cookies</a></li>
        </ul>
      </div>
    </div>

    <details class="foot-miasta">
      <summary>Cenniki robót w miastach</summary>
      <div class="city-links">${SITE.cityLinks}</div>
    </details>

    <p class="foot-dol">Ceny w złotych z VAT, aktualizacja ${SITE.updated}. Wyliczenia mają charakter orientacyjny i nie są ofertą handlową: ostateczną cenę podaje wykonawca po obejrzeniu obiektu.</p>
  </div>
</footer>
<div class="zgoda" id="zgoda" hidden>
  <div class="zgoda-tresc">
    <p><strong>Pliki cookies</strong></p>
    <p>Używamy narzędzi analitycznych Google, żeby zobaczyć, które cenniki i kalkulatory są przydatne. Bez Twojej zgody nie zapisujemy żadnych plików cookies, a strona działa wtedy tak samo: kalkulatory liczą, cenniki się otwierają. Szczegóły w <a href="${R}polityka-prywatnosci/">polityce prywatności</a>.</p>
  </div>
  <div class="zgoda-akcje">
    <button type="button" data-zgoda="tylko-niezbedne">Tylko niezbędne</button>
    <button type="button" data-zgoda="wszystkie" class="glowny">Akceptuję</button>
  </div>
</div>
<script>
(function(){
  var menu = document.querySelector('details.menu');
  var toggle = menu.querySelector('summary');
  menu.addEventListener('keydown', function(event){
    if (event.key === 'Escape' && menu.open) {
      event.preventDefault();
      menu.open = false;
      toggle.focus();
    }
  });
  menu.addEventListener('focusout', function(event){
    if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
  });
  document.addEventListener('click', function(event){
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });
})();
(function(){
  var box = document.getElementById('zgoda');
  var KLUCZ = 'zgoda-cookies';
  function zapisz(analytics){
    var v = { analytics: analytics, reklama: false, data: new Date().toISOString() };
    try { localStorage.setItem(KLUCZ, JSON.stringify(v)); } catch (e) {}
    gtag('consent', 'update', {
      analytics_storage: analytics ? 'granted' : 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    box.hidden = true;
  }
  var juz = null;
  try { juz = localStorage.getItem(KLUCZ); } catch (e) {}
  if (!juz) box.hidden = false;
  box.querySelector('[data-zgoda="wszystkie"]').addEventListener('click', function(){ zapisz(true); });
  box.querySelector('[data-zgoda="tylko-niezbedne"]').addEventListener('click', function(){ zapisz(false); });
  var zmien = document.getElementById('zmien-zgode');
  if (zmien) zmien.addEventListener('click', function(e){
    e.preventDefault();
    try { localStorage.removeItem(KLUCZ); } catch (err) {}
    box.hidden = false;
    box.scrollIntoView({ block: 'end' });
  });
})();
</script>
${script ? `<script src="${R}assets/kalkulator.js?v=${JS_V}" defer></script>
<script>document.addEventListener('DOMContentLoaded', function(){
${script}
});</script>` : ''}
</body>
</html>`;
}

/* ---------- silnik kosztorysu po stronie przeglądarki ---------- */

export const calcScript = `
const F = (n) => new Intl.NumberFormat('pl-PL',{maximumFractionDigits: n < 100 ? 2 : 0}).format(n);
const R = (n) => Math.round(n);

function unitPrice(W, id, coef, levelK, cm){
  const w = W.byId[id];
  if (!w) return { labour: 0, material: 0 };
  const mult = w.perCm && cm ? cm : 1;
  return {
    labour: w.labour * coef * (1 + (levelK - 1) * 0.35),
    material: w.material * mult * (1 + (coef - 1) * 0.2) * levelK,
  };
}

function estimate(W, lines, coef, levelK){
  const out = [];
  let labour = 0, material = 0;
  for (const l of lines){
    if (!l.qty) continue;
    const w = W.byId[l.id];
    const p = unitPrice(W, l.id, coef, levelK, l.cm);
    const lb = p.labour * l.qty, mt = p.material * l.qty;
    labour += lb; material += mt;
    out.push({ id: l.id, cat: w.cat, name: w.name, unit: W.units[w.unit].name, qty: l.qty, labour: lb, material: mt, url: w.url });
  }
  return { lines: out, labour, material, total: labour + material };
}

function levelComparison(W, lines, coef, extra = 0){
  const own = Math.max(0,Number(extra)||0);
  return W.levels.map(level => {
    const est = estimate(W,lines,coef,level.k);
    return {id:level.id,name:level.name,labour:est.labour,material:est.material,extra:own,total:est.total+own};
  });
}
function drawLevelComparison(root, W, lines, coef, selected, extra, cityName){
  const variants = levelComparison(W,lines,coef,extra);
  const standard = variants.find(v=>v.id==='standard')?.total || 0;
  const max = Math.max(1,...variants.map(v=>v.total));
  const money = n => F(R(n)) + ' zł';
  const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  root.querySelector('[data-level-cards]').innerHTML = variants.map(v=>{
    const active = v.id===selected;
    const delta = R(v.total-standard);
    return '<article class="level-comparison-card'+(active?' is-selected':'')+'"><h3>'+esc(v.name)+'</h3><p class="level-comparison-total">'+money(v.total)+'</p><div class="level-comparison-bar" aria-hidden="true"><span style="width:'+v.total/max*100+'%"></span></div><dl><div><dt>Robocizna</dt><dd>'+money(v.labour)+'</dd></div><div><dt>Materiały</dt><dd>'+money(v.material)+'</dd></div>'+(v.extra>0?'<div><dt>Koszty własne</dt><dd>'+money(v.extra)+'</dd></div>':'')+'</dl><p class="level-comparison-delta">'+(delta===0?'Punkt odniesienia':(delta>0?'+':'−')+money(Math.abs(delta))+' wobec standardu')+'</p><button type="button" data-choose-level="'+esc(v.id)+'" aria-pressed="'+active+'">'+(active?'Wybrany standard':'Wybierz '+esc(v.name.toLocaleLowerCase('pl-PL')))+'</button></article>';
  }).join('');
  root.querySelector('[data-level-status]').textContent = cityName+' · aktywny wariant: '+(variants.find(v=>v.id===selected)?.name || '');
  root.hidden = false;
}
function bindLevelComparison(root, form){
  root.addEventListener('click', event=>{
    const button = event.target.closest('[data-choose-level]');
    if (!button || !root.contains(button)) return;
    const field = form.querySelector('select[name="level"]');
    const value = button.dataset.chooseLevel;
    if (!field || !Array.from(field.options).some(o=>o.value===value&&!o.disabled)) return;
    if(field.value!==value){
      field.value = value;
      field.dispatchEvent(new Event('change',{bubbles:true}));
    }
    root.querySelector('[data-choose-level="'+value+'"]')?.focus();
  });
}

const estimateSnapshots = new WeakMap();
const RESERVE_OPTIONS = [0,5,10,15,20,25,30];
function budgetReserve(base, extra = 0, percent = 0){
  const subtotal = base + Math.max(0,Number(extra)||0);
  const rate = RESERVE_OPTIONS.includes(Number(percent)) ? Number(percent) : 0;
  const reserve = subtotal * rate / 100;
  return {subtotal,rate,reserve,total:subtotal+reserve};
}
function refreshEstimateBudget(sheet){
  const state = estimateSnapshots.get(sheet);
  if (!state) return;
  const control = sheet.querySelector('[data-reserve-rate]');
  const b = budgetReserve(state.est.total,state.extra,control?.value || 0);
  state.reserveRate = b.rate;
  const panel = sheet.querySelector('[data-reserve-panel]');
  if (panel) {
    const money = n => F(R(n)) + ' zł';
    panel.querySelector('[data-reserve-subtotal]').textContent = money(b.subtotal);
    panel.querySelector('[data-reserve-amount]').textContent = money(b.reserve);
    panel.querySelector('[data-reserve-total]').textContent = money(b.total);
    panel.hidden = false;
  }
  const printTable = sheet.querySelector('[data-print-estimate-table]');
  if (printTable) {
    printTable.innerHTML = printEstimateTable(state.W,state.est,state.extra,state.extraLabel,b.rate);
    sheet.classList.add('has-print-estimate-table');
  }
}

function estimateCsv(W, est, meta = {}, extra = 0, extraLabel = 'Dodatkowe koszty', reserveRate = 0){
  const number = n => Number(n).toFixed(2).replace('.', ',');
  const cell = value => {
    let s = String(value ?? '');
    // Tekst nie może stać się formułą po otwarciu w arkuszu.
    if (/^[\\s]*[=+@-]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  };
  const rows = [
    ['Typ','Kategoria','Pozycja','Ilość','Jednostka','Robocizna (PLN)','Materiały (PLN)','Koszty własne (PLN)','Razem (PLN)'],
    ['Informacja','','Miasto / kosztorys: ' + (meta.title || '')],
    ['Informacja','','Parametry: ' + (meta.sub || '')],
    ['Informacja','','Baza cen: ' + (meta.updated || '')],
    ['Informacja','','Model orientacyjny, nie oferta wykonawcy'],
    ['Informacja','','Adres: ' + (meta.url || '')],
  ];
  for (const l of est.lines) {
    const category = W.categories.find(c => c.id === l.cat)?.name || l.cat;
    rows.push(['Pozycja',category,l.name,number(l.qty),l.unit,number(l.labour),number(l.material),number(0),number(l.labour + l.material)]);
  }
  if (extra > 0) rows.push(['Pozycja','Własna wycena',extraLabel,'','',number(0),number(0),number(extra),number(extra)]);
  rows.push(['Podsumowanie','','Łącznie','','',number(est.labour),number(est.material),number(extra),number(est.total + extra)]);
  const b = budgetReserve(est.total,extra,reserveRate);
  if (b.rate > 0) {
    rows.push(['Rezerwa','','Rezerwa budżetowa ('+b.rate+'%)','','','','','',number(b.reserve)]);
    rows.push(['Budżet','','Budżet z rezerwą','','','','','',number(b.total)]);
  }
  return '\\uFEFF' + rows.map(row => Array.from({length:9}, (_,i)=>cell(row[i])).join(';')).join('\\r\\n') + '\\r\\n';
}
function downloadEstimateCsv(sheet){
  const state = estimateSnapshots.get(sheet);
  if (!state) return;
  const csv = estimateCsv(state.W,state.est,{
    title:sheet.querySelector('[data-sheet-title]')?.textContent,
    sub:sheet.querySelector('[data-sheet-sub]')?.textContent,
    updated:sheet.dataset.priceUpdated,
    url:location.href
  },state.extra,state.extraLabel,state.reserveRate);
  const url = URL.createObjectURL(new Blob([csv], {type:'text/csv;charset=utf-8'}));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'kosztorys-uslugiceny.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function printEstimateTable(W, est, extra, extraLabel, reserveRate = 0){
  const escape = v => String(v ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const number = n => new Intl.NumberFormat('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:2}).format(n);
  const cells = values => '<tr>' + values.map((v,i)=>'<td'+(i>0?' class="num"':'')+'>'+escape(v)+'</td>').join('') + '</tr>';
  let rows = '';
  for (const cat of W.categories) {
    const lines = est.lines.filter(l => l.cat === cat.id);
    if (!lines.length) continue;
    rows += '<tr class="print-estimate-category"><th colspan="5" scope="colgroup">' + escape(cat.name) + '</th></tr>';
    for (const l of lines) rows += cells([l.name,F(l.qty)+' '+l.unit,number(l.labour),number(l.material),number(l.labour+l.material)]);
  }
  if (extra > 0) rows += cells([extraLabel,'—','—','—',number(extra)]);
  if (!rows) rows = '<tr><td colspan="5">Brak wycenionych pozycji.</td></tr>';
  const b = budgetReserve(est.total,extra,reserveRate);
  const reserveRows = b.rate > 0 ? '<tr><th colspan="4" scope="row">Rezerwa budżetowa ('+b.rate+'%)</th><td class="num">'+number(b.reserve)+'</td></tr><tr><th colspan="4" scope="row">Budżet z rezerwą (PLN)</th><td class="num">'+number(b.total)+'</td></tr>' : '';
  return '<table class="print-estimate-table"><thead><tr><th scope="col">Pozycja</th><th scope="col">Ilość</th><th scope="col">Robocizna</th><th scope="col">Materiały</th><th scope="col">Razem (PLN)</th></tr></thead><tbody>'+rows+'</tbody><tfoot><tr><th colspan="2" scope="row">Łączny budżet (PLN)</th><td class="num">'+number(est.labour)+'</td><td class="num">'+number(est.material)+'</td><td class="num">'+number(est.total+extra)+'</td></tr>'+reserveRows+'</tfoot></table><p class="print-estimate-note">Kwoty w PLN, zaokrąglone do groszy. Suma liczona z niezaokrąglonych wartości; pozycje własne nie wchodzą do kolumn robocizny ani materiałów.</p>';
}

function drawEstimate(root, W, est, opts){
  opts = opts || {};
  estimateSnapshots.set(root, {W, est, extra:Math.max(0,Number(opts.extra)||0), extraLabel:opts.extraLabel || 'Dodatkowe koszty'});
  const reserveControl = root.querySelector('[data-reserve-rate]');
  if (reserveControl && !reserveControl.dataset.initialized) {
    const raw = new URLSearchParams(location.search).get('reserve');
    reserveControl.value = String(budgetReserve(0,0,raw).rate);
    reserveControl.dataset.initialized = '1';
  }
  refreshEstimateBudget(root);
  const csvButton = root.querySelector('[data-estimate-csv]');
  if (csvButton) csvButton.disabled = false;
  const quantity = Number(opts.perUnit ?? opts.perM2 ?? 0);
  const unit = opts.unit || 'm²';
  let html = '';
  for (const cat of W.categories){
    const rows = est.lines.filter(l => l.cat === cat.id);
    if (!rows.length) continue;
    html += '<li class="cat-head"><span>' + cat.name + '</span><span></span></li>';
    for (const l of rows){
      const nazwa = l.url ? '<a href="' + l.url + '">' + l.name + '</a>' : l.name;
      html += '<li><span class="label"><span>' + nazwa +
        ' <span class="qty">' + F(l.qty) + ' ' + l.unit + '</span></span></span>' +
        '<span class="val">' + F(R(l.labour + l.material)) + '</span></li>';
    }
  }
  root.querySelector('[data-rows]').innerHTML = html ||
    '<li class="empty">Zaznacz przynajmniej jedną pozycję, a pojawi się tu kosztorys.</li>';
  root.querySelector('[data-total]').innerHTML = F(R(est.total)) + ' <small>PLN</small>';
  const split = root.querySelector('[data-split]');
  if (split) split.innerHTML =
    '<span>Robocizna <b>' + F(R(est.labour)) + '</b></span><span>Materiały <b>' + F(R(est.material)) + '</b></span>' +
    (Number.isFinite(quantity) && quantity > 0
      ? '<span>Za ' + unit + ' <b>' + F(R(est.total / quantity)) + '</b></span>' : '');
}

// Widoczna cena może zawierać przecinek, nierozdzielającą spację lub zł.
// parseFloat('1 200') zwraca 1, przez co droższa pozycja trafiała przed 900 zł.
function sortNumber(value){
  const text = String(value).trim().replace(/\\s/g, '').replace(/−/g, '-').replace(',', '.');
  const match = text.match(/^([+-]?(?:[0-9]+(?:[.][0-9]+)?|[.][0-9]+)(?:e[+-]?[0-9]+)?)(?:zł|PLN|%)?$/i);
  if (!match) return null;
  const number = Number(match[1]);
  return Number.isFinite(number) ? number : null;
}

function sortTable(table, column, direction){
  const body = table.tBodies[0];
  [...body.rows].sort((a, b) => {
    const av = a.cells[column].dataset.v ?? a.cells[column].textContent;
    const bv = b.cells[column].dataset.v ?? b.cells[column].textContent;
    const an = sortNumber(av), bn = sortNumber(bv);
    if (an !== null && bn !== null) return (an - bn) * direction;
    // Wpisy bez ceny, np. materiał własny, pozostają pod kwotami.
    if (an !== null) return -1;
    if (bn !== null) return 1;
    return String(av).localeCompare(String(bv), 'pl') * direction;
  }).forEach(row => body.appendChild(row));
}

function bindSort(table){
  if (!table) return;
  const heads = table.querySelectorAll('thead th');
  heads.forEach((th, i) => {
    if (th.dataset.sort === 'off') return;
    th.setAttribute('tabindex','0');
    const run = () => {
      const dir = th.getAttribute('aria-sort') === 'ascending' ? -1 : 1;
      heads.forEach(h => h.removeAttribute('aria-sort'));
      th.setAttribute('aria-sort', dir === 1 ? 'ascending' : 'descending');
      sortTable(table, i, dir);
    };
    th.addEventListener('click', run);
    th.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); run(); } });
  });
}

// Link do wyceny jest danymi od użytkownika. Wartości muszą odpowiadać
// tym samym ograniczeniom co pola, zanim trafią do silnika kosztorysu.
function validNumber(el, raw){
  if (raw === '') return validNumber(el, '0');
  if (!/^-?(?:[0-9]+|[0-9]*[.][0-9]+)(?:e[+-]?[0-9]+)?$/i.test(raw)) return false;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0 || n > Number.MAX_SAFE_INTEGER) return false;
  if (el.min !== '' && n < Number(el.min)) return false;
  if (el.max !== '' && n > Number(el.max)) return false;
  if (el.step === 'any') return true;
  const step = Number(el.step || 1);
  const base = Number(el.min !== '' ? el.min : el.defaultValue || 0);
  const steps = (n - base) / step;
  return Math.abs(steps - Math.round(steps)) < 1e-7;
}

function validField(el){
  if (el.type === 'number') return !el.validity.badInput && validNumber(el, el.value);
  if (el.tagName === 'SELECT') return [...el.options].some(o => o.value === el.value && !o.disabled);
  return true;
}

function readForm(form){
  const v = {};
  form.querySelectorAll('[name]').forEach(el => {
    if (el.type === 'checkbox') v[el.name] = el.checked;
    else if (el.type === 'radio') { if (el.checked) v[el.name] = el.value; }
    else v[el.name] = el.type === 'number' ? (validField(el) ? Number(el.value || 0) : 0) : el.value;
  });
  return v;
}
// Parametry formularza ladują w adresie strony, dzięki czemu wyliczenie da się
// wysłać wykonawcy albo zapisać w zakładkach i wrócić do niego później.
function syncUrl(form){
  // Na stronie może być kilka niezależnych kalkulatorów. Zmiana jednego
  // nie może kasować parametrów drugiego ani kotwicy bieżącego wyniku.
  const p = new URLSearchParams(location.search);
  form.querySelectorAll('[name]').forEach(el => {
    if (el.type === 'checkbox') p.set(el.name, el.checked ? '1' : '0');
    else if (el.type === 'radio') { if (el.checked) p.set(el.name, el.value); }
    else p.set(el.name, el.value);
  });
  history.replaceState(null, '', location.pathname + '?' + p.toString() + location.hash);
}
function restoreForm(form){
  const p = new URLSearchParams(location.search);
  if (![...p.keys()].length) return;
  const fields = [...form.querySelectorAll('[name]')];
  fields.forEach(el => {
    if (!p.has(el.name)) return;
    const value = p.get(el.name);
    if (el.type === 'checkbox') {
      if (value === '0' || value === '1') el.checked = value === '1';
    } else if (el.type === 'radio') {
      if (fields.some(other => other.type === 'radio' && other.name === el.name && other.value === value)) {
        el.checked = el.value === value;
      }
    } else if (el.tagName === 'SELECT') {
      if ([...el.options].some(o => o.value === value && !o.disabled)) el.value = value;
    } else if (el.type !== 'number' || validNumber(el, value)) el.value = value;
  });
}
function bindForm(form, run){
  const fields = [...form.querySelectorAll('[name]')];
  const status = document.createElement('p');
  status.className = 'f-hint';
  status.setAttribute('role', 'status');
  status.hidden = true;
  form.appendChild(status);
  restoreForm(form);
  const lastValid = new Map(fields.map(el => [el, el.value]));
  const validate = () => {
    const invalid = fields.filter(el => !validField(el));
    fields.forEach(el => {
      if (invalid.includes(el)) el.setAttribute('aria-invalid', 'true');
      else el.removeAttribute('aria-invalid');
    });
    status.hidden = invalid.length === 0;
    status.textContent = invalid.length
      ? 'Popraw zaznaczone pola. Wyświetlany wynik pochodzi z ostatnich poprawnych danych.'
      : '';
    return invalid.length === 0;
  };
  const runAndSync = () => {
    if (!validate()) return;
    run();
    fields.forEach(el => lastValid.set(el, el.value));
    syncUrl(form);
  };
  const finishEdit = event => {
    const el = event.target;
    if (fields.includes(el) && !validField(el)) {
      el.value = lastValid.get(el);
      runAndSync();
      if (status.hidden) {
        status.hidden = false;
        status.textContent = 'Przywrócono ostatnią poprawną wartość pola.';
      }
    } else runAndSync();
  };
  form.addEventListener('input', runAndSync);
  form.addEventListener('change', finishEdit);
  form.addEventListener('focusout', event => {
    if (fields.includes(event.target) && !validField(event.target)) finishEdit(event);
  });
  form.addEventListener('submit', event => { event.preventDefault(); finishEdit(event); });
  if (validate()) {
    run();
    // Napraw nieprawidłowe parametry udostępnione w adresie, bez
    // dopisywania parametrów do zwykłego wejścia na stronę.
    const params = new URLSearchParams(location.search);
    if (fields.some(el => params.has(el.name))) syncUrl(form);
  }
}
const SAVED_ESTIMATE_KEY = 'uslugiceny.saved-estimates.v1';
const SAVED_ESTIMATE_LIMIT = 12;
function validSavedEstimate(item){
  return item && typeof item === 'object' &&
    typeof item.href === 'string' && /^\\/(?:kalkulator\\/[a-z0-9-]+|koszt-remontu\\/[0-9]+-m2)\\/\\?(?:[^#\\r\\n]*)$/.test(item.href) &&
    item.href.length <= 4096 &&
    ['name','title','sub','updated','savedAt'].every(k=>typeof item[k]==='string'&&item[k].length<=500) &&
    ['labour','material','extra','reserve','total'].every(k=>Number.isFinite(item[k])&&item[k]>=0) &&
    Math.abs(item.total-item.labour-item.material-item.extra-item.reserve)<0.01;
}
function readSavedEstimates(storage){
  const raw = JSON.parse(storage.getItem(SAVED_ESTIMATE_KEY) || '[]');
  return Array.isArray(raw) ? raw.filter(validSavedEstimate).slice(0,SAVED_ESTIMATE_LIMIT) : [];
}
function storeSavedEstimate(items,item){
  if(!validSavedEstimate(item)) throw Error('Nieprawidłowy kosztorys');
  return [item,...items.filter(x=>validSavedEstimate(x)&&x.href!==item.href)].slice(0,SAVED_ESTIMATE_LIMIT);
}
function savedEstimateHref(form, pathname, reserveRate){
  const params = new URLSearchParams();
  for(const el of form.querySelectorAll('[name]')){
    if(el.type==='checkbox') params.set(el.name,el.checked?'1':'0');
    else if(el.type==='radio'){if(el.checked) params.set(el.name,el.value);}
    else params.set(el.name,el.value);
  }
  if(reserveRate) params.set('reserve',String(reserveRate));
  return pathname+'?'+params.toString();
}
function savedComparisonRows(items, sort = 'recent'){
  const result = items.filter(validSavedEstimate).slice(0,SAVED_ESTIMATE_LIMIT);
  if(sort==='low') result.sort((a,b)=>a.total-b.total);
  if(sort==='high') result.sort((a,b)=>b.total-a.total);
  return result;
}
function parseSavedOverviewCsv(text){
 if(typeof text!=='string'||text.length>262144)throw Error('Plik jest zbyt duży.');
 const src=text.replace(/^\\uFEFF/,'');const rows=[];let row=[],field='',quoted=false,closed=false;
 for(let i=0;i<src.length;i++){const ch=src[i];if(quoted){if(ch==='"'){if(src[i+1]==='"'){field+='"';i++;}else{quoted=false;closed=true;}}else field+=ch;continue;}if(ch==='"'){if(field.length||closed)throw Error('Nieprawidłowy cudzysłów.');quoted=true;continue;}if(ch===';'){row.push(field);field='';closed=false;continue;}if(ch==='\\r'||ch==='\\n'){if(ch==='\\r'&&src[i+1]==='\\n')i++;row.push(field);field='';closed=false;if(row.some(v=>v!==''))rows.push(row);row=[];continue;}if(closed)throw Error('Tekst poza polem CSV.');field+=ch;}
 if(quoted)throw Error('Niezamknięty cudzysłów.');if(field!==''||row.length){row.push(field);if(row.some(v=>v!==''))rows.push(row);}
 const header=['Kosztorys','Miasto / opis','Parametry','Data zapisu','Baza cen','Robocizna (PLN)','Materiały (PLN)','Koszty własne (PLN)','Rezerwa (PLN)','Budżet (PLN)','Adres kosztorysu'];
 if(!rows.length||rows[0].length!==header.length||header.some((v,i)=>rows[0][i]!==v))throw Error('Nieprawidłowy plik kopii UslugiCeny.pl.');
 const amt=s=>{const v=String(s).replace(/[\\s\\u00a0\\u202f]/g,'').replace(',','.');if(!/^(?:\\d+\\.?\\d*|\\.\\d+)$/.test(v))return NaN;const n=Number(v);return Number.isFinite(n)&&n>=0&&n<=1e9?n:NaN;};
 const items=[],seen=new Set();let skipped=0;
 for(const row of rows.slice(1)){if(row.length!==11){skipped++;continue;}let [name,title,sub,date,updated,labour,material,extra,reserve,total,url]=row;
 if(/^'[=+@-]/.test(name))name=name.slice(1);if(/^'[=+@-]/.test(title))title=title.slice(1);if(/^'[=+@-]/.test(sub))sub=sub.slice(1);
 const origin='https://uslugiceny.pl';if(!url.startsWith(origin+'/')){skipped++;continue;}const href=url.slice(origin.length);const nums=[labour,material,extra,reserve,total].map(amt);const savedAt=/^\\d{4}-\\d{2}-\\d{2}$/.test(date)?date+'T12:00:00.000Z':'';
 const item={href,name,title,sub,updated,savedAt,...Object.fromEntries(['labour','material','extra','reserve','total'].map((k,i)=>[k,nums[i]]))};
 if(!validSavedEstimate(item)||seen.has(href)){skipped++;continue;}seen.add(href);items.push(item);}
 if(!items.length)throw Error('Nie znaleziono poprawnych kosztorysów w pliku.');
 return {items:items.slice(0,SAVED_ESTIMATE_LIMIT),skipped:skipped+Math.max(0,items.length-SAVED_ESTIMATE_LIMIT)};
}

function savedOverviewCsv(items){
  const cell=value=>{
    let s=String(value??'');
    if (/^[\\s]*[=+@-]/.test(s)) s="'"+s;
    return '"'+s.replace(/"/g,'""')+'"';
  };
  const amount=n=>n.toFixed(2).replace('.',',');
  const rows=[['Kosztorys','Miasto / opis','Parametry','Data zapisu','Baza cen','Robocizna (PLN)','Materiały (PLN)','Koszty własne (PLN)','Rezerwa (PLN)','Budżet (PLN)','Adres kosztorysu']];
  for(const item of items.filter(validSavedEstimate).slice(0,SAVED_ESTIMATE_LIMIT)){
    rows.push([item.name,item.title,item.sub,item.savedAt.slice(0,10),item.updated,...['labour','material','extra','reserve','total'].map(k=>amount(item[k])),'https://uslugiceny.pl'+item.href]);
  }
  return '\\uFEFF'+rows.map(row=>row.map(cell).join(';')).join('\\r\\n')+'\\r\\n';
}
function savedOverviewTable(items){
  const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const amount=n=>new Intl.NumberFormat('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:2}).format(n);
  const rows=items.filter(validSavedEstimate).slice(0,SAVED_ESTIMATE_LIMIT);
  return '<table class="board saved-comparison-table"><caption>Kwoty zapisane w PLN — nie są aktualnymi ofertami wykonawców.</caption><thead><tr><th scope="col">Kosztorys</th><th scope="col">Robocizna</th><th scope="col">Materiały</th><th scope="col">Koszty własne</th><th scope="col">Rezerwa</th><th scope="col">Budżet</th></tr></thead><tbody>'+rows.map(item=>'<tr><th scope="row"><a href="'+esc(item.href)+'">'+esc(item.name)+'</a><small>'+esc(item.title)+' · '+esc(item.sub)+'</small><small>Baza: '+esc(item.updated)+' · zapis: '+esc(item.savedAt.slice(0,10))+'</small></th>'+['labour','material','extra','reserve','total'].map(k=>'<td>'+amount(item[k])+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
}

function bindSavedOverview(root){
  const list=root.querySelector('[data-saved-overview-list]');
  const sort=root.querySelector('[data-saved-sort]');
  const status=root.querySelector('[data-saved-overview-status]');
  const table=root.querySelector('[data-saved-table]');
  const csvButton=root.querySelector('[data-saved-csv]');
  const importButton=root.querySelector('[data-saved-import-trigger]');
  const importInput=root.querySelector('[data-saved-import-file]');
  const view=root.querySelector('[data-saved-view]');
  let visibleItems=[];
  function displayMode(){
    const showTable=view.value==='table'&&visibleItems.length>0;
    table.hidden=!showTable;
    list.hidden=showTable;
  }
  const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const money=n=>F(R(n))+' zł';
  function render(){
    let items;
    visibleItems=[];
    table.innerHTML='';
    csvButton.disabled=true;
    table.hidden=true;
    list.hidden=false;
    try{items=savedComparisonRows(readSavedEstimates(window.localStorage),sort.value);}
    catch(e){list.innerHTML='';status.textContent='Nie można odczytać zapisów w tej przeglądarce.';return;}
    status.textContent='Zapisane kosztorysy: '+items.length+' / '+SAVED_ESTIMATE_LIMIT;
    if(!items.length){list.innerHTML='<p class="section-note">Nie masz zapisanych kosztorysów. Otwórz kalkulator i wybierz „Zapisz ten kosztorys”.</p>';return;}
    visibleItems=items;
    table.innerHTML=savedOverviewTable(items);
    csvButton.disabled=false;
    displayMode();
    const max=Math.max(1,...items.map(x=>x.total));
    list.innerHTML=items.map(item=>'<article class="saved-overview-card"><div><h3>'+esc(item.name)+'</h3><p>'+esc(item.title)+' · '+esc(item.sub)+'</p><p class="saved-overview-date">Zapis: '+esc(item.savedAt.slice(0,10))+' · baza cen: '+esc(item.updated)+'</p></div><strong class="saved-overview-total">'+money(item.total)+'</strong><div class="saved-overview-bar" aria-hidden="true">'+['labour','material','extra','reserve'].map(k=>'<span class="saved-bar-'+k+'" style="width:'+item[k]/max*100+'%"></span>').join('')+'</div><dl>'+[['Robocizna','labour'],['Materiały','material'],['Koszty własne','extra'],['Rezerwa','reserve']].map(([label,key])=>'<div><dt>'+label+'</dt><dd>'+money(item[key])+'</dd></div>').join('')+'</dl><div class="saved-estimate-actions"><a href="'+esc(item.href)+'">Otwórz i przelicz</a><button type="button" data-remove-overview="'+esc(item.href)+'">Usuń</button></div></article>').join('');
  }
  sort.addEventListener('change',render);
  view.addEventListener('change',displayMode);
  importButton.addEventListener('click',()=>importInput.click());
  importInput.addEventListener('change',async()=>{
    const file=importInput.files?.[0];if(!file)return;
    try{if(file.size>262144)throw Error('Plik przekracza limit 256 KB.');const parsed=parseSavedOverviewCsv(await file.text());const current=readSavedEstimates(window.localStorage);const merged=parsed.items.slice().reverse().reduce((items,item)=>storeSavedEstimate(items,item),current);window.localStorage.setItem(SAVED_ESTIMATE_KEY,JSON.stringify(merged));sort.value='recent';render();status.textContent='Zaimportowano '+parsed.items.length+' kosztorysów. Pominięto: '+parsed.skipped+'.';}
    catch(error){status.textContent=error?.message||'Nie udało się zaimportować pliku.';}finally{importInput.value='';}
  });
  csvButton.addEventListener('click',()=>{
    if(!visibleItems.length)return;
    const url=URL.createObjectURL(new Blob([savedOverviewCsv(visibleItems)],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');
    a.href=url;a.download='moje-kosztorysy-uslugiceny.csv';
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  list.addEventListener('click',e=>{
    const button=e.target.closest('[data-remove-overview]');
    if(!button||!list.contains(button))return;
    try{
      const items=readSavedEstimates(window.localStorage).filter(item=>item.href!==button.dataset.removeOverview);
      window.localStorage.setItem(SAVED_ESTIMATE_KEY,JSON.stringify(items));
      render();
    }catch(e){status.textContent='Nie udało się usunąć zapisu.';}
  });
  window.addEventListener('storage',e=>{if(e.key===SAVED_ESTIMATE_KEY||e.key===null)render();});
  root.hidden=false;
  render();
}

function bindSavedEstimates(sheet){
  const panel = sheet.querySelector('[data-saved-estimates]');
  if(!panel) return;
  const save = panel.querySelector('[data-save-estimate]');
  const list = panel.querySelector('[data-saved-list]');
  const status = panel.querySelector('[data-saved-status]');
  const esc = s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const money = n=>F(R(n))+' zł';
  function render(items){
    list.innerHTML = items.length ? items.map((item,i)=>
      '<article class="saved-estimate-card"><h3>'+esc(item.name)+'</h3><p>'+esc(item.title)+' · '+esc(item.sub)+'</p><strong>'+money(item.total)+'</strong><dl><div><dt>Robocizna</dt><dd>'+money(item.labour)+'</dd></div><div><dt>Materiały</dt><dd>'+money(item.material)+'</dd></div>'+(item.extra?'<div><dt>Koszty własne</dt><dd>'+money(item.extra)+'</dd></div>':'')+(item.reserve?'<div><dt>Rezerwa</dt><dd>'+money(item.reserve)+'</dd></div>':'')+'</dl><p>Zapisano: '+esc(item.savedAt.slice(0,10))+' · baza: '+esc(item.updated)+'</p><div class="saved-estimate-actions"><a href="'+esc(item.href)+'">Otwórz i przelicz</a><button type="button" data-remove-saved="'+i+'" aria-label="Usuń zapisany kosztorys '+esc(item.name)+'">Usuń</button></div></article>'
    ).join('') : '<p class="section-note">Nie masz jeszcze zapisanych kosztorysów.</p>';
  }
  function load(){
    try{return readSavedEstimates(window.localStorage);}
    catch(e){status.textContent='Nie można odczytać zapisów w tej przeglądarce.';return [];}
  }
  function write(items,message){
    try{window.localStorage.setItem(SAVED_ESTIMATE_KEY,JSON.stringify(items));render(items);status.textContent=message;}
    catch(e){status.textContent='Nie udało się zapisać zmian. Sprawdź ustawienia pamięci przeglądarki.';}
  }
  save.addEventListener('click',()=>{
    const state=estimateSnapshots.get(sheet);
    const form=document.getElementById('calc');
    if(!state||!form) return;
    if(Array.from(form.querySelectorAll('[name]')).some(el=>!validField(el))){
      status.textContent='Najpierw popraw nieprawidłowe pola.';return;
    }
    const b=budgetReserve(state.est.total,state.extra,state.reserveRate);
    const item={
      href:savedEstimateHref(form,location.pathname,b.rate),
      name:(document.querySelector('main h1')?.textContent||'Kosztorys').trim().slice(0,500),
      title:(sheet.querySelector('[data-sheet-title]')?.textContent||'').slice(0,500),
      sub:(sheet.querySelector('[data-sheet-sub]')?.textContent||'').slice(0,500),
      updated:sheet.dataset.priceUpdated||'',
      savedAt:new Date().toISOString(),
      labour:state.est.labour,material:state.est.material,extra:state.extra,reserve:b.reserve,total:b.total
    };
    if(!validSavedEstimate(item)){status.textContent='Nie można zapisać tego kosztorysu.';return;}
    write(storeSavedEstimate(load(),item),'Zapisano kosztorys w tej przeglądarce.');
  });
  list.addEventListener('click',event=>{
    const button=event.target.closest('[data-remove-saved]');
    if(!button||!list.contains(button))return;
    const items=load(),i=Number(button.dataset.removeSaved);
    if(!Number.isInteger(i)||i<0||i>=items.length)return;
    write(items.filter((_,j)=>j!==i),'Usunięto zapisany kosztorys.');
  });
  window.addEventListener('storage',event=>{if(event.key===SAVED_ESTIMATE_KEY||event.key===null)render(load());});
  render(load());
  panel.hidden=false;
}

function bindSheetActions(sheet){
  bindSavedEstimates(sheet);
  const btnPrint = sheet.querySelector('[data-print]');
  const btnCopy = sheet.querySelector('[data-copy]');
  const btnCsv = sheet.querySelector('[data-estimate-csv]');
  if (btnCsv) btnCsv.addEventListener('click', () => downloadEstimateCsv(sheet));
  const reserveControl = sheet.querySelector('[data-reserve-rate]');
  if (reserveControl) reserveControl.addEventListener('change', () => {
    refreshEstimateBudget(sheet);
    const p = new URLSearchParams(location.search);
    const rate = budgetReserve(0,0,reserveControl.value).rate;
    if (rate) p.set('reserve',String(rate)); else p.delete('reserve');
    const query = p.toString();
    history.replaceState(null,'',location.pathname+(query?'?'+query:'')+location.hash);
  });
  const printLink = sheet.querySelector('[data-print-link]');
  const syncPrintLink = () => {
    if (printLink) printLink.textContent = location.href;
  };
  if (printLink) window.addEventListener('beforeprint', syncPrintLink);
  if (btnPrint) btnPrint.addEventListener('click', () => { syncPrintLink(); window.print(); });
  if (btnCopy) btnCopy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      const t = btnCopy.textContent;
      btnCopy.textContent = 'Skopiowano';
      setTimeout(() => { btnCopy.textContent = t; }, 2000);
    } catch (e) {
      btnCopy.textContent = 'Skopiuj adres z paska przeglądarki';
    }
  });
}
`;

export function levelComparisonPanel({ ownCosts = false } = {}) {
  return `<section class="calc-level-compare" id="level-comparison" hidden aria-labelledby="level-comparison-title">
    <h2 id="level-comparison-title">Porównaj standardy cenowe</h2>
    <p class="section-note">Ten sam zakres, ilości i miasto. Zmieniamy tylko współczynniki cenowe modelu; nie dobieramy innych produktów ani technologii. ${ownCosts ? 'Wpisane koszty własne są identyczne w każdym wariancie.' : ''}</p>
    <div class="level-comparison-grid" data-level-cards></div>
    <p class="guide-search-status" data-level-status role="status" aria-live="polite"></p>
  </section>`;
}

/* ---------- blankiet kosztorysu ---------- */

export function estimateSheet({ title, sub = '', id = 'sheet' }) {
  return `<div class="receipt" id="${id}" data-price-updated="${SITE.updated}">
  <div class="receipt-head">
    Kosztorys
    <strong data-sheet-title>${title}</strong>
    <span data-sheet-sub>${sub}</span>
  </div>
  <ul class="rows" data-rows></ul>
  <div class="total">
    <span class="t-label">Razem</span>
    <span class="t-val" data-total role="status" aria-live="polite" aria-atomic="true">0 <small>PLN</small></span>
  </div>
  <div class="split" data-split></div>
  <div class="estimate-reserve" data-reserve-panel hidden>
    <label><strong>Rezerwa na nieprzewidziane wydatki</strong><select data-reserve-rate aria-label="Rezerwa budżetowa">${[0,5,10,15,20,25,30].map(n=>`<option value="${n}">${n}%${n===0?" — bez rezerwy":""}</option>`).join('')}</select></label>
    <dl><div><dt>Budżet przed rezerwą</dt><dd data-reserve-subtotal>—</dd></div><div><dt>Rezerwa</dt><dd data-reserve-amount>—</dd></div><div class="estimate-reserve-total"><dt>Budżet z rezerwą</dt><dd data-reserve-total role="status" aria-live="polite">—</dd></div></dl>
    <p>Rezerwa to własne założenie, nie cena dodatkowej usługi. Obejmuje kosztorys i wpisane koszty własne. Porównanie standardów pokazuje kwoty przed rezerwą.</p>
  </div>
  <div class="print-estimate-detail" data-print-estimate-table></div>
  <div class="print-estimate-detail print-estimate-meta">Baza cen: ${SITE.updated} · Wyliczenie modelowe, nie oferta wykonawcy.<br>Adres kosztorysu: <span data-print-link></span></div>
  <div class="sheet-actions">
    <button type="button" data-print>Drukuj lub zapisz PDF</button>
    <button type="button" data-copy>Kopiuj link do wyceny</button>
    <button type="button" data-estimate-csv disabled>Pobierz kosztorys CSV</button>
  </div>
  <section class="saved-estimates" data-saved-estimates hidden aria-label="Moje kosztorysy">
    <h2>Moje kosztorysy</h2>
    <p><a href="${SITE.root}moje-kosztorysy/">Porównaj wszystkie zapisane kosztorysy</a></p>
    <p>Zachowaj do 12 ostatnich wariantów tylko w tej przeglądarce, bez konta. Zapisane kwoty to stan z dnia zapisu; otwarcie przelicza je według aktualnej bazy.</p>
    <button type="button" data-save-estimate>Zapisz ten kosztorys</button>
    <p data-saved-status role="status" aria-live="polite"></p>
    <div data-saved-list class="saved-estimate-list"></div>
  </section>
  <p class="receipt-foot">Zakres i wariant materiałów wynikają z parametrów kalkulatora. Ekipa może podzielić robociznę i materiał inaczej. Link zawiera wpisane parametry, więc możesz wysłać to wyliczenie wykonawcy.</p>
</div>`;
}

/* ---------- pola formularza ---------- */

export const field = ({ name, label, type = 'number', value = '', min, max, step, suffix = '', hint = '' }) => `
<label class="field">
  <span class="f-label">${label}</span>
  <span class="f-input">
    <input type="${type}" name="${name}" value="${value}"${min !== undefined ? ` min="${min}"` : ''}${max !== undefined ? ` max="${max}"` : ''}${step !== undefined ? ` step="${step}"` : ''} inputmode="decimal">
    ${suffix ? `<span class="f-suffix">${suffix}</span>` : ''}
  </span>
  ${hint ? `<span class="f-hint">${hint}</span>` : ''}
</label>`;

export const select = ({ name, label, options }) => `
<label class="field">
  <span class="f-label">${label}</span>
  <span class="f-input">
    <select name="${name}">${options.map((o) => `<option value="${o.v}"${o.sel ? ' selected' : ''}>${o.t}</option>`).join('')}</select>
  </span>
</label>`;

export const check = ({ name, label, checked = false, qty = null }) => `
<label class="check">
  <input type="checkbox" name="${name}"${checked ? ' checked' : ''}>
  <span>${label}</span>
  ${qty ? `<input class="qty-in" type="number" name="${name}_qty" value="${qty}" min="0" step="1" aria-label="${esc('Ilość: ' + label)}">` : ''}
</label>`;
