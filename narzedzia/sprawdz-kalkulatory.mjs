import works from '../src/data/works.json' with { type: 'json' };
import cities from '../src/data/cities.json' with { type: 'json' };
import { CALCS } from '../src/pages-calc.mjs';
import { calcScript } from '../src/templates.mjs';

const W = { byId: Object.fromEntries(works.works.map(w => [w.id,w])), units: works.units, categories: works.categories, levels: works.levels };
const cityOptions = cities.map(c => ({ v: c.slug, t: c.name }));
const engine = new Function(calcScript + '\nreturn {estimate, F};')();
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
