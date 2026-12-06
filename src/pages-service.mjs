// Strony usług: /kategoria/usluga/ oraz /kategoria/usluga/miasto/
// To ta część, która daje skalę: 42 roboty × (1 + 10 miast) = 462 strony.
import { layout, odmien, estimateSheet, calcScript, field, select, money, tytul } from './templates.mjs';
import { SITE } from './config.mjs';
import { PORADNIKI } from './pages-guides.mjs';
import { ikona, pasekPodzialu, slupkiMiast } from './icons.mjs';

const R = SITE.root;
// Rok przy cenach odnosi się do potwierdzonej kalibracji danych,
// nie zmienia się automatycznie 1 stycznia bez nowych źródeł.
const YEAR = Number(SITE.updated.slice(0, 4)) || new Date().getFullYear();

export const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/ą/g, 'a').replace(/ć/g, 'c').replace(/ę/g, 'e').replace(/ł/g, 'l')
    .replace(/ń/g, 'n').replace(/ó/g, 'o').replace(/ś/g, 's').replace(/[źż]/g, 'z')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const unitPl = (units, w) => units[w.unit].name;

const wizualnyPodzialCeny = (w, units, labour, material) => {
  const total = labour + material;
  if (!Number.isFinite(total) || total <= 0) return '';
  const udział = Math.max(0, Math.min(100, labour / total * 100)).toFixed(1);
  const bezMaterialu = material <= 0;
  const jednostka = unitPl(units, w) + (w.perCm ? ' (warstwa 5 cm)' : '');
  const nazwaMaterialu = w.materialLabel || 'Materiały';
  return `<figure class="service-cost-chart" aria-label="Wizualny podział ceny na robociznę i materiały">
    <figcaption>Udział robocizny i materiałów w cenie za ${jednostka}</figcaption>
    <div class="service-cost-track" role="img" aria-label="Robocizna ${money(Math.round(labour))} zł; ${bezMaterialu ? 'koszty materiałów nie są wliczone' : nazwaMaterialu + ' ' + money(Math.round(material)) + ' zł'}">
      <span class="service-cost-labour" style="width:${udział}%"></span>
    </div>
    <div class="service-cost-labels">
      <span><i class="service-cost-legend-dot labour" aria-hidden="true"></i>Robocizna <strong>${money(Math.round(labour))} zł</strong></span>
      <span><i class="service-cost-legend-dot materials" aria-hidden="true"></i>${bezMaterialu ? 'Materiał lub produkt: poza wyceną' : `${nazwaMaterialu}: <strong>${money(Math.round(material))} zł</strong>`}</span>
    </div>
    <p class="service-cost-hint">Kwoty orientacyjne. Zakres robót i potrzebne materiały sprawdź w ofercie wykonawcy.</p>
  </figure>`;
};

// Każdy dział ma własny schemat, dzięki czemu indeks 13 kategorii nie powiela jednej grafiki.
const grafikaKategorii = (cat, mini = false) => {
  const src = `${R}assets/category/${cat.id}.svg`;
  const alt = `${cat.name} — schemat zakresu prac`;
  return mini
    ? `<a class="service-category-image" href="${R}uslugi/${cat.slug}/" aria-label="Zobacz cennik: ${cat.name}"><img src="${src}" alt="${alt}" width="1200" height="675" loading="lazy" decoding="async"></a>`
    : `<figure class="service-category-cover"><img src="${src}" alt="${alt}" width="1200" height="675" loading="eager" decoding="async" fetchpriority="high"><figcaption>${cat.name}: schemat poglądowy. Szczegółowy zakres i ceny znajdziesz poniżej.</figcaption></figure>`;
};


// Cennik prowadzi do poradnika tylko gdy temat dotyczy tej samej pozycji.
const ODNOSNIKI_DO_PORADNIKOW = new Map(
  PORADNIKI.filter((p) => p.kosztWorkId)
    .map((p) => [p.kosztWorkId, p])
);
for (const [id, slug] of [
  ['malowanie', 'malowanie-scian-krok-po-kroku'],
  ['montaz_okna', 'wymiana-okien-krok-po-kroku'],
  ['blachodachowka', 'wymiana-dachu-krok-po-kroku'],
  ['klimatyzacja_split', 'montaz-klimatyzacji-krok-po-kroku']
]) {
  const poradnik = PORADNIKI.find((p) => p.slug === slug);
  if (poradnik && !ODNOSNIKI_DO_PORADNIKOW.has(id)) ODNOSNIKI_DO_PORADNIKOW.set(id, poradnik);
}
const poradnikDlaPracy = (w) => {
  const p = ODNOSNIKI_DO_PORADNIKOW.get(w.id);
  if (!p) return '';
  const path = `${R}poradnik/${p.slug}/`;
  const visual = `${R}assets/media/${p.slug}.svg`;
  return `<section class="service-guide-teaser" aria-label="Powiązany poradnik">
    <a href="${path}" class="service-guide-thumb" aria-label="Zobacz poradnik: ${p.h1}">
      <img src="${visual}" width="1200" height="675" alt="${p.h1} — ilustrowany schemat" loading="lazy" decoding="async">
    </a>
    <div class="service-guide-copy">
      <h2>Jak wykonać tę pracę krok po kroku</h2>
      <p><a href="${path}">${p.h1}</a></p>
      <p class="section-note">Sprawdź kolejność etapów, warunki odbioru i prace, które bywają wyceniane osobno. Poradnik zawiera również schemat techniczny.</p>
    </div>
  </section>`;
};


// Strona usługi bez wyjścia do kalkulatora jest ślepym zaułkiem: czytelnik pozna
// stawkę za jednostkę, ale nie dowie się, ile wyjdzie u niego. Ta mapa łączy
// kategorię z kalkulatorem, który liczy jej zakres.
const KALKULATORY = {
  demont:   [['demontaz-i-wywoz-gruzu', 'kalkulatorze demontażu i wywozu gruzu'], ['remont-mieszkania', 'kalkulatorze remontu mieszkania']],
  walls:    [['zabudowa-gk', 'kalkulatorze zabudowy GK'], ['gladzie-i-tynki', 'kalkulatorze gładzi i tynków'], ['malowanie', 'kalkulatorze malowania']],
  floor:    [['wylewka', 'kalkulatorze wylewki'], ['remont-mieszkania', 'kalkulatorze remontu mieszkania']],
  tiles:    [['plytki', 'kalkulatorze płytek'], ['lazienka', 'kalkulatorze łazienki']],
  plumbing: [['instalacja-wod-kan', 'kalkulatorze hydrauliki'], ['lazienka', 'kalkulatorze łazienki']],
  electric: [['instalacja-elektryczna', 'kalkulatorze instalacji elektrycznej'], ['remont-mieszkania', 'kalkulatorze remontu mieszkania']],
  finish:   [['montaz-drzwi', 'kalkulatorze montażu drzwi'], ['remont-mieszkania', 'kalkulatorze remontu mieszkania']],
  elewacja: [['ocieplenie-elewacji', 'kalkulatorze ocieplenia elewacji']],
  teren:    [['kostka-brukowa', 'kalkulatorze kostki brukowej'], ['ogrodzenie', 'kalkulatorze ogrodzenia']],
  dach:     [['dach', 'kalkulatorze dachu']],
  balkon:   [['balkon', 'kalkulatorze remontu balkonu'], ['taras', 'kalkulatorze tarasu']],
  okna:     [['wymiana-okien', 'kalkulatorze wymiany okien']],
  instalacje: [['klimatyzacja', 'kalkulatorze klimatyzacji i wentylacji'], ['modernizacja-ogrzewania', 'kalkulatorze modernizacji ogrzewania'], ['fotowoltaika', 'kalkulatorze fotowoltaiki']],
};
const KALKULATOR_PODLOGI = ['panele-podlogowe', 'kalkulatorze paneli i deski podłogowej'];
const PODLOGA_WYBOR = {
  panele: { finish: 'panele' },
  parkiet: { finish: 'parkiet' },
  listwy: {},
  demontaz_podlogi: { demont: '1' },
  samopoziomujaca: { poziom: '1' },
};
const TARAS_WYBOR = {
  konstrukcja_tarasu: { konstrukcja: '1' },
  deska_kompozytowa: { material: 'kompozyt' },
  deska_tarasowa_drewno: { material: 'drewno' },
};
const OGRZEWANIE_WYBOR = { pompa_ciepla: 'pompa', kociol_gazowy: 'kociol', instalacja_co: 'bez', grzejnik: 'bez' };
const doKalkulatora = (catId, work = null, city = null) => {
  const exact = work && Object.hasOwn(PODLOGA_WYBOR, work.id);
  let l = exact ? [KALKULATOR_PODLOGI, ...(KALKULATORY[catId] || [])] : (KALKULATORY[catId] || []);
  if (work && Object.hasOwn(OGRZEWANIE_WYBOR, work.id)) l = [['modernizacja-ogrzewania', 'kalkulatorze modernizacji ogrzewania'], ...l.filter(([s]) => s !== 'modernizacja-ogrzewania')];
  if (work?.id === 'fotowoltaika') l = [['fotowoltaika', 'kalkulatorze fotowoltaiki'], ...l.filter(([s]) => s !== 'fotowoltaika')];
  if (work && ['montaz_drzwi','drzwi_zewnetrzne'].includes(work.id)) l = [['montaz-drzwi', 'kalkulatorze montażu drzwi'], ...l.filter(([s]) => s !== 'montaz-drzwi')];
  if (work?.id === 'cyklinowanie') l = [['cyklinowanie-parkietu', 'kalkulatorze cyklinowania parkietu'], ...l.filter(([s]) => s !== 'cyklinowanie-parkietu')];
  if (!l.length) return '';
  return `<p class="krok-cena" style="margin-top:1.2rem">Policz swój zakres w ${l
    .map(([slug, nazwa]) => {
      const params = new URLSearchParams();
      if (city) params.set('city', city.slug);
      if (slug === KALKULATOR_PODLOGI[0] && exact) {
        for (const [key, value] of Object.entries(PODLOGA_WYBOR[work.id])) params.set(key, value);
      }
      if (slug === 'taras' && work && Object.hasOwn(TARAS_WYBOR, work.id)) {
        for (const [key, value] of Object.entries(TARAS_WYBOR[work.id])) params.set(key, value);
      }
      if (slug === 'modernizacja-ogrzewania' && work && Object.hasOwn(OGRZEWANIE_WYBOR, work.id)) params.set('source', OGRZEWANIE_WYBOR[work.id]);
      if (slug === 'montaz-drzwi' && work?.id === 'montaz_drzwi') params.set('zewn','0');
      if (slug === 'montaz-drzwi' && work?.id === 'drzwi_zewnetrzne') params.set('wewn','0');
      const query = params.toString().replace(/&/g, '&amp;');
      return `<a href="${R}kalkulator/${slug}/${query ? '?' + query : ''}">${nazwa}</a>`;
    })
    .join(' albo w ')}.</p>`;
};



// Gotowe wyliczenia dla dziedziny, w ktorej dana robota wystepuje. Czytelnik
// ogladajacy stawke za metr zwykle chce wiedziec, ile wyjdzie calosc, a dotad
// musial sam trafic do serii metrazowej.
const WYLICZENIA = {
  tiles:    [['koszt-lazienki/6-m2', 'remont łazienki 6 m²'], ['koszt-kuchni/10-m2', 'remont kuchni 10 m²']],
  plumbing:  [['koszt-lazienki/6-m2', 'remont łazienki 6 m²'], ['koszt-kuchni/10-m2', 'remont kuchni 10 m²']],
  instalacje: [['koszt-remontu/50-m2', 'remont mieszkania 50 m²'], ['koszt-remontu-domu/120-m2', 'remont domu 120 m²']],
  walls:    [['koszt-pokoju/20-m2', 'remont pokoju 20 m²'], ['koszt-remontu/50-m2', 'remont mieszkania 50 m²']],
  floor:    [['koszt-pokoju/20-m2', 'remont pokoju 20 m²'], ['koszt-remontu/50-m2', 'remont mieszkania 50 m²']],
  electric: [['koszt-remontu/50-m2', 'remont mieszkania 50 m²']],
  demont:   [['koszt-remontu/50-m2', 'remont mieszkania 50 m²']],
  finish:   [['koszt-pokoju/20-m2', 'remont pokoju 20 m²']],
  dach:     [['koszt-dachu/150-m2', 'wymiana dachu 150 m²']],
  teren:    [['koszt-podjazdu/60-m2', 'podjazd 60 m²'], ['koszt-ogrodzenia/60-mb', 'ogrodzenie 60 mb']],
  elewacja: [['koszt-ocieplenia/120-m2', 'ocieplenie domu 120 m²']],
  balkon:   [['koszt-balkonu/6-m2', 'remont balkonu 6 m²']],
  okna:     [['koszt-wykonczenia/45-m2', 'wykończenie mieszkania 45 m²']],
};

const doWyliczen = (catId) => {
  const l = WYLICZENIA[catId] || [];
  if (!l.length) return '';
  return `<p class="section-note" style="margin-top:.8rem">Zobacz, ile ta pozycja waży w całości: ${l
    .map(([adres, nazwa]) => `<a href="${R}${adres}/">${nazwa}</a>`)
    .join(' albo ')}.</p>`;
};

/* ---------- wspólne bloki ---------- */

const priceCard = (w, units, avg, min, max) => `
<div class="price-card service-section" id="cena" tabindex="-1" style="--pc-poz:${Math.max(4, Math.min(96, Math.round(((avg - min) / (max - min || 1)) * 100)))}%">
  <div class="pc-item"><span class="pc-label">Od</span><span class="pc-v">${money(Math.round(min))} zł</span></div>
  <div class="pc-item pc-main"><span class="pc-label">Średnio</span><span class="pc-v">${money(Math.round(avg))} zł</span><span class="pc-unit">za ${unitPl(units, w)}</span></div>
  <div class="pc-item"><span class="pc-label">Do</span><span class="pc-v">${money(Math.round(max))} zł</span></div>
</div>`;

const serviceNav = (withCities = false) => `
<nav class="service-nav" aria-label="Na tej stronie">
  <a href="#cena">Cena</a>
  <a href="#policz-koszt">Policz koszt</a>
  ${withCities ? '<a href="#ceny-w-miastach">Ceny w miastach</a>' : ''}
  <a href="#pytania">Pytania</a>
</nav>`;

const splitTable = (w, units, lab, mat) => `
<div class="board-wrap"><table class="board">
<thead><tr><th data-sort="off">Składnik ceny</th><th>Za ${unitPl(units, w)}</th><th>Udział</th></tr></thead>
<tbody>
<tr><td>Robocizna</td><td class="num">${money(Math.round(lab))} zł</td><td class="num">${Math.round((lab / (lab + mat)) * 100)}%</td></tr>
<tr><td>${w.materialLabel ? w.materialLabel[0].toUpperCase() + w.materialLabel.slice(1) : 'Materiał'}${w.material ? '' : ' (kupuje inwestor)'}</td><td class="num">${w.material ? money(Math.round(mat)) + ' zł' : 'własny'}</td><td class="num">${w.material ? Math.round((mat / (lab + mat)) * 100) + '%' : '0%'}</td></tr>
<tr><td><b>Razem</b></td><td class="num"><b>${money(Math.round(lab + mat))} zł</b></td><td class="num">100%</td></tr>
</tbody></table></div>`;

const calcBox = (w, units, cities, cityOptions, preset = null) => `
<div class="panel service-calculator service-section" id="policz-koszt" tabindex="-1">
  <h2>Policz swój zakres</h2>
  <p class="panel-note">Podaj ilość, a zobaczysz koszt robocizny i materiału osobno.</p>
  <form id="calc">
    ${field({ name: 'qty', label: 'Ilość', value: w.unit === 'szt' || w.unit === 'pkt' ? 1 : 20, min: 0, step: 0.5, suffix: unitPl(units, w) })}
    ${w.perCm ? field({ name: 'cm', label: 'Grubość warstwy', value: 5, min: 1, max: 20, step: 0.5, suffix: 'cm' }) : ''}
    ${preset ? '' : select({ name: 'city', label: 'Miasto', options: cityOptions })}
  </form>
  <div class="total"><span class="t-label">Szacunkowy koszt</span><span class="t-val" data-out role="status" aria-live="polite" aria-atomic="true">0 <small>PLN</small></span></div>
  <p class="range-note" data-out-note></p>
</div>`;

// Podstawa stawki widoczna przy konkretnej pozycji, a nie tylko na stronie metody.
const podstawaBlock = (cat, meta, w) => {
  const lista = (cat.zrodla || []).map((i) => (meta.sources || [])[i]).filter(Boolean);
  if (!lista.length) return '';
  // Rozroznienie jest istotne: przy czesci pozycji zrodlo podaje konkretna liczbe,
  // przy reszcie tylko przedzial dla calej grupy robot. Udawanie precyzji szkodzi.
  const stopien = w.sprawdzone
    ? `<strong>Stawka sprawdzona punktowo</strong> (${w.sprawdzone}): źródło podaje wartość dla tej konkretnej roboty.`
    : `<strong>Stawka orientacyjna:</strong> wyprowadzona z przedziału dla całej grupy robót, bez osobnej pozycji w źródle. Rząd wielkości jest właściwy, konkretna kwota może się różnić mocniej niż przy pozycjach sprawdzonych punktowo.`;
  return `<p class="podstawa">${stopien}<br>
<strong>Opracowania:</strong> ${lista.map((z) => `${z.name} (${z.date})`).join('; ')}.
Ostatnia kalibracja: ${meta.checked || meta.updated}. <a href="${R}jak-liczymy/">Metoda wyliczeń</a>.</p>`;
};

// Pytania budowane z danych pozycji: kwota, zakres ceny i pierwszy czynnik
// cenotworczy. Dzieki temu odpowiedzi sa zawsze zgodne z cennikiem, a nie
// przepisane recznie i rozjezdzajace sie po kolejnej kalibracji.
const pytania = ({ w, kwota, material, jednostka, gdzie, min, max }) => {
  const lista = [
    [
      // nazwy robot trzymamy w mianowniku, wiec pytanie nie moze wymagac odmiany czasownika
      `${w.name}${gdzie ? ' ' + gdzie : ''}: jaka jest cena?`,
      `Średnio ${money(Math.round(kwota))} zł za ${jednostka}${w.material ? ' razem z materiałem' : ', przy czym materiał kupuje inwestor'}. W praktyce spotyka się przedział od ${money(Math.round(min))} do ${money(Math.round(max))} zł, zależnie od zakresu i warunków na miejscu.`,
    ],
    [
      'Czy w tej cenie jest materiał?',
      (() => {
        // Odpowiedz oparta na liczbach tej konkretnej pozycji, a nie jedno
        // zdanie powtorzone na kazdej stronie: przy 781 pozycjach identyczny
        // tekst wyglada jak wypelniacz, a nie jak odpowiedz.
        if (!w.material) {
          return `Nie, ${money(Math.round(kwota))} zł za ${jednostka} to sama robocizna. ${
            w.unit === 'szt' || w.unit === 'pkt'
              ? 'Urządzenie albo osprzęt kupuje inwestor i jego cena zależy wyłącznie od wybranego modelu.'
              : 'Materiał kupuje inwestor, więc jego koszt dochodzi do tej kwoty osobno.'
          } Przy porównywaniu ofert sprawdź, czy druga strona nie wliczyła materiału do stawki: to najczęstsza przyczyna pozornie ogromnych różnic między wycenami.`;
        }
        // Ten sam składnik co w tabeli: uwzględnia miasto i grubość warstwy.
        const udzialMat = Math.round(material / kwota * 100);
        const opisUdzialu =
          udzialMat >= 60
            ? `Materiał to większość tej kwoty, około ${udzialMat}%, więc o cenie decyduje przede wszystkim wybrana półka produktu.`
            : udzialMat >= 30
            ? `Materiał stanowi około ${udzialMat}% kwoty, reszta to robocizna.`
            : `Materiał to tylko około ${udzialMat}% kwoty, więc niemal całość stanowi praca.`;
        return `Tak, ${money(Math.round(kwota))} zł za ${jednostka} obejmuje robociznę i materiał w standardzie średnim. ${opisUdzialu} Wykonawcy dzielą tę sumę różnie, dlatego przy porównywaniu ofert warto pytać wprost, co obejmuje stawka.`;
      })(),
    ],
  ];
  if (w.factors && w.factors[0]) {
    lista.push(['Od czego zależy ostateczna cena?', w.factors.slice(0, 2).join(' ')]);
  }
  return lista;
};

const pytaniaBlock = (lista) => `
<h2 class="service-section" id="pytania" tabindex="-1" style="margin-top:2rem">Częste pytania</h2>
${lista.map(([q, a]) => `<h3 style="margin:1.1rem 0 .3rem">${q}</h3><p class="section-note">${a}</p>`).join('')}`;

const faqLd = (lista) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  inLanguage: 'pl',
  mainEntity: lista.map(([q, a]) => ({
    '@type': 'Question',
    name: q,
    acceptedAnswer: { '@type': 'Answer', text: a },
  })),
});

const powiazaneBlock = (lista) =>
  lista && lista.length
    ? `<h2 style="margin-top:2rem">Warto przeczytać</h2>
<div class="cards">${lista
        .map((x) => `<div class="card"><p class="etykieta">${x.typ}</p><h3><a href="${x.url}">${x.tytul}</a></h3></div>`)
        .join('')}</div>`
    : '';

const factorsBlock = (w, podlinkuj = (x) => x) =>
  w.factors
    ? `<h2>Co wpływa na ostateczną cenę</h2><ul class="factors">${w.factors
        .map((f) => `<li>${podlinkuj(f)}</li>`)
        .join('')}</ul>`
    : '';

/* ---------- strona usługi (cała Polska) ---------- */

export function servicePage({ w, cat, units, cities, unitPrice, related, cityOptions, powiazane = [], meta = {}, podlinkuj = (x) => x }) {
  const base = unitPrice(w.id, 1, 1, w.perCm ? 5 : 1);
  const avg = base.labour + base.material;
  const spread = w.spread ?? 0.18;
  const cheapest = cities.reduce((a, b) => (a.coef < b.coef ? a : b));
  const dearest = cities.reduce((a, b) => (a.coef > b.coef ? a : b));
  const pMin = unitPrice(w.id, cheapest.coef, 1, w.perCm ? 5 : 1);
  const pMax = unitPrice(w.id, dearest.coef, 1, w.perCm ? 5 : 1);
  const min = (pMin.labour + pMin.material) * (1 - spread);
  const max = (pMax.labour + pMax.material) * (1 + spread);
  const u = unitPl(units, w);
  const path = `/${cat.slug}/${slugify(w.name)}/`;

  const cityRows = [...cities]
    .sort((a, b) => a.coef - b.coef)
    .map((c) => {
      const p = unitPrice(w.id, c.coef, 1, w.perCm ? 5 : 1);
      const t = p.labour + p.material;
      return `<tr><td data-v="${c.name}"><a href="${R}${cat.slug}/${slugify(w.name)}/${c.slug}/">${c.name}</a></td>
<td class="num" data-v="${p.labour}">${money(Math.round(p.labour))} zł</td>
<td class="num" data-v="${p.material}">${w.material ? money(Math.round(p.material)) + ' zł' : 'własny'}</td>
<td class="num" data-v="${t}"><b>${money(Math.round(t))} zł</b></td></tr>`;
    })
    .join('');

  // nazwy robót trzymamy w mianowniku, więc zdania budujemy tak, żeby nie wymagały odmiany
  const matWord = w.materialLabel || 'materiałem';
  const faq = pytania({ w, kwota: avg, material: base.material, jednostka: u, gdzie: '', min, max });
  const lead = w.material
    ? `${w.name}: średnio ${money(Math.round(avg))} zł za ${u} razem z ${matWord === 'materiałem' ? 'materiałem' : 'kosztem kontenera'}. Sama robocizna to ${money(Math.round(base.labour))} zł, do tego ${w.materialLabel || 'materiał'} za ${money(Math.round(base.material))} zł.`
    : `${w.name}: średnio ${money(Math.round(avg))} zł za ${u}. To wyłącznie robocizna, ${w.name.toLowerCase().includes('wywóz') ? 'kontener i utylizację liczy się osobno' : 'materiał lub urządzenie kupuje inwestor'}.`;

  return layout({
    title: tytul(`${w.name} - cena ${YEAR}`, `: stawka za ${u}`),
    description: `${w.name}: średnio ${money(Math.round(avg))} zł za ${u}${w.perCm ? ' dla warstwy 5 cm' : ''}, w przedziale od ${money(Math.round(min))} do ${money(Math.round(max))} zł. Robocizna i materiał osobno, stawki w 10 miastach.`,
    path,
    breadcrumb: [
      { name: 'Cennik', path: '/' },
      { name: 'Usługi', path: '/uslugi/' },
      { name: cat.name, path: `/uslugi/${cat.slug}/` },
      { name: w.name },
    ],
    body: `
<section><div class="wrap">
  <div class="service-heading">
    <div>
      <p class="eyebrow">${cat.name} · aktualizacja ${SITE.updated}</p>
      <h1>${w.name}: cena wykonania</h1>
      <p class="lede">${lead}</p>
    </div>
    <div class="service-summary">
      <p class="service-price-label">Orientacyjna stawka za ${u}</p>
      ${w.perCm ? `<p class="section-note" style="margin-top:.7rem">Cena za m² zakłada warstwę 5 cm. Inna grubość zmienia zużycie materiału — sprawdź kalkulator poniżej.</p>` : ""}
      ${priceCard(w, units, avg, min, max)}
    </div>
  </div>
  ${serviceNav(true)}
  <p class="section-note">Przedział wynika z różnicy między miastami i z rozrzutu stawek w obrębie jednego miasta. Najtaniej wychodzi ${cheapest.loc}, najdrożej ${dearest.loc}.</p>

  <div class="calc-grid" style="margin-top:1.6rem">
    <div>
      <h2>Z czego składa się stawka</h2>
      ${splitTable(w, units, base.labour, base.material)}
      ${wizualnyPodzialCeny(w, units, base.labour, base.material)}
      ${podstawaBlock(cat, meta, w)}
      ${doKalkulatora(cat.id, w)}
      ${doWyliczen(cat.id)}
      ${factorsBlock(w, podlinkuj)}
      ${poradnikDlaPracy(w)}
    </div>
    <div class="sticky-sheet">${calcBox(w, units, cities, cityOptions)}</div>
  </div>

  <h2 class="service-section" id="ceny-w-miastach" tabindex="-1" style="margin-top:2rem">Ceny w miastach</h2>
  ${(() => {
    // Wniosek liczony z danych: sam wykres pokazuje slupki, ale nie mowi,
    // czy roznica miedzy miastami jest w tej robocie duza, czy pomijalna.
    // Uzywamy gotowego miejscownika z danych miast: "w Bialymstoku",
    // a nie sklejanego "w miescie Bialystok".
    const kwoty = cities.map((c) => {
      const p = unitPrice(w.id, c.coef, 1, w.perCm ? 5 : 1);
      return { loc: c.loc, kwota: p.labour + p.material };
    });
    const naj = kwoty.reduce((a, b) => (a.kwota < b.kwota ? a : b));
    const max = kwoty.reduce((a, b) => (a.kwota > b.kwota ? a : b));
    const roznica = Math.round((max.kwota / naj.kwota - 1) * 100);
    const udzialPracy = Math.round((base.labour / (base.labour + base.material)) * 100);
    // Rozrzut miedzy miastami wynika wprost z udzialu robocizny: wspolczynnik
    // miejski dziala na prace w pelni, a na material tylko w niewielkim stopniu.
    // Dlatego komentarz opisuje przyczyne, a nie sam skutek.
    const komentarz =
      udzialPracy >= 75
        ? `Cała stawka albo jej większość to robocizna (${udzialPracy}%), a ta różni się między miastami najmocniej. Przy takich pozycjach lokalizacja waży najwięcej.`
        : udzialPracy >= 45
        ? `Robocizna to ${udzialPracy}% stawki, reszta to materiał kosztujący w całym kraju podobnie. Stąd umiarkowana różnica między miastami.`
        : `Materiał stanowi ${100 - udzialPracy}% kwoty i kosztuje wszędzie podobnie, dlatego miasto zmienia tu niewiele. Większy wpływ ma wybrany produkt.`;
    return `<p class="section-note">Od ${money(Math.round(naj.kwota))} zł ${naj.loc} do ${money(Math.round(max.kwota))} zł ${max.loc}, czyli różnica ${roznica}%. ${komentarz} Kliknij nazwę miasta, żeby zobaczyć jego pełny cennik.</p>`;
  })()}
  ${slupkiMiast(
    [...cities]
      .map((c) => {
        const q = unitPrice(w.id, c.coef, 1, w.perCm ? 5 : 1);
        return {
          name: c.name,
          v: q.labour + q.material,
          label: money(Math.round(q.labour + q.material)) + ' zł',
          url: `${R}${cat.slug}/${slugify(w.name)}/${c.slug}/`,
        };
      })
      .sort((a, b) => a.v - b.v),
    u
  )}
  <details class="tabela-szczegoly">
    <summary>Pokaż tabelę z podziałem na robociznę i materiał</summary>
    <div class="board-wrap" style="margin-top:.8rem"><table class="board" id="cities">
      <thead><tr><th data-sort="off">Miasto</th><th>Robocizna</th><th>Materiał</th><th>Razem za ${u}</th></tr></thead>
      <tbody>${cityRows}</tbody>
    </table></div>
  </details>

  ${pytaniaBlock(faq)}

  ${powiazaneBlock(powiazane)}

  ${
    related.length
      ? `<h2 style="margin-top:2rem">Podobne roboty</h2>
  <div class="cards">${related
    .map((r) => {
      const p = unitPrice(r.id, 1, 1, r.perCm ? 5 : 1);
      return `<div class="card"><h3><a href="${R}${cat.slug}/${slugify(r.name)}/">${r.name}</a></h3><p class="big">${money(Math.round(p.labour + p.material))} zł</p><p>za ${unitPl(units, r)}</p></div>`;
    })
    .join('')}</div>`
      : ''
  }
</div></section>`,
    jsonLd: [
      faqLd(faq),
      {
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: w.name,
        serviceType: cat.name,
        areaServed: { '@type': 'Country', name: 'Polska' },
        url: SITE.url(path),
        description: `Orientacyjna cena: od ${money(Math.round(min))} do ${money(Math.round(max))} zł za ${u}. Stawki modelowane na podstawie cenników; nie są ofertą wykonawcy.`,
      },
    ],
    script: `const W = ${JSON.stringify({ id: w.id, labour: w.labour, material: w.material, perCm: !!w.perCm, unit: u })};
const CITIES = ${JSON.stringify(Object.fromEntries(cities.map((c) => [c.slug, [c.coef, c.name]])))};
(function(){
  const f = document.getElementById('calc');
  const out = document.querySelector('[data-out]');
  const note = document.querySelector('[data-out-note]');
  bindForm(f, () => {
    const v = readForm(f);
    const coef = CITIES[v.city][0];
    const cm = W.perCm ? (v.cm || 1) : 1;
    const lab = W.labour * coef * (v.qty || 0);
    const mat = W.material * cm * (1 + (coef - 1) * 0.2) * (v.qty || 0);
    out.innerHTML = F(R(lab + mat)) + ' <small>PLN</small>';
    note.textContent = W.material
      ? 'Robocizna ' + F(R(lab)) + ' zł, materiał ' + F(R(mat)) + ' zł.'
      : 'Sama robocizna, bez kosztu materiału.';
  });
  bindSort(document.getElementById('cities'));
})();`,
  });
}

/* ---------- strona usługi w mieście ---------- */

export function serviceCityPage({ w, cat, city, units, cities, unitPrice, cityOptions, powiazane = [], meta = {}, sasiednie = [], podlinkuj = (x) => x }) {
  const p = unitPrice(w.id, city.coef, 1, w.perCm ? 5 : 1);
  const t = p.labour + p.material;
  const base = unitPrice(w.id, 1, 1, w.perCm ? 5 : 1);
  const nat = base.labour + base.material;
  const diff = Math.round((t / nat - 1) * 100);
  const spread = w.spread ?? 0.18;
  const u = unitPl(units, w);
  const path = `/${cat.slug}/${slugify(w.name)}/${city.slug}/`;
  const others = cities.filter((c) => c.slug !== city.slug).slice(0, 9);
  const faq = pytania({
    w, kwota: t, material: p.material, jednostka: u, gdzie: city.loc,
    min: t * (1 - spread), max: t * (1 + spread),
  });

  return layout({
    title: tytul(`${w.name} ${city.loc}`, ` - cennik ${YEAR}`, ''),
    description: `${w.name} ${city.loc}: średnio ${money(Math.round(t))} zł za ${u}${w.perCm ? ' dla warstwy 5 cm' : ''}, w przedziale od ${money(Math.round(t * (1 - spread)))} do ${money(Math.round(t * (1 + spread)))} zł.`,
    path,
    breadcrumb: [
      { name: 'Cennik', path: '/' },
      { name: 'Usługi', path: '/uslugi/' },
      { name: cat.name, path: `/uslugi/${cat.slug}/` },
      { name: w.name, path: `/${cat.slug}/${slugify(w.name)}/` },
      { name: city.name },
    ],
    body: `
<section><div class="wrap">
  <div class="service-heading">
    <div>
      <p class="eyebrow">${city.name} · województwo ${city.voivodeship}</p>
      <h1>${w.name} ${city.loc}</h1>
      <p class="lede">Stawka ${city.loc} to około ${money(Math.round(t))} zł za ${u}, czyli ${diff === 0 ? 'tyle, ile średnio w kraju' : diff > 0 ? `o ${diff}% powyżej średniej krajowej` : `o ${Math.abs(diff)}% poniżej średniej krajowej`}.</p>
    </div>
    <div class="service-summary">
      <p class="service-price-label">Orientacyjna stawka za ${u}</p>
      ${w.perCm ? `<p class="section-note" style="margin-top:.7rem">Cena za m² zakłada warstwę 5 cm. Inna grubość zmienia zużycie materiału — sprawdź kalkulator poniżej.</p>` : ""}
      ${priceCard(w, units, t, t * (1 - spread), t * (1 + spread))}
    </div>
  </div>
  ${serviceNav()}
  ${(() => {
    // Skad ta roznica: wspolczynnik miejski dziala na robocizne w pelni,
    // a na material tylko czesciowo, wiec odchylenie zalezy od tego,
    // ile w danej pozycji jest pracy.
    const udzialPracy = Math.round((p.labour / (p.labour + p.material)) * 100);
    const najtansze = cities.reduce((a, b) => (a.coef < b.coef ? a : b));
    const najdrozsze = cities.reduce((a, b) => (a.coef > b.coef ? a : b));
    const pNaj = unitPrice(w.id, najtansze.coef, 1, w.perCm ? 5 : 1);
    const pMax = unitPrice(w.id, najdrozsze.coef, 1, w.perCm ? 5 : 1);
    const kwotaNaj = Math.round(pNaj.labour + pNaj.material);
    // Zdanie zroznicowane kwotami tej pozycji, a nie samym progiem procentowym:
    // identyczny tekst na kilkuset stronach czyta sie jak wypelniacz.
    const roznicaDoNaj = Math.round(t - kwotaNaj);
    const powod =
      udzialPracy >= 75
        ? `Niemal cała ta stawka (${udzialPracy}%) to robocizna, dlatego kwota rozpina się od ${money(kwotaNaj)} zł ${najtansze.loc} do ${money(Math.round(pMax.labour + pMax.material))} zł ${najdrozsze.loc}, zależnie od tego, ile ekipy w danym mieście mają zleceń.`
        : udzialPracy >= 45
        ? `Robocizna to ${udzialPracy}% tej stawki, a materiał ${100 - udzialPracy}%. Ponieważ materiał kosztuje w całym kraju podobnie, miasto przesuwa kwotę o ${roznicaDoNaj === 0 ? 'zero' : money(Math.abs(roznicaDoNaj))} zł wobec najtańszego miasta w zestawieniu.`
        : `Materiał to ${100 - udzialPracy}% tej kwoty i kosztuje wszędzie podobnie, dlatego różnica między najtańszym a najdroższym miastem wynosi tu tylko ${money(Math.round(pMax.labour + pMax.material - kwotaNaj))} zł. Więcej zmienia wybór konkretnego produktu.`;
    const porownanie =
      city.slug === najtansze.slug
        ? `To najniższa stawka spośród dziesięciu miast w zestawieniu.`
        : `Najtaniej wychodzi ${najtansze.loc}: ${money(kwotaNaj)} zł.`;
    return `<p class="section-note">${powod} ${porownanie}</p>`;
  })()}
  <div class="calc-grid" style="margin-top:1.6rem">
    <div>
      <h2>Robocizna i materiał ${city.loc}</h2>
      ${splitTable(w, units, p.labour, p.material)}
      ${wizualnyPodzialCeny(w, units, p.labour, p.material)}
      ${podstawaBlock(cat, meta, w)}
      ${doKalkulatora(cat.id, w, city)}
      ${doWyliczen(cat.id)}
      ${factorsBlock(w, podlinkuj)}
      ${poradnikDlaPracy(w)}
      <p class="section-note">Pełny cennik robót ${city.loc}: <a href="${R}ceny/${city.slug}/">zobacz wszystkie pozycje</a>.</p>
    </div>
    <div class="sticky-sheet">${calcBox(w, units, cities, cityOptions, city.slug)}</div>
  </div>

  ${pytaniaBlock(faq)}

  ${
    sasiednie.length
      ? `<h2 style="margin-top:2rem">Inne roboty ${city.loc}</h2>
<p class="section-note">Ceny z tej samej kategorii, przeliczone na ${city.name}.</p>
<div class="board-wrap"><table class="board">
<thead><tr><th data-sort="off">Robota</th><th>Jedn.</th><th>Cena ${city.loc}</th></tr></thead>
<tbody>${sasiednie
          .map(
            (s) => `<tr><td data-v="${s.name}"><a href="${s.url}">${s.name}</a></td>
<td class="num">${s.unit}</td><td class="num"><b>${money(s.cena)} zł</b></td></tr>`
          )
          .join('')}</tbody></table></div>
<p class="receipt-foot">Pełne zestawienie: <a href="${R}ceny/${city.slug}/">cennik wszystkich robót ${city.loc}</a>.</p>`
      : ''
  }

  ${powiazaneBlock(powiazane)}

  <h2 style="margin-top:2rem">Ta sama robota w innych miastach</h2>
  <div class="city-links">${others
    .map((c) => {
      const q = unitPrice(w.id, c.coef, 1, w.perCm ? 5 : 1);
      return `<a href="${R}${cat.slug}/${slugify(w.name)}/${c.slug}/">${c.name} ${money(Math.round(q.labour + q.material))} zł</a>`;
    })
    .join('')}</div>
</div></section>`,
    jsonLd: [
      faqLd(faq),
      {
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: `${w.name} ${city.loc}`,
        serviceType: cat.name,
        areaServed: { '@type': 'City', name: city.name },
        url: SITE.url(path),
        description: `Orientacyjna cena ${city.loc}: od ${money(Math.round(t * (1 - spread)))} do ${money(Math.round(t * (1 + spread)))} zł za ${u}. Stawki modelowane na podstawie cenników; nie są ofertą wykonawcy.`,
      },
    ],
    script: `const W = ${JSON.stringify({ labour: w.labour, material: w.material, perCm: !!w.perCm })};
const COEF = ${city.coef};
(function(){
  const f = document.getElementById('calc');
  const out = document.querySelector('[data-out]');
  const note = document.querySelector('[data-out-note]');
  bindForm(f, () => {
    const v = readForm(f);
    const cm = W.perCm ? (v.cm || 1) : 1;
    const lab = W.labour * COEF * (v.qty || 0);
    const mat = W.material * cm * (1 + (COEF - 1) * 0.2) * (v.qty || 0);
    out.innerHTML = F(R(lab + mat)) + ' <small>PLN</small>';
    note.textContent = W.material
      ? 'Robocizna ' + F(R(lab)) + ' zł, materiał ' + F(R(mat)) + ' zł.'
      : 'Sama robocizna, bez kosztu materiału.';
  });
})();`,
  });
}

/* ---------- strona kategorii ---------- */

export function categoryPage({ cat, works, units, unitPrice, podlinkuj = (x) => x }) {
  // Grupujemy tylko porównywalne jednostki, wylewki mają odrębny zakres 5 cm.
  const groups = new Map();
  const dane = works.map(w => {
    const p = unitPrice(w.id, 1, 1, w.perCm ? 5 : 1);
    const total = p.labour + p.material;
    const key = w.unit + (w.perCm ? '-5cm' : '');
    const label = units[w.unit].name + (w.perCm ? ' (warstwa 5 cm)' : '');
    const row = { w, p, total };
    if (!groups.has(key)) groups.set(key, { label, rows: [] });
    groups.get(key).rows.push(row);
    return row;
  });
  const price = n => money(Math.round(n)) + ' zł';
  const tabele = [...groups.entries()].map(([key, group]) => {
    const totals = group.rows.map(row => row.total);
    const min = Math.min(...totals), max = Math.max(...totals);
    const range = min === max ? price(min) : money(Math.round(min)) + '–' + price(max);
    return `<section class="category-price-group" aria-labelledby="unit-${key}">
      <h3 id="unit-${key}" style="margin:1.4rem 0 .4rem">Stawki za ${group.label}</h3>
      <p class="section-note">${group.rows.length} ${odmien(group.rows.length, 'pozycja', 'pozycje', 'pozycji')} · ${group.rows.length > 1 ? 'Zakres stawek: ' : 'Stawka: '}<strong>${range}</strong></p>
      <div class="board-wrap" tabindex="0" role="region" aria-label="Cennik za ${group.label}"><table class="board category-price-table">
        <thead><tr><th scope="col" data-sort="off">Robota</th><th scope="col">Robocizna</th><th scope="col">Materiały</th><th scope="col">Razem</th></tr></thead>
        <tbody>${group.rows.map(({ w, p, total }) => `<tr><td data-v="${w.name}"><a href="${R}${cat.slug}/${slugify(w.name)}/">${w.name}</a></td>
          <td class="num" data-v="${p.labour}">${price(p.labour)}</td>
          <td class="num" data-v="${p.material}">${p.material > 0 ? price(p.material) : '—'}</td>
          <td class="num" data-v="${total}"><b>${price(total)}</b></td></tr>`).join('')}</tbody>
      </table></div>
    </section>`;
  }).join('');
  return layout({
    title: tytul(`${cat.name} - cennik robót ${YEAR}`),
    // opis kategorii bywa dlugi, wiec ogon doklejamy tylko wtedy, gdy calosc miesci sie w snippecie
    description: (() => {
      const baza = cat.lead;
      const ogon = ' Stawki w Polsce, robocizna i materiał osobno.';
      return (baza + ogon).length <= 160 ? baza + ogon : baza;
    })(),
    path: `/uslugi/${cat.slug}/`,
    breadcrumb: [
      { name: 'Cennik', path: '/' },
      { name: 'Usługi', path: '/uslugi/' },
      { name: cat.name },
    ],
    body: `
<section><div class="wrap">
  <h1>${ikona(cat.id)} ${cat.name}</h1>
  <p class="lede">${cat.lead}</p>
  ${grafikaKategorii(cat)}
  ${cat.id === 'floor' ? `<p class="krok-cena">Odnawiasz drewnianą podłogę? <a href="${R}kalkulator/cyklinowanie-parkietu/">Oblicz koszt cyklinowania i lakierowania parkietu</a>.</p>` : ''}
  ${['finish','okna'].includes(cat.id) ? `<p class="krok-cena">Wymieniasz drzwi? <a href="${R}kalkulator/montaz-drzwi/">Oblicz koszt montażu drzwi</a> i dodaj cenę zakupu.</p>` : ''}
  ${cat.id === 'instalacje' ? `<p class="krok-cena">Planujesz wymianę ogrzewania? <a href="${R}kalkulator/modernizacja-ogrzewania/">Oblicz koszt modernizacji ogrzewania</a> i dodaj własną cenę urządzeń.</p>` : ''}
  ${cat.id === 'balkon' ? `<p class="krok-cena">Porównaj drewno i kompozyt: <a href="${R}kalkulator/taras/">oblicz koszt tarasu</a> wraz z legarami.</p>` : ''}
  ${cat.id === 'walls' ? `<p class="krok-cena">Planujesz sufit podwieszany lub ściankę działową? <a href="${R}kalkulator/zabudowa-gk/">Oblicz koszt zabudowy GK</a> z wykończeniem.</p>` : ''}
  ${cat.id === 'demont' ? `<p class="krok-cena">Planujesz rozbiórkę przed remontem? <a href="${R}kalkulator/demontaz-i-wywoz-gruzu/">Oblicz koszt demontażu i wywozu gruzu</a> w wybranym mieście.</p>` : ''}
  ${cat.id === 'plumbing' ? `<p class="krok-cena">Planujesz prace hydrauliczne? <a href="${R}kalkulator/instalacja-wod-kan/">Oblicz koszt instalacji wod-kan i montażu urządzeń</a> w wybranym mieście.</p>` : ''}
  ${cat.id === 'electric' ? `<p class="krok-cena">Planujesz instalację? <a href="${R}kalkulator/instalacja-elektryczna/">Oblicz koszt punktów, rozdzielnicy i pozostałych prac</a> w wybranym mieście.</p>` : ''}
  ${cat.id === 'floor' ? `<p class="krok-cena">Planujesz wymianę podłogi? <a href="${R}kalkulator/panele-podlogowe/">Oblicz koszt paneli, deski i listew</a> wraz z przygotowaniem podłoża.</p>` : ''}
  ${(() => {
    const uzyteWKategorii = new Set();
    return (cat.opis || [])
      .map((a, i) => `<p class="${i === 0 ? 'kat-wstep' : 'section-note'}">${podlinkuj(a, uzyteWKategorii)}</p>`)
      .join('');
  })()}

  <h2 style="margin-top:2rem">Stawki w tej kategorii</h2>
  <p class="section-note">Orientacyjne stawki bazowe dla Polski, pogrupowane według jednostki rozliczeniowej. Kliknij nagłówek kolumny cenowej, aby posortować pozycje w danej grupie. Znak „—” oznacza, że materiał lub produkt nie jest ujęty w stawce. Na stronie usługi sprawdzisz zakres i ceny w miastach.</p>
  ${tabele}
  ${(() => {
    const valid = dane.filter(x => x.total > 0);
    const avg = valid.length ? Math.round(valid.reduce((s, x) => s + x.p.labour / x.total, 0) / valid.length * 100) : 0;
    const without = dane.filter(x => x.p.material === 0).length;
    return `<h2 style="margin-top:2rem">Ta kategoria w liczbach</h2>
    <div class="cards">
      <div class="card"><h3>Pozycje w cenniku</h3><p class="big">${dane.length}</p><p>Każda pozycja ma własny zakres i jednostkę rozliczenia.</p></div>
      <div class="card"><h3>Udział robocizny</h3><p class="big">${avg}%</p><p>Średnia arytmetyczna udziałów w poszczególnych stawkach, bez ważenia wielkością zlecenia.</p></div>
      <div class="card"><h3>Bez kosztu materiału</h3><p class="big">${without}</p><p>Pozycje, w których baza obejmuje wyłącznie robociznę.</p></div>
    </div>
    <p class="section-note" style="margin-top:1rem">Nie porównuj stawek za metr kwadratowy, metr bieżący, punkt lub sztukę bez przeliczenia ilości. Nawet w tej samej jednostce zakres robót może być różny. Wylewki z ceną zależną od grubości pokazujemy dla warstwy 5 cm.</p>`;
  })()}
</div></section>`,
    script: `document.querySelectorAll('.category-price-table').forEach(bindSort);`,
  });
}

/* ---------- spis wszystkich usług ---------- */

export function servicesIndex({ categories, works, units, unitPrice }) {
  return layout({
    title: `Cennik robót remontowych ${YEAR}: wszystkie usługi`,
    description: 'Pełna lista robót remontowych ze średnimi stawkami: demontaże, tynki, wylewki, płytki, hydraulika, elektryka i wykończenia.',
    path: '/uslugi/',
    breadcrumb: [{ name: 'Cennik', path: '/' }, { name: 'Usługi' }],
    body: `
<section><div class="wrap">
  <h1>Wszystkie roboty</h1>
  <p class="lede">${works.length} pozycji w ${categories.length} kategoriach, każda ze stawką rozbitą na robociznę i materiał oraz cenami w dziesięciu miastach.</p>
  <p class="section-note">Wolisz wszystko na jednej stronie, bez klikania? Zobacz <a href="${R}cennik/">pełne zestawienie</a> z przelicznikiem na miasto albo <a href="${R}struktura-kosztow/">udział robocizny i materiału</a> w każdej pozycji.</p>
  <div class="guide-filter-wrap" role="search">
    <label for="service-filter"><strong>Znajdź usługę w cenniku</strong></label>
    <input type="search" id="service-filter" placeholder="Np. malowanie, montaż drzwi, płytki" autocomplete="off" aria-controls="service-list">
    <p class="guide-search-status" id="service-filter-status" role="status" aria-live="polite">Wszystkie ${works.length} pozycji</p>
  </div>
  <div id="service-list">
  ${categories
    .map((cat) => {
      const list = works.filter((w) => w.cat === cat.id);
      return `<div class="service-category-entry"><div class="service-category-entry-head">
${grafikaKategorii(cat, true)}
<div><h2>${ikona(cat.id)}<a href="${R}uslugi/${cat.slug}/">${cat.name}</a></h2>
<p class="section-note">${cat.lead}</p><p class="service-category-count">${list.length} pozycji w cenniku</p></div>
</div><div class="city-links">${list
        .map((w) => {
          const p = unitPrice(w.id, 1, 1, w.perCm ? 5 : 1);
          return `<a href="${R}${cat.slug}/${slugify(w.name)}/">${w.name} <b>${money(Math.round(p.labour + p.material))} zł/${units[w.unit].name}${w.perCm ? " (5 cm)" : ""}</b></a>`;
        })
        .join('')}</div></div>`;
    })
    .join('')}
  </div>
</div></section>`,
    script: `(function(){
      const input = document.getElementById('service-filter');
      const status = document.getElementById('service-filter-status');
      const list = document.getElementById('service-list');
      if (!input || !status || !list) return;
      const normalize = value => String(value).toLocaleLowerCase('pl-PL').normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').replace(/ł/g, 'l');
      const groups = Array.from(list.querySelectorAll('.service-category-entry')).map(group => ({
        group,
        title: normalize(group.querySelector('h2').textContent),
        links: Array.from(group.querySelectorAll('.city-links a')).map(link => ({link, label: normalize(link.textContent)}))
      }));
      function filter(){
        const tokens = normalize(input.value.trim()).split(/\\s+/).filter(Boolean);
        let total = 0;
        for (const record of groups) {
          let count = 0;
          for (const item of record.links) {
            const match = tokens.every(token => (item.label + ' ' + record.title).includes(token));
            item.link.hidden = !match;
            item.link.style.display = match ? '' : 'none';
            if (match) count++;
          }
          record.group.hidden = count === 0;
          record.group.style.display = count ? '' : 'none';
          total += count;
        }
        status.textContent = total ? 'Liczba wyników: ' + total : 'Brak wyników. Spróbuj wpisać krótszą nazwę usługi.';
      }
      input.addEventListener('input', filter);
      if (input.value) filter();
    })();`,
  });
}
