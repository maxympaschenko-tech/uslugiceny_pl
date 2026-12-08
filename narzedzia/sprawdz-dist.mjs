// Powstrzymuje wdrożenie niepełnego katalogu po wygenerowaniu dist/.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import works from '../src/data/works.json' with { type: 'json' };
import cities from '../src/data/cities.json' with { type: 'json' };
import { PORADNIKI } from '../src/pages-guides.mjs';
import { slugify } from '../src/pages-service.mjs';
import { guideImage } from '../src/photo-guides.mjs';
import { GUIDE_GROUPS } from '../src/guide-groups.mjs';
import { CALCS } from '../src/pages-calc.mjs';
import { Script } from 'node:vm';

const root = 'dist';
const errors = [];
let checkedPages = 0;
let checkedScripts = 0;
const verifiedScripts = new Set();
const scriptCheck = (text, filename) => {
  if (verifiedScripts.has(text)) return;
  verifiedScripts.add(text);
  try { new Script(text, { filename }); checkedScripts++; }
  catch (error) { errors.push('Niepoprawny JavaScript: ' + filename + ': ' + error.message); }
};
const exists = (relative) => {
  if (!existsSync(join(root, relative))) errors.push('Brak pliku: ' + relative);
};
const html = (relative, predicates = []) => {
  exists(relative);
  if (!existsSync(join(root, relative))) return;
  const text = readFileSync(join(root, relative), 'utf8');
  for (const [value, name] of predicates) {
    if (!text.includes(value)) errors.push(relative + ': brak ' + name);
  }
  for (const match of text.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
    const attrs = match[1];
    if (/\bsrc\s*=/i.test(attrs)) continue;
    if (/type\s*=\s*["']application\/ld\+json["']/i.test(attrs)) {
      try { JSON.parse(match[2]); }
      catch (error) { errors.push('Niepoprawne JSON-LD: ' + relative + ': ' + error.message); }
    } else if (!/\btype\s*=/i.test(attrs) || /type\s*=\s*["'](?:text|application)\/javascript["']/i.test(attrs)) {
      scriptCheck(match[2], relative);
    }
  }
  checkedPages++;
};

html('index.html', [
  ['class="home-media-guides"', 'ilustrowanej galerii poradników'],
  ['class="home-media-categories"', 'ilustrowanej galerii usług'],
]);
html('sprawdz-oferte/index.html', [
  ['name="standard"', 'standardu wyceny pojedynczej roboty'],
  ['name="zakres"', 'zakresu robocizny i materiału'],
  ['name="kwota"', 'kwoty oferty'],
  ['name="suma"', 'kwoty całej wyceny'],
  ['data-widelki', 'graficznych widełek modelowych'],
  ['Różnica kwotowa', 'różnicy kwotowej'],
  ['Materiały w wybranym zakresie', 'rozdzielenia materiałów'],
  ['const LEVELS =', 'współczynników standardu'],
]);
html('porownaj-miasta/index.html', [
  ['name="area"', 'wyboru metrażu'],
  ['name="level"', 'wyboru standardu'],
  ['id="city-swap"', 'zamiany miast'],
  ['id="city-price-search"', 'wyszukiwarki usług'],
  ['id="city-price-category"', 'filtra kategorii'],
  ['id="city-price-unit"', 'filtra jednostek'],
  ['data-budget-delta', 'różnicy kwotowej budżetu'],
  ['data-copy', 'kopiowania linku'],
]);
html('cennik/index.html', [
  ['id="szukaj-w-cenniku"', 'wyszukiwarki cennika'],
  ['id="cennik-category"', 'filtra kategorii'],
  ['id="cennik-unit"', 'filtra jednostek'],
  ['id="cennik-reset"', 'resetu filtrów'],
  ['data-unit="m2-5cm"', 'oddzielnej jednostki wylewki 5 cm'],
  ['data-export-csv', 'eksportu CSV'],
  ...works.categories.map(category => ['data-cennik-group="' + category.id + '"', 'grupy ' + category.name]),
]);
html('uslugi/index.html', [
  ['id="service-filter"', 'wyszukiwarki usług'],
  ['id="service-filter-status"', 'licznika wyników usług'],
]);
html('kalkulator/demontaz-i-wywoz-gruzu/index.html', [
  ...["tynki","plytki","scianki","podloga","tapety","gruz"].map(name => ['name="' + name + '"', 'pola ' + name]),
  ['class="calc-city-example"', 'przykładów miejskich'],
  ['/demontaz-i-wywoz/wywoz-gruzu-z-kontenerem/', 'cennika wywozu'],
]);
html('uslugi/demontaz-i-wywoz/index.html', [['/kalkulator/demontaz-i-wywoz-gruzu/', 'kalkulatora demontażu']]);
html('kalkulator/zabudowa-gk/index.html', [
  ...["sufit","sciana","scianka","gladz","grunt","farba"].map(name => ['name="' + name + '"', 'pola ' + name]),
  ['class="calc-city-example"', 'przykładów miejskich'],
  ['/sciany-i-sufity/sufit-podwieszany-z-gk/', 'cennika sufitu GK'],
  ['/poradnik/sufit-podwieszany-z-plyt-gk-krok-po-kroku/', 'powiązanego poradnika'],
]);
html('poradnik/sufit-podwieszany-z-plyt-gk-krok-po-kroku/index.html', [['/kalkulator/zabudowa-gk/', 'kalkulatora GK']]);
html('uslugi/sciany-i-sufity/index.html', [['/kalkulator/zabudowa-gk/', 'kalkulatora GK']]);
html('kalkulator/taras/index.html', [
  ...['area','material','konstrukcja','balustrada','level'].map(name => ['name="' + name + '"', 'pola ' + name]),
  ['class="calc-city-example"', 'przykładów miejskich'],
  ['/balkony-i-tarasy/montaz-deski-kompozytowej/', 'cennika deski'],
]);
html('uslugi/balkony-i-tarasy/index.html', [['/kalkulator/taras/', 'kalkulatora tarasu']]);
html('balkony-i-tarasy/montaz-deski-tarasowej-z-drewna/warszawa/index.html', [['/kalkulator/taras/?city=warszawa&amp;material=drewno', 'kalkulatora z wyborem drewna']]);
html('kalkulator/modernizacja-ogrzewania/index.html', [
  ...['source','punkty','grzejniki','equipment'].map(name => ['name="' + name + '"', 'pola ' + name]),
  ['data-combined-total', 'budżetu z urządzeniami'],
  ['class="calc-city-example"', 'przykładów miejskich'],
  ['/poradnik/modernizacja-ogrzewania-krok-po-kroku/', 'powiązanego poradnika'],
]);
html('poradnik/modernizacja-ogrzewania-krok-po-kroku/index.html', [['/kalkulator/modernizacja-ogrzewania/', 'kalkulatora ogrzewania']]);
html('uslugi/instalacje-i-klimatyzacja/index.html', [['/kalkulator/modernizacja-ogrzewania/', 'kalkulatora ogrzewania']]);
html('kalkulator/fotowoltaika/index.html', [
  ...['power','equipment'].map(name => ['name="' + name + '"', 'pola ' + name]),
  ['data-combined-total', 'budżetu dodatkowych kosztów'],
  ['Budżet z dodatkowymi kosztami', 'etykiety budżetu PV'],
  ['class="calc-city-example"', 'przykładów miejskich'],
  ['/instalacje-i-klimatyzacja/instalacja-fotowoltaiczna/', 'cennika PV'],
]);
html('poradnik/modernizacja-ogrzewania-krok-po-kroku/index.html', [['/kalkulator/fotowoltaika/', 'kalkulatora PV']]);
html('kalkulator/montaz-drzwi/index.html', [
  ...['wewn','zewn','equipment'].map(name => ['name="' + name + '"', 'pola ' + name]),
  ['data-combined-total', 'budżetu zakupu i montażu'],
  ['class="calc-city-example"', 'przykładów miejskich'],
  ['/okna-i-drzwi/montaz-drzwi-zewnetrznych/', 'cennika drzwi zewnętrznych'],
  ['/poradnik/montaz-drzwi-wewnetrznych-krok-po-kroku/', 'powiązanego poradnika'],
]);
html('poradnik/montaz-drzwi-wewnetrznych-krok-po-kroku/index.html', [['/kalkulator/montaz-drzwi/', 'kalkulatora drzwi']]);
html('uslugi/stolarka-i-wykonczenia/index.html', [['/kalkulator/montaz-drzwi/', 'kalkulatora drzwi']]);
html('uslugi/okna-i-drzwi/index.html', [['/kalkulator/montaz-drzwi/', 'kalkulatora drzwi']]);
html('okna-i-drzwi/montaz-drzwi-zewnetrznych/warszawa/index.html', [['/kalkulator/montaz-drzwi/?city=warszawa&amp;wewn=0', 'kalkulatora drzwi zewnętrznych']]);
html('kalkulator/cyklinowanie-parkietu/index.html', [
  ['id="level-comparison"', 'porównania standardów'],
  ['data-level-cards', 'kart standardów'],
  ['drawLevelComparison(comparison', 'aktualizacji porównania'],
  ['data-estimate-csv', 'eksportu kosztorysu CSV'],
  ['data-print-estimate-table', 'szczegółowego wydruku'],
  ['data-print-link', 'adresu kosztorysu na wydruku'],
  ['extra: Math.max(0, v.equipment || 0)', 'dopłat w eksporcie CSV'],
  ...['area','trim','level','equipment'].map(name => ['name="' + name + '"', 'pola ' + name]),
  ['data-combined-total', 'budżetu renowacji'],
  ['class="calc-city-example"', 'przykładów miejskich'],
  ['/podlogi/cyklinowanie-i-lakierowanie-parkietu/', 'cennika cyklinowania'],
  ['/poradnik/cyklinowanie-parkietu-i-lakierowanie-krok-po-kroku/', 'powiązanego poradnika'],
]);
html('poradnik/cyklinowanie-parkietu-i-lakierowanie-krok-po-kroku/index.html', [['/kalkulator/cyklinowanie-parkietu/', 'kalkulatora cyklinowania']]);
html('uslugi/podlogi/index.html', [['/kalkulator/cyklinowanie-parkietu/', 'kalkulatora cyklinowania']]);
html('podlogi/cyklinowanie-i-lakierowanie-parkietu/warszawa/index.html', [['/kalkulator/cyklinowanie-parkietu/?city=warszawa', 'regionalnego kalkulatora cyklinowania']]);
html('kalkulatory/index.html', [
  ['id="calc-filter"', 'wyszukiwarki kalkulatorów'],
  ['id="calc-category"', 'filtra kategorii'],
  ['id="calc-reset"', 'resetu filtrów'],
  ['id="calc-filter-status"', 'licznika wyników'],
  ['data-calc-group=', 'grup kalkulatorów'],
  ['data-calc-card', 'kart kalkulatorów'],
  ...CALCS.map(c => ['/kalkulator/' + c.slug + '/', 'karty ' + c.slug]),
  ['/kalkulator/cyklinowanie-parkietu/', 'odnośnika do kalkulatora cyklinowania'],
  ['/kalkulator/montaz-drzwi/', 'odnośnika do kalkulatora drzwi'],
  ['/kalkulator/fotowoltaika/', 'odnośnika do kalkulatora PV'],
  ['/kalkulator/modernizacja-ogrzewania/', 'odnośnika do kalkulatora ogrzewania'],
  ['/kalkulator/taras/', 'odnośnika do kalkulatora tarasu'],
  ['/kalkulator/zabudowa-gk/', 'odnośnika do kalkulatora GK'],
  ['/kalkulator/demontaz-i-wywoz-gruzu/', 'odnośnika do kalkulatora demontażu'],
  ['/kalkulator/panele-podlogowe/', 'odnośnika do kalkulatora podłóg'],
  ['/kalkulator/instalacja-elektryczna/', 'odnośnika do kalkulatora instalacji elektrycznej'],
  ['/kalkulator/instalacja-wod-kan/', 'odnośnika do kalkulatora hydrauliki'],
]);
html('kalkulator/instalacja-wod-kan/index.html', [
  ...['punkty', 'wanny', 'kabiny', 'odplywy', 'wc', 'umywalki', 'baterie', 'pralki', 'grzejniki'].map(name => ['name="' + name + '"', 'pola ' + name]),
  ['/hydraulika/punkt-wodno-kanalizacyjny/', 'odnośnika do cennika punktów wod-kan'],
]);
html('uslugi/hydraulika/index.html', [
  ['/kalkulator/instalacja-wod-kan/', 'kalkulatora hydrauliki'],
]);
html('hydraulika/punkt-wodno-kanalizacyjny/warszawa/index.html', [
  ['/kalkulator/instalacja-wod-kan/?city=warszawa', 'kalkulatora z wybranym miastem'],
]);
html('kalkulator/instalacja-elektryczna/index.html', [
  ['name="punkty"', 'liczby punktów'],
  ['name="bruzdy"', 'długości bruzd'],
  ['name="rozdzielnice"', 'liczby rozdzielnic'],
  ['name="lampy"', 'liczby opraw'],
  ['name="ogrzewanie"', 'powierzchni ogrzewania'],
  ['/elektryka/punkt-elektryczny/', 'odnośnika do cennika punktów'],
]);
html('uslugi/elektryka/index.html', [
  ['/kalkulator/instalacja-elektryczna/', 'kalkulatora instalacji elektrycznej'],
]);
html('elektryka/punkt-elektryczny/warszawa/index.html', [
  ['/kalkulator/instalacja-elektryczna/?city=warszawa', 'kalkulatora z wybranym miastem'],
]);
html('kalkulator/panele-podlogowe/index.html', [
  ['name="finish"', 'wyboru okładziny'],
  ['name="trim"', 'długości listew'],
  ['name="demont"', 'opcji demontażu'],
  ['name="poziom"', 'opcji wyrównania podłoża'],
  ['/podlogi/montaz-paneli-podlogowych/', 'odnośnika do stawki montażu paneli'],
]);
html('uslugi/podlogi/index.html', [
  ['/kalkulator/panele-podlogowe/', 'odnośnika do kalkulatora podłóg'],
]);
html('podlogi/montaz-paneli-podlogowych/warszawa/index.html', [
  ['/kalkulator/panele-podlogowe/?city=warszawa&amp;finish=panele', 'kalkulatora z wybranym miastem i okładziną'],
]);
html('podlogi/montaz-deski-podlogowej/index.html', [
  ['/kalkulator/panele-podlogowe/?finish=parkiet', 'kalkulatora z wybraną deską'],
]);
html('poradnik/index.html', [
  ['class="guide-topics"', 'nawigacji tematycznej'],
  ['class="cards guide-topic-cards"', 'kart tematycznych'],
  ['id="guide-search"', 'wyszukiwarki poradników'],
]);
for (const slug of ['instalacja-wod-kan', 'instalacja-elektryczna', 'panele-podlogowe']) {
  html('kalkulator/' + slug + '/index.html', [
    ['class="calc-city-example"', 'tabeli porównawczej miast'],
    ...cities.map(city => ['/kalkulator/' + slug + '/?city=' + city.slug + '&amp;', 'przykładu kosztorysu dla ' + city.name]),
  ]);
}
const calculatorGuidePairs = {
  'fotowoltaika': ['ile-kosztuje-fotowoltaika-4-6-10-kwp'],
  'taras': ['taras-drewniany-czy-kompozytowy'],
  'instalacja-wod-kan': ['instalacja-wodno-kanalizacyjna-krok-po-kroku', 'remont-lazienki-krok-po-kroku', 'remont-kuchni-krok-po-kroku'],
  'instalacja-elektryczna': ['jak-wycenic-instalacje-elektryczna', 'instalacja-elektryczna-krok-po-kroku', 'wykonczenie-mieszkania-krok-po-kroku'],
  'panele-podlogowe': ['wymiana-starej-podlogi-krok-po-kroku', 'ukladanie-paneli-podlogowych-krok-po-kroku', 'montaz-listew-przypodlogowych-krok-po-kroku'],
};
for (const [calculator, guides] of Object.entries(calculatorGuidePairs)) {
  html('kalkulator/' + calculator + '/index.html', [
    ['class="guide-related"', 'sekcji ilustrowanych poradników'],
    ...guides.flatMap(slug => [
      ['/poradnik/' + slug + '/', 'odnośnika do poradnika ' + slug],
      ['/' + guideImage(slug), 'ilustracji poradnika ' + slug],
    ]),
  ]);
  for (const slug of guides) html('poradnik/' + slug + '/index.html', [
    ['/kalkulator/' + calculator + '/', 'odnośnika zwrotnego do kalkulatora'],
  ]);
}
const assigned = GUIDE_GROUPS.flatMap((group) => group.slugs);
const expected = new Set(PORADNIKI.map((p) => p.slug));
if (assigned.length !== expected.size || new Set(assigned).size !== assigned.length ||
    assigned.some((slug) => !expected.has(slug))) {
  errors.push('Niepełny lub powtórzony podział poradników');
}

for (const category of works.categories) {
  const unitGroups = [...new Set(works.works.filter(w => w.cat === category.id).map(w => w.unit + (w.perCm ? '-5cm' : '')))];
  html('uslugi/' + category.slug + '/index.html', [
    ['class="board category-price-table"', 'tabeli rozbicia kosztów'],
    ['Robocizna</th>', 'kolumny robocizny'],
    ['Materiały</th>', 'kolumny materiałów'],
    ...unitGroups.map(key => ['id="unit-' + key + '"', 'odrębnej grupy jednostek ' + key]),
  ]);
  exists('assets/category/' + category.id + '.svg');
}
for (const guide of PORADNIKI) {
  html('poradnik/' + guide.slug + '/index.html', [
    ['/assets/media/' + guide.slug + '.svg', 'technicznej ilustracji'],
    ['class="guide-related"', 'powiązanych poradników'],
  ]);
  exists('assets/media/' + guide.slug + '.svg');
  exists(guideImage(guide.slug));
}

for (const item of works.works) {
  const category = works.categories.find((c) => c.id === item.cat);
  if (!category) {
    errors.push('Brak kategorii: ' + item.id);
    continue;
  }
  const path = category.slug + '/' + slugify(item.name) + '/';
  exists(path + 'index.html');
  for (const city of cities) exists(path + city.slug + '/index.html');
}
html('podlogi/wylewka-cementowa/index.html', [
  ['class="service-cost-chart"', 'podziału robocizny i materiałów'],
]);
html('podlogi/wylewka-cementowa/warszawa/index.html', [
  ['class="service-cost-chart"', 'miejskiego podziału ceny'],
]);

for (const path of ['kalkulator/remont-mieszkania/index.html', 'kalkulator/lazienka/index.html', 'koszt-remontu/30-m2/index.html', 'koszt-remontu/50-m2/index.html']) {
  html(path, [
    ['id="level-comparison"', 'porównania standardów'],
    ['bindLevelComparison(comparison, f)', 'obsługi wyboru standardu'],
    ['drawLevelComparison(comparison, W, L, coef, level.id, 0, cityName)', 'aktualizacji porównania'],
  ]);
}
html('moje-kosztorysy/index.html', [
  ['noindex, follow','prywatnego widoku bez indeksowania'],
  ['data-saved-overview-list','listy zapisów'],
  ['data-saved-sort','sortowania'],
  ['data-saved-view','wyboru widoku'],
  ['data-saved-table','tabeli porównawczej'],
  ['data-saved-csv','eksportu porównania CSV'],
  ['data-saved-import-trigger','przycisku importu kopii'],
  ['data-saved-import-file','pola wyboru pliku CSV'],
  ['bindSavedOverview(', 'obsługi zapisów'],
]);
html('kalkulatory/index.html', [['/moje-kosztorysy/','odnośnika do zapisanych kosztorysów']]);
const calculatorSlugs = [...new Set(['remont-mieszkania', 'lazienka', 'wylewka', ...CALCS.map(calc => calc.slug)])];
for (const slug of calculatorSlugs) html('kalkulator/' + slug + '/index.html', slug === 'materialy' ? [] : [
  ['data-reserve-rate', 'wyboru rezerwy'],
  ['data-reserve-total', 'budżetu z rezerwą'],
  ['data-saved-estimates', 'lokalnych zapisów'],
  ['data-save-estimate', 'przycisku zapisu kosztorysu'],
]);
exists('assets/kalkulator.js');
if (existsSync(join(root, 'assets/kalkulator.js'))) scriptCheck(readFileSync(join(root, 'assets/kalkulator.js'), 'utf8'), 'assets/kalkulator.js');
exists('sitemap.xml');
exists('robots.txt');
exists('stan-wdrozenia.json');
if (existsSync(join(root, 'sitemap.xml'))) {
  const xml = readFileSync(join(root, 'sitemap.xml'), 'utf8');
  if (!xml.includes('xmlns:image=') || !xml.includes('<image:image>')) {
    errors.push('Sitemap bez ilustracji');
  }
}
if (existsSync(join(root, 'stan-wdrozenia.json'))) {
  const release = JSON.parse(readFileSync(join(root, 'stan-wdrozenia.json'), 'utf8'));
  if (!/^[a-f0-9]{16}$/.test(release.build_id)) errors.push('Niepoprawny identyfikator wydania');
  if (release.total_services !== works.works.length || release.guide_count !== PORADNIKI.length || release.calculator_count !== calculatorSlugs.length || release.city_count !== cities.length || release.category_count !== works.categories.length) {
    errors.push('Niezgodne liczniki pliku stanu wdrożenia');
  }
}
if (errors.length) {
  for (const err of errors) console.error('BŁĄD BUILD: ' + err);
  process.exitCode = 1;
} else {
  console.log('Wynik dist OK: ' + (3 + works.categories.length + PORADNIKI.length + works.works.length * (cities.length + 1))
    + ' stron głównych/katalogowych/cenowych, ' + checkedPages + ' stron sprawdzonych treścią, ' + checkedScripts + ' unikatowych skryptów JavaScript.');
}
