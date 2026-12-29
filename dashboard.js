'use strict';
const dateLabel=d=>`${pd(d).getDate()} ${MG[pd(d).getMonth()]} ${d.slice(0,4)}`;
const daysTo=(d,count)=>Array.from({length:count},(_,i)=>add(d,i-count+1));
const metric=(label,value)=>`<div><small>${label}</small><strong>${value}</strong></div>`;
const screenHead=(name,action='')=>`<header class="row sp"><h1>${name}</h1>${action}</header>`;
A.today=()=>{sel=T();render()};

let allForDay='';
A.moreToday=()=>{allForDay=allForDay===sel?'':sel;render(false)};
function pluralRD(n,forms){
  return forms[n%100>=11&&n%100<=14?2:n%10===1?0:n%10>=2&&n%10<=4?1:2];
}
function taskSymbol(t){
  const symbol=[[/книг|читать|чтени/i,'📖'],[/футбол/i,'⚽'],[/англ|english/i,'🇬🇧'],[/трениров|зал|силова/i,'🏋️'],[/бег|пробеж/i,'👟'],[/вод[ау]/i,'💧'],[/сон|спать/i,'🌙'],[/учёб|учеб|урок/i,'🎓'],[/душ/i,'🚿'],[/молитв/i,'🙏']].find(([re])=>re.test(t.t))?.[1];
  return `<span class="task-symbol" aria-hidden="true">${symbol||(t.w?'🏋️':'')}</span>`;
}
const rdArrow='<svg width="12" height="16" viewBox="0 0 12 16" aria-hidden="true"><path d="M3 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const rdFire=`<svg class="blaze" viewBox="0 0 150 126" aria-hidden="true">
 <defs>
 <linearGradient id="rdCoal" x1=".7" x2=".37" y2="1"><stop stop-color="#ffe2e2"/><stop offset=".23" stop-color="#ffb365"/><stop offset=".43" stop-color="#f19b42"/><stop offset=".7" stop-color="#984e24" stop-opacity=".7"/><stop offset="1" stop-color="#2b2229" stop-opacity=".38"/></linearGradient>
 <linearGradient id="rdEdge" x2=".1" y2="1"><stop stop-color="#fff5ed"/><stop offset=".55" stop-color="#ffac59"/><stop offset="1" stop-color="#ffead5" stop-opacity=".18"/></linearGradient>
 <radialGradient id="rdGlow"><stop stop-color="#fd7915" stop-opacity=".45"/><stop offset="1" stop-color="#fa7300" stop-opacity="0"/></radialGradient>
 </defs>
 <ellipse cx="145" cy="106" rx="86" ry="78" fill="url(#rdGlow)"/>
 <path d="M28 140Q24 110 33 104Q32 119 66 120Q103 126 116 75Q119 106 151 94V130Z" fill="url(#rdCoal)" opacity=".15"/>
 <path d="M77 112C45 104 43 75 54 62Q54 71 63 73C59 54 92 44 95 23C110 42 95 56 106 62Q114 67 114 51C135 74 119 106 96 112C113 87 90 84 89 65Q62 89 77 112Z" fill="url(#rdCoal)" stroke="url(#rdEdge)" stroke-width=".75"/>
 <path d="M63 74Q64 60 81 49L75 63Q99 49 95 24Q107 55 89 59L82 57Q79 67 63 74M115 53Q124 72 105 93Q128 80 115 53" fill="#ffe5ab" opacity=".19"/>
 <path d="M55 64Q49 91 69 102Q52 80 55 64M103 65Q112 72 118 63Q115 79 103 65" fill="#ffb15e" opacity=".2"/>
</svg>`;
function todayFlame(){
  const s=mainSeries(),n=s?cur(s):0;
  return `<button type="button" class="c rd-card rd-fire" data-a="go" data-n="4">
    ${rdFire}<span class="rd-label"><svg width="23" height="27" viewBox="0 0 24 28" aria-hidden="true"><path fill="#ff692e" d="M10 27C-1 24 0 14 5 9Q5 12 7 12Q7 7 13 1Q18 4 17 10Q19 11 20 7Q28 21 15 27Q20 21 13 14Q6 21 10 27"/></svg>Стрик ${rdArrow}</span>
    <strong>${n} <span>${pluralRD(n,['день','дня','дней'])}</span></strong>
    <small>${n?'Продолжай в том же духе!':s?'Отметь первый день':'Создай первый стрик'}</small></button>`;
}
function homeWeek(){
  const monday=mon(sel),today=T(),days=Array.from({length:7},(_,i)=>add(monday,i)).filter(d=>d<=today);
  const completed=days.map(d=>workouts(d).filter(t=>S.done[d]?.includes(t.id)));
  const count=completed.flat().length,football=count>0&&completed.flat().every(t=>/футбол/i.test(t.t));
  const caption=monday===mon(today)?'на этой неделе':'за неделю';
  const peak=Math.max(1,...completed.map(a=>a.length));
  const bars=Array.from({length:7},(_,i)=>`<i style="height:${completed[i]?.length?Math.round(completed[i].length*100/peak):8}%" class="${completed[i]?.length?'filled':''}"></i>`).join('');
  let amount='••••',chart='';
  if(!S.hideMoney){
    const net=new Map(days.map(d=>[d,0]));
    for(const t of RDStore.transactions)if(net.has(t.date)&&(t.k==='in'||t.k==='out'))net.set(t.date,net.get(t.date)+(t.k==='in'?1:-1)*t.a);
    let sum=0;
    const series=[0,...days.map(d=>sum+=net.get(d))],lo=Math.min(...series),hi=Math.max(...series);
    const pts=series.map((v,i)=>[3+i*48/Math.max(1,days.length),hi===lo?16:27-22*(v-lo)/(hi-lo)]);
    const [x,y]=pts.at(-1),line=pts.map(([a,b],i)=>i?`C${a-24/days.length} ${pts[i-1][1]} ${a-24/days.length} ${b} ${a} ${b}`:`M${a} ${b}`).join('');
    chart=`<svg class="rd-spark ${sum>0?'growth':''}" viewBox="0 0 56 32" aria-hidden="true"><path d="${line}" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="${x}" cy="${y}" r="4" fill="currentColor"/></svg>`;
    amount=(sum>0?'+':'')+dfm(sum);
  }
  return `<div class="rd-duo">
    <button class="c rd-card" data-a="go" data-n="2"><span class="rd-label"><span aria-hidden="true">${football?'⚽':'🏃'}</span>${football?'Футбол':'Спорт'}${rdArrow}</span><strong>${count} ${pluralRD(count,['тренировка','тренировки','тренировок'])}</strong><small>${caption}</small><span class="rd-bars" aria-hidden="true">${bars}</span></button>
    <button class="c rd-card" data-a="go" data-n="3"><span class="rd-label"><svg width="19" height="21" viewBox="0 0 20 22" fill="none" stroke="var(--gold)" stroke-width="1.9" aria-hidden="true"><ellipse cx="10" cy="5" rx="7" ry="3.5"/><path d="M3 5v11c0 5 14 5 14 0V5M3 10c0 5 14 5 14 0"/></svg>Финансы${rdArrow}</span><strong>${esc(amount)}</strong><small>${caption}</small>${chart}</button>
  </div>`;
}
function home(){
  const [x,y]=dayS(sel),p=pc(sel),g=S.g.b,dt=pd(sel),more=y-3,full=allForDay===sel;
  const online=RDCloud.uid&&RDCloud.status().connected&&navigator.onLine;
  return `<div class="rd-ribbons" aria-hidden="true"></div><header class="row sp rd-head">
   <div class="row"><div class="brand">${brandMark()}</div>
    <button class="rd-version" data-a="wn" aria-label="Что нового в RD ${VER}"><svg width="17" height="14" viewBox="0 0 18 14" fill="currentColor" aria-hidden="true"><path d="M1 4L5 7L9 1L13 7L17 4L15 13H3Z"/><circle cx="1.5" cy="4" r="1.4"/><circle cx="9" cy="1.5" r="1.4"/><circle cx="16.5" cy="4" r="1.4"/></svg>${VER}</button></div>
   <div class="row"><button class="ib" data-a="community" aria-label="Друзья и рейтинг">${svg(PEOPLE,21)}</button><button id="pb" class="ib ${online?'connected':''}" data-a="prof" aria-label="Профиль">${portrait(43)}</button><button class="ib w" data-a="set" aria-label="Настройки">${svg(GEAR,26)}</button></div></header>
   <section class="c rd-card rd-date"><div class="row sp"><b>${dateLabel(sel)}</b><button class="link row" data-a="today">Сегодня ${rdArrow}</button></div>${strip(DN)}</section>
   ${todayFlame()}
   <section class="c rd-card daily-tasks">
    <div class="row sp">
      <button class="task-toggle row" data-a="tt" aria-expanded="${!S.hideT}" aria-controls="daily-list"><svg viewBox="0 0 22 22" width="22" height="22" aria-hidden="true"><rect width="22" height="22" rx="5" fill="currentColor"/><path d="M5 10l5 5 8-9" fill="none" stroke="var(--cd)" stroke-width="2.7"/></svg>Задачи <small>${x}/${y}</small>${rdArrow}</button>
      <button class="b gh sm" data-a="ta">+ Задача</button>
    </div>
    <div id="daily-list" ${S.hideT?'inert aria-hidden="true"':''}><div class="${full?'':'rd-short'}">${tasks(sel,false,true)}
      ${more>0?`<button class="rd-more" data-a="moreToday" aria-expanded="${full}"><span>${full?'−':'+'}</span>${full?'Свернуть':`Ещё ${more} ${pluralRD(more,['задача','задачи','задач'])}`}</button>`:''}
    </div></div>
   </section>
   ${homeWeek()}
<div class="c gauge" style="--p:${p}" data-p="${p}"><div class="row" style="gap:10px"><span class="gico">${svg(SUN,16)}</span><small>шкала дня</small></div>
  <div class="row sp" style="margin-top:14px;align-items:flex-end"><div><div class="gt" style="margin:0;font-size:clamp(18px,5.6vw,24px)">${DF[wd(sel)].toLowerCase()}<br>${dt.getDate()} ${MG[dt.getMonth()]}</div><small>${dt.getFullYear()}</small></div><div style="text-align:right"><span class="hero" style="font-size:clamp(32px,11vw,48px)">${x}/${y}</span><br><small>задач выполнено</small></div></div>
  <div class="gb"><div class="gf"></div><i class="gk" style="left:${g}%"></i><div class="gth"></div></div>
  <div class="gl" style="gap:4px"><small>вчера ${pc(add(sel,-1))}%</small><small class="mid" style="position:static;transform:none;margin-inline:auto">цель ${g}%</small><b class="${p?'growth':''}">${p}%</b></div></div>
  ${weeklyGraph()}
  <div class="g2"><button class="b gh" data-a="measure">Самочувствие</button><button class="b gh" data-a="library">Дневник</button></div><button class="link full" data-a="cycleEdit">Настроить цикл ›</button>`;
}
function mainSeries(){return S.st.find(s=>s.id==S.mainSt)||S.st[0]}
function frame(n,size,inside){
  const rank=tierIdx(n),style=RT[rank];
  const facets=Array.from({length:rank+3},(_,k)=>`<path transform="rotate(${360*k/(rank+3)} 50 50)" d="M47 6 50 1 53 6 50 9Z"/>`).join('');
  return `<span class="frame" style="width:${size}px;height:${size}px;--metal:${style.c};--shine:${style.l||'#fff'}">
  ${inside}<svg viewBox="0 0 100 100" aria-hidden="true" fill="var(--metal)">
  <circle cx="50" cy="50" r="44" stroke="var(--metal)" stroke-width="2" fill="none"/>
  <circle cx="50" cy="50" r="41" stroke="var(--shine)" stroke-width="1" fill="none" stroke-dasharray="${rank>=5?'10 3':'4 3'}"/>
  ${rank>0?facets:''}${rank>=6?'<path d="M39 8 36 0 45 4 50 0 55 4 64 0 61 8Z" stroke="var(--cd)"/>':''}</svg></span>`;
}
function portrait(size){
  const s=mainSeries();
  return frame(s?cur(s):0,size,avHTML(Math.round(size*.76),Math.round(size*.5)));
}
function framePanel(){
  const s=mainSeries();
  if(!s)return '<button class="b gh full" data-a="go" data-n="4">Создать стрик для обводки</button>';
  const n=cur(s),rank=tierIdx(n),next=RT[rank+1],record=Math.max(best(s),S.rb?.d||0);
  return `<section class="c"><small>Обводка · ${esc(s.n)}</small><h2>${RT[rank].n} · ${n} дн.</h2>
  ${next?`До «${next.n}» ещё ${next.d-n} дн.${prog((n-RT[rank].d)/(next.d-RT[rank].d)*100)}`:'Все обводки открыты'}
  <details><summary>Коллекция · рекорд ${record} дн.</summary><div class="frames">${RT.map(t=>`<div style="opacity:${t.d<=record?1:.5}">${frame(t.d,50,svg(USER,19))}<br>${t.n}<br>${t.d} дн.</div>`).join('')}</div></details></section>`;
}
const ringEl=(sz,t,inner,at)=>{
  if(!t)return`<div class="av-wrap" ${at||''} style="width:${sz}px;height:${sz}px">${inner}</div>`;
  const k=RT.indexOf(t),big=sz>=40,rt=(sz<40?2:3)+(k>=5&&big?1:0),rw=rt+(sz<40?2:3),es=sz<40?5:sz<60?7:9,no=t.e.includes('orbit2')?2:t.e.includes('orbit')?1:0;
  const tk=big&&t.tk?t.tk:null,out=rw+(tk?tk[4]+tk[3]:0),em=t.cr?(sz<44?'crown':''):t.em;
  const S2=(sz/2+out)*2*1.45,r=37,x=(r*Math.sin(1.082)).toFixed(2),y=(-r*Math.cos(1.082)).toFixed(2);
  const arc=t.cr&&sz>=44?`<svg class="rgs" width="${S2.toFixed(1)}" height="${S2.toFixed(1)}" viewBox="-50 -50 100 100" aria-hidden="true"><path id="c7p${sz}" d="M ${-x} ${y} A ${r} ${r} 0 0 1 ${x} ${y}" fill="none"/><text font-size="11" letter-spacing="4" text-anchor="middle"><textPath href="#c7p${sz}" startOffset="50%">CR7</textPath></text></svg>`:'';
  const lay=`${tk?`<i class="rgt" style="--ts:${tk[0]}deg;--tw:${tk[1]}deg;--tc:${tk[2]};--th:${tk[3]}px;--to:${tk[4]}px"></i>`:''}<i class="rgi"></i>`;
  return`<div class="av-wrap ${ringCls(t)}" ${at||''} style="--rc:${t.c};--re:${t.c2||t.c};${t.c2?`--rc2:${t.c2};`:''}${t.cr?'':`--rg:${t.g||mtl(t.c,t.l,t.k)};`}--rw:${rw}px;--rt:${rt}px;--es:${es}px;width:${sz}px;height:${sz}px">${inner}${lay}${no?'<i class="rgo"></i>':''}${no>1?'<i class="rgo rgo2"></i>':''}${em?`<i class="rgd rge-${em}"></i>`:''}${arc}</div>`;
};
function streaks(){
  const dt=pd(sel),y=dt.getFullYear(),mo=dt.getMonth(),nd=dim(y,mo),td=T(),ms=mainSeries();
  const card=s=>{
    const cells=!S.ex[s.id]?'':[...Array(nd)].map((_,i)=>{const d=ymd(new Date(y,mo,i+1));return`<i class="${s.ch[d]?'on':s.fr&&s.fr[d]?'fz':''} ${d==td?'td':''}">${i+1}</i>`}).join('');
    const c=cur(s),gl=S.g.s,isM=!!ms&&ms.id==s.id;
    return`<div class="c"><div class="row sp"><div class="row" style="flex:1;gap:12px;min-height:34px" data-a="ex" data-i="${esc(s.id)}"><h3 style="font-size:22px;margin:0">${esc(s.n)}</h3><span class="row" style="gap:4px;color:var(--mu)">${svg(FL,16)}<b>${c}</b></span></div><button class="ib star ${isM?'on':''}" data-a="mainSt" data-i="${esc(s.id)}" aria-label="Главный стрик для обводки профиля"><svg width="23" height="23" viewBox="0 0 24 24" fill="${isM?'currentColor':'none'}" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"><path d="M12 2 15 9 22.5 9.5 16.7 14.4 18.6 22 12 17.8 5.4 22 7.3 14.4 1.5 9.5 9 9Z"/></svg></button><div class="ck ${s.ch[sel]?'on':''}" data-a="sk" data-i="${esc(s.id)}" role="checkbox" aria-checked="${!!s.ch[sel]}">${s.ch[sel]?'✓':s.fr&&s.fr[sel]?'❄':''}</div></div>${recoveryBar(s)}
${!S.ex[s.id]?'':`<div>${s.desc?`<small>${esc(s.desc)}</small>`:''}<div class="g3" style="border-radius:16px;margin:14px 0"><div><b class="row" style="justify-content:center;gap:4px">${c}${svg(FL,18)}</b><small>серия</small></div><div><b>${Object.keys(s.ch).length}</b><small>отметок</small></div><div><b>${spct(s)}%</b><small>выполнение</small></div></div>${prog(c/gl*100)}<div class="row sp" style="margin-top:6px"><small>цель серии</small><small>${c} / ${gl} дн.</small></div><div class="t" style="margin-top:10px"><span class="tt">Рекорд</span><span class="mu">${best(s)} дн.</span></div><div class="t"><span class="tt">Начало</span><span class="mu">${esc(s.s)}</span></div><div class="t" data-a="mainSt" data-i="${esc(s.id)}"><span class="tt">Главный для обводки профиля</span><span class="mu">${isM?'да ★':'сделать главным'}</span></div><small style="display:block;margin-top:12px">${MN[mo]} ${y}</small><div class="dots" style="margin-top:6px">${cells}</div><button class="b gh" data-a="se" data-i="${esc(s.id)}" style="width:100%;margin-top:12px">Изменить</button></div>`}</div>`;
  };
  let rc='';
  if(ms){const d0=cur(ms),rt=RT[tierIdx(d0)],nx=RT[tierIdx(d0)+1];rc=`<div class="c row streak-summary" style="gap:18px;padding:18px 20px">${ringEl(52,rt,`<div class="prof-av" style="width:52px;height:52px">${avHTML(52,26)}</div>`)}<div style="flex:1;min-width:0"><b>Обводка · ${rt.n}</b><br><small>Главный стрик: ${esc(ms.n)} · ${d0} дн.${nx?'. До «'+nx.n+'» ещё '+(nx.d-d0)+' дн.':'. Высший цвет'}</small></div><button class="b gh sm" data-a="prof">Профиль</button></div>`}
  return`<div class="streak-view"><h1 style="margin:6px 0 12px">Стрики</h1><div class="c">${strip()}</div>${rc}<button class="b" data-a="sa" style="width:100%;margin-bottom:12px">Новый стрик</button>${S.st.length?S.st.map(card).join(''):'<p class="mu">Пока нет ни одного стрика</p>'}</div>`;
}
A.mainSt=d=>{const s=S.st.find(x=>x.id==d.i);if(!s)return;S.mainSt=s.id;render();toast('Главный стрик для обводки: «'+s.n+'»')};
function recovery(s){
  const today=T();
  let day=add(today,-1),missed=0,run=0;
  while(day>=s.s&&!has(s,day)&&missed<4){
    missed++;
    day=add(day,-1);
  }
  if(!missed||missed>3)return null;
  while(day>=s.s&&has(s,day)){
    run++;
    day=add(day,-1);
  }
  if(run<5)return null;
  if(missed===1){
    if(Object.keys(s.fr||{}).some(d=>d>add(today,-7)))return null;
    return {missed,run,label:'Заморозить',ready:true};
  }
  return {missed,run,label:'Щит',ready:!S.shAt||add(S.shAt,14)<=today};
}
function recoveryBar(s){
  const info=recovery(s);
  if(!info)return '';
  const {missed,run,label,ready}=info;
  return `<div class="fzbar"><small>${missed===1?'Вчера пропущен':'Пропущено '+missed+' дн.'} · серия ${run} дн.</small>
    ${ready?`<button class="b sm" data-a="restoreAsk" data-i="${esc(s.id)}">${label}</button>`:'<small>Щит перезаряжается</small>'}</div>`;
}
A.restoreAsk=({i})=>{
  const s=S.st.find(x=>x.id==i);
  const info=s&&recovery(s);
  if(!info?.ready)return;
  modal(`<h3>${info.missed===1?'Заморозить вчерашний день?':'Использовать щит обводки?'}</h3>
    <p>«${esc(s.n)}» · серия ${info.run} дн. Заморозить пропущенные дни (${info.missed})?</p>
    <div class="row"><button class="b" data-a="restoreRun" data-i="${esc(i)}" data-d="${T()}">Применить</button>
    <button class="b gh" data-a="close">Отмена</button></div>`);
};
A.restoreRun=({i,d})=>{
  close();
  const s=S.st.find(x=>x.id==i);
  const info=s&&recovery(s);
  if(!info?.ready||d!==T())return toast('Проверь даты серии');
  s.fr??={};
  for(let k=1;k<=info.missed;k++)s.fr[add(d,-k)]=1;
  if(info.missed>1)S.shAt=d;
  render();
  toast('Серия восстановлена · '+cur(s)+' дн.');
};
