import works from '../src/data/works.json' with { type: 'json' };
import cities from '../src/data/cities.json' with { type: 'json' };
import { CALCS } from '../src/pages-calc.mjs';
import { calcScript } from '../src/templates.mjs';

const W = { byId: Object.fromEntries(works.works.map(w => [w.id,w])), units: works.units, categories: works.categories, levels: works.levels };
const cityOptions = cities.map(c => ({ v: c.slug, t: c.name }));
const engine = new Function(calcScript + '\nreturn {estimate, F, estimateCsv, drawEstimate, bindSheetActions, printEstimateTable};')();
const attr = (html, key) => html.match(new RegExp('\\b' + key + '="([^"]*)"'))?.[1];
function defaults(html) {
  const values = {};
  for (const match of html.matchAll(/<input\b[^>]*>/g)) {
    const tag = match[0], name = attr(tag, 'name');
    if (!name) continue;
    const type = attr(tag,'type');
    if (type === 'checkbox') values[name] = /\bchecked\b/.test(tag);
    else if (type === 'number') values[name] = Number(attr(tag,'value') || 0);
  }
  for (const match of html.matchAll(/<select\b([^>]*)>([\s\S]*?)<\/select>/g)) {
    const options = [...match[2].matchAll(/<option\b[^>]*>/g)].map(m=>m[0]);
    const chosen = options.find(o=>/\bselected\b/.test(o)) || options[0];
    values[attr(match[1], 'name')] = attr(chosen || '', 'value');
  }
  return values;
}
function calculate(calc,v,coef) {
  const lines=[], window={};
  const add=(id,qty)=> {
    if (!W.byId[id]) throw new Error(calc.slug + ': nieznana robota ' + id);
    if (!Number.isFinite(qty) || qty < 0) throw new Error(calc.slug + ': niepoprawna ilość ' + id);
    lines.push({id,qty:Math.round(qty*100)/100,cm:5});
  };
  new Function('v','add','window','F',calc.logic)(v,add,window,engine.F);
  const level = works.levels.find(l=>l.id===(v.level || 'standard'));
  if (!level) throw new Error(calc.slug + ': brak standardu');
  const result = engine.estimate(W,lines,coef,level.k);
  if (![result.total,result.labour,result.material].every(Number.isFinite) || result.total<=0) throw new Error(calc.slug + ': pusty lub niepoprawny kosztorys');
  return result;
}
let checked=0, examples=0;
for (const calc of CALCS.filter(c=>!c.wlasnyWynik)) {
  const v=defaults(calc.fields(cityOptions));
  for (const city of cities) {
    calculate(calc,{...v,city:city.slug},city.coef);
    checked++;
    if(calc.cityExample){
      const example=calc.cityExample;
      const actual=calculate(calc,{...v,...example.params,city:city.slug},city.coef);
      const expected=engine.estimate(W,example.lines.map(([id,qty])=>({id,qty,cm:5})),city.coef,1);
      if(Math.abs(actual.total-expected.total)>0.000001) throw new Error(calc.slug+': przykład niezgodny z kalkulatorem w '+city.name);
      examples++;
    }
  }
}
console.log('Kalkulatory OK: '+checked+' wycen domyślnych, '+examples+' zgodnych przykładów miejskich.');

const csvExample = engine.estimate(W,[{id:'cyklinowanie',qty:25,cm:5}],1,1);
const csv = engine.estimateCsv(W,csvExample,{title:'Łódź',sub:'=test',updated:works.meta.updated,url:'https://uslugiceny.pl/'},125.5,'Naprawy "własne"');
if (!csv.startsWith('\uFEFF') || !csv.includes('\r\n') || !csv.includes('"Cyklinowanie i lakierowanie parkietu"') || !csv.includes('"Naprawy ""własne"""') || !csv.includes('"1300,00";"350,00";"125,50";"1775,50"')) throw Error('Niepoprawny eksport CSV');
const plain = engine.estimateCsv(W,csvExample,{},0);
if (plain.includes('"Własna wycena"') || !plain.includes('"1300,00";"350,00";"0,00";"1650,00"')) throw Error('Niepoprawny eksport bez dopłat');
console.log('Eksport CSV OK: polskie znaki, wartości liczbowe, dopłaty i sumy.');

const printed = engine.printEstimateTable(W,csvExample,125.5,'Naprawy <dodatkowe>');
if (!printed.includes('Naprawy &lt;dodatkowe&gt;') || !printed.includes('1775,50'.replace('1775','1\u00a0775')) && !printed.includes('1775,50') || !printed.includes('Robocizna') || !printed.includes('Materiały')) throw Error('Niepoprawny wydruk kosztorysu');
const withoutExtra = engine.printEstimateTable(W,csvExample,0,'Nie dodawać');
if(withoutExtra.includes('Nie dodawać') || !withoutExtra.includes('Cyklinowanie i lakierowanie parkietu')) throw Error('Niepoprawny wydruk bez dopłat');
console.log('Wydruk OK: pozycje, robocizna, materiały, dopłaty, suma i kodowanie HTML.');
