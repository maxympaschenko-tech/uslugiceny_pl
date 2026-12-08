// Proste kalkulatory jednego zakresu robót: malowanie, płytki, gładzie.
// Każdy dostaje własny adres, bo każdy odpowiada na inne zapytanie w wyszukiwarce.
// Silnik wyceny jest wspólny, różni się tylko formularz i sposób liczenia ilości.
import { layout, estimateSheet, levelComparisonPanel, calcScript, field, select, check, money } from './templates.mjs';
import { SITE } from './config.mjs';
import { guideImage } from './photo-guides.mjs';

const R = SITE.root;
// Rok przy cenach odnosi się do potwierdzonej kalibracji danych,
// nie zmienia się automatycznie 1 stycznia bez nowych źródeł.
const YEAR = Number(SITE.updated.slice(0, 4)) || new Date().getFullYear();

export const CALCS = [
  {
    slug: 'cyklinowanie-parkietu',
    manualBudget: true,
    manualBudgetLabels: {
      title: 'Budżet renowacji parkietu',
      base: 'Renowacja i listwy według modelu',
      extra: 'Dodatkowe prace z własnej oferty',
      note: 'Naprawy i inne dodatkowe pozycje wyceń osobno.',
      filled: 'Łączny budżet obejmuje wpisaną kwotę dodatkową. Nie naliczaj ponownie prac ujętych powyżej.',
      empty: 'Nie doliczono prac dodatkowych. Sprawdź stan parkietu i zakres oferty.'
    },
    h1: 'Kalkulator cyklinowania i lakierowania parkietu',
    title: `Kalkulator cyklinowania parkietu ${YEAR}: koszt renowacji`,
    desc: 'Oblicz koszt cyklinowania i lakierowania parkietu, nowych listew oraz dodatkowych napraw. Porównaj robociznę i materiały w 10 miastach.',
    lede: 'Podaj powierzchnię drewnianej podłogi, długość nowych listew i miasto. Dodaj osobno koszt napraw z oferty wykonawcy, aby zaplanować budżet renowacji.',
    cityExample: {"label":"Cyklinowanie i lakierowanie 25 m² parkietu oraz montaż 18 mb listew","params":{"area":25,"trim":18,"level":"standard","equipment":0},"lines":[["cyklinowanie",25],["listwy",18]],"note":"Bez napraw uszkodzonych klepek, demontażu starych listew i innych prac dodatkowych."},
    relatedPrices: [['podlogi/cyklinowanie-i-lakierowanie-parkietu/', 'Cyklinowanie i lakierowanie parkietu'], ['podlogi/montaz-listew-przypodlogowych/', 'Montaż listew przypodłogowych']],
    relatedGuides: [
      ['cyklinowanie-parkietu-i-lakierowanie-krok-po-kroku', 'Cyklinowanie i lakierowanie parkietu krok po kroku', 'Oceń stan drewna i uzgodnij zakres renowacji.'],
      ['montaz-listew-przypodlogowych-krok-po-kroku', 'Montaż listew przypodłogowych', 'Zaplanuj wykończenie krawędzi po renowacji.']
    ],
    kontekst: [
      ['Jak policzyć koszt renowacji','Bazowa stawka portalu z sierpnia 2026 r. wynosi 66 zł/m², w tym 52 zł robocizny i 14 zł materiałów. Dla 25 m² daje to 1650 zł. Jeżeli montujesz 18 mb nowych listew po 41 zł/mb, bazowy koszt wynosi 2388 zł. Wybierz miasto i standard, aby przeliczyć model.'],
      ['Czy parkiet nadaje się do cyklinowania?','Fachowiec powinien ocenić grubość warstwy użytkowej, wcześniejsze renowacje, stabilność klepek i stan podłoża. Nie każdą podłogę można bezpiecznie szlifować. Kalkulator nie rozstrzyga, czy renowacja jest możliwa.'],
      ['Co obejmuje stawka','Model zawiera cyklinowanie i lakierowanie w jednej pozycji. Uzgodnij z wykonawcą przygotowanie powierzchni, liczbę warstw i rodzaj powłoki. Olejowanie, wymiana klepek, naprawy, usunięcie starych listew oraz wywóz odpadów nie są osobnymi stawkami tego modelu. Dodaj tylko ich uzgodnioną cenę, jeśli nie są już w ofercie.'],
      ['Jak porównać oferty','Porównaj ten sam metraż, zakres i sposób uwzględnienia podatku. Sprawdź zabezpieczenie pomieszczeń, dostęp do podłogi, czas schnięcia według instrukcji produktu oraz warunki odbioru. Modelowe stawki nie zastępują oględzin i konkretnej oferty.']
    ],
    faq: [
      ['Ile kosztuje cyklinowanie 25 m²?','Przy bazowej stawce modelowej 66 zł/m² koszt wynosi 1650 zł bez listew i dodatkowych napraw. Miasto i standard zmieniają wynik.'],
      ['Czy lakier jest wliczony?','W modelu pozycja łączy cyklinowanie i lakierowanie oraz zawiera orientacyjny koszt materiałów. Rodzaj produktu i zakres potwierdź w ofercie.'],
      ['Czy można wycenić samo olejowanie?','Nie. Baza zawiera pozycję cyklinowania i lakierowania. Dla innej technologii potrzebna jest odrębna oferta.'],
      ['Czy muszę wymienić listwy?','Nie. Wpisz zero, jeśli pozostają dotychczasowe listwy. W razie wymiany podaj ich rzeczywistą długość.']
    ],
    fields: (opts) => `
      <div class="fields-2">
        ${select({name:'city',label:'Miasto',options:opts})}
        ${select({name:'level',label:'Standard cenowy',options:[{v:'ekonom',t:'Ekonomiczny'},{v:'standard',t:'Standardowy',sel:true},{v:'premium',t:'Premium'}]})}
      </div>
      ${field({name:'area',label:'Powierzchnia parkietu',value:25,min:1,max:1000,step:.5,suffix:'m²'})}
      ${field({name:'trim',label:'Nowe listwy przypodłogowe',value:18,min:0,max:1000,step:.5,suffix:'mb'})}
      ${field({name:'equipment',label:'Dodatkowe naprawy — własna wycena',value:0,min:0,max:10000000,step:.01,suffix:'zł',hint:'Tylko prace niewliczone w kosztorys podstawowy.'})}`,
    logic: `
      add('cyklinowanie', v.area || 0);
      add('listwy', v.trim || 0);
      window.__area = 0;
      window.__sub = F(v.area || 0) + ' m² parkietu · ' + F(v.trim || 0) + ' mb listew';`,
  },
  {
    slug: 'montaz-drzwi',
    manualBudget: true,
    manualBudgetLabels: {
      title: 'Budżet montażu i zakupu drzwi',
      base: 'Robocizna montażowa według modelu',
      extra: 'Zakup drzwi i pozostałe koszty z oferty',
      note: 'Ceny produktów i dodatkowych prac wpisujesz samodzielnie.',
      filled: 'Łączny budżet obejmuje wpisaną kwotę. Nie doliczaj dwukrotnie montażu.',
      empty: 'Nie wpisano kosztu zakupu drzwi ani prac dodatkowych.'
    },
    h1: 'Kalkulator kosztów montażu drzwi',
    title: `Kalkulator montażu drzwi ${YEAR}: wewnętrzne i zewnętrzne`,
    desc: 'Oblicz koszt montażu drzwi wewnętrznych i zewnętrznych w 10 miastach. Dodaj cenę skrzydeł, ościeżnic oraz dodatkowych prac z własnej oferty.',
    lede: 'Wpisz liczbę drzwi obu rodzajów i wybierz miasto. Porównaj koszt robocizny, a następnie dodaj własną wycenę zakupu i pozostałych prac.',
    cityExample: {"label":"Montaż 4 drzwi wewnętrznych i 1 drzwi zewnętrznych","params":{"wewn":4,"zewn":1,"equipment":0},"lines":[["montaz_drzwi",4],["drzwi_zewnetrzne",1]],"note":"Tylko robocizna montażowa, bez zakupu drzwi, ościeżnic i dodatkowych prac."},
    relatedPrices: [['stolarka-i-wykonczenia/montaz-drzwi-wewnetrznych/', 'Montaż drzwi wewnętrznych'], ['okna-i-drzwi/montaz-drzwi-zewnetrznych/', 'Montaż drzwi zewnętrznych']],
    relatedGuides: [['montaz-drzwi-wewnetrznych-krok-po-kroku', 'Montaż drzwi wewnętrznych krok po kroku', 'Sprawdź przygotowanie otworu i zakres odbioru.']],
    kontekst: [
      ['Ile kosztuje montaż drzwi?','Stawki bazowe portalu z sierpnia 2026 r. to 280 zł za montaż drzwi wewnętrznych i 420 zł za zewnętrzne. Cztery drzwi wewnętrzne i jedne zewnętrzne dają 1540 zł robocizny przed korektą miejską. Są to wartości modelowe, nie oferty wykonawców.'],
      ['Co doliczyć do zakupu','Spisz cenę skrzydeł, ościeżnic, okuć, klamek, progów i materiałów montażowych. Ustal, które elementy są w komplecie. Wpisz kwotę z własnej oferty tylko za pozycje niewliczone w modelową robociznę.'],
      ['Wymiana starych drzwi','Demontaż, wywóz, przeróbki otworu, naprawy ościeży i malowanie nie są osobnymi stawkami w tym kalkulatorze. Poproś wykonawcę o wycenę tych pozycji. Przy drzwiach zewnętrznych ustal wymagania dotyczące szczelności, bezpieczeństwa i gwarancji z fachowcem.'],
      ['Jak porównywać oferty','Porównaj taki sam zakres i sposób uwzględnienia podatku. Sprawdź, czy cena obejmuje montaż ościeżnicy, regulację i odbiór. Jeśli cena kompletu już zawiera montaż, nie dodawaj pełnej kwoty do modelowego kosztu robocizny.']
    ],
    faq: [
      ['Czy cena obejmuje skrzydło i ościeżnicę?','Nie. Stawki dotyczą robocizny. Zakup produktów i materiały montażowe dodaj z własnej oferty.'],
      ['Czy demontaż starych drzwi jest wliczony?','Nie jako osobna pozycja modelu. Sprawdź, czy wykonawca uwzględnił demontaż, wywóz oraz naprawę otworu.'],
      ['Czy drzwi zewnętrzne kosztują więcej w montażu?','W bazie portalu stawka za ich montaż jest wyższa. Rzeczywista cena zależy od konstrukcji, ciężaru, otworu i zakresu prac.'],
      ['Czy mogę policzyć wyłącznie drzwi wewnętrzne?','Tak. Wpisz zero w polu drzwi zewnętrznych i ustaw liczbę drzwi wewnętrznych.']
    ],
    fields: (opts) => `
      ${select({name:'city',label:'Miasto',options:opts})}
      <div class="fields-2">
        ${field({name:'wewn',label:'Drzwi wewnętrzne',value:4,min:0,max:500,step:1,suffix:'szt.'})}
        ${field({name:'zewn',label:'Drzwi zewnętrzne',value:1,min:0,max:500,step:1,suffix:'szt.'})}
      </div>
      ${field({name:'equipment',label:'Zakup i dodatkowe prace — własna wycena',value:0,min:0,max:10000000,step:.01,suffix:'zł',hint:'Wpisz tylko koszty nieuwzględnione w modelowym montażu.'})}`,
    logic: `
      add('montaz_drzwi', v.wewn || 0);
      add('drzwi_zewnetrzne', v.zewn || 0);
      window.__area = 0;
      window.__sub = F((v.wewn || 0) + (v.zewn || 0)) + ' szt. drzwi · robocizna montażowa';`,
  },
  {
    slug: 'fotowoltaika',
    manualBudget: true,
    manualBudgetLabels: {
      title: 'Budżet z dodatkowymi kosztami',
      base: 'Instalacja PV według modelu',
      extra: 'Dodatkowe koszty z własnej oferty',
      note: 'Dodatkowe pozycje nie są wyceniane przez portal.',
      filled: 'Łączny budżet obejmuje wpisaną kwotę dodatkową. Nie doliczaj elementów ujętych już w modelu.',
      empty: 'Nie doliczono dodatkowych kosztów. Sprawdź pełny zakres oferty.'
    },
    h1: 'Kalkulator kosztów instalacji fotowoltaicznej',
    title: `Kalkulator fotowoltaiki ${YEAR}: koszt instalacji za kWp`,
    desc: 'Oblicz orientacyjny koszt instalacji PV według mocy w kWp, z podziałem na pracę i materiały. Porównaj 10 miast i dodaj koszty z własnej oferty.',
    lede: 'Wpisz planowaną moc instalacji fotowoltaicznej ustaloną z instalatorem. Porównaj koszt modelowy, a osobno dodaj magazyn energii lub inne pozycje z rzeczywistej wyceny.',
    priceUnit: 'kWp',
    cityExample: {"label":"Instalacja fotowoltaiczna o mocy 6 kWp","params":{"power":6,"equipment":0},"lines":[["fotowoltaika",6]],"note":"Bez magazynu energii, dodatkowych robót i dotacji."},
    relatedPrices: [['instalacje-i-klimatyzacja/instalacja-fotowoltaiczna/', 'Instalacja fotowoltaiczna']],
    relatedGuides: [
      ['ile-kosztuje-fotowoltaika-4-6-10-kwp', 'Ile kosztuje fotowoltaika 4, 6 i 10 kWp?', 'Porównaj trzy moce, zakres ofert i dodatkowe koszty.'],
      ['modernizacja-ogrzewania-krok-po-kroku', 'Modernizacja ogrzewania krok po kroku', 'Zaplanuj inwestycje energetyczne w domu jako osobne zakresy prac.']
    ],
    kontekst: [
      ['Co oznacza kWp?','To jednostka mocy szczytowej instalacji fotowoltaicznej w warunkach znamionowych, a nie ilość energii wytworzonej w ciągu roku. Kalkulator przyjmuje moc podaną przez użytkownika; nie dobiera liczby paneli ani falownika.'],
      ['Przykładowe koszty w modelu','Bazowa stawka z sierpnia 2026 r. wynosi 3500 zł/kWp: 850 zł robocizny oraz 2650 zł materiałów. Dla 4, 6 i 10 kWp oznacza to odpowiednio 14 000, 21 000 i 35 000 zł przed korektą miejską. To model liniowy, nie cennik konkretnej firmy ani gwarantowana cena. Rzeczywiste oferty mogą mieć koszty stałe oraz różny zakres.'],
      ['Jak uwzględnić magazyn energii','Wpisz dodatkową kwotę z oferty obejmującą tylko elementy niewliczone w koszt podstawowy, np. magazyn energii lub dopłatę do innego zakresu. Jeżeli oferta dotyczy kompletnej instalacji, nie dodawaj jej pełnej wartości do wyniku. Kwota dodatkowa nie podlega korekcie miejskiej.'],
      ['Czego kalkulator nie oblicza','Wynik nie prognozuje produkcji energii, okresu zwrotu, dotacji ani rachunków. Dobór urządzeń, ocenę dachu, zabezpieczenia, przyłączenie i wymagania formalne ustal z odpowiednim fachowcem. Przed porównaniem ofert sprawdź, czy mają ten sam zakres i sposób uwzględnienia podatku.']
    ],
    faq: [
      ['Ile kosztuje instalacja 6 kWp?','Przy bazowej stawce 3500 zł/kWp model daje 21 000 zł bez dodatkowych pozycji. Wybierz miasto, aby zastosować współczynnik regionalny.'],
      ['Czy magazyn energii jest w cenie?','Nie w podstawowej stawce. Wpisz dodatkowy koszt magazynu z własnej oferty, jeżeli nie jest już ujęty w porównywanym zakresie.'],
      ['Czy kalkulator dobiera moc fotowoltaiki?','Nie. Moc należy ustalić na podstawie warunków budynku, zużycia i oceny instalatora.'],
      ['Czy od wyniku odjęto dotację?','Nie. Kalkulator pokazuje orientacyjny koszt inwestycji bez odliczania dotacji lub ulg.']
    ],
    fields: (opts) => `
      ${select({name:'city',label:'Miasto',options:opts})}
      ${field({name:'power',label:'Planowana moc instalacji',value:6,min:.1,max:100,step:.1,suffix:'kWp'})}
      ${field({name:'equipment',label:'Dodatkowe koszty — własna wycena',value:0,min:0,max:10000000,step:.01,suffix:'zł',hint:'Np. magazyn energii lub prace dodatkowe, tylko poza zakresem podstawowym.'})}`,
    logic: `
      add('fotowoltaika', v.power || 0);
      window.__area = v.power || 0;
      window.__sub = F(v.power || 0) + ' kWp · instalacja fotowoltaiczna';`,
  },
  {
    slug: 'modernizacja-ogrzewania',
    manualBudget: true,
    h1: 'Kalkulator kosztów modernizacji ogrzewania',
    title: `Kalkulator modernizacji ogrzewania ${YEAR}: pompa ciepła i kocioł`,
    desc: 'Oszacuj montaż pompy ciepła lub wymianę kotła, punkty C.O. i montaż grzejników. Dodaj własną wycenę urządzeń; porównaj 10 miast.',
    lede: 'Porównaj koszt robót instalacyjnych w swoim mieście. Wpisz osobno kwotę za urządzenia z oferty dostawcy, aby oszacować łączny budżet bez zgadywania ich cen.',
    cityExample: {"label":"Montaż pompy ciepła, 6 punktów C.O. i 6 grzejników","params":{"source":"pompa","punkty":6,"grzejniki":6,"equipment":0},"lines":[["pompa_ciepla",1],["instalacja_co",6],["grzejnik",6]],"note":"Wyłącznie montaż i materiały instalacyjne według modelu, bez zakupu urządzeń i grzejników."},
    relatedPrices: [["instalacje-i-klimatyzacja/montaz-pompy-ciepla-powietrznej/","Montaż pompy ciepła powietrznej"],["instalacje-i-klimatyzacja/wymiana-kotla-gazowego/","Wymiana kotła gazowego"],["instalacje-i-klimatyzacja/punkt-instalacji-centralnego-ogrzewania/","Punkt instalacji centralnego ogrzewania"],["hydraulika/montaz-grzejnika/","Montaż grzejnika"]],
    relatedGuides: [
      ['modernizacja-ogrzewania-krok-po-kroku', 'Modernizacja ogrzewania krok po kroku', 'Zaplanuj zakres instalacji, dobór urządzeń przez fachowca i odbiór.']
    ],
    kontekst: [
      ['Montaż to nie cena urządzenia','Stawki modelowe obejmują robociznę i przewidziane w bazie materiały instalacyjne. Cena samej pompy, kotła i grzejników nie jest automatycznie doliczana. Wpisz sumę zakupu urządzeń z rzeczywistej oferty, bez pozycji już zawartych w kosztorysie. Kwota ta nie podlega współczynnikowi miasta.'],
      ['Punkty C.O. i grzejniki','Liczbę punktów instalacji uzgodnij z wykonawcą. Montaż grzejników jest odrębną pozycją; nie dodawaj go, jeśli został już rozliczony w cenie punktu. Jeśli wymieniasz tylko grzejniki, wybierz wariant bez wymiany źródła ciepła.'],
      ['Zakres i dobór urządzeń','Kalkulator nie dobiera mocy, temperatur, zabezpieczeń ani sposobu podłączenia instalacji. Nie ocenia też możliwości stosowania kotła w danej lokalizacji. Dobór urządzeń, obowiązujące wymagania, prace gazowe i elektryczne, odbiór oraz uruchomienie pozostaw uprawnionym fachowcom. Koszty projektu, prac dodatkowych i dokumentacji ustal osobno.']
    ],
    faq: [
      ['Czy cena pompy ciepła jest wliczona?','Nie automatycznie. Podaj kwotę zakupu urządzeń z własnej oferty. Wynik pokaże ją osobno od modelowego kosztu montażu.'],
      ['Czy kalkulator oblicza oszczędności energii?','Nie. To budżet inwestycji, a nie prognoza zużycia energii ani opłacalności.'],
      ['Czy można policzyć tylko montaż grzejników?','Tak. Wybierz bez wymiany źródła ciepła i wpisz liczbę grzejników oraz ewentualnych punktów C.O.'],
      ['Czy kalkulator uwzględnia dotacje?','Nie. Nie odejmuje dotacji ani ulg. Sprawdź aktualne warunki programu i uprawnienia niezależnie od kosztorysu.']
    ],
    fields: (opts) => `
      ${select({name:'city',label:'Miasto',options:opts})}
      ${select({name:'source',label:'Zakres wymiany źródła ciepła',options:[{v:'pompa',t:'Montaż pompy ciepła'},{v:'kociol',t:'Wymiana kotła gazowego'},{v:'bez',t:'Bez wymiany źródła ciepła'}]})}
      <div class="fields-2">
        ${field({name:'punkty',label:'Punkty C.O. rozliczane osobno',value:6,min:0,max:1000,step:1,suffix:'pkt'})}
        ${field({name:'grzejniki',label:'Montaż grzejników',value:6,min:0,max:1000,step:1,suffix:'szt.'})}
      </div>
      ${field({name:'equipment',label:'Zakup urządzeń — własna wycena',value:0,min:0,max:10000000,step:.01,suffix:'zł',hint:'0 = nie uwzględniam zakupu. Wpisz sumę z oferty dostawcy.'})}`,
    logic: `
      if (v.source === 'pompa') add('pompa_ciepla', 1);
      if (v.source === 'kociol') add('kociol_gazowy', 1);
      add('instalacja_co', v.punkty || 0);
      add('grzejnik', v.grzejniki || 0);
      window.__area = 0;
      window.__sub = 'Modernizacja ogrzewania · montaż i materiały instalacyjne';`,
  },
  {
    slug: 'taras',
    h1: 'Kalkulator kosztów tarasu drewnianego i kompozytowego',
    title: `Kalkulator tarasu ${YEAR}: drewno, kompozyt i legary`,
    desc: 'Oblicz koszt tarasu z deski drewnianej lub kompozytowej, podkonstrukcji i montażu balustrady. Porównaj ceny pracy i materiałów w 10 miastach.',
    lede: 'Podaj powierzchnię tarasu, wybierz rodzaj deski i zdecyduj, czy potrzebujesz nowej podkonstrukcji. Kosztorys rozdzieli robociznę i materiały.',
    cityExample: {"label":"20 m² tarasu z deski kompozytowej na legarach","params":{"area":20,"material":"kompozyt","konstrukcja":1,"balustrada":0,"level":"standard"},"lines":[["konstrukcja_tarasu",20],["deska_kompozytowa",20]],"note":"Bez zakupu balustrady, przygotowania podłoża i dodatkowych elementów."},
    relatedPrices: [["balkony-i-tarasy/podkonstrukcja-tarasu-z-legarami/","Podkonstrukcja tarasu z legarami"],["balkony-i-tarasy/montaz-deski-kompozytowej/","Montaż deski kompozytowej"],["balkony-i-tarasy/montaz-deski-tarasowej-z-drewna/","Montaż deski tarasowej z drewna"],["balkony-i-tarasy/montaz-balustrady/","Montaż balustrady"]],
    relatedGuides: [
      ['taras-drewniany-czy-kompozytowy', 'Taras drewniany czy kompozytowy?', 'Porównaj zakres, koszt montażu i materiały dla 20 m².'],
      ['remont-balkonu-krok-po-kroku','Remont balkonu krok po kroku','Przeczytaj o ocenie podłoża i odwodnieniu, jeśli planujesz taras na istniejącej płycie.']
    ],
    kontekst: [
      ['Jak zmierzyć taras','Podaj powierzchnię netto, na której będą montowane deski. Przy nieregularnym kształcie podziel rzut na prostsze figury. Ilość materiału do zakupu, zapas na docinki, profile i pełne opakowania ustal osobno.'],
      ['Drewno czy kompozyt?','W bazie cenowej z sierpnia 2026 r. stawka za montaż deski drewnianej wraz z modelowym materiałem wynosi 280 zł/m², a za kompozytową 375 zł/m², przed korektą miejską i standardem. Dla 20 m² z podkonstrukcją po 160 zł/m² daje to odpowiednio 8 800 i 10 700 zł. Rzeczywiste oferty zależą od systemu, gatunku i rodzaju deski oraz zakresu montażu.'],
      ['Podkonstrukcja i bezpieczeństwo','Wyłącz koszt legarów tylko wtedy, gdy istniejąca podkonstrukcja została oceniona jako odpowiednia dla wybranego systemu. Projekt podpór, mocowań, odwodnienia, obciążeń i balustrad uzgodnij z fachowcem. Kalkulator nie dobiera rozwiązań konstrukcyjnych.'],
      ['Co nie jest objęte kosztorysem','Wyrównanie gruntu, fundamenty, naprawa i uszczelnienie płyty, schody, dostawa, demontaż, dodatkowe akcesoria i zakup samej balustrady nie są odrębnymi pozycjami tego modelu. Pozycja balustrady dotyczy wyłącznie montażu. Unikaj podwójnego naliczania elementów zawartych już w ofercie.']
    ],
    faq: [
      ['Czy kalkulator obejmuje legary?','Tak, jeśli zaznaczysz nową podkonstrukcję. Jest to odrębna modelowa stawka robocizny i materiałów.'],
      ['Czy wynik obejmuje zakup balustrady?','Nie. Pole długości balustrady uwzględnia tylko koszt montażu; zakup produktu rozlicz osobno.'],
      ['Czy kompozyt zawsze kosztuje więcej niż drewno?','Nie zawsze. Pokazane stawki to orientacyjne wartości z bazy portalu. Różnica między konkretnymi produktami zależy od ich jakości, systemu i zakresu oferty.'],
      ['Czy można obliczyć taras na dachu?','Możesz oszacować pozycje z cennika, ale taras na dachu wymaga odrębnej oceny konstrukcji, hydroizolacji i odwodnienia. Kalkulator nie zastępuje takiej oceny.']
    ],
    fields: (opts) => `
      <div class="fields-2">
        ${select({name:'city',label:'Miasto',options:opts})}
        ${select({name:'level',label:'Standard cenowy',options:[{v:'ekonom',t:'Ekonomiczny'},{v:'standard',t:'Standardowy',sel:true},{v:'premium',t:'Premium'}]})}
      </div>
      ${field({name:'area',label:'Powierzchnia tarasu',value:20,min:1,max:1000,step:.5,suffix:'m²'})}
      ${select({name:'material',label:'Rodzaj deski',options:[{v:'kompozyt',t:'Deska kompozytowa'},{v:'drewno',t:'Deska drewniana'}]})}
      ${check({name:'konstrukcja',label:'Nowa podkonstrukcja z legarami',checked:true})}
      ${field({name:'balustrada',label:'Długość balustrady — tylko montaż',value:0,min:0,max:1000,step:.5,suffix:'mb'})}`,
    logic: `
      const area = v.area || 0;
      if (v.konstrukcja) add('konstrukcja_tarasu', area);
      add(v.material === 'drewno' ? 'deska_tarasowa_drewno' : 'deska_kompozytowa', area);
      if (v.balustrada > 0) add('balustrada', v.balustrada);
      window.__area = area;
      window.__sub = F(area) + ' m² tarasu · ' + (v.material === 'drewno' ? 'drewno' : 'kompozyt');`,
  },
  {
    slug: 'zabudowa-gk',
    h1: 'Kalkulator zabudowy z płyt gipsowo-kartonowych',
    title: `Kalkulator zabudowy GK ${YEAR}: sufity i ścianki działowe`,
    desc: 'Oblicz koszt sufitu podwieszanego, zabudowy ścian i ścianek działowych GK. Dodaj gładź, grunt i malowanie. Ceny robocizny i materiałów w 10 miastach.',
    lede: 'Wprowadź metraż każdej konstrukcji i opcjonalnych prac wykończeniowych. Wybierz miasto oraz standard cenowy, a kalkulator zestawi koszt pracy i materiałów.',
    cityExample: {"label":"20 m² sufitu, 10 m² okładziny ściennej i 8 m² ścianki działowej","params":{"sufit":20,"sciana":10,"scianka":8,"gladz":0,"grunt":0,"farba":0,"level":"standard"},"lines":[["gk_sufit",20],["gk_sciana",10],["scianka_gk",8]],"note":"Bez dodatkowej gładzi, gruntowania i malowania."},
    relatedPrices: [["sciany-i-sufity/sufit-podwieszany-z-gk/","Sufit podwieszany z GK"],["sciany-i-sufity/zabudowa-sciany-z-plyty-gk/","Zabudowa ściany z płyty GK"],["sciany-i-sufity/scianka-dzialowa-gk/","Ścianka działowa GK"],["sciany-i-sufity/gladz-gipsowa-2-warstwy/","Gładź gipsowa, 2 warstwy"],["sciany-i-sufity/gruntowanie/","Gruntowanie"],["sciany-i-sufity/malowanie-2-warstwy/","Malowanie, 2 warstwy"]],
    relatedGuides: [
      ['sufit-podwieszany-z-plyt-gk-krok-po-kroku', 'Sufit podwieszany z płyt GK krok po kroku', 'Sprawdź zakres prac przed zamówieniem konstrukcji.'],
      ['gladz-gipsowa-sciany-krok-po-kroku', 'Gładź gipsowa krok po kroku', 'Uzgodnij wymagany standard wykończenia powierzchni.']
    ],
    kontekst: [
      ['Jak mierzyć zabudowę GK','Sufit i okładzinę ściany licz jako powierzchnię zabudowy. Dla ścianki działowej wpisz długość razy wysokość, tylko raz, nie sumę obu stron. Zakres otworów i obróbek uzgodnij w ofercie.'],
      ['Wykończenie powierzchni','Gładź, gruntowanie i malowanie wpisuj jako rzeczywistą powierzchnię wykończenia. Przy ściance działowej mogą to być obie strony. Wpisuj tylko prace niewliczone w stawkę montażu, aby nie naliczać ich dwa razy.'],
      ['Co wpływa na cenę','Rodzaj i liczba warstw płyt, wysokość, izolacyjność akustyczna, wymagania ogniowe, wzmocnienia i liczba otworów wpływają na wycenę. Model nie zastępuje projektu systemowego ani wyceny niestandardowych konstrukcji. Oświetlenie, instalacje i drzwi rozlicz osobno.']
    ],
    faq: [
      ['Czy powierzchnię ścianki GK mnoży się przez dwa?','Nie w pozycji montażu ścianki działowej. Wpisz powierzchnię rzutu jednej strony. Dla osobnego malowania lub gładzi wpisz rzeczywistą powierzchnię wykańczanych stron.'],
      ['Czy kalkulator obejmuje materiały?','Tak, na podstawie stawek modelowych, osobno od robocizny. Specjalistyczne płyty, profile, izolacje i wzmocnienia wymagają potwierdzenia w ofercie.'],
      ['Czy gładź jest zawsze potrzebna?','Nie. Zakres wykończenia zależy od systemu płyt i wymaganego efektu. Nie dodawaj ponownie prac już zawartych w ofercie montażu.'],
      ['Czy można obliczyć sufit wielopoziomowy?','Model odpowiada orientacyjnym stawkom bazowym. Skomplikowane sufity, dodatkowe poziomy i nietypowe obciążenia należy wycenić indywidualnie.']
    ],
    fields: (opts) => `
      <div class="fields-2">
        ${select({name:'city',label:'Miasto',options:opts})}
        ${select({name:'level',label:'Standard cenowy',options:[{v:'ekonom',t:'Ekonomiczny'},{v:'standard',t:'Standardowy',sel:true},{v:'premium',t:'Premium'}]})}
      </div>
      <p class="group-title">Konstrukcja GK</p>
      <div class="fields-2">
        ${field({"name":"sufit","label":"Sufit podwieszany","value":20,"min":0,"max":1000,"step":0.5,"suffix":"m²"})}
        ${field({"name":"sciana","label":"Okładzina ścian z płyt GK","value":10,"min":0,"max":1000,"step":0.5,"suffix":"m²"})}
        ${field({"name":"scianka","label":"Ścianka działowa GK (jedna powierzchnia rzutu)","value":8,"min":0,"max":1000,"step":0.5,"suffix":"m²"})}
      </div>
      <p class="group-title">Wykończenie rozliczane osobno</p>
      <div class="fields-2">
        ${field({"name":"gladz","label":"Dodatkowa gładź na całej powierzchni","value":0,"min":0,"max":2000,"step":0.5,"suffix":"m²"})}
        ${field({"name":"grunt","label":"Gruntowanie rozliczane osobno","value":0,"min":0,"max":2000,"step":0.5,"suffix":"m²"})}
        ${field({"name":"farba","label":"Malowanie, 2 warstwy","value":0,"min":0,"max":2000,"step":0.5,"suffix":"m²"})}
      </div>`,
    logic: `
      add('gk_sufit', v.sufit || 0);
      add('gk_sciana', v.sciana || 0);
      add('scianka_gk', v.scianka || 0);
      add('gladz', v.gladz || 0);
      add('gruntowanie', v.grunt || 0);
      add('malowanie', v.farba || 0);
      window.__area = 0;
      window.__sub = 'Zabudowa GK · kosztorys konstrukcji i wykończenia';`,
  },
  {
    slug: 'demontaz-i-wywoz-gruzu',
    h1: 'Kalkulator demontażu i wywozu gruzu',
    title: `Kalkulator demontażu i wywozu gruzu ${YEAR}: koszt rozbiórki`,
    desc: 'Policz koszt skuwania płytek, demontażu podłogi, tynków, tapet i wywozu gruzu. Osobno robocizna i materiały w 10 miastach Polski.',
    lede: 'Podaj powierzchnię poszczególnych robót oraz oszacowaną objętość gruzu. Porównaj modelowy koszt prac przygotowawczych przed remontem.',
    cityExample: {"label":"15 m² płytek, 20 m² starej podłogi i 2 m³ gruzu","params":{"tynki":0,"plytki":15,"scianki":0,"podloga":20,"tapety":0,"gruz":2},"lines":[["skuwanie_plytek",15],["demontaz_podlogi",20],["wywoz_gruzu",2]],"note":"Bez dodatkowego zabezpieczenia lokalu, specjalistycznych odpadów i napraw podłoża."},
    relatedPrices: [["demontaz-i-wywoz/skucie-starych-tynkow/","Skucie starych tynków"],["demontaz-i-wywoz/skuwanie-starych-plytek/","Skuwanie starych płytek"],["demontaz-i-wywoz/wyburzenie-scianki-dzialowej/","Wyburzenie ścianki działowej"],["demontaz-i-wywoz/demontaz-starej-podlogi/","Demontaż starej podłogi"],["demontaz-i-wywoz/zrywanie-starych-tapet/","Zrywanie starych tapet"],["demontaz-i-wywoz/wywoz-gruzu-z-kontenerem/","Wywóz gruzu z kontenerem"]],
    relatedGuides: [
      ['kolejnosc-prac-remontowych','Kolejność prac remontowych','Zaplanuj demontaż przed naprawą i wykończeniem powierzchni.'],
      ['wymiana-starej-podlogi-krok-po-kroku','Wymiana starej podłogi','Ustal zakres demontażu, przygotowania podłoża i wywozu.']
    ],
    kontekst: [
      ['Jak policzyć zakres demontażu','Zapisz oddzielnie powierzchnię tynków, płytek, podłogi i tapet. Nie sumuj tej samej czynności dwukrotnie. Jeżeli demontaż płytek podłogowych jest już ujęty w pozycji skuwania płytek, nie dodawaj go jako demontażu starej podłogi.'],
      ['Objętość gruzu a wielkość kontenera','Objętość odpadów zależy od materiału, grubości warstw i stopnia rozdrobnienia. Nie wynika wprost z metrażu mieszkania. Uzgodnij z odbiorcą dopuszczalną masę, rodzaj odpadów, czas podstawienia kontenera i warunki dostępu.'],
      ['Co jest poza modelem','Kalkulator nie obejmuje kosztów ekspertyzy, odłączenia instalacji, zabezpieczenia pomieszczeń ani odpadów niebezpiecznych. Przed rozbiórką ścian ustal z fachowcem ich funkcję i wymagane zgody. Nie naruszaj elementów konstrukcyjnych ani podejrzanych materiałów bez profesjonalnej oceny.']
    ],
    faq: [
      ['Czy wywóz gruzu jest wliczony w demontaż?','W tym modelu to osobna pozycja. Sprawdź w ofercie, czy obejmuje wyniesienie, transport i przyjęcie odpadów.'],
      ['Czy kalkulator dobiera kontener?','Nie. Wpisz objętość odpadów oszacowaną z wykonawcą. Dobór kontenera i ograniczenie masy ustal z odbiorcą.'],
      ['Czy można wyburzyć każdą ściankę działową?','Nie należy oceniać tego na podstawie samego kosztorysu. Funkcję ściany, instalacje i potrzebne uzgodnienia musi sprawdzić fachowiec.'],
      ['Czy wynik obejmuje odtworzenie podłoża?','Nie. Naprawy, nowe tynki, wylewki i okładziny należy policzyć osobno.']
    ],
    fields: (opts) => `
      ${select({ name: 'city', label: 'Miasto', options: opts })}
      <div class="fields-2">
        ${field({"name":"tynki","label":"Skucie starych tynków","value":0,"min":0,"max":1000,"step":0.1,"suffix":"m²"})}
        ${field({"name":"plytki","label":"Skuwanie starych płytek","value":15,"min":0,"max":1000,"step":0.1,"suffix":"m²"})}
        ${field({"name":"scianki","label":"Rozbiórka ścianek działowych (po uzgodnieniu)","value":0,"min":0,"max":1000,"step":0.1,"suffix":"m²"})}
        ${field({"name":"podloga","label":"Demontaż starej podłogi","value":20,"min":0,"max":1000,"step":0.1,"suffix":"m²"})}
        ${field({"name":"tapety","label":"Zrywanie starych tapet","value":0,"min":0,"max":1000,"step":0.1,"suffix":"m²"})}
        ${field({"name":"gruz","label":"Wywóz gruzu z kontenerem","value":2,"min":0,"max":1000,"step":0.1,"suffix":"m³"})}
      </div>`,
    logic: `
      add('skucie_tynkow', v.tynki || 0);
      add('skuwanie_plytek', v.plytki || 0);
      add('wyburzenie_scianki', v.scianki || 0);
      add('demontaz_podlogi', v.podloga || 0);
      add('zrywanie_tapet', v.tapety || 0);
      add('wywoz_gruzu', v.gruz || 0);
      window.__area = 0;
      window.__sub = 'Demontaż i wywóz · ' + F(v.gruz || 0) + ' m³ gruzu';`,
  },
  {
    slug: 'instalacja-wod-kan',
    cityExample: {"label":"4 punkty wod-kan, kabina, WC ze stelażem, umywalka i 2 baterie","params":{"punkty":4,"wanny":0,"kabiny":1,"odplywy":0,"wc":1,"umywalki":1,"baterie":2,"pralki":0,"grzejniki":0},"lines":[["punkt_wod_kan",4],["montaz_kabiny",1],["montaz_wc",1],["montaz_umywalki",1],["montaz_baterii",2]],"note":"Bez zakupu urządzeń i bez dodatkowych prac wykończeniowych."},
    relatedGuides: [
      ['instalacja-wodno-kanalizacyjna-krok-po-kroku', 'Instalacja wodno-kanalizacyjna krok po kroku', 'Plan urządzeń, zakres prac i odbiór przed zakryciem.'],
      [
        "remont-lazienki-krok-po-kroku",
        "Remont łazienki krok po kroku",
        "Ustal zakres instalacji przed wykończeniem ścian i montażem armatury."
      ],
      [
        "remont-kuchni-krok-po-kroku",
        "Remont kuchni krok po kroku",
        "Zaplanuj położenie przyłączy zgodnie z zabudową."
      ]
    ],
    h1: 'Kalkulator kosztów hydrauliki i instalacji wodno-kanalizacyjnej',
    title: `Kalkulator hydrauliki ${YEAR}: koszt instalacji wod-kan`,
    desc: 'Oblicz koszt punktów wod-kan, montażu WC, wanny, kabiny, umywalki, baterii i grzejników w 10 miastach Polski.',
    lede: 'Wpisz liczbę nowych lub przenoszonych punktów oraz urządzeń do zamontowania. Porównaj koszt robocizny i materiałów instalacyjnych według miasta.',
    relatedPrices: [
      ['hydraulika/punkt-wodno-kanalizacyjny/', 'Punkt wodno-kanalizacyjny'],
      ['hydraulika/montaz-wanny-z-obudowa/', 'Montaż wanny z obudową'],
      ['hydraulika/montaz-kabiny-prysznicowej/', 'Montaż kabiny prysznicowej'],
      ['hydraulika/montaz-odplywu-liniowego/', 'Montaż odpływu liniowego'],
      ['hydraulika/montaz-wc-ze-stelazem/', 'Montaż WC ze stelażem'],
      ['hydraulika/montaz-umywalki/', 'Montaż umywalki'],
      ['hydraulika/montaz-baterii/', 'Montaż baterii'],
      ['hydraulika/podlaczenie-pralki/', 'Podłączenie pralki'],
      ['hydraulika/montaz-grzejnika/', 'Montaż grzejnika'],
    ],
    kontekst: [
      ['Punkty wod-kan a montaż urządzeń', 'Punkt wodno-kanalizacyjny oznacza przygotowanie podejścia instalacyjnego, a biały montaż to osadzenie i podłączenie urządzenia. Przy wymianie armatury bez przenoszenia podejść pozostaw liczbę nowych punktów na zero. Ustal z wykonawcą, jak liczy podejścia do poszczególnych urządzeń.'],
      ['Co jest w cenie materiałów', 'Model uwzględnia materiał instalacyjny przy punktach wod-kan. Pozostałe pozycje w tym kalkulatorze to stawki robocizny. Zakup ceramiki, kabiny, wanny, baterii, grzejnika, zaworów i innych elementów należy budżetować osobno, jeśli nie są ujęte w ofercie.'],
      ['Jak porównać oferty', 'Sprawdź, czy montaż kabiny obejmuje odpływ, a montaż umywalki baterię. Nie wpisuj ponownie prac już ujętych w innej pozycji. Ustal także zakres prób szczelności, odtworzenia ścian, hydroizolacji i wywozu odpadów. Te prace nie są osobno liczone w formularzu.'],
    ],
    faq: [
      ['Czy kalkulator obejmuje zakup armatury?', 'Nie. Pozycje białego montażu dotyczą robocizny. Materiały instalacyjne są szacowane tylko przy punktach wodno-kanalizacyjnych.'],
      ['Czy można policzyć sam montaż WC?', 'Tak. Pozostaw jedną sztukę WC ze stelażem, a pozostałe ilości ustaw na zero. To stawka dla zakresu ze stelażem, nie dla każdego rodzaju toalety.'],
      ['Czy ceny są wiążącą ofertą hydraulika?', 'Nie. Są orientacyjnym modelem portalu. Ostateczna cena zależy od istniejącej instalacji, odległości od pionu, urządzeń i zakresu uzgodnionego z wykonawcą.'],
    ],
    fields: (opts) => `
      ${select({ name: 'city', label: 'Miasto', options: opts })}
      <p class="group-title">Instalacja i montaż urządzeń</p>
      ${field({ name: 'punkty', label: 'Punkty wodno-kanalizacyjne', value: 4, min: 0, max: 500, step: 1, suffix: 'szt.' })}
      ${field({ name: 'wanny', label: 'Wanny z obudową', value: 0, min: 0, max: 500, step: 1, suffix: 'szt.' })}
      ${field({ name: 'kabiny', label: 'Kabiny prysznicowe', value: 1, min: 0, max: 500, step: 1, suffix: 'szt.' })}
      ${field({ name: 'odplywy', label: 'Odpływy liniowe', value: 0, min: 0, max: 500, step: 1, suffix: 'szt.' })}
      ${field({ name: 'wc', label: 'WC ze stelażem', value: 1, min: 0, max: 500, step: 1, suffix: 'szt.' })}
      ${field({ name: 'umywalki', label: 'Umywalki', value: 1, min: 0, max: 500, step: 1, suffix: 'szt.' })}
      ${field({ name: 'baterie', label: 'Baterie montowane osobno', value: 2, min: 0, max: 500, step: 1, suffix: 'szt.' })}
      ${field({ name: 'pralki', label: 'Podłączenia pralek', value: 0, min: 0, max: 500, step: 1, suffix: 'szt.' })}
      ${field({ name: 'grzejniki', label: 'Grzejniki', value: 0, min: 0, max: 500, step: 1, suffix: 'szt.' })}
      <p class="section-note">Nie dubluj prac zawartych w innej pozycji. Zakup urządzeń rozlicz osobno.</p>`,
    logic: `
      add('punkt_wod_kan', v.punkty || 0);
      add('montaz_wanny', v.wanny || 0);
      add('montaz_kabiny', v.kabiny || 0);
      add('odplyw_liniowy', v.odplywy || 0);
      add('montaz_wc', v.wc || 0);
      add('montaz_umywalki', v.umywalki || 0);
      add('montaz_baterii', v.baterie || 0);
      add('podlaczenie_pralki', v.pralki || 0);
      add('grzejnik', v.grzejniki || 0);
      window.__area = 0;
      window.__sub = F(v.punkty || 0) + ' punktów wod-kan · kosztorys hydrauliki';`,
  },
  {
    slug: 'instalacja-elektryczna',
    cityExample: {"label":"30 punktów, 1 rozdzielnica i montaż 5 lamp","params":{"punkty":30,"bruzdy":0,"rozdzielnice":1,"lampy":5,"ogrzewanie":0},"lines":[["punkt_elektryczny",30],["rozdzielnica",1],["montaz_lampy",5]],"note":"Bez zakupu lamp, osobno rozliczanych bruzd, projektu i pomiarów."},
    relatedGuides: [
      ['jak-wycenic-instalacje-elektryczna', 'Jak wycenić instalację elektryczną w mieszkaniu?', 'Porównaj zakres ofert, punkty, rozdzielnicę i koszty dodatkowe.'],
      [
        "instalacja-elektryczna-krok-po-kroku",
        "Wymiana instalacji elektrycznej krok po kroku",
        "Etapy prac, uzgodnienia z wykonawcą i odbiór."
      ],
      [
        "wykonczenie-mieszkania-krok-po-kroku",
        "Wykończenie mieszkania krok po kroku",
        "Zaplanuj instalacje przed pracami wykończeniowymi."
      ]
    ],
    h1: 'Kalkulator kosztów instalacji elektrycznej',
    title: `Kalkulator instalacji elektrycznej ${YEAR}: koszt elektryka`,
    desc: 'Policz koszt punktów elektrycznych, bruzdowania, rozdzielnicy, montażu lamp i ogrzewania podłogowego w 10 miastach Polski.',
    lede: 'Wprowadź liczbę punktów i zakres prac uzgodniony z elektrykiem. Zobacz orientacyjny koszt robocizny i materiałów w wybranym mieście.',
    relatedPrices: [
      ['elektryka/punkt-elektryczny/', 'Punkt elektryczny'],
      ['elektryka/bruzdowanie-pod-instalacje/', 'Bruzdowanie pod instalację'],
      ['elektryka/montaz-rozdzielnicy/', 'Montaż rozdzielnicy'],
      ['elektryka/montaz-oprawy-oswietleniowej/', 'Montaż oprawy oświetleniowej'],
      ['elektryka/ogrzewanie-podlogowe-elektryczne/', 'Ogrzewanie podłogowe elektryczne'],
    ],
    kontekst: [
      ['Co obejmuje punkt elektryczny', 'Ustal z wykonawcą, czy stawka obejmuje przewody, puszkę, osprzęt i przygotowanie trasy. Gniazdo, włącznik i punkt oświetleniowy mogą mieć różne ceny. Kalkulator przyjmuje wspólną stawkę orientacyjną z cennika portalu.'],
      ['Jak uniknąć podwójnego naliczania', 'Bruzdy oraz montaż opraw wpisuj osobno tylko wtedy, gdy nie są już zawarte w cenie punktu. Przy wymianie rozdzielnicy zakres zabezpieczeń i liczbę obwodów ustala elektryk.'],
      ['Czego nie zawiera kosztorys', 'Cena nie obejmuje osobno pomiarów, protokołu odbiorowego, projektu, napraw tynków ani zakupu lamp. Zapytaj także o ewentualne dopłaty za nietypowe trasy, sterowniki i dojazd. Prace i odbiór powierz osobie z odpowiednimi kwalifikacjami; formularz nie służy do projektowania instalacji.'],
    ],
    faq: [
      ['Czy kalkulator podaje koszt robocizny?', 'Tak, w podsumowaniu koszty pracy i materiałów są pokazane oddzielnie. Montaż lamp i bruzdowanie w tej bazie obejmują samą robociznę.'],
      ['Czy trzeba wpisać długość bruzd?', 'Tylko gdy bruzdowanie będzie wyceniane oddzielnie. Jeśli mieści się w uzgodnionej cenie punktu, pozostaw zero.'],
      ['Czy wynik zastępuje ofertę elektryka?', 'Nie. To modelowy budżet według stawek portalu, a ostateczna kwota zależy od oględzin, zakresu, doboru urządzeń i warunków wykonania.'],
    ],
    fields: (opts) => `
      ${select({ name: 'city', label: 'Miasto', options: opts })}
      <div class="fields-2">
        ${field({ name: 'punkty', label: 'Punkty elektryczne', value: 30, min: 0, max: 1000, step: 1, suffix: 'szt.' })}
        ${field({ name: 'bruzdy', label: 'Bruzdy rozliczane osobno', value: 0, min: 0, max: 3000, step: .5, suffix: 'm' })}
      </div>
      <div class="fields-2">
        ${field({ name: 'rozdzielnice', label: 'Rozdzielnice', value: 1, min: 0, max: 30, step: 1, suffix: 'szt.' })}
        ${field({ name: 'lampy', label: 'Montaż lamp bez zakupu opraw', value: 5, min: 0, max: 1000, step: 1, suffix: 'szt.' })}
      </div>
      ${field({ name: 'ogrzewanie', label: 'Elektryczne ogrzewanie podłogowe', value: 0, min: 0, max: 1000, step: .5, suffix: 'm²' })}
      <p class="section-note">Pozycje już zawarte w cenie punktu pozostaw na zero. Kosztorys nie obejmuje pomiarów i protokołu.</p>`,
    logic: `
      add('punkt_elektryczny', v.punkty || 0);
      add('bruzdowanie', v.bruzdy || 0);
      add('rozdzielnica', v.rozdzielnice || 0);
      add('montaz_lampy', v.lampy || 0);
      add('ogrzewanie_podlogowe', v.ogrzewanie || 0);
      window.__area = 0;
      window.__sub = F(v.punkty || 0) + ' punktów · kosztorys instalacji';`,
  },
  {
    slug: 'panele-podlogowe',
    cityExample: {"label":"20 m² paneli i 17 m listew przypodłogowych","params":{"area":20,"trim":17,"finish":"panele","level":"standard","demont":0,"poziom":0},"lines":[["panele",20],["listwy",17]],"note":"Bez demontażu, wyrównania, zapasu na docinki i dodatkowych akcesoriów."},
    relatedGuides: [
      ['wymiana-starej-podlogi-krok-po-kroku', 'Wymiana starej podłogi krok po kroku', 'Demontaż, kontrola podłoża oraz plan kosztów nowej okładziny.'],
      [
        "ukladanie-paneli-podlogowych-krok-po-kroku",
        "Układanie paneli podłogowych krok po kroku",
        "Przygotowanie podłoża, podkład i dylatacje."
      ],
      [
        "montaz-listew-przypodlogowych-krok-po-kroku",
        "Montaż listew przypodłogowych krok po kroku",
        "Zaplanuj wykończenie krawędzi podłogi."
      ]
    ],
    relatedPrices: [
      ['podlogi/montaz-paneli-podlogowych/', 'Montaż paneli podłogowych'],
      ['podlogi/montaz-deski-podlogowej/', 'Montaż deski podłogowej'],
      ['podlogi/montaz-listew-przypodlogowych/', 'Montaż listew przypodłogowych'],
      ['podlogi/masa-samopoziomujaca/', 'Masa samopoziomująca'],
      ['demontaz-i-wywoz/demontaz-starej-podlogi/', 'Demontaż starej podłogi'],
    ],
    h1: 'Kalkulator paneli i deski podłogowej',
    title: `Kalkulator paneli podłogowych ${YEAR}: koszt montażu`,
    desc: 'Oblicz koszt paneli lub deski podłogowej, listew, demontażu starej podłogi i wyrównania podłoża. Porównaj robociznę i materiał w 10 miastach.',
    lede: 'Podaj powierzchnię podłogi i długość listew, wybierz okładzinę oraz miasto. Otrzymasz orientacyjny koszt materiałów i pracy, z wyszczególnieniem przygotowania podłoża.',
    kontekst: [
      ['Jak zmierzyć podłogę i listwy', 'W prostokątnym pokoju powierzchnia to długość razy szerokość. Długość listew to obwód pomniejszony o szerokość otworów drzwiowych i miejsca bez listew. Przy wnękach podziel podłogę na prostokąty i zsumuj ich pola.'],
      ['Co uwzględnić w zakupach', 'Kosztorys stosuje stawki z naszego cennika do powierzchni netto. Do zamówienia paneli dolicz osobno zapas na docinki i zaokrąglij zakup do pełnych paczek. Podkład, folie, profile przejściowe, transport oraz wywóz odpadów nie są osobnymi pozycjami tego kalkulatora. Sprawdź, czy oferta wykonawcy je obejmuje.'],
      ['Kiedy wyrównać podłoże', 'Sprawdź równość i wilgotność podłoża zgodnie z instrukcją wybranej okładziny. Jeżeli potrzebna jest masa samopoziomująca, zaznacz ją w formularzu. Przy dużych nierównościach lub uszkodzonej wylewce potrzebna jest odrębna wycena.'],
    ],
    faq: [
      ['Czy kosztorys zawiera cenę paneli?', 'Tak. Wartość materiałów jest szacowana na podstawie bazowych stawek portalu i wybranego standardu. Nie jest to aktualna oferta konkretnego sklepu.'],
      ['Czy można porównać panele z deską?', 'Tak. Zmień rodzaj okładziny przy tej samej powierzchni, mieście i standardzie. Kalkulator zmieni stawkę robocizny i materiału zgodnie z cennikiem.'],
      ['Ile paneli kupić do pokoju 20 m²?', 'Przy założeniu zapasu 5% potrzebujesz 21 m². Dla skomplikowanego układu zapas może być większy; końcową liczbę paczek ustal według powierzchni podanej na opakowaniu.'],
    ],
    fields: (opts) => `
      <div class="fields-2">
        ${field({ name: 'area', label: 'Powierzchnia podłogi', value: 20, min: 1, max: 1000, step: .5, suffix: 'm²' })}
        ${field({ name: 'trim', label: 'Długość listew', value: 17, min: 0, max: 1000, step: .5, suffix: 'm' })}
      </div>
      ${select({ name: 'finish', label: 'Rodzaj podłogi', options: [{ v: 'panele', t: 'Panele podłogowe' }, { v: 'parkiet', t: 'Deska podłogowa' }] })}
      <div class="fields-2">
        ${select({ name: 'city', label: 'Miasto', options: opts })}
        ${select({ name: 'level', label: 'Standard', options: [{ v: 'ekonom', t: 'Ekonomiczny' }, { v: 'standard', t: 'Standardowy', sel: true }, { v: 'premium', t: 'Premium' }] })}
      </div>
      <p class="group-title">Przygotowanie podłoża</p>
      ${check({ name: 'demont', label: 'Demontaż starej podłogi' })}
      ${check({ name: 'poziom', label: 'Masa samopoziomująca' })}`,
    logic: `
      const area = v.area || 0;
      if (v.demont) add('demontaz_podlogi', area);
      if (v.poziom) add('samopoziomujaca', area);
      add(v.finish === 'parkiet' ? 'parkiet' : 'panele', area);
      if (v.trim > 0) add('listwy', v.trim);
      window.__area = area;
      window.__sub = F(area) + ' m² podłogi · ' + F(v.trim || 0) + ' m listew';`,
  },
  {
    slug: 'malowanie',
    kontekst: [['Co najczęściej wypada z wyceny', 'Przygotowanie podłoża. Malarz wycenia malowanie, a odkryte po zdjęciu mebli pęknięcia, dziury po kołkach i odparzony tynk to osobne pozycje. Przy starych ścianach warto od razu założyć naprawy, bo dopisane w trakcie zawsze wyglądają jak podnoszenie ceny.'], ['Co podnosi kwotę', 'Ciemny kolor na jasnym podłożu wymaga trzeciej warstwy, a intensywne barwy czasem czwartej. Sufit maluje się wolniej niż ściany, bo praca odbywa się nad głową. Wysokość powyżej trzech metrów oznacza rusztowanie i osobną stawkę.']],
    h1: 'Malowanie ścian i sufitów',
    title: `Kalkulator malowania ${YEAR}: ile kosztuje malowanie`,
    desc: 'Policz koszt malowania: powierzchnia ścian i sufitów, gruntowanie, gładzie, zdzieranie tapet. Robocizna i materiał osobno, ceny w zł.',
    lede: 'Malarz liczy metry powierzchni, a nie metraż mieszkania. Podaj wymiary pokoju, a kalkulator sam przeliczy ściany i sufit razem z zapasem na ościeża.',
    faq: [
      ['Czy w cenie malowania jest farba?', 'W naszym wyliczeniu materiał jest podany osobno, dzięki czemu widzisz, ile kosztuje sama robocizna. Wiele ekip podaje stawkę wyłącznie za pracę, a farbę kupuje inwestor.'],
      ['Ile warstw farby trzeba położyć?', 'Standardem są dwie warstwy na przygotowanym podłożu. Przy zmianie koloru na jaśniejszy albo przy intensywnych barwach potrzebna bywa trzecia, co podnosi koszt o mniej więcej połowę stawki za warstwę.'],
      ['Czy trzeba gruntować przed malowaniem?', 'Na świeżej gładzi i po naprawach tak, bo grunt wyrównuje chłonność podłoża i zmniejsza zużycie farby. Na starej, mocnej powłoce w dobrym stanie można ten etap pominąć.'],
    ],
    fields: (opts) => `
      <div class="fields-2">
        ${field({ name: 'len', label: 'Długość pokoju', value: 4.5, min: 1, max: 20, step: .1, suffix: 'm' })}
        ${field({ name: 'wid', label: 'Szerokość pokoju', value: 3.6, min: 1, max: 20, step: .1, suffix: 'm' })}
      </div>
      <div class="fields-2">
        ${field({ name: 'h', label: 'Wysokość', value: 2.6, min: 2, max: 4.5, step: .05, suffix: 'm' })}
        ${select({ name: 'city', label: 'Miasto', options: opts })}
      </div>
      <p class="group-title">Zakres</p>
      ${check({ name: 'sufit', label: 'Malowanie sufitu', checked: true })}
      ${check({ name: 'grunt', label: 'Gruntowanie podłoża', checked: true })}
      ${check({ name: 'gladz', label: 'Gładź przed malowaniem' })}
      ${check({ name: 'tapety', label: 'Zdzieranie starych tapet' })}`,
    logic: `
      const walls = 2 * ((v.len || 0) + (v.wid || 0)) * (v.h || 0) * 0.92;
      const ceil = (v.len || 0) * (v.wid || 0);
      const area = walls + (v.sufit ? ceil : 0);
      if (v.tapety) add('skucie_tynkow', walls * 0.35);
      if (v.gladz) add('gladz', area);
      if (v.grunt) add('gruntowanie', area);
      add('malowanie', area);
      window.__area = area;
      window.__sub = F(Math.round(walls)) + ' m² ścian' + (v.sufit ? ' i ' + F(Math.round(ceil)) + ' m² sufitu' : '');`,
  },
  {
    slug: 'plytki',
    kontekst: [['Co najczęściej wypada z wyceny', 'Przygotowanie podłoża. Płytkarz podaje cenę za ułożenie, ale krzywa ściana wymaga wcześniejszego wyrównania, a nierówna posadzka masy samopoziomującej. Przy dużym formacie to nie jest opcja, tylko warunek wykonania.'], ['Co podnosi kwotę', 'Format płytki, układ inny niż prosty, liczba docinek wokół gniazd i rur oraz fuga epoksydowa zamiast cementowej. Mała łazienka wychodzi drożej za metr niż duży salon, bo docinków jest niemal tyle samo, a powierzchni kilka razy mniej.']],
    h1: 'Układanie płytek',
    title: `Kalkulator układania płytek ${YEAR}: cena za m²`,
    desc: 'Ile kosztuje ułożenie płytek: podłoga, ściany, format wielkoformatowy, hydroizolacja, fugowanie. Kosztorys pozycja po pozycji w zł.',
    lede: 'Cena za metr rośnie razem z formatem płytki i maleje razem z powierzchnią zlecenia. Kalkulator pokazuje jedno i drugie osobno.',
    faq: [
      ['Ile płytek dokupić na zapas?', 'Przy prostym układzie liczy się około pięciu procent zapasu, przy ukosie i jodle nawet piętnaście. Warto kupić wszystko z jednej partii produkcyjnej, bo odcienie między partiami potrafią się różnić.'],
      ['Czy fugowanie jest wliczone?', 'Tak, w naszej stawce za układanie fuga jest już uwzględniona. Osobno liczy się silikonowanie narożników i styków, bo to inna technologia i inny materiał.'],
      ['Dlaczego mała łazienka wychodzi drożej za metr?', 'Bo koszt dojazdu, przygotowania i docinek rozkłada się na mniejszą powierzchnię. Na czterech metrach docinków jest niemal tyle samo co na dwudziestu.'],
    ],
    fields: (opts) => `
      ${field({ name: 'floor', label: 'Powierzchnia podłogi', value: 6, min: 0, max: 200, step: .5, suffix: 'm²' })}
      ${field({ name: 'wall', label: 'Powierzchnia ścian', value: 20, min: 0, max: 300, step: .5, suffix: 'm²' })}
      <div class="fields-2">
        ${select({ name: 'city', label: 'Miasto', options: opts })}
        ${select({ name: 'level', label: 'Klasa płytek', options: [{ v: 'ekonom', t: 'Ekonomiczna' }, { v: 'standard', t: 'Standardowa', sel: true }, { v: 'premium', t: 'Premium' }] })}
      </div>
      <p class="group-title">Zakres</p>
      ${check({ name: 'big', label: 'Format wielkoformatowy' })}
      ${check({ name: 'hydro', label: 'Hydroizolacja pod płytki', checked: true })}
      ${check({ name: 'poziom', label: 'Wyrównanie podłogi masą samopoziomującą', checked: true })}
      ${check({ name: 'demont', label: 'Skucie starych płytek' })}`,
    logic: `
      const floor = v.floor || 0, wall = v.wall || 0;
      if (v.demont) { add('skuwanie_plytek', floor + wall); add('wywoz_gruzu', (floor + wall) * 0.03); }
      if (v.poziom) add('samopoziomujaca', floor);
      if (v.hydro) add('hydroizolacja', floor);
      add(v.big ? 'plytki_wielkoformat' : 'plytki_podloga', floor);
      add(v.big ? 'plytki_wielkoformat' : 'plytki_sciana', wall);
      add('silikonowanie', Math.sqrt(Math.max(floor, 1)) * 4);
      window.__area = floor + wall;
      window.__sub = F(floor) + ' m² podłogi, ' + F(wall) + ' m² ścian';`,
  },
  {
    slug: 'gladzie-i-tynki',
    kontekst: [['Co najczęściej wypada z wyceny', 'Narożniki, ościeża i skosy. Maszynowe tynkowanie idzie szybko na płaskiej ścianie, a każdy załamany detal robi się ręcznie. Przy mieszkaniu z wieloma otworami różnica potrafi sięgnąć kilkunastu procent.'], ['Co podnosi kwotę', 'Trzecia warstwa gładzi pod farby o wysokim połysku i tam, gdzie światło pada bokiem. Siatki na pęknięciach i na stykach różnych materiałów. Odkurzanie po szlifowaniu, które bywa liczone osobno, a bez którego malowanie nie ma sensu.']],
    h1: 'Gładzie i tynki',
    title: `Kalkulator gładzi i tynków ${YEAR}: cena za m²`,
    desc: 'Policz koszt tynkowania i gładzi: tynk maszynowy, gładź dwuwarstwowa, gruntowanie, zabudowa z płyt gipsowo-kartonowych. Ceny w zł za m².',
    lede: 'Gładź to etap, na którym widać każdą oszczędność. Kalkulator rozdziela tynk, gładź i grunt, żeby było widać, ile kosztuje każdy z nich osobno.',
    faq: [
      ['Czym różni się tynk od gładzi?', 'Tynk to warstwa wyrównująca o grubości kilkunastu milimetrów, kładziona zwykle maszynowo na surową ścianę. Gładź to cienka warstwa wykończeniowa, która nadaje powierzchni gładkość pod malowanie.'],
      ['Ile warstw gładzi jest potrzebnych?', 'Standardem są dwie warstwy z szlifowaniem. Pod farby o wysokim połysku i przy bocznym świetle stosuje się trzecią warstwę, bo takie oświetlenie ujawnia każdą nierówność.'],
      ['Jak długo schnie gładź?', 'Przy normalnej wilgotności powietrza warstwa wysycha w kilkanaście godzin, ale przed malowaniem warto odczekać dobę na warstwę. Wymuszanie schnięcia nagrzewnicą powoduje pęknięcia.'],
    ],
    fields: (opts) => `
      ${field({ name: 'area', label: 'Powierzchnia do wykończenia', value: 60, min: 1, max: 600, step: 1, suffix: 'm²', hint: 'Ściany i sufity razem. Dla pokoju 20 m² to zwykle około 65 m².' })}
      ${select({ name: 'city', label: 'Miasto', options: opts })}
      <p class="group-title">Zakres</p>
      ${check({ name: 'tynk', label: 'Tynk gipsowy maszynowy' })}
      ${check({ name: 'gladz', label: 'Gładź dwuwarstwowa', checked: true })}
      ${check({ name: 'grunt', label: 'Gruntowanie', checked: true })}
      ${check({ name: 'malowanie', label: 'Malowanie po gładzi', checked: true })}
      ${check({ name: 'sufitgk', label: 'Sufit podwieszany z płyt GK', qty: 12 })}`,
    logic: `
      const a = v.area || 0;
      if (v.tynk) add('tynk_gipsowy', a);
      if (v.gladz) add('gladz', a);
      if (v.grunt) add('gruntowanie', a);
      if (v.malowanie) add('malowanie', a);
      if (v.sufitgk) add('gk_sufit', v.sufitgk_qty || 0);
      window.__area = a;
      window.__sub = F(a) + ' m² powierzchni';`,
  },
  {
    slug: 'materialy',
    h1: 'Ile materiału kupić',
    title: `Kalkulator materiałów budowlanych ${YEAR}: ile kupić`,
    desc: 'Policz, ile kupić farby, płytek, kleju, gładzi i paneli. Przelicznik z powierzchni na opakowania, razem z zapasem na odpad i docinki.',
    lede: 'Wykonawca podaje ilości w metrach, sklep sprzedaje w workach, wiadrach i paczkach. Ten przelicznik zamienia jedno na drugie i dolicza zapas, o którym najczęściej się zapomina.',
    faq: [
      ['Ile zapasu płytek kupić?', 'Przy prostym układzie liczy się około pięciu procent, przy ukosie i jodle nawet piętnaście. Warto kupić wszystko z jednej partii produkcyjnej, bo odcienie między partiami potrafią się różnić na tyle, że widać granicę na ścianie.'],
      ['Ile farby na pokój?', 'Litr wystarcza średnio na dziesięć metrów przy jednej warstwie, ale chłonne podłoże i ciemny kolor potrafią to zmienić o połowę. Standardem są dwie warstwy, przy zmianie koloru na jaśniejszy trzy.'],
      ['Czy warto kupować materiały samemu?', 'Bywa taniej, ale przenosi na Ciebie odpowiedzialność za ilości, dowóz i braki w trakcie prac. Przerwa, bo zabrakło jednego worka kleju, kosztuje więcej niż różnica w cenie. Przy pozycjach oznaczonych w cenniku jako „własny” materiał i tak kupuje inwestor.'],
      ['Skąd biorą się różnice w zużyciu?', 'Z chłonności podłoża, grubości warstwy i techniki pracy. Podane liczby to wartości typowe dla średnich warunków. Producent zawsze podaje zużycie na opakowaniu i to ono jest wiążące.'],
    ],
    fields: (opts) => `
      <p class="panel-note">Podaj powierzchnie, a przelicznik pokaże, ile kupić. Ilości zaokrąglone w górę do pełnych opakowań, z zapasem.</p>
      ${field({ name: 'sciany', label: 'Powierzchnia ścian i sufitów', value: 60, min: 0, max: 600, step: 1, suffix: 'm²' })}
      ${field({ name: 'podloga', label: 'Powierzchnia podłogi', value: 20, min: 0, max: 300, step: .5, suffix: 'm²' })}
      ${field({ name: 'plytki', label: 'Powierzchnia pod płytki', value: 25, min: 0, max: 300, step: .5, suffix: 'm²' })}
      ${select({ name: 'uklad', label: 'Układ płytek', options: [{ v: '5', t: 'Prosty, zapas 5%', sel: true }, { v: '10', t: 'Cegiełka, zapas 10%' }, { v: '15', t: 'Jodła lub ukos, zapas 15%' }] })}
      ${select({ name: 'warstwy', label: 'Warstwy farby', options: [{ v: '1', t: 'Jedna' }, { v: '2', t: 'Dwie', sel: true }, { v: '3', t: 'Trzy' }] })}`,
    logic: '',
    wlasnyWynik: true,
  },
  {
    slug: 'pokoj',
    kontekst: [['Co najczęściej wypada z wyceny', 'To, co widać dopiero po zdjęciu starej podłogi: nierówna wylewka, ubytki przy ścianach albo legary do wymiany. Drugi klasyk to listwy, o których pamięta się przy podłodze, ale nie przy budżecie.'], ['Co podnosi kwotę', 'Praca w mieszkaniu zamieszkanym: wynoszenie mebli, zabezpieczanie przejść i sprzątanie po każdym dniu. Ekipy liczą to w stawce, choć rzadko wypisują jako osobną pozycję.']],
    h1: 'Remont pokoju',
    title: `Kalkulator remontu pokoju ${YEAR}: ile kosztuje`,
    desc: 'Policz koszt remontu pokoju: gładzie, malowanie, podłoga, listwy, punkty elektryczne i drzwi. Kosztorys pozycja po pozycji, ceny w zł.',
    lede: 'Najprostszy remont w mieszkaniu i jedyny, który da się zrobić etapami, pomieszczenie po pomieszczeniu, bez wyprowadzania się.',
    faq: [
      ['Ile kosztuje remont pokoju 20 m²?', 'Przy zakresie obejmującym gładzie, malowanie, podłogę i listwy liczy się zwykle od kilku do kilkunastu tysięcy złotych, zależnie od miasta i standardu materiałów. Sama odświeżająca warstwa farby to koszt kilkakrotnie niższy.'],
      ['Ile metrów ścian ma pokój 20 m²?', 'Przy typowej wysokości 2,6 metra i kwadratowym rzucie wychodzi około 45 m² ścian, a razem z sufitem około 65 m². To dlatego malowanie pokoju kosztuje więcej, niż wynikałoby z samego metrażu podłogi.'],
      ['Czy da się wyremontować pokój mieszkając w mieszkaniu?', 'Tak, i to główna zaleta remontu pomieszczeniami. Wymaga wyniesienia mebli, zabezpieczenia przejścia folią i pogodzenia się z pyłem przy szlifowaniu gładzi. Prace mokre wydłużają się, bo trudniej intensywnie wietrzyć.'],
      ['Czy trzeba wymieniać podłogę przy odświeżaniu pokoju?', 'Nie zawsze. Jeśli pod wykładziną jest parkiet w dobrym stanie, cyklinowanie bywa tańsze od nowych paneli. Panele w dobrym stanie wystarczy oczyścić, a wymienić same listwy.'],
      ['W jakiej kolejności prowadzić prace?', 'Demontaże, instalacje, naprawa ścian, gruntowanie, malowanie, dopiero potem podłoga i listwy. Malowanie po ułożeniu paneli oznacza zabezpieczanie całej powierzchni folią i poprawki przy listwach. Pełny opis znajdziesz w poradniku o remoncie pokoju.'],
    ],
    fields: (opts) => `
      <div class="fields-2">
        ${field({ name: 'len', label: 'Długość pokoju', value: 5, min: 1.5, max: 15, step: .1, suffix: 'm' })}
        ${field({ name: 'wid', label: 'Szerokość pokoju', value: 4, min: 1.5, max: 15, step: .1, suffix: 'm' })}
      </div>
      <div class="fields-2">
        ${field({ name: 'h', label: 'Wysokość', value: 2.6, min: 2, max: 4.5, step: .05, suffix: 'm' })}
        ${select({ name: 'city', label: 'Miasto', options: opts })}
      </div>
      ${select({ name: 'level', label: 'Standard materiałów', options: [{ v: 'ekonom', t: 'Ekonomiczny' }, { v: 'standard', t: 'Standardowy', sel: true }, { v: 'premium', t: 'Premium' }] })}
      <p class="group-title">Zakres</p>
      ${check({ name: 'demont', label: 'Zdjęcie starej podłogi i tapet', checked: true })}
      ${check({ name: 'gladz', label: 'Gładzie na ścianach i suficie', checked: true })}
      ${check({ name: 'malowanie', label: 'Malowanie', checked: true })}
      ${check({ name: 'podloga', label: 'Nowa podłoga z listwami', checked: true })}
      ${check({ name: 'cyklinowanie', label: 'Zamiast nowej podłogi: cyklinowanie parkietu' })}
      ${check({ name: 'elektryka', label: 'Dodatkowe punkty elektryczne', qty: 4 })}
      ${check({ name: 'drzwi', label: 'Wymiana drzwi', qty: 1 })}
      ${check({ name: 'sufit', label: 'Sufit podwieszany z oświetleniem' })}`,
    logic: `
      const pow = (v.len || 0) * (v.wid || 0);
      const sciany = 2 * ((v.len || 0) + (v.wid || 0)) * (v.h || 0) * 0.92;
      const powierzchnie = sciany + pow;
      if (v.demont) { add('demontaz_podlogi', pow); add('zrywanie_tapet', sciany * 0.4); add('wywoz_gruzu', pow * 0.03); }
      if (v.gladz) { add('gladz', powierzchnie); add('gruntowanie', powierzchnie); }
      if (v.malowanie) add('malowanie', powierzchnie);
      if (v.podloga && !v.cyklinowanie) { add('samopoziomujaca', pow); add('panele', pow); add('listwy', 2 * ((v.len || 0) + (v.wid || 0))); }
      if (v.cyklinowanie) add('cyklinowanie', pow);
      if (v.elektryka) add('punkt_elektryczny', v.elektryka_qty || 0);
      if (v.drzwi) add('montaz_drzwi', v.drzwi_qty || 0);
      if (v.sufit) { add('gk_sufit', pow); add('montaz_lampy', 4); }
      add('sprzatanie', pow);
      window.__area = pow;
      window.__sub = F(Math.round(pow * 10) / 10) + ' m² podłogi, ' + F(Math.round(sciany)) + ' m² ścian';`,
  },
  {
    slug: 'balkon',
    kontekst: [['Co najczęściej wypada z wyceny', 'Reprofilacja płyty. Dopóki stara posadzka nie zejdzie, nikt nie wie, w jakim stanie jest beton i zbrojenie. Skorodowany pręt oznacza naprawę zaprawą PCC, czyli pozycję, której nie da się przewidzieć przed rozpoczęciem prac.'], ['Co podnosi kwotę', 'Piętro i sposób dostępu: wyższe kondygnacje oznaczają rusztowanie albo podnośnik, a to według kosztorysów potrafi być około jednej ósmej całości. Taras nad pomieszczeniem wymaga izolacji dwuwarstwowej i próby wodnej.']],
    h1: 'Remont balkonu',
    title: `Kalkulator remontu balkonu ${YEAR}: cena za m²`,
    desc: 'Policz koszt remontu balkonu: skucie posadzki, hydroizolacja ze spadkami, płytki mrozoodporne, obróbki blacharskie i balustrada. Ceny w zł.',
    lede: 'Na balkonie płaci się za to, czego nie widać. Hydroizolacja i spadki to ułamek kosztu, a ich pominięcie oznacza przeciek do mieszkania poniżej. Nawierzchnię można wybrać: płytki albo deska na legarach.',
    faq: [
      ['Ile kosztuje remont balkonu?', 'Balkon sześciometrowy w standardzie podstawowym zamyka się zwykle w przedziale od pięciu do dziesięciu tysięcy złotych razem z balustradą. Nasze wyliczenie podaje robociznę z materiałami budowlanymi, bez ceny samej balustrady, którą kupuje inwestor.'],
      ['Czy remont balkonu wymaga zgody wspólnoty?', 'Wymiana posadzki i hydroizolacji zwykle nie. Zgoda jest potrzebna, gdy zmienia się wygląd zewnętrzny: kolor balustrady, sposób wykończenia od strony elewacji, zadaszenie albo oszklenie. Warto sprawdzić regulamin wspólnoty przed rozpoczęciem prac.'],
      ['Jakie płytki na balkon?', 'Wyłącznie mrozoodporne, o nasiąkliwości poniżej trzech procent, i antypoślizgowe. Zwykła ceramika z wnętrza pęka po pierwszej zimie. Fugę stosuje się epoksydową, bo cementowa nie znosi zamarzania i soli.'],
      ['Dlaczego balkon przecieka mimo nowych płytek?', 'Bo płytki i fuga nie są szczelne, a warstwą chroniącą strop jest hydroizolacja pod nimi. Sama wymiana okładziny bez izolacji i spadków to najczęstszy i najdroższy błąd przy remoncie balkonu.'],
      ['Płytki czy deska na balkonie?', 'Deska układana na legarach tworzy taras wentylowany: woda odpływa i odparowuje pod spodem, więc rozwiązanie wybacza drobne błędy w spadkach i jest trwalsze. Wymaga jednak kilku centymetrów wysokości, co przy progu drzwi balkonowych bywa rozstrzygające. Płytki nie podnoszą poziomu, ale nie mają marginesu błędu przy izolacji.'],
    ],
    fields: (opts) => `
      ${field({ name: 'pow', label: 'Powierzchnia balkonu', value: 6, min: 1, max: 60, step: .5, suffix: 'm²' })}
      ${field({ name: 'krawedz', label: 'Długość krawędzi zewnętrznej', value: 3, min: 0, max: 40, step: .5, suffix: 'mb', hint: 'Bok od strony elewacji, wzdłuż którego biegnie balustrada.' })}
      <div class="fields-2">
        ${select({ name: 'city', label: 'Miasto', options: opts })}
        ${select({ name: 'level', label: 'Standard', options: [{ v: 'ekonom', t: 'Ekonomiczny' }, { v: 'standard', t: 'Standardowy', sel: true }, { v: 'premium', t: 'Premium' }] })}
      </div>
      <p class="group-title">Zakres</p>
      ${check({ name: 'skucie', label: 'Skucie starej posadzki', checked: true })}
      ${check({ name: 'hydro', label: 'Hydroizolacja ze spadkami', checked: true })}
      ${select({ name: 'nawierzchnia', label: 'Nawierzchnia', options: [
        { v: 'plytki', t: 'Płytki mrozoodporne', sel: true },
        { v: 'kompozyt', t: 'Deska kompozytowa na legarach' },
        { v: 'drewno', t: 'Deska drewniana na legarach' },
        { v: 'brak', t: 'Bez nawierzchni, sama izolacja' },
      ] })}
      ${check({ name: 'obrobki', label: 'Obróbki blacharskie i kapinos', checked: true })}
      ${check({ name: 'balustrada', label: 'Montaż balustrady' })}
      ${check({ name: 'malowanie', label: 'Malowanie ścian balkonu farbą elewacyjną' })}`,
    logic: `
      const pow = v.pow || 0;
      const kr = v.krawedz || 0;
      if (v.skucie) { add('skucie_balkonu', pow); add('wywoz_gruzu', pow * 0.06); }
      if (v.hydro) add('hydroizolacja_balkonu', pow);
      if (v.nawierzchnia === 'plytki') {
        add('plytki_mrozoodporne', pow);
        add('silikonowanie', kr + Math.sqrt(pow) * 2);
      } else if (v.nawierzchnia === 'kompozyt') {
        add('konstrukcja_tarasu', pow);
        add('deska_kompozytowa', pow);
      } else if (v.nawierzchnia === 'drewno') {
        add('konstrukcja_tarasu', pow);
        add('deska_tarasowa_drewno', pow);
      }
      if (v.obrobki) add('obrobki_balkonu', kr);
      if (v.balustrada) add('balustrada', kr);
      if (v.malowanie) add('tynk_silikonowy', Math.sqrt(pow) * 2.4);
      window.__area = pow;
      window.__sub = F(pow) + ' m² płyty, ' + F(kr) + ' mb krawędzi';`,
  },
  {
    slug: 'poddasze',
    kontekst: [['Co najczęściej wypada z wyceny', 'Stan więźby i pokrycia. Zabudowa skosów zamyka konstrukcję na lata, więc wymiana uszkodzonej krokwi albo naprawa membrany musi zdarzyć się wcześniej. Po zabudowie każda taka poprawka to rozbiórka gotowego wykończenia.'], ['Co podnosi kwotę', 'Łazienka na poddaszu: punkty wodne, podejścia od pionu i wentylacja. Okna dachowe, zwłaszcza duże, przy których trzeba przeciąć krokiew i wykonać wymian. Skomplikowana bryła dachu z lukarnami i koszami.']],
    h1: 'Wykończenie poddasza',
    title: `Kalkulator wykończenia poddasza ${YEAR}: koszt adaptacji`,
    desc: 'Policz koszt adaptacji poddasza: ocieplenie wełną, paroizolacja, zabudowa skosów płytą, ścianki kolankowe, gładzie, podłoga i instalacje. Ceny w zł.',
    lede: `Poddasze wykańcza się raz, a błąd w paroizolacji ujawnia się dopiero po dwóch sezonach, kiedy wełna jest już zamknięta pod płytą. Kolejność prac opisuje <a href="${R}poradnik/wykonczenie-poddasza-krok-po-kroku/">osobny poradnik</a>.`,
    faq: [
      ['Ile kosztuje wykończenie poddasza?', 'Ocieplenie, zabudowa skosów, ścianki, instalacja elektryczna i podłoga to około tysiąca złotych za metr powierzchni podłogi. Rynkowe widełki bywają wyższe, od tysiąca do tysiąca czterystu, bo obejmują też okna dachowe i łazienkę na poddaszu, które w tym kalkulatorze są osobnymi pozycjami do zaznaczenia.'],
      ['Jaka grubość ocieplenia poddasza?', 'Dziś przyjmuje się od 25 do 30 centymetrów wełny w dwóch warstwach układanych krzyżowo: pierwsza między krokwiami, druga w poprzek pod nimi. Druga warstwa likwiduje mostki termiczne na drewnie, dlatego pomijanie jej jest częstym i kosztownym uproszczeniem.'],
      ['Czy paroizolacja jest konieczna?', 'Tak, i musi być szczelna, ze sklejonymi zakładami oraz uszczelnieniem przy kominie i oknach. Nieszczelna folia wpuszcza wilgoć z pomieszczenia w wełnę, która traci właściwości i przestaje grzać, a problem widać dopiero po kilku sezonach.'],
      ['Jak liczyć powierzchnię poddasza ze skosami?', 'Do powierzchni użytkowej wlicza się zwykle części o wysokości powyżej 1,4 metra, a te powyżej 2,2 metra liczy się w całości. Do wyceny prac bierzemy jednak całą powierzchnię do zabudowania, bo skos też trzeba ocieplić i obłożyć płytą.'],
    ],
    fields: (opts) => `
      ${field({ name: 'pow', label: 'Powierzchnia poddasza', value: 60, min: 10, max: 300, suffix: 'm²', hint: 'Cała powierzchnia do zabudowania, razem ze skosami.' })}
      ${field({ name: 'skosy', label: 'Powierzchnia skosów i sufitu', value: 75, min: 0, max: 400, suffix: 'm²', hint: 'Zwykle o jedną czwartą większa od powierzchni podłogi.' })}
      <div class="fields-2">
        ${select({ name: 'city', label: 'Miasto', options: opts })}
        ${select({ name: 'level', label: 'Standard', options: [{ v: 'ekonom', t: 'Ekonomiczny' }, { v: 'standard', t: 'Standardowy', sel: true }, { v: 'premium', t: 'Premium' }] })}
      </div>
      <p class="group-title">Zakres</p>
      ${check({ name: 'ocieplenie', label: 'Ocieplenie wełną z paroizolacją', checked: true })}
      ${check({ name: 'zabudowa', label: 'Zabudowa skosów płytą gipsowo-kartonową', checked: true })}
      ${check({ name: 'kolankowa', label: 'Ścianki kolankowe i działowe', checked: true, qty: 20 })}
      ${check({ name: 'elektryka', label: 'Instalacja elektryczna', checked: true })}
      ${check({ name: 'wodkan', label: 'Punkty wodne pod łazienkę na poddaszu', qty: 4 })}
      ${check({ name: 'podloga', label: 'Wylewka i podłoga', checked: true })}
      ${check({ name: 'okna', label: 'Okna dachowe', qty: 2 })}`,
    logic: `
      const pow = v.pow || 0;
      const skosy = v.skosy || 0;
      if (v.ocieplenie) add('ocieplenie_poddasza', skosy);
      if (v.zabudowa) add('gk_sufit', skosy);
      if (v.kolankowa) add('scianka_gk', v.kolankowa_qty || 0);
      if (v.elektryka) { add('punkt_elektryczny', pow * 0.4); add('montaz_lampy', Math.max(3, Math.round(pow * 0.1))); }
      if (v.wodkan) add('punkt_wod_kan', v.wodkan_qty || 0);
      if (v.podloga) { add('wylewka_cem', pow); add('panele', pow); add('listwy', pow * 0.8); }
      if (v.okna) add('okno_dachowe', v.okna_qty || 0);
      add('gladz', skosy + (v.kolankowa_qty || 0));
      add('gruntowanie', skosy + (v.kolankowa_qty || 0));
      add('malowanie', skosy + (v.kolankowa_qty || 0));
      add('sprzatanie', pow);
      window.__area = pow;
      window.__sub = F(pow) + ' m² podłogi, ' + F(skosy) + ' m² skosów';`,
  },
  {
    slug: 'kuchnia',
    kontekst: [['Co najczęściej wypada z wyceny', 'Przeróbki instalacji wynikające z projektu mebli. Przesunięcie zlewu na przeciwległą ścianę wygląda niewinnie na rysunku, a oznacza nowe podejście z odpowiednim spadkiem, czyli pozycję kilkakrotnie droższą od samego montażu.'], ['Co podnosi kwotę', 'Liczba obwodów pod sprzęt, bo płyta indukcyjna, piekarnik i zmywarka to trzy osobne. Fartuch z materiału innego niż płytki. Sufit podwieszany pod oświetlenie punktowe nad blatem.']],
    h1: 'Remont kuchni',
    title: `Kalkulator remontu kuchni ${YEAR}: ile kosztuje`,
    desc: 'Policz koszt remontu kuchni: płytki nad blatem, punkty wodne pod zlew i zmywarkę, obwody pod płytę i piekarnik, gładzie i podłoga. Ceny w zł.',
    lede: `Kuchnia jest po łazience najdroższym pomieszczeniem w przeliczeniu na metr, i to nie przez okładziny, tylko przez instalacje. Płyta, piekarnik i zmywarka to trzy osobne obwody. Kolejność prac opisuje <a href="${R}poradnik/remont-kuchni-krok-po-kroku/">osobny poradnik</a>.`,
    faq: [
      ['Ile kosztuje remont kuchni?', 'Bez mebli i sprzętu liczy się zwykle od kilku do kilkunastu tysięcy złotych, zależnie od zakresu instalacji i wielkości pomieszczenia. Największą pozycją są punkty elektryczne i wodno-kanalizacyjne, a nie płytki nad blatem.'],
      ['Kiedy zamawiać meble kuchenne?', 'Pomiar do mebli robi się po tynkach i wylewce, ale rozmieszczenie gniazd i punktów wodnych trzeba znać wcześniej, na etapie instalacji. Dlatego projekt kuchni powstaje przed kuciem bruzd, a nie po wykończeniu ścian.'],
      ['Czy fartuch nad blatem musi być z płytek?', 'Nie. Sprawdza się też szkło hartowane, konglomerat albo płyta laminowana. Płytki są najtańsze i najłatwiejsze w naprawie punktowej, szkło łatwiejsze w czyszczeniu, bo nie ma fug.'],
      ['Ile obwodów elektrycznych potrzebuje kuchnia?', 'Płyta indukcyjna wymaga osobnego obwodu, często trójfazowego. Piekarnik, zmywarka i lodówka to kolejne trzy. Do tego gniazda nad blatem i oświetlenie, czyli w praktyce od pięciu do siedmiu obwodów w samej kuchni.'],
    ],
    fields: (opts) => `
      <div class="fields-2">
        ${field({ name: 'len', label: 'Długość kuchni', value: 3.2, min: 1.5, max: 10, step: .1, suffix: 'm' })}
        ${field({ name: 'wid', label: 'Szerokość kuchni', value: 2.5, min: 1.5, max: 10, step: .1, suffix: 'm' })}
      </div>
      ${field({ name: 'fartuch', label: 'Długość blatu z fartuchem', value: 4, min: 0, max: 20, step: .5, suffix: 'mb', hint: 'Fartuch liczymy jako pas 60 cm nad blatem.' })}
      <div class="fields-2">
        ${select({ name: 'city', label: 'Miasto', options: opts })}
        ${select({ name: 'level', label: 'Standard', options: [{ v: 'ekonom', t: 'Ekonomiczny' }, { v: 'standard', t: 'Standardowy', sel: true }, { v: 'premium', t: 'Premium' }] })}
      </div>
      <p class="group-title">Instalacje</p>
      ${check({ name: 'elektryka', label: 'Nowe obwody: płyta, piekarnik, zmywarka', checked: true })}
      ${check({ name: 'gniazda', label: 'Gniazda nad blatem i oświetlenie', checked: true, qty: 8 })}
      ${check({ name: 'wodkan', label: 'Punkty wodne: zlew i zmywarka', checked: true, qty: 2 })}
      ${check({ name: 'wentylacja', label: 'Kanał wentylacyjny pod okap', qty: 3 })}
      <p class="group-title">Wykończenie</p>
      ${check({ name: 'demont', label: 'Demontaż starej kuchni i wywóz', checked: true })}
      ${check({ name: 'gladz', label: 'Gładzie i malowanie', checked: true })}
      ${check({ name: 'podloga', label: 'Płytki na podłodze', checked: true })}
      ${check({ name: 'sufit', label: 'Sufit podwieszany z oświetleniem' })}`,
    logic: `
      const pow = (v.len || 0) * (v.wid || 0);
      const obwod = 2 * ((v.len || 0) + (v.wid || 0));
      const sciany = obwod * 2.6 * 0.9;
      const fartuch = (v.fartuch || 0) * 0.6;
      if (v.demont) { add('skuwanie_plytek', fartuch + pow * 0.5); add('wywoz_gruzu', pow * 0.05); }
      if (v.elektryka) { add('punkt_elektryczny', 4); add('bruzdowanie', obwod * 1.2); }
      if (v.gniazda) add('punkt_elektryczny', v.gniazda_qty || 0);
      if (v.wodkan) add('punkt_wod_kan', v.wodkan_qty || 0);
      if (v.wentylacja) add('kanaly_wentylacyjne', v.wentylacja_qty || 0);
      if (v.gladz) { add('gladz', sciany + pow); add('gruntowanie', sciany + pow); add('malowanie', sciany + pow); }
      add('plytki_sciana', fartuch);
      add('silikonowanie', (v.fartuch || 0) + 2);
      if (v.podloga) { add('plytki_podloga', pow); add('samopoziomujaca', pow); }
      if (v.sufit) { add('gk_sufit', pow); add('montaz_lampy', 4); }
      add('sprzatanie', pow);
      window.__area = pow;
      window.__sub = F(Math.round(pow * 10) / 10) + ' m² kuchni, ' + F(Math.round(fartuch)) + ' m² fartucha';`,
  },
  {
    slug: 'wykonczenie-pod-klucz',
    kontekst: [['Co najczęściej wypada z wyceny', 'Poprawki po deweloperze. Krzywe ściany, nierówna wylewka i niedokładne ościeża to rzeczy, które przy odbiorze zgłasza się do usunięcia, a po rozpoczęciu prac stają się kosztem inwestora.'], ['Co podnosi kwotę', 'Standard okładzin i liczba punktów elektrycznych ponad podstawowy układ dewelopera. Ścianki działowe wydzielające garderobę albo pralnię. Sufity podwieszane, jeśli mają ukryć rekuperację lub klimatyzację.']],
    h1: 'Wykończenie mieszkania od dewelopera',
    title: `Kalkulator wykończenia mieszkania od dewelopera ${YEAR}`,
    desc: 'Policz koszt wykończenia mieszkania w stanie deweloperskim: gładzie, malowanie, podłogi, łazienka, biały montaż i drzwi. Ceny w zł za m².',
    lede: `Stan deweloperski to nie remont. Nie ma demontaży ani wywozu gruzu, za to gładzie idą na całą powierzchnię, a łazienka powstaje od zera. Liczymy robociznę i materiały budowlane, bez ceny drzwi, armatury i opraw, które kupujesz sam. Kolejność prac opisuje <a href="${R}poradnik/wykonczenie-mieszkania-krok-po-kroku/">osobny poradnik</a>.`,
    faq: [
      ['Ile kosztuje wykończenie mieszkania od dewelopera?', 'Robocizna z materiałami budowlanymi to zwykle od 650 do 900 złotych za metr, zależnie od miasta i standardu. Rynkowe hasło „wykończenie pod klucz za 1500 do 2500 zł za metr” obejmuje dodatkowo wyposażenie: drzwi, armaturę, oświetlenie, czasem meble. To właśnie ta różnica dziwi najbardziej przy pierwszej wycenie.'],
      ['Czego nie ma w tym wyliczeniu?', 'Nie ma ceny drzwi, armatury, baterii, opraw oświetleniowych ani mebli, bo te pozycje kupuje inwestor i ich koszt zależy wyłącznie od wybranego modelu. Policzony jest za to ich montaż. Same drzwi wewnętrzne to zwykle od 800 do 1500 złotych za sztukę, a wyposażenie łazienki potrafi dorównać kosztowi jej wykończenia.'],
      ['Czy w stanie deweloperskim trzeba robić wylewkę?', 'Zwykle nie, bo deweloper oddaje mieszkanie z gotową wylewką. Warto jednak sprawdzić jej równość łatą i wilgotność miernikiem, bo to od niej zależy, czy podłoga po roku nie zacznie falować. Drobne nierówności wyrównuje się masą samopoziomującą.'],
      ['Co jest droższe: wykończenie czy remont?', 'Wykończenie jest zwykle tańsze o kilkanaście procent, bo odpada demontaż, wywóz gruzu i przeróbki instalacji. Za to gładzie robi się na całej powierzchni, a nie tylko w miejscach uszkodzonych.'],
      ['Czy warto brać pakiet wykończeniowy od dewelopera?', 'Pakiety bywają wygodne, ale rzadko tańsze. Warto rozbić taki pakiet na pozycje i porównać z wyceną niezależnej ekipy, bo różnica w standardzie materiałów potrafi być większa niż różnica w cenie.'],
    ],
    fields: (opts) => `
      ${field({ name: 'area', label: 'Powierzchnia mieszkania', value: 45, min: 15, max: 200, suffix: 'm²' })}
      <div class="fields-2">
        ${select({ name: 'city', label: 'Miasto', options: opts })}
        ${select({ name: 'level', label: 'Standard', options: [{ v: 'ekonom', t: 'Ekonomiczny' }, { v: 'standard', t: 'Standardowy', sel: true }, { v: 'premium', t: 'Premium' }] })}
      </div>
      ${field({ name: 'drzwi', label: 'Drzwi wewnętrzne', value: 3, min: 0, max: 10, step: 1, suffix: 'szt.' })}
      <p class="group-title">Zakres</p>
      ${check({ name: 'gladz', label: 'Gładzie na ścianach i sufitach', checked: true })}
      ${check({ name: 'poziom', label: 'Wyrównanie wylewki masą samopoziomującą', checked: true })}
      ${check({ name: 'lazienka', label: 'Łazienka: płytki, hydroizolacja, biały montaż', checked: true })}
      ${check({ name: 'kuchnia', label: 'Płytki nad blatem w kuchni', checked: true })}
      ${check({ name: 'osprzet', label: 'Osprzęt elektryczny i oprawy', checked: true })}
      ${check({ name: 'sprzatanie', label: 'Sprzątanie po pracach', checked: true })}`,
    logic: `
      const a = v.area || 0;
      const sciany = a * 2.9;
      if (v.gladz) { add('gladz', sciany); add('gruntowanie', sciany); }
      add('malowanie', sciany);
      if (v.poziom) add('samopoziomujaca', a * 0.85);
      add('panele', a * 0.62);
      add('listwy', a * 0.75);
      if (v.lazienka) {
        add('hydroizolacja', a * 0.16);
        add('plytki_podloga', a * 0.12);
        add('plytki_sciana', a * 0.45);
        add('silikonowanie', 12);
        add('montaz_wc', 1); add('montaz_umywalki', 1); add('montaz_wanny', 1);
        add('montaz_baterii', 3); add('grzejnik', 1); add('podlaczenie_pralki', 1);
        add('punkt_wod_kan', 4);
      }
      if (v.kuchnia) add('plytki_sciana', 4);
      if (v.osprzet) { add('punkt_elektryczny', a * 0.32); add('montaz_lampy', Math.max(3, Math.round(a * 0.12))); }
      add('montaz_drzwi', v.drzwi || 0);
      if (v.sprzatanie) add('sprzatanie', a);
      window.__area = a;
      window.__sub = 'stan deweloperski, ' + F(a) + ' m²';`,
  },
  {
    slug: 'wymiana-okien',
    priceUnit: 'okno',
    kontekst: [['Co najczęściej wypada z wyceny', 'Obróbka ościeży po montażu i parapety. Sam montaż to jedna pozycja, ale okno zostawia po sobie surowe ościeże, które trzeba otynkować, wygładzić i pomalować, a to osobna robota, często innej ekipy.'], ['Co podnosi kwotę', 'Piętro i sposób wniesienia stolarki. Wielka płyta z warstwową ścianą, gdzie montaż trwa dwa razy dłużej. Rolety zewnętrzne, zwłaszcza podtynkowe, które wymagają skrzynki przewidzianej przed tynkowaniem.']],
    h1: 'Wymiana okien',
    title: `Kalkulator wymiany okien ${YEAR}: ile kosztuje montaż`,
    desc: 'Policz koszt wymiany okien: demontaż starej stolarki, montaż za metr obwodu ramy, ciepły montaż warstwowy, obróbka ościeży, parapety i rolety.',
    lede: 'Montaż liczy się za metr bieżący obwodu ramy, a nie za sztukę. Podaj wymiary swoich okien, a kalkulator przeliczy to sam.',
    faq: [
      ['Dlaczego montaż liczy się za obwód, a nie za sztukę?', 'Bo nakład pracy zależy od długości styku okna ze ścianą: to tam idą kotwy, pianka i taśmy. Jedno okno dwa na półtora metra ma siedem metrów obwodu, dwa okna metr na metr razem osiem, choć powierzchnia szyb jest podobna.'],
      ['Czy cena obejmuje same okna?', 'Nie. Okna kupuje inwestor i ich cena zależy od profilu, pakietu szybowego i okuć. Tu liczona jest wyłącznie robocizna oraz materiały montażowe: taśmy, pianka i kotwy.'],
      ['Czy trzeba wymieniać parapety przy okazji?', 'Zewnętrzne prawie zawsze, bo stare rzadko pasują do nowej ramy i nie da się ich szczelnie podłączyć. Wewnętrzne czasem da się zachować, jeśli głębokość się zgadza i nie zostały uszkodzone przy demontażu.'],
      ['Ile trwa wymiana okien w całym mieszkaniu?', 'Sam montaż to zwykle jeden dzień na kilka okien. Obróbka ościeży i malowanie dochodzą następnego dnia, po związaniu pianki.'],
    ],
    fields: (opts) => `
      <p class="panel-note">Podaj typowe wymiary i liczbę okien. Jeśli masz różne rozmiary, policz osobno największą grupę, a potem zmień wartości.</p>
      <div class="fields-2">
        ${field({ name: 'szer', label: 'Szerokość okna', value: 1.5, min: 0.4, max: 4, step: .1, suffix: 'm' })}
        ${field({ name: 'wys', label: 'Wysokość okna', value: 1.4, min: 0.4, max: 3, step: .1, suffix: 'm' })}
      </div>
      <div class="fields-2">
        ${field({ name: 'ile', label: 'Liczba okien', value: 5, min: 1, max: 40, step: 1, suffix: 'szt.' })}
        ${select({ name: 'city', label: 'Miasto', options: opts })}
      </div>
      <p class="group-title">Zakres</p>
      ${check({ name: 'demontaz', label: 'Demontaż starej stolarki', checked: true })}
      ${check({ name: 'cieply', label: 'Ciepły montaż warstwowy z taśmami', checked: true })}
      ${check({ name: 'oscierza', label: 'Obróbka ościeży po montażu', checked: true })}
      ${check({ name: 'parapetyW', label: 'Parapety wewnętrzne', checked: true })}
      ${check({ name: 'parapetyZ', label: 'Parapety zewnętrzne', checked: true })}
      ${check({ name: 'rolety', label: 'Rolety zewnętrzne', qty: 2 })}
      ${check({ name: 'drzwi', label: 'Drzwi zewnętrzne', qty: 1 })}`,
    logic: `
      const ile = v.ile || 0;
      const obwod = 2 * ((v.szer || 0) + (v.wys || 0)) * ile;
      if (v.demontaz) add('demontaz_okna', ile);
      add('montaz_okna', obwod);
      if (v.cieply) add('cieply_montaz', obwod);
      if (v.oscierza) add('obrobka_oscierzy', ile);
      if (v.parapetyW) add('montaz_parapetu_wew', ile);
      if (v.parapetyZ) add('parapet_zewnetrzny', ile);
      if (v.rolety) add('montaz_rolety', v.rolety_qty || 0);
      if (v.drzwi) add('drzwi_zewnetrzne', v.drzwi_qty || 0);
      window.__area = ile;
      window.__sub = F(ile) + ' okien, ' + F(Math.round(obwod)) + ' mb obwodu ram';`,
  },
  {
    slug: 'klimatyzacja',
    kontekst: [['Co najczęściej wypada z wyceny', 'Zasilanie. Klimatyzator potrzebuje osobnego obwodu z rozdzielnicy, a nie podpięcia pod istniejące gniazdo. Druga pozycja to odprowadzenie skroplin, które przy braku spadku wymaga pompki.'], ['Co podnosi kwotę', 'Długość trasy chłodniczej i prowadzenie jej podtynkowo zamiast w korycie. Montaż jednostki zewnętrznej powyżej parteru, wymagający podnośnika albo alpinisty. W bloku dochodzi czas na uzyskanie zgody wspólnoty.']],
    h1: 'Klimatyzacja i wentylacja',
    title: `Kalkulator klimatyzacji ${YEAR}: koszt montażu`,
    desc: 'Policz koszt montażu klimatyzacji split i multi-split, rekuperacji oraz kanałów wentylacyjnych. Robocizna i materiał osobno, ceny w zł.',
    lede: 'Cena urządzenia to jedno, a instalacji drugie. Tu liczymy montaż i uruchomienie, bo sprzęt kupuje zwykle inwestor.',
    faq: [
      ['Ile kosztuje montaż klimatyzacji?', 'Montaż pojedynczego splitu to zwykle od dwóch do trzech tysięcy złotych razem z materiałem instalacyjnym, bez ceny samego urządzenia. Multi-split z kilkoma jednostkami wewnętrznymi kosztuje odpowiednio więcej, bo dochodzą kolejne trasy chłodnicze.'],
      ['Czy w bloku potrzebna jest zgoda na klimatyzację?', 'Na montaż jednostki zewnętrznej na elewacji tak, bo elewacja jest częścią wspólną. Zgodę wydaje wspólnota albo spółdzielnia i warto ją mieć przed zamówieniem sprzętu, a nie po.'],
      ['Rekuperacja w gotowym domu czy w budowie?', 'W stanie surowym montaż trwa od pięciu do dziesięciu dni i jest wyraźnie tańszy. W domu zamieszkanym dochodzi kucie, zabudowy i odtworzenie wykończenia, przez co koszt rośnie o mniej więcej jedną trzecią.'],
    ],
    fields: (opts) => `
      ${select({ name: 'city', label: 'Miasto', options: opts })}
      <p class="group-title">Klimatyzacja</p>
      ${check({ name: 'split', label: 'Klimatyzacja split, jedno pomieszczenie', checked: true, qty: 1 })}
      ${check({ name: 'multi', label: 'Multi-split, kilka pomieszczeń' })}
      ${check({ name: 'punkty', label: 'Punkty elektryczne pod jednostki', checked: true, qty: 2 })}
      <p class="group-title">Wentylacja</p>
      ${field({ name: 'dom', label: 'Powierzchnia domu pod rekuperację', value: 0, min: 0, max: 400, step: 5, suffix: 'm²', hint: 'Zostaw zero, jeśli nie planujesz rekuperacji.' })}
      ${check({ name: 'kanaly', label: 'Dodatkowe kanały wentylacyjne', qty: 10 })}`,
    logic: `
      if (v.split) add('klimatyzacja_split', v.split_qty || 0);
      if (v.multi) add('klimatyzacja_multisplit', 1);
      if (v.punkty) add('punkt_elektryczny', v.punkty_qty || 0);
      if (v.dom) add('rekuperacja', v.dom);
      if (v.kanaly) add('kanaly_wentylacyjne', v.kanaly_qty || 0);
      window.__area = 0;
      window.__sub = 'montaż i uruchomienie, bez ceny urządzeń';`,
  },
  {
    slug: 'ocieplenie-elewacji',
    kontekst: [['Co najczęściej wypada z wyceny', 'Przygotowanie podłoża i obróbki. Stary tynk trzeba umyć, zagruntować, a miejscami skuć. Do tego dochodzą parapety zewnętrzne, ocieplenie glifów okiennych i wykończenie cokołu, czyli detale, które łatwo pominąć przy liczeniu samych metrów ściany.'], ['Co podnosi kwotę', 'Skomplikowanie bryły: wykusze, gzymsy i balkony podnoszą robociznę o jedną trzecią przy tej samej powierzchni. Wysokość budynku, od której zależy koszt rusztowania. Wełna zamiast styropianu, wymagająca gęstszego kołkowania.']],
    h1: 'Ocieplenie i elewacja',
    title: `Kalkulator ocieplenia elewacji ${YEAR}: koszt za m²`,
    desc: 'Policz koszt ocieplenia domu: styropian albo wełna, warstwa zbrojona, tynk silikonowy lub mineralny, rusztowanie i cokół. Ceny w zł za m².',
    lede: 'Ocieplenie liczy się od powierzchni ścian, a nie od metrażu domu. Podaj obwód i wysokość, a kalkulator odejmie typową powierzchnię okien.',
    faq: [
      ['Styropian czy wełna mineralna?', 'Styropian jest tańszy i lżejszy, wełna niepalna i lepiej tłumi dźwięki. Przy domu jednorodzinnym w suchej technologii wybiera się zwykle styropian grafitowy, przy starym murze i wymaganiach przeciwpożarowych wełnę. Porównanie obu rozwiązań mamy w osobnym zestawieniu.'],
      ['Jaka grubość ocieplenia w 2026 roku?', 'Standardem jest 20 cm styropianu na ścianie zewnętrznej. Piętnaście centymetrów bywa jeszcze spotykane przy termomodernizacji budynku, który już był ocieplony, ale przy nowym ociepleniu schodzenie poniżej dwudziestu przestało się opłacać.'],
      ['Czy rusztowanie jest wliczone w cenę?', 'W naszym wyliczeniu jest osobną pozycją, bo rozlicza się je za metr i za dobę postoju. Część ekip wlicza je w stawkę za ocieplenie, dlatego przy porównywaniu ofert trzeba dopytać, co dokładnie obejmuje cena.'],
    ],
    fields: (opts) => `
      <div class="fields-2">
        ${field({ name: 'obwod', label: 'Obwód budynku', value: 38, min: 4, max: 300, step: .5, suffix: 'm' })}
        ${field({ name: 'h', label: 'Wysokość ściany', value: 6, min: 2, max: 20, step: .1, suffix: 'm' })}
      </div>
      ${field({ name: 'otwory', label: 'Powierzchnia okien i drzwi', value: 22, min: 0, max: 200, step: 1, suffix: 'm²', hint: 'Ta powierzchnia jest odejmowana od ścian.' })}
      <div class="fields-2">
        ${select({ name: 'city', label: 'Miasto', options: opts })}
        ${select({ name: 'material', label: 'Materiał', options: [{ v: 'ocieplenie_styropian', t: 'Styropian', sel: true }, { v: 'ocieplenie_welna', t: 'Wełna mineralna' }] })}
      </div>
      ${select({ name: 'tynk', label: 'Tynk elewacyjny', options: [{ v: 'tynk_silikonowy', t: 'Silikonowy', sel: true }, { v: 'tynk_mineralny', t: 'Mineralny' }] })}
      <p class="group-title">Zakres</p>
      ${check({ name: 'siatka', label: 'Warstwa zbrojona z siatką', checked: true })}
      ${check({ name: 'rusztowanie', label: 'Rusztowanie', checked: true })}
      ${check({ name: 'mycie', label: 'Mycie i przygotowanie podłoża', checked: true })}
      ${check({ name: 'cokol', label: 'Cokół XPS z tynkiem mozaikowym', qty: 30 })}
      ${check({ name: 'parapety', label: 'Parapety zewnętrzne', qty: 8 })}`,
    logic: `
      const sciany = Math.max(0, (v.obwod || 0) * (v.h || 0) - (v.otwory || 0));
      add(v.material, sciany);
      if (v.siatka) add('siatka_zbrojaca', sciany);
      add(v.tynk, sciany);
      if (v.rusztowanie) add('rusztowanie', sciany);
      if (v.mycie) add('mycie_elewacji', sciany);
      if (v.cokol) add('cokol_xps', v.cokol_qty || 0);
      if (v.parapety) add('parapet_zewnetrzny', v.parapety_qty || 0);
      window.__area = sciany;
      window.__sub = F(Math.round(sciany)) + ' m² ścian do ocieplenia';`,
  },
  {
    slug: 'kostka-brukowa',
    kontekst: [['Co najczęściej wypada z wyceny', 'Wywóz urobku z korytowania. Pod nawierzchnię trzeba wybrać od trzydziestu do czterdziestu pięciu centymetrów gruntu, a to przy sześćdziesięciu metrach daje kilkanaście metrów sześciennych ziemi do wywiezienia.'], ['Co podnosi kwotę', 'Wzór inny niż prosty, bo jodełka i układ ukośny to więcej odpadu i wolniejsza praca. Grunt gliniasty wymagający geowłókniny i grubszej podbudowy. Brak dojazdu dla maszyn, przez który kruszywo rozwozi się taczką.']],
    h1: 'Kostka brukowa',
    title: `Kalkulator kostki brukowej ${YEAR}: cena za m²`,
    desc: 'Policz koszt ułożenia kostki brukowej: podbudowa, obrzeża, krawężniki, odwodnienie liniowe i niwelacja terenu. Ceny w zł za m².',
    lede: 'Największa część kosztu bruku siedzi pod spodem. Podbudowa i wywóz urobku potrafią kosztować tyle samo co sama kostka.',
    faq: [
      ['Jak gruba powinna być podbudowa?', 'Pod ścieżkę dla pieszych wystarczy około dwudziestu centymetrów kruszywa, pod podjazd dla samochodu osobowego trzydzieści, a przy gruncie gliniastym dochodzi geowłóknina. Oszczędność na tym etapie kończy się koleinami po pierwszej zimie.'],
      ['Ile kosztuje kostka z ułożeniem?', 'Przy kostce betonowej i prostym układzie liczy się średnio około stu dziewięćdziesięciu złotych za metr razem z podbudową i materiałem. Wzory typu jodełka podnoszą robociznę o dwadzieścia do czterdziestu procent i zwiększają ilość odpadu.'],
      ['Czy trzeba obrzeża?', 'Tak. Bez krawężnika albo obrzeża kostka z czasem rozjeżdża się na bokach, a piasek ze spoin wypłukuje się na zewnątrz. To najtańsze zabezpieczenie całej nawierzchni.'],
    ],
    fields: (opts) => `
      ${field({ name: 'pow', label: 'Powierzchnia nawierzchni', value: 60, min: 1, max: 2000, step: 1, suffix: 'm²' })}
      ${field({ name: 'obrzeza', label: 'Długość obrzeży i krawężników', value: 40, min: 0, max: 500, step: 1, suffix: 'mb' })}
      <div class="fields-2">
        ${select({ name: 'city', label: 'Miasto', options: opts })}
        ${select({ name: 'rodzaj', label: 'Rodzaj kostki', options: [{ v: 'kostka_brukowa', t: 'Betonowa', sel: true }, { v: 'kostka_granitowa', t: 'Granitowa' }] })}
      </div>
      <p class="group-title">Zakres</p>
      ${check({ name: 'podbudowa', label: 'Podbudowa z kruszywa', checked: true })}
      ${check({ name: 'niwelacja', label: 'Niwelacja i przygotowanie terenu', checked: true })}
      ${check({ name: 'krawezniki', label: 'Krawężniki zamiast obrzeży' })}
      ${check({ name: 'odwodnienie', label: 'Odwodnienie liniowe', qty: 4 })}
      ${check({ name: 'schody', label: 'Schody zewnętrzne', qty: 3 })}`,
    logic: `
      const pow = v.pow || 0;
      if (v.niwelacja) add('niwelacja_terenu', pow);
      if (v.podbudowa) add('podbudowa', pow);
      add(v.rodzaj, pow);
      add(v.krawezniki ? 'krawezniki' : 'obrzeza', v.obrzeza || 0);
      if (v.odwodnienie) add('odwodnienie_liniowe', v.odwodnienie_qty || 0);
      if (v.schody) add('schody_zewnetrzne', v.schody_qty || 0);
      window.__area = pow;
      window.__sub = F(pow) + ' m² nawierzchni';`,
  },
  {
    slug: 'ogrodzenie',
    priceUnit: 'mb',
    kontekst: [['Co najczęściej wypada z wyceny', 'Fundamenty i przewody. Słupki idą poniżej strefy przemarzania, a przy bramie stopy są większe, bo przenoszą obciążenie ruchome. Zasilanie napędu i domofon trzeba ułożyć przed betonowaniem, inaczej dochodzi rozkuwanie.'], ['Co podnosi kwotę', 'Podmurówka, która potrafi kosztować tyle co same przęsła. Teren pochyły, wymagający schodkowania. Automatyka bramy z fotokomórkami i listwą bezpieczeństwa, liczona osobno od samej bramy.']],
    h1: 'Ogrodzenie posesji',
    title: `Kalkulator ogrodzenia ${YEAR}: cena za metr bieżący`,
    desc: 'Policz koszt ogrodzenia panelowego: przęsła, podmurówka, brama przesuwna i furtka. Ceny w zł za metr bieżący.',
    lede: 'Ogrodzenie wycenia się na metry bieżące, ale prawdziwe pieniądze robią brama i podmurówka. Dwie pozycje potrafią przebić koszt wszystkich przęseł razem.',
    faq: [
      ['Ile kosztuje ogrodzenie panelowe za metr?', 'Z materiałem i montażem liczy się średnio około stu pięćdziesięciu złotych za metr bieżący przęseł. Podmurówka to drugie tyle, a brama przesuwna z montażem zamyka się zwykle w granicach tysiąca złotych za samą robociznę.'],
      ['Czy podmurówka jest konieczna?', 'Nie, ale bez niej pod ogrodzeniem zostaje szczelina, przez którą przechodzą małe zwierzęta i wypłukuje się grunt. Prefabrykowana płyta jest wyraźnie tańsza od podmurówki murowanej z bloczka.'],
      ['Jak głęboko osadza się słupki?', 'Poniżej strefy przemarzania, w Polsce zwykle od osiemdziesięciu centymetrów do metra dwudziestu w zależności od regionu. Zbyt płytkie fundamenty wypycha mróz i ogrodzenie zaczyna się przechylać po kilku sezonach.'],
    ],
    fields: (opts) => `
      ${field({ name: 'dlugosc', label: 'Długość ogrodzenia', value: 45, min: 1, max: 500, step: 1, suffix: 'mb' })}
      ${select({ name: 'city', label: 'Miasto', options: opts })}
      <p class="group-title">Zakres</p>
      ${check({ name: 'podmurowka', label: 'Podmurówka', checked: true })}
      ${check({ name: 'brama', label: 'Brama przesuwna', checked: true, qty: 1 })}
      ${check({ name: 'furtka', label: 'Furtka', checked: true, qty: 1 })}
      ${check({ name: 'niwelacja', label: 'Wyrównanie terenu wzdłuż ogrodzenia' })}`,
    logic: `
      const d = v.dlugosc || 0;
      add('ogrodzenie_panelowe', d);
      if (v.podmurowka) add('podmurowka', d);
      if (v.brama) add('brama_przesuwna', v.brama_qty || 0);
      if (v.furtka) add('furtka', v.furtka_qty || 0);
      if (v.niwelacja) add('niwelacja_terenu', d * 1.5);
      window.__area = d;
      window.__sub = F(d) + ' mb ogrodzenia';`,
  },
  {
    slug: 'dach',
    kontekst: [['Co najczęściej wypada z wyceny', 'Stan więźby, widoczny dopiero po zdjęciu pokrycia, oraz obróbki wokół kominów i w koszach. To właśnie obróbki, a nie połać, są najczęstszym miejscem przecieków i najbardziej pracochłonnym detalem.'], ['Co podnosi kwotę', 'Skomplikowanie dachu: lukarny, kosze i jaskółki zwiększają pracochłonność i ilość odpadu. Ciężkie pokrycie wymagające wzmocnienia więźby. Wysokość i konieczność rusztowania przy budynkach powyżej dwóch kondygnacji.']],
    h1: 'Pokrycie dachu',
    title: `Kalkulator dachu ${YEAR}: koszt pokrycia i wymiany za m²`,
    desc: 'Policz koszt pokrycia dachu: blachodachówka, dachówka ceramiczna, rąbek, papa. Membrana, obróbki, rynny, okna dachowe i ocieplenie poddasza.',
    lede: 'Powierzchnia połaci jest większa od powierzchni domu: przy typowym nachyleniu o mniej więcej jedną trzecią. Podaj powierzchnię dachu, a nie rzutu.',
    faq: [
      ['Ile kosztuje wymiana dachu 150 m²?', 'Przy blachodachówce z demontażem starego pokrycia, membraną, obróbkami i rynnami wychodzi zwykle od trzydziestu do pięćdziesięciu tysięcy złotych. Dachówka ceramiczna podnosi tę kwotę mniej więcej o połowę, bo cięższe pokrycie często wymaga wzmocnienia więźby.'],
      ['Czy na wymianę pokrycia potrzebne jest pozwolenie?', 'Wymiana pokrycia na takie samo wymaga zgłoszenia w urzędzie gminy przed rozpoczęciem prac. Zmiana geometrii dachu, kąta nachylenia albo dodanie lukarn wymaga już pozwolenia na budowę z projektem.'],
      ['Kiedy najlepiej robić dach?', 'Od późnej wiosny do wczesnej jesieni, przy stabilnej pogodzie. Jesienią stawki dekarzy bywają o dziesięć do piętnastu procent niższe niż w szczycie sezonu, bo kalendarze ekip pustoszeją.'],
    ],
    fields: (opts) => `
      ${field({ name: 'polac', label: 'Powierzchnia połaci', value: 150, min: 5, max: 2000, step: 1, suffix: 'm²' })}
      ${field({ name: 'rynny', label: 'Długość rynien', value: 24, min: 0, max: 300, step: 1, suffix: 'mb' })}
      <div class="fields-2">
        ${select({ name: 'city', label: 'Miasto', options: opts })}
        ${select({ name: 'pokrycie', label: 'Pokrycie', options: [
          { v: 'blachodachowka', t: 'Blachodachówka', sel: true },
          { v: 'dachowka_ceramiczna', t: 'Dachówka ceramiczna' },
          { v: 'blacha_trapezowa', t: 'Blacha trapezowa' },
          { v: 'rabek_stojacy', t: 'Rąbek stojący' },
          { v: 'papa_termozgrzewalna', t: 'Papa termozgrzewalna' },
          { v: 'gont_bitumiczny', t: 'Gont bitumiczny' },
        ] })}
      </div>
      <p class="group-title">Zakres</p>
      ${check({ name: 'demontaz', label: 'Demontaż starego pokrycia', checked: true })}
      ${check({ name: 'membrana', label: 'Membrana z łaceniem', checked: true })}
      ${check({ name: 'obrobki', label: 'Obróbki blacharskie', checked: true, qty: 30 })}
      ${check({ name: 'podbitka', label: 'Podbitka', qty: 40 })}
      ${check({ name: 'okna', label: 'Okna dachowe', qty: 2 })}
      ${check({ name: 'poddasze', label: 'Ocieplenie poddasza', qty: 80 })}
      ${check({ name: 'wiezba', label: 'Nowa więźba dachowa' })}`,
    logic: `
      const p = v.polac || 0;
      if (v.demontaz) add('demontaz_pokrycia', p);
      if (v.wiezba) add('wiezba', p);
      if (v.membrana) add('membrana_laty', p);
      add(v.pokrycie, p);
      if (v.obrobki) add('obrobki_blacharskie', v.obrobki_qty || 0);
      add('rynny', v.rynny || 0);
      if (v.podbitka) add('podbitka', v.podbitka_qty || 0);
      if (v.okna) add('okno_dachowe', v.okna_qty || 0);
      if (v.poddasze) add('ocieplenie_poddasza', v.poddasze_qty || 0);
      window.__area = p;
      window.__sub = F(p) + ' m² połaci';`,
  },
];

// Statyczne zestawienie przy tym samym zakresie i standardzie, według modelu kalkulatora.
function cityExampleTable(c, W_JSON, CITY_MAP) {
  const example = c.cityExample;
  if (!example) return '';
  const W = JSON.parse(W_JSON);
  const cities = JSON.parse(CITY_MAP);
  const rows = Object.entries(cities).map(([slug, [coef, name]]) => {
    let labour = 0, material = 0;
    for (const [id, qty] of example.lines) {
      const work = W.byId[id];
      if (!work || work.perCm) throw new Error('Niepoprawna pozycja przykładu: ' + id);
      labour += work.labour * coef * qty;
      material += work.material * (1 + (coef - 1) * 0.2) * qty;
    }
    return { slug, name, labour, material, total: labour + material };
  }).sort((a, b) => a.total - b.total);
  const max = Math.max(...rows.map(row => row.total), 1);
  const price = value => money(Math.round(value)) + ' zł';
  return `<section class="calc-city-example" aria-labelledby="city-example-title">
    <h2 id="city-example-title" style="margin-top:2.2rem">Ile kosztuje ten sam zakres w różnych miastach?</h2>
    <p><strong>Przykład: ${example.label}.</strong> Standardowy wariant według bazy cenowej ${SITE.updated}. ${example.note}</p>
    <p class="section-note">To porównanie modelowe, nie lokalne oferty wykonawców. Wybierz miasto, aby wczytać dokładnie ten zakres do kalkulatora.</p>
    <div class="board-wrap"><table class="board">
      <caption class="section-note">Porównanie kosztów w PLN — od najniższej do najwyższej wyceny modelowej</caption>
      <thead><tr><th scope="col">Miasto</th><th scope="col">Robocizna</th><th scope="col">Materiały</th><th scope="col">Razem</th></tr></thead>
      <tbody>${rows.map(row => {
        const params = new URLSearchParams({ city: row.slug, ...example.params }).toString().replace(/&/g, '&amp;');
        return `<tr><th scope="row"><a href="${R}kalkulator/${c.slug}/?${params}#calc">${row.name}</a></th><td class="num">${price(row.labour)}</td><td class="num">${price(row.material)}</td><td class="num"><strong>${price(row.total)}</strong><div class="service-cost-track" aria-hidden="true"><span class="service-cost-labour" style="width:${(row.total / max * 100).toFixed(1)}%"></span></div></td></tr>`;
      }).join('')}</tbody>
    </table></div>
    <p class="section-note">Kwoty zaokrąglono do pełnych złotych; suma może różnić się o 1 zł od sumy zaokrąglonych składników.</p>
  </section>`;
}

export function calcPage({ c, cityOptions, W_JSON, CITY_MAP, sourceFlag }) {
  if (c.wlasnyWynik) return materialyPage({ c, sourceFlag });
  const formHtml = c.fields(cityOptions);
  const compareLevels = /<select\b[^>]*name="level"/.test(formHtml);
  return layout({
    title: c.title,
    description: c.desc,
    path: `/kalkulator/${c.slug}/`,
    breadcrumb: [
      { name: 'Cennik', path: '/' },
      { name: 'Kalkulatory', path: '/kalkulatory/' },
      { name: c.h1 },
    ],
    body: `
<section><div class="wrap">
  <h1>${c.h1}</h1>
  <p class="lede">${c.lede}</p>
  ${sourceFlag}
  <div class="calc-grid" style="margin-top:1.5rem">
    <div class="panel">
      <h2>Parametry</h2>
      <form id="calc">${formHtml}</form>
    </div>
    <div class="sticky-sheet">${estimateSheet({ title: c.h1, sub: '' })}
      ${c.manualBudget ? `<div class="panel" id="manual-budget" style="margin-top:1rem"><h2>${c.manualBudgetLabels?.title || "Budżet z zakupem urządzeń"}</h2><ul class="rows"><li><span>${c.manualBudgetLabels?.base || "Montaż i materiały instalacyjne"}</span><strong data-installation-total>—</strong></li><li><span>${c.manualBudgetLabels?.extra || "Zakup urządzeń (własna kwota)"}</span><strong data-equipment-total>—</strong></li></ul><div class="total" role="status" aria-live="polite"><span class="t-label">Łączny budżet</span><span class="t-val" data-combined-total>—</span></div><p class="section-note" data-equipment-note>${c.manualBudgetLabels?.note || "Zakup urządzeń nie jest wyceniany przez portal."}</p></div>` : ''}
    </div>
  </div>

  ${compareLevels ? levelComparisonPanel({ ownCosts: c.manualBudget }) : ''}
  ${cityExampleTable(c, W_JSON, CITY_MAP)}

  ${(c.kontekst || []).map(([t, p]) => `<h2 style="margin-top:2.2rem">${t}</h2><p class="section-note">${p}</p>`).join('')}

  ${c.relatedGuides?.length ? `<section class="guide-related" aria-label="Poradniki powiązane z kalkulatorem">
  <h2>Jak zaplanować te prace?</h2>
  <p class="section-note">Ilustrowane poradniki pomogą ustalić zakres przed zamówieniem ekipy.</p>
  <div class="cards guide-topic-cards">${c.relatedGuides.map(([slug, title, description]) => `<article class="card guide-card">
    <a class="guide-card-media" href="${R}poradnik/${slug}/"><img src="${R}${guideImage(slug)}" alt="${title} — ilustracja" width="1200" height="675" loading="lazy" decoding="async"></a>
    <h3><a href="${R}poradnik/${slug}/">${title}</a></h3><p>${description}</p>
  </article>`).join('')}</div></section>` : ''}

  ${c.relatedPrices?.length ? `<h2 style="margin-top:2.2rem">Sprawdź stawki jednostkowe</h2>
  <p class="section-note">Poznaj podstawę kosztorysu: ceny robocizny i materiału, zakres prac oraz różnice między miastami.</p>
  <div class="city-links">${c.relatedPrices.map(([path, label]) => `<a href="${R}${path}">${label}</a>`).join('')}</div>` : ''}

  <h2 style="margin-top:2.5rem">Częste pytania</h2>
  ${c.faq.map(([q, a]) => `<h3 style="margin:1.2rem 0 .3rem">${q}</h3><p class="section-note">${a}</p>`).join('')}
</div></section>`,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      inLanguage: 'pl',
      mainEntity: c.faq.map(([q, a]) => ({
        '@type': 'Question',
        name: q,
        acceptedAnswer: { '@type': 'Answer', text: a },
      })),
    },
    script: `const W = ${W_JSON};
const CITIES = ${CITY_MAP};
(function(){
  const f = document.getElementById('calc');
  const sheet = document.getElementById('sheet');
  const comparison = document.getElementById('level-comparison');
  if (comparison) bindLevelComparison(comparison, f);
  bindForm(f, () => {
    const v = readForm(f);
    const [coef, cityName] = CITIES[v.city];
    const level = W.levels.find(l => l.id === (v.level || 'standard'));
    const L = [];
    const add = (id, qty) => L.push({ id, qty: Math.round(qty * 100) / 100, cm: 5 });
    ${c.logic}
    const est = estimate(W, L, coef, level.k);
    if (comparison) drawLevelComparison(comparison, W, L, coef, level.id, ${c.manualBudget ? 'Math.max(0, v.equipment || 0)' : '0'}, cityName);
    drawEstimate(sheet, W, est, { perUnit: window.__area, unit: ${JSON.stringify(c.priceUnit || 'm²')}, extra: ${c.manualBudget ? 'Math.max(0, v.equipment || 0)' : '0'}, extraLabel: ${JSON.stringify(c.manualBudgetLabels?.extra || 'Zakup urządzeń (własna kwota)')} });
    ${c.manualBudget ? `const budget = document.getElementById('manual-budget');
    const equipment = Math.max(0, v.equipment || 0);
    budget.querySelector('[data-installation-total]').textContent = F(R(est.total)) + ' zł';
    budget.querySelector('[data-equipment-total]').textContent = F(R(equipment)) + ' zł';
    budget.querySelector('[data-combined-total]').textContent = F(R(est.total + equipment)) + ' zł';
    budget.querySelector('[data-equipment-note]').textContent = equipment > 0 ? ${JSON.stringify(c.manualBudgetLabels?.filled || 'Łączny budżet obejmuje wpisaną kwotę urządzeń. Kosztorys powyżej dotyczy montażu.')} : ${JSON.stringify(c.manualBudgetLabels?.empty || 'Nie wpisano ceny zakupu urządzeń — budżet jest niepełny.')};` : ''}
    sheet.querySelector('[data-sheet-title]').textContent = cityName;
    sheet.querySelector('[data-sheet-sub]').textContent = window.__sub + ' · standard: ' + level.name.toLowerCase();
  });
  bindSheetActions(sheet);
})();`,
  });
}


/* ---------- spis kalkulatorów ---------- */

const GRUPY = [
  {
    nazwa: 'Całe mieszkanie albo dom',
    opis: 'Zaczynasz od zera i chcesz poznać rząd wielkości.',
    poz: [
      ['remont-mieszkania', 'Remont mieszkania', 'Pełny zakres pod klucz według metrażu, z wyborem standardu i miasta.'],
      ['wykonczenie-pod-klucz', 'Wykończenie od dewelopera', 'Stan deweloperski bez demontaży, za to z gładziami na całej powierzchni.'],
      ['poddasze', 'Wykończenie poddasza', 'Ocieplenie wełną, zabudowa skosów, ścianki kolankowe i podłoga.'],
    ],
  },
  {
    nazwa: 'Pojedyncze pomieszczenia',
    opis: 'Remontujesz jedno pomieszczenie i chcesz policzyć je dokładnie.',
    poz: [
      ['pokoj', 'Pokój', 'Gładzie, malowanie, podłoga i listwy. Najprostszy remont, do zrobienia etapami.'],
      ['materialy', 'Ile materiału kupić', 'Przelicznik z metrów na worki, wiadra i paczki, razem z zapasem na odpad.'],
      ['lazienka', 'Łazienka', 'Płytki, hydroizolacja, biały montaż i punkty wodne sztuka po sztuce.'],
      ['kuchnia', 'Kuchnia', 'Instalacje pod sprzęt, fartuch nad blatem, gładzie i podłoga.'],
    ],
  },
  {
    nazwa: 'Pojedyncze roboty',
    opis: 'Znasz zakres i potrzebujesz kwoty za konkretną robotę.',
    poz: [
      ['malowanie', 'Malowanie', 'Wymiary pokoju przeliczone na metry ścian i sufitu.'],
      ['zabudowa-gk', 'Zabudowa GK', 'Sufity podwieszane, okładziny ścian, ścianki działowe i wykończenie.'],
      ['gladzie-i-tynki', 'Gładzie i tynki', 'Tynk, gładź, grunt i malowanie rozdzielone na etapy.'],
      ['plytki', 'Układanie płytek', 'Podłoga i ściany osobno, format wielkoformatowy, hydroizolacja.'],
      ['demontaz-i-wywoz-gruzu', 'Demontaż i wywóz gruzu', 'Skucie płytek, tynków, rozbiórka ścianek, podłogi, tapety i wywóz odpadów.'],
      ['cyklinowanie-parkietu', 'Cyklinowanie parkietu', 'Renowacja, lakierowanie, nowe listwy i dodatkowe naprawy.'],
      ['panele-podlogowe', 'Panele i deska podłogowa', 'Powierzchnia, listwy, demontaż i wyrównanie podłoża, z wyborem rodzaju okładziny.'],
      ['instalacja-elektryczna', 'Instalacja elektryczna', 'Punkty, bruzdy, rozdzielnica, lampy i ogrzewanie podłogowe.'],
      ['instalacja-wod-kan', 'Hydraulika i instalacja wod-kan', 'Punkty wodno-kanalizacyjne, biały montaż i podłączenie urządzeń.'],
      ['wylewka', 'Wylewka podłogowa', 'Powierzchnia i grubość dają objętość zaprawy i liczbę worków.'],
      ['montaz-drzwi', 'Montaż drzwi', 'Drzwi wewnętrzne, zewnętrzne i własna cena zakupu.'],
      ['wymiana-okien', 'Wymiana okien', 'Montaż liczony za metr obwodu ramy, z ciepłym montażem.'],
    ],
  },
  {
    nazwa: 'Dom i otoczenie',
    opis: 'Prace na zewnątrz, sezonowe i zależne od pogody.',
    poz: [
      ['ocieplenie-elewacji', 'Ocieplenie elewacji', 'Obwód i wysokość minus otwory, styropian albo wełna.'],
      ['dach', 'Pokrycie dachu', 'Sześć rodzajów pokrycia, membrana, obróbki i rynny.'],
      ['kostka-brukowa', 'Kostka brukowa', 'Nawierzchnia z podbudową, obrzeża i odwodnienie.'],
      ['ogrodzenie', 'Ogrodzenie', 'Przęsła na metry bieżące plus podmurówka, brama i furtka.'],
      ['taras', 'Taras drewniany i kompozytowy', 'Deska, podkonstrukcja z legarami i montaż balustrady.'],
      ['balkon', 'Remont balkonu', 'Skucie, hydroizolacja ze spadkami, płytki mrozoodporne i balustrada.'],
      ['fotowoltaika', 'Fotowoltaika', 'Koszt instalacji za kWp, praca, materiały i dodatkowe koszty z oferty.'],
      ['modernizacja-ogrzewania', 'Modernizacja ogrzewania', 'Montaż pompy lub kotła, punkty C.O., grzejniki oraz własna cena urządzeń.'],
      ['klimatyzacja', 'Klimatyzacja i wentylacja', 'Split, multi-split, rekuperacja i kanały.'],
    ],
  },
];

const CALC_SEARCH_ALIASES = {
  "remont-mieszkania": "generalny remont mieszkania domu budżet",
  "wykonczenie-pod-klucz": "stan deweloperski nowe mieszkanie pod klucz",
  "poddasze": "adaptacja strychu skosy",
  "pokoj": "remont pokoju salon sypialnia",
  "materialy": "ile farby kleju worków paneli zapas",
  "lazienka": "łazienka prysznic wanna wc",
  "kuchnia": "remont kuchni",
  "malowanie": "malarz farba malowanie ścian sufitu",
  "zabudowa-gk": "gips karton g-k gk karton gips sufit podwieszany ścianka działowa",
  "gladzie-i-tynki": "szpachlowanie gładź tynk",
  "plytki": "glazura gres kafelki glazurnik",
  "demontaz-i-wywoz-gruzu": "rozbiórka kontener gruz skuwanie",
  "cyklinowanie-parkietu": "parkiet szlifowanie lakierowanie renowacja podłogi",
  "panele-podlogowe": "podłoga panele deski parkiet listwy",
  "instalacja-elektryczna": "elektryk elektryka gniazdka punkty rozdzielnica",
  "instalacja-wod-kan": "hydraulik woda kanalizacja wod kan",
  "wylewka": "posadzka jastrych anhydryt cement",
  "montaz-drzwi": "stolarz drzwi ościeżnica",
  "wymiana-okien": "okna stolarka ciepły montaż",
  "ocieplenie-elewacji": "termomodernizacja styropian wełna fasada",
  "dach": "dekarz dachówka blacha rynny",
  "kostka-brukowa": "brukarz podjazd chodnik kostka",
  "ogrodzenie": "płot brama furtka",
  "taras": "legary deski wpc kompozyt drewno",
  "balkon": "hydroizolacja balkon balustrada",
  "fotowoltaika": "pv panele słoneczne instalacja solarna magazyn energii",
  "modernizacja-ogrzewania": "pompa ciepła kocioł gazowy grzejniki co ogrzewanie",
  "klimatyzacja": "klimatyzator wentylacja rekuperacja split"
};

export function savedEstimatesPage() {
  return layout({
    title: 'Moje kosztorysy — zapisane warianty remontu',
    description: 'Zobacz i porównaj kosztorysy zapisane lokalnie w swojej przeglądarce.',
    path: '/moje-kosztorysy/',
    breadcrumb: [{name:'Cennik',path:'/'},{name:'Kalkulatory',path:'/kalkulatory/'},{name:'Moje kosztorysy'}],
    body: `
<section><div class="wrap">
  <h1>Moje kosztorysy</h1>
  <p class="lede">Porównaj zapisane budżety remontowe, otwórz wybrany wariant i przelicz go według aktualnej bazy cen.</p>
  <p class="section-note">Zapisy są przechowywane tylko w tej przeglądarce. Nie są kontem ani ofertą wykonawcy. Kwoty na kartach pochodzą z dnia zapisu; różne zakresy i daty nie są bezpośrednio porównywalne.</p>
  <p><a href="${R}kalkulatory/">Wybierz kalkulator i zapisz nową wycenę</a></p>
  <div id="saved-overview" hidden>
    <div class="guide-filter-wrap"><label for="saved-sort">Kolejność kosztorysów</label><div class="calc-filter-actions"><select id="saved-sort" data-saved-sort><option value="recent">Ostatnio zapisane</option><option value="low">Od najniższego budżetu</option><option value="high">Od najwyższego budżetu</option></select></div><p role="status" aria-live="polite" data-saved-overview-status class="guide-search-status"></p></div>
    <div class="saved-overview-controls">
      <label for="saved-view">Widok</label><select id="saved-view" data-saved-view><option value="cards">Karty</option><option value="table">Tabela porównawcza</option></select>
      <button type="button" data-saved-csv disabled>Pobierz porównanie CSV</button>
      <button type="button" data-saved-import-trigger>Importuj kopię CSV</button>
      <input type="file" data-saved-import-file accept=".csv,text/csv" hidden aria-label="Wybierz kopię kosztorysów CSV">
    </div>
    <div class="board-wrap saved-overview-table" data-saved-table hidden tabindex="0" role="region" aria-label="Porównanie zapisanych kosztorysów"></div>
    <div class="saved-overview-legend"><span class="saved-bar-labour">Robocizna</span><span class="saved-bar-material">Materiały</span><span class="saved-bar-extra">Koszty własne</span><span class="saved-bar-reserve">Rezerwa</span></div>
    <div class="saved-overview-grid" data-saved-overview-list></div>
  </div>
  <noscript><p>Włącz JavaScript, aby odczytać kosztorysy zapisane w przeglądarce.</p></noscript>
</div></section>`,
    script: `bindSavedOverview(document.getElementById('saved-overview'));`
  });
}

export function kalkulatoryIndexPage() {
  const ile = GRUPY.reduce((s, g) => s + g.poz.length, 0);
  return layout({
    title: `Kalkulatory kosztów remontu ${YEAR}`,
    description: `${ile} kalkulatorów kosztorysu: mieszkanie, łazienka, kuchnia, poddasze, elewacja, dach, kostka, ogrodzenie, okna i klimatyzacja. Kosztorys pozycja po pozycji.`,
    path: '/kalkulatory/',
    breadcrumb: [{ name: 'Cennik', path: '/' }, { name: 'Kalkulatory' }],
    body: `
<section><div class="wrap">
  <p class="eyebrow">${ile} kalkulatorów</p>
  <h1>Kalkulatory kosztorysu</h1>
  <p class="lede">Każdy liczy pozycja po pozycji, z podziałem na robociznę i materiał, i przelicza wynik na wybrane miasto. Kosztorys można wydrukować albo wysłać linkiem, bo parametry zapisują się w adresie strony.</p>
  <p class="section-note"><a href="${R}moje-kosztorysy/"><strong>Moje kosztorysy — porównaj zapisane warianty</strong></a></p>
  <div class="guide-filter-wrap calc-filter-wrap" id="calc-filter-controls" role="search" hidden>
    <label for="calc-filter"><strong>Znajdź kalkulator</strong></label>
    <input type="search" id="calc-filter" placeholder="Np. elektryk, pompa ciepła, sufit GK" autocomplete="off" aria-controls="calc-list">
    <label for="calc-category">Kategoria</label>
    <div class="calc-filter-actions">
      <select id="calc-category" aria-controls="calc-list"><option value="">Wszystkie kategorie</option>${GRUPY.map((g,i)=>`<option value="${i}">${g.nazwa}</option>`).join('')}</select>
      <button type="button" id="calc-reset">Wyczyść filtry</button>
    </div>
    <p class="guide-search-status" id="calc-filter-status" role="status" aria-live="polite">Wszystkie ${ile} kalkulatorów</p>
  </div>
  <div id="calc-list">
  ${GRUPY.map((g, i) => `
  <section class="calc-index-group" data-calc-group="${i}">
  <h2 style="margin-top:2rem">${g.nazwa}</h2>
  <p class="section-note">${g.opis}</p>
  <div class="cards">
    ${g.poz.map(([slug, tytul, opis]) => `<article class="card" data-calc-card data-search="${CALC_SEARCH_ALIASES[slug] || ''}"><h3><a href="${R}kalkulator/${slug}/">${tytul}</a></h3><p>${opis}</p></article>`).join('')}
  </div></section>`).join('')}
  </div>

  <h2 style="margin-top:2.2rem">Nie wiesz, od którego zacząć?</h2>
  <p class="section-note">Jeśli szukasz kwoty na już, szybciej trafisz do <a href="${R}">gotowych wyliczeń</a> dla typowych metraży. Jeśli masz już wycenę od ekipy, sprawdź ją w <a href="${R}sprawdz-oferte/">narzędziu do oceny oferty</a>. A jeśli dopiero planujesz zakres, zacznij od <a href="${R}poradnik/">poradników o kolejności prac</a>.</p>
</div></section>`,
    script: `(function(){
  const controls = document.getElementById('calc-filter-controls');
  const input = document.getElementById('calc-filter');
  const category = document.getElementById('calc-category');
  const reset = document.getElementById('calc-reset');
  const status = document.getElementById('calc-filter-status');
  const list = document.getElementById('calc-list');
  if (!controls || !input || !category || !reset || !status || !list) return;
  const normalize = s => String(s).toLocaleLowerCase('pl-PL').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').replace(/ł/g,'l').replace(/[^a-z0-9]+/g,' ').trim();
  const groups = Array.from(list.querySelectorAll('[data-calc-group]')).map(group => ({
    group,
    id: group.dataset.calcGroup,
    title: normalize(group.querySelector('h2').textContent),
    cards: Array.from(group.querySelectorAll('[data-calc-card]')).map(card => ({
      card, text: normalize(card.textContent + ' ' + card.dataset.search)
    }))
  }));
  function filter(){
    const tokens = normalize(input.value).split(' ').filter(Boolean);
    let count = 0;
    for (const g of groups) {
      let n = 0;
      for (const item of g.cards) {
        const show = (!category.value || category.value === g.id) && tokens.every(t => (item.text + ' ' + g.title).includes(t));
        item.card.hidden = !show;
        if (show) n++;
      }
      g.group.hidden = n === 0;
      count += n;
    }
    status.textContent = count ? 'Liczba wyników: ' + count : 'Brak wyników. Zmień zapytanie lub kategorię.';
    reset.disabled = !input.value && !category.value;
  }
  input.addEventListener('input', filter);
  category.addEventListener('change', filter);
  reset.addEventListener('click', () => { input.value = ''; category.value = ''; filter(); input.focus(); });
  controls.hidden = false;
  filter();
})();`,
  });
}

/* ---------- kalkulator materiałów ---------- */

function materialyPage({ c, sourceFlag }) {
  return layout({
    title: c.title,
    description: c.desc,
    path: `/kalkulator/${c.slug}/`,
    breadcrumb: [
      { name: 'Cennik', path: '/' },
      { name: 'Kalkulatory', path: '/kalkulatory/' },
      { name: c.h1 },
    ],
    body: `
<section><div class="wrap">
  <h1>${c.h1}</h1>
  <p class="lede">${c.lede}</p>
  ${sourceFlag}

  <div class="calc-grid" style="margin-top:1.5rem">
    <div class="panel">
      <h2>Powierzchnie</h2>
      <form id="calc">${c.fields([])}</form>
    </div>
    <div class="sticky-sheet">
      <div class="receipt">
        <div class="receipt-head">Lista zakupów<strong data-suma>—</strong><span data-sub>ilości z zapasem, w pełnych opakowaniach</span></div>
        <ul class="rows" data-rows></ul>
        <div class="sheet-actions">
          <button type="button" data-print>Drukuj lub zapisz PDF</button>
          <button type="button" data-copy>Kopiuj link do listy</button>
        </div>
        <p class="receipt-foot">Zużycie zależy od chłonności podłoża i techniki pracy. Podane wartości są typowe dla średnich warunków, a wiążące jest zawsze to, co producent podaje na opakowaniu.</p>
      </div>
    </div>
  </div>

  <h2 style="margin-top:2.2rem">Skąd te ilości</h2>
  <p class="section-note">Farba: litr na dziesięć metrów przy jednej warstwie. Grunt: litr na sześć metrów. Gładź: około jednego kilograma na metr przy dwóch cienkich warstwach, czyli worek dwudziestokilogramowy na dwadzieścia metrów. Klej do płytek: pięć kilogramów na metr przy grzebieniu 8 mm. Fuga: pół kilograma na metr przy typowej szerokości spoiny. Podkład pod panele: rolka na piętnaście metrów.</p>

  <h2 style="margin-top:2.2rem">Zapas, o którym warto pamiętać</h2>
  <p class="section-note">Do płytek dolicza się od pięciu do piętnastu procent zależnie od układu, i kupuje wszystko z jednej partii produkcyjnej. Do paneli pięć procent przy układzie prostym. Farby lepiej wziąć o jedno opakowanie więcej niż mniej: dokupiona później z innej partii potrafi różnić się odcieniem, a przy jasnych barwach widać to na styku ścian.</p>

  <h2 style="margin-top:2.5rem">Częste pytania</h2>
  ${c.faq.map(([q, a]) => `<h3 style="margin:1.2rem 0 .3rem">${q}</h3><p class="section-note">${a}</p>`).join('')}
</div></section>`,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      inLanguage: 'pl',
      mainEntity: c.faq.map(([q, a]) => ({
        '@type': 'Question',
        name: q,
        acceptedAnswer: { '@type': 'Answer', text: a },
      })),
    },
    script: `(function(){
  const f = document.getElementById('calc');
  const rows = document.querySelector('[data-rows]');
  const suma = document.querySelector('[data-suma]');
  const sheet = document.querySelector('.receipt');
  const wiersz = (nazwa, ile, jedn, uwaga) =>
    '<li><span class="label"><span>' + nazwa + '</span>' + (uwaga ? '<span class="qty">' + uwaga + '</span>' : '') +
    '</span><span class="val">' + F(ile) + ' ' + jedn + '</span></li>';
  bindForm(f, () => {
    const v = readForm(f);
    const sc = v.sciany || 0, pod = v.podloga || 0, pl = v.plytki || 0;
    const warstwy = parseInt(v.warstwy || '2', 10);
    const zapas = 1 + parseInt(v.uklad || '5', 10) / 100;
    const poz = [];
    if (sc > 0) {
      poz.push(['Grunt', Math.ceil(sc / 6 / 5), 'op. 5 l', 'litr na 6 m²']);
      poz.push(['Gładź', Math.ceil(sc / 20), 'worek 20 kg', 'kg na m²']);
      poz.push(['Farba', Math.ceil((sc * warstwy) / 10 / 5), 'op. 5 l', warstwy + ' warstwy']);
    }
    if (pl > 0) {
      poz.push(['Płytki', Math.ceil(pl * zapas), 'm²', 'z zapasem ' + Math.round((zapas - 1) * 100) + '%']);
      poz.push(['Klej do płytek', Math.ceil((pl * 5) / 25), 'worek 25 kg', '5 kg na m²']);
      poz.push(['Fuga', Math.ceil((pl * 0.5) / 5), 'op. 5 kg', 'pół kg na m²']);
      poz.push(['Silikon sanitarny', Math.max(1, Math.ceil(Math.sqrt(pl) * 0.6)), 'tuba', 'narożniki i styki']);
    }
    if (pod > 0) {
      poz.push(['Panele', Math.ceil(pod * 1.05), 'm²', 'z zapasem 5%']);
      poz.push(['Podkład pod panele', Math.ceil(pod / 15), 'rolka 15 m²', '']);
      poz.push(['Listwy przypodłogowe', Math.ceil((4 * Math.sqrt(pod)) / 2.5), 'szt. 2,5 m', 'obwód pomieszczenia']);
    }
    rows.innerHTML = poz.map(p => wiersz(p[0], p[1], p[2], p[3])).join('') ||
      '<li><span class="label"><span>Podaj powierzchnie po lewej</span></span><span class="val">—</span></li>';
    suma.textContent = poz.length ? poz.length + ' pozycji' : '—';
  });
  bindSheetActions(sheet);
})();`,
  });
}
