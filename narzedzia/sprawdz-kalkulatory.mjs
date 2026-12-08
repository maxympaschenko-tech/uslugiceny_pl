import works from '../src/data/works.json' with { type: 'json' };
import cities from '../src/data/cities.json' with { type: 'json' };
import { CALCS } from '../src/pages-calc.mjs';
import { calcScript } from '../src/templates.mjs';

const W = { byId: Object.fromEntries(works.works.map(w => [w.id,w])), units: works.units, categories: works.categories, levels: works.levels };
const cityOptions = cities.map(c => ({ v: c.slug, t: c.name }));
const engine = new Function(calcScript + '\nreturn {estimate, F, estimateCsv, drawEstimate, bindSheetActions, printEstimateTable, budgetReserve, validSavedEstimate, storeSavedEstimate, readSavedEstimates, savedComparisonRows, savedOverviewCsv, parseSavedOverviewCsv, savedOverviewTable, levelComparison, drawLevelComparison, bindLevelComparison};')();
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
  if (![result.total,result.labour,result.material].every(Number.isFinite) || result.total<0) throw new Error(calc.slug + ': pusty lub niepoprawny kosztorys');
  return result;
}
let checked=0, examples=0, variants=0;
for (const calc of CALCS.filter(c=>!c.wlasnyWynik)) {
  const formHtml=calc.fields(cityOptions);
  const v=defaults(formHtml);
  const choices=[...formHtml.matchAll(/<select\b([^>]*)>([\s\S]*?)<\/select>/g)].map(m=>({name:attr(m[1],'name'),values:[...m[2].matchAll(/<option\b[^>]*>/g)].map(o=>attr(o[0],'value'))})).filter(s=>s.name!=='city');
  for (const city of cities) {
    const standard=calculate(calc,{...v,city:city.slug},city.coef);
    if (standard.total<=0) throw Error(calc.slug + ': pusty kosztorys domyślny');
    checked++;
    for (const choice of choices) {
      const results = new Map();
      for (const value of choice.values) {
        const result=calculate(calc,{...v,[choice.name]:value,city:city.slug},city.coef);
        results.set(value,result.total);
        variants++;
      }
      if(choice.name==='level' && !(results.get('ekonom') <= results.get('standard') && results.get('standard') <= results.get('premium'))) throw Error(calc.slug + ': nieprawidłowa kolejność standardów');
    }
    for (const name of Object.keys(v).filter(k=>typeof v[k]==='boolean')) {
      calculate(calc,{...v,[name]:!v[name],city:city.slug},city.coef);
      variants++;
    }
    if(calc.cityExample){
      const example=calc.cityExample;
      const actual=calculate(calc,{...v,...example.params,city:city.slug},city.coef);
      const expected=engine.estimate(W,example.lines.map(([id,qty])=>({id,qty,cm:5})),city.coef,1);
      if(Math.abs(actual.total-expected.total)>0.000001) throw new Error(calc.slug+': przykład niezgodny z kalkulatorem w '+city.name);
      examples++;
    }
  }
}
console.log('Kalkulatory OK: '+checked+' wycen domyślnych, '+examples+' zgodnych przykładów miejskich, '+variants+' wariantów formularzy.');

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

const {validNumber,readForm,restoreForm,syncUrl,bindForm}=new Function('URLSearchParams','location','history','document',calcScript+'\nreturn {validNumber,readForm,restoreForm,syncUrl,bindForm};')(URLSearchParams,
  {search:'?area=0&city=bad&level=premium&trim=2.5&extra=1&track=test',pathname:'/kalkulator/test/',hash:'#calc'},
  {replaceState(_a,_b,url){savedUrl=url;}},
  {createElement(){return {setAttribute(){},hidden:true,textContent:''};}});
let savedUrl='';
const input=(name,value,min,max,step)=>({name,value,defaultValue:value,min,max,step,type:'number',validity:{badInput:false},setAttribute(){},removeAttribute(){}});
const selectField=(name,value,options)=>({name,value,tagName:'SELECT',options:options.map(value=>({value,disabled:false})),setAttribute(){},removeAttribute(){}});
const area=input('area','25','1','1000','.5'), trim=input('trim','18','0','1000','.5'), city=selectField('city','warszawa',['warszawa','krakow']), level=selectField('level','standard',['ekonom','standard','premium']), extra={name:'extra',type:'checkbox',checked:false,setAttribute(){},removeAttribute(){}};
const fields=[area,trim,city,level,extra], listeners={};
const form={querySelectorAll(){return fields;},appendChild(){},addEventListener(k,fn){listeners[k]=fn;}};
if(validNumber(area,'')||validNumber(area,'0')||validNumber(area,'1.1')||validNumber(area,'1001')||validNumber(area,'NaN')||!validNumber(area,'1.5')||!validNumber(trim,'')) throw Error('Błędna walidacja liczb');
let runs=0, last={};
bindForm(form,()=>{runs++;last=readForm(form);});
if(last.area!==25||last.city!=='warszawa'||last.level!=='premium'||last.trim!==2.5||last.extra!==true||!savedUrl.includes('track=test')||!savedUrl.includes('area=25')||!savedUrl.endsWith('#calc')) throw Error('Błędne odtwarzanie adresu');
area.value='';listeners.input();
if(runs!==1||last.area!==25) throw Error('Pusta wymagana ilość zmienia kosztorys');
listeners.focusout({target:area});
if(area.value!=='25'||runs!==2) throw Error('Nie przywrócono ostatniej poprawnej ilości');
area.value='30';listeners.input();
if(last.area!==30||!savedUrl.includes('area=30')) throw Error('Nie zapisano aktualnej ilości');
console.log('Walidacja OK: puste pola, zakres, krok, błędne parametry URL, przywracanie i zapis.');

const comparisonLines=[{id:'cyklinowanie',qty:25,cm:5},{id:'listwy',qty:18,cm:5}];
let compared=0;
for(const city of cities){
  const variants=engine.levelComparison(W,comparisonLines,city.coef,250);
  for(const variant of variants){
    const expected=engine.estimate(W,comparisonLines,city.coef,works.levels.find(l=>l.id===variant.id).k);
    if(Math.abs(variant.total-(expected.total+250))>1e-7 || variant.extra!==250 || variant.labour!==expected.labour || variant.material!==expected.material) throw Error('Porównanie standardów: '+city.slug);
    compared++;
  }
}
console.log('Porównanie standardów OK: '+compared+' wariantów z kosztami własnymi.');

const contingency=engine.budgetReserve(1650,125.5,15);
if(Math.abs(contingency.reserve-266.325)>1e-7||Math.abs(contingency.total-2041.825)>1e-7||engine.budgetReserve(1650,125.5,999).rate!==0) throw Error('Błędna rezerwa');
const reserveCsv=engine.estimateCsv(W,csvExample,{},125.5,'Naprawy',15);
if(!reserveCsv.includes('Rezerwa budżetowa (15%)')||!reserveCsv.includes('Budżet z rezerwą')||!reserveCsv.includes('2041,83')) throw Error('Brak rezerwy w CSV');
const reservePrint=engine.printEstimateTable(W,csvExample,125.5,'Naprawy',15);
if(!reservePrint.includes('Rezerwa budżetowa (15%)')||!reservePrint.replace(/\s/g,'').includes('2041,83')) throw Error('Brak rezerwy na wydruku');
if(engine.estimateCsv(W,csvExample,{},0).includes('Budżet z rezerwą')) throw Error('Rezerwa dodana bez wyboru');
console.log('Rezerwa OK: procent, koszty własne, CSV i wydruk.');

const sampleSaved={href:'/kalkulator/cyklinowanie-parkietu/?area=25',name:'Parkiet',title:'Łódź',sub:'25 m²',updated:'2026-08',savedAt:'2026-12-07T12:00:00Z',labour:1300,material:350,extra:100,reserve:175,total:1925};
if(!engine.validSavedEstimate(sampleSaved)||engine.validSavedEstimate({...sampleSaved,href:'javascript:alert(1)'})||engine.validSavedEstimate({...sampleSaved,total:1}))throw Error('Niepoprawna walidacja zapisów');
let savedItems=[];
for(let i=0;i<15;i++)savedItems=engine.storeSavedEstimate(savedItems,{...sampleSaved,href:'/kalkulator/cyklinowanie-parkietu/?area='+i});
if(savedItems.length!==12||!savedItems[0].href.endsWith('14'))throw Error('Limit zapisów');
savedItems=engine.storeSavedEstimate(savedItems,{...savedItems[3],name:'Zmieniony'});
if(savedItems.length!==12||savedItems[0].name!=='Zmieniony')throw Error('Duplikat zapisów');
if(engine.readSavedEstimates({getItem:()=>JSON.stringify([sampleSaved,{href:'//evil.example'}])}).length!==1)throw Error('Walidacja zapisanej listy');
console.log('Zapis kosztorysów OK: limit, duplikaty, walidacja adresów i kwot.');

const compareSaved=[sampleSaved,{...sampleSaved,href:'/kalkulator/cyklinowanie-parkietu/?area=30',labour:1500,total:2125}];
if(engine.savedComparisonRows(compareSaved,'high')[0].total!==2125||engine.savedComparisonRows(compareSaved,'low')[0].total!==1925||engine.savedComparisonRows(compareSaved,'recent')[0]!==sampleSaved)throw Error('Sortowanie zapisów');
console.log('Widok zapisanych kosztorysów OK: kolejność i sortowanie budżetów.');

const overviewCsv=engine.savedOverviewCsv([{...sampleSaved,name:'=SUM(1;2)'},compareSaved[1]]);
if(!overviewCsv.startsWith('\uFEFF')||!overviewCsv.includes('"1925,00"')||!overviewCsv.includes('"2125,00"')||!overviewCsv.includes('"\'=SUM(1;2)"')||overviewCsv.split('\r\n').length!==4)throw Error('Eksport porównania');
const overviewTable=engine.savedOverviewTable([{...sampleSaved,name:'<Parkiet>'},compareSaved[1]]);
if(!overviewTable.includes('&lt;Parkiet&gt;')||!overviewTable.replace(/\s/g,'').includes('1925,00')||!overviewTable.includes('scope="row"')||!overviewTable.includes('Rezerwa'))throw Error('Tabela porównania');
console.log('Porównanie zapisów OK: tabela, CSV, polskie liczby i bezpieczne pola.');

const roundTrip=engine.parseSavedOverviewCsv(engine.savedOverviewCsv([sampleSaved,compareSaved[1]]));
if(roundTrip.items.length!==2||roundTrip.items[0].total!==1925||roundTrip.items[1].total!==2125||roundTrip.items[0].reserve!==175)throw Error('CSV import round trip');
for(const bad of ['','hello','"Kosztorys";"zły"','"broken']){let rejected=false;try{engine.parseSavedOverviewCsv(bad)}catch(e){rejected=true}if(!rejected)throw Error('Bad CSV accepted');}
const foreign=engine.savedOverviewCsv([sampleSaved]).replace('https://uslugiceny.pl','https://evil.example');let rejected=false;try{engine.parseSavedOverviewCsv(foreign)}catch(e){rejected=true}if(!rejected)throw Error('Foreign URL accepted');
console.log('Import CSV OK: round trip, Polish numbers, malformed files and host validation.');
