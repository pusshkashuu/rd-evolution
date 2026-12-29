'use strict';
function weekSummary(start,n){
  let done=0,total=0,perfect=0;
  const points=Array.from({length:7},(_,i)=>{
    if(i>=n)return null;
    const [x,y]=dayS(add(start,i));done+=x;total+=y;
    if(x===y&&y)perfect++;
    return y?Math.round(100*x/y):null;
  });
  return {points,done,total,perfect,rate:total?Math.round(100*done/total):null};
}
function weeklyGraph(){
  const today=T(), start=mon(sel), n=start>today?0:start===mon(today)?wd(today)+1:7;
  const now=weekSummary(start,n),old=weekSummary(add(start,-7),n);
  const delta=now.rate==null||old.rate==null?null:now.rate-old.rate;
  const change=old.done?Math.round((now.done-old.done)*100/old.done):null;
  const path=ps=>ps.map((v,i)=>v==null?'':(ps[i-1]==null?'M':'L')+(12+i*46)+' '+(94-.8*v)).join(' ');
  const end=add(start,6);
  const stamp=d=>pd(d).getDate()+' '+MG[pd(d).getMonth()].slice(0,3);
  return `<section class="c evolution-chart"><div class="row sp"><h3>${start===mon(today)?'Эта неделя':'Неделя'}</h3><small>${stamp(start)} — ${stamp(end)}</small></div>
  <div class="row"><strong class="week-rate ${now.rate?'growth':''}">${now.rate==null?'—':now.rate+'%'}</strong>
  ${delta!==null?`<span class="delta ${delta>0?'growth':''}">${delta>0?'↗ +':delta<0?'↘ ':''}${delta} п.п.</span>`:''}</div>
  <small>${now.total?`Выполнено ${now.done} из ${now.total} · Идеальных дней ${now.perfect}`:n?'Пока нет задач для сравнения':'Неделя ещё не началась'}</small>
  ${change!==null&&now.total?`<div class="row sp"><small>Задач к прошлой неделе</small><b class="${change>0?'growth':''}">${change>0?'+':''}${change}%</b></div>`:''}
  <svg viewBox="0 0 300 122" role="img" aria-label="Выполнение задач по дням недели">
  <path d="M12 14H288M12 54H288M12 94H288" stroke="var(--ln)" stroke-dasharray="3 4"/>
  <path d="${path(old.points)}" stroke="var(--mu)" stroke-width="1.5" stroke-dasharray="4 5" fill="none"/>
  <path d="${path(now.points)}" stroke="var(--green)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  ${now.points.map((v,i)=>`<g data-a="sel" data-d="${add(start,i)}"><rect x="${i*46-9}" width="43" height="122" fill="transparent"/>
  ${old.points[i]!=null?`<circle cx="${12+46*i}" cy="${94-.8*old.points[i]}" r="2" fill="var(--mu)"/>`:''}
  ${v!=null?`<circle cx="${12+46*i}" cy="${94-.8*v}" r="4" fill="var(--green)" stroke="var(--cd)" stroke-width="1.5"/>`:''}
  <text x="${12+46*i}" y="116" font-size="11" text-anchor="middle" fill="${wd(sel)===i?'var(--tx)':'var(--mu)'}">${DN[i]}</text></g>`).join('')}</svg>
  ${old.total?`<small>┄ Прошлая неделя · ${old.rate}% за те же дни</small>`:''}
  <div class="row sp"><small>Цель недели ${S.g.b}%</small><b>${now.rate==null?'—':now.rate+'%'}</b></div>${prog(now.rate||0)}
  <div class="row sp"><small>За месяц</small><b>${moPct(sel)}%</b></div>${prog(moPct(sel))}</section>`;
}
function celebrateDay(){
  if(NB.rm)return;
  document.querySelector('.gauge .hero')?.animate([{transform:'scale(1)'},{transform:'scale(1.09)',color:'var(--green)'},{transform:'scale(1)'}],{duration:480});
}
