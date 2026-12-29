'use strict';
let settingPage='',rdReady=false;
const PEOPLE='<circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a7 6 0 0 1 14 0v1M16 5a3.5 3.5 0 0 1 0 7m2 3q4 1 4 5"/>';
const lockIcon='<rect x="4" y="10" width="16" height="12" rx="4"/><path d="M7 10V7a5 5 0 0 1 10 0v3M12 15v2"/>';
const RD_MARK='<svg role="img" aria-label="RD" width="64" height="32" viewBox="0 0 136 56" fill="currentColor"><path d="M16 1H53C72 1 77 30 60 39L72 55H54L42 40H26L17 55H0L17 27H51C59 27 59 15 51 15H25Z M76 1H108A27 27 0 1 1 108 55H76V41H108A13 13 0 1 0 108 15H76Z"/></svg>';
const BAT_MARK='<svg aria-label="Летучая мышь" role="img" width="63" height="34" viewBox="0 0 80 40" fill="currentColor"><path d="M1 4Q15 0 27 4C18 8 26 18 34 14L36 6L39 10H41L44 6L46 14C54 18 62 8 53 4Q65 0 79 4L70 9L63 23Q55 19 52 28Q45 26 40 39Q35 26 28 28Q25 19 17 23L10 9Z"/></svg>';
const LOOKS={original:['RD Original','#f1f1f1','#141414','RD'],batman:['Batman','#e8bd54','#191a1c','bat'],titanium:['Titanium','#c0d0df','#262c35','RD'],crimson:['Crimson','#ff6876','#29171b','RD']};
const currentLook=()=>Object.hasOwn(LOOKS,S.look)?S.look:'original';
const brandMark=(key=S.mark||LOOKS[currentLook()][3])=>key==='bat'?BAT_MARK:RD_MARK;
const interfaceLang=()=>S.lang==='en'?'en':'ru';
const navigationName=i=>interfaceLang()==='en'?['Home','Plan','Body','Money','Streaks'][i]:NAVL[i];
function applyLook(root){
  root.dataset.look=currentLook();root.dataset.accent=['green','mono'].includes(S.accent)?S.accent:'auto';
  NB.rm=!!S.still||matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.toggle('still',NB.rm);
}
function onlineCard(){
  return `<button class="person panel" data-a="${RDCloud.uid?'onlineProfile':'account'}">${svg(PEOPLE)}<span>${RDCloud.uid?'Мой онлайн-профиль':'Войти в RD'}<small>${RDCloud.uid?'Статистика и достижения':'Синхронизация, друзья и рейтинг'}</small></span>›</button>`
}
const sectionTitles={account:'Аккаунт',design:'Персонализация',privacy:'Конфиденциальность',data:'Данные',system:'Система',other:'Цели и валюта',health:'Состояние RD'};
const pref=(i,l,a,v='',x='')=>RW(i,l,chv(esc(v)),a,x);
const group=(...rows)=>'<div class="grp">'+rows.join('')+'</div>';
const pageRow=(k,i,info='')=>pref(i,sectionTitles[k],'prefPage',info,'data-k="'+k+'"');
function settings(){
 const k=settingPage, title=sectionTitles[k]||'Настройки';
 const back=k?`<button class="link" data-a="prefPage" data-k="${k==='health'?'system':''}">‹ Назад</button>`:'';
 let body;
 switch(k){
 case 'account':body=group(pref(USER,'Аккаунт и пароль','account',RDCloud.uid?'Выполнен вход':'Войти'),pref(PEOPLE,'Мой онлайн-профиль','onlineProfile'),pref(USER,'Личный профиль','prof'),pref(PEOPLE,'Друзья и чат','friends'),pref(ICO.gem,'Рейтинг','leaders'))+group(pageRow('privacy',lockIcon));break;
 case 'privacy':body=group(pref(EYE1,'Профиль и видимость данных','privacy'))+group(pref(lockIcon,'PIN на устройстве','setPin',hasPin()?'Включён':'Выключен'))+'<small>PIN закрывает экран при запуске и сворачивании. Данные на устройстве остаются без шифрования.</small>';break;
 case 'design':body=appearance();break;
 case 'data':body=group(pref(ICO.ref,'Синхронизация','syncNow',RDCloud.uid?'Запустить':'Войти'),pageRow('health',ICO.inf),pref(ICO.ref,'Конфликты','conflicts',String(RDStore.conflicts().length)))+
 group(pref(ICO.up,'Экспорт','exp'),pref(ICO.dn,'Импорт','imp'),pref(ICO.goal,'Резервные копии','backup'),RDStore.hasLegacy()?pref(lockIcon,'Архив прежнего режима','legacyDark'):'')+group(RW(ICO.tr,'Сбросить историю','','rall','','dg'));break;
 case 'system':body=group(RW(ICO.bell,'Помощник',swt(!S.buddyOff),'bdy'),RW(ICO.bell,'Копия по субботам',swt(!S.remOff),'rmt'))+
 group(pageRow('health',ICO.inf),pref(ICO.ref,'Обновления','checkUpdate',updateText),pref(ICO.spk,'История изменений','wn',VER));break;
 case 'health':body='<div class="grp" id="health3" role="status">Загрузка…</div>'+group(pref(ICO.ref,'Обновить показатели','measureCloud'),pref(ICO.ref,'Проверить обновления','checkUpdate'))+'<small>Размеры соответствуют данным RD. В облаке указан объём JSON без файлов и служебных данных.</small>';break;
 case 'other':body=preferences();break;
 default:body=onlineCard()+group(pageRow('account',USER),pageRow('design',SUN,LOOKS[currentLook()][0]),pageRow('privacy',lockIcon))+group(pageRow('other',ICO.goal),pageRow('data',ICO.up),pageRow('system',GEAR))+
 `<button class="build-info" data-a="wn">RD ${VER} · ${RELEASE}</button>`
 }
 return `<section class="settings"><header class="row sp">${back}<h1>${title}</h1><button class="b gh sm" data-a="go" data-n="0">Готово</button></header>${body}</section>`
}
function preferences(){
 const rt=S.rates,R=RW,sw=swt,ch=chv;
   const rr=(k,n)=>k=='UZS'?R(ICO.rub,'1 ₽ в сумах',ch(rt.UZS?NF.format(Math.round(1/rt.UZS*100)/100)+' сум':'не задан'),'rt','data-k="UZS"'):R(ICO.rub,'1 '+n,ch(rt[k]?rub(rt[k]):'не задан'),'rt','data-k="'+k+'"');
 return `<div class="sh2">Цели</div>${group(pref(ICO.goal,'Цель недели','gs',S.g.b+'%','data-k="b"'),pref(ICO.fl,'Цель серии','gs',S.g.s+' дн.','data-k="s"'))}
 <div class="sh2">Валюта</div><div class="grp">${R(ICO.rub,'Основная валюта',ch(CURN[dcur()]),'dcu')}${R(ICO.ref,'Сбросить валюты панелей',ch(Object.keys(S.pc).length?Object.keys(S.pc).length+' шт.':''),'pcres')}</div>
 <div class="sh2">Курсы валют</div><div class="grp">${rr('USD','доллар ($)')}${rr('EUR','евро (€)')}${rr('UZS')}${R(ICO.ref,'Автообновление курса',sw(!S.autoOff),'art')}${R(ICO.ref,'Обновить сейчас',ch(''),'rnow')}</div>
 <small style="display:block;margin:0 4px 8px;opacity:.7">${S.ratesAt?'Обновлено '+new Date(S.ratesAt).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})+(S.ratesDate?' · курс на '+esc(S.ratesDate.slice(0,10).split('-').reverse().join('.')):''):'Курс задан вручную'}</small>`
}
function appearance(){
 const th=S.theme;
   const pv=(k,n,bg)=>`<div class="${th==k?'on':''}" data-a="thm" data-k="${k}"><div class="pv" style="background:${bg}"><i class="nt"></i><i class="b1"></i><i class="b2"></i><i class="b3"></i><u>✓</u></div>${n}</div>`;
 const choose=(field,pairs)=>`<div class="opt3">${pairs.map(([k,t])=>`<button data-a="lookOption" data-field="${field}" data-k="${k}" aria-pressed="${(S[field]||'auto')===k}">${t}</button>`).join('')}</div>`;
 return `<div class="looks">${Object.entries(LOOKS).map(([k,[name,c,bg,mark]])=>`<button class="look" aria-pressed="${k===currentLook()}" data-a="pickLook" data-k="${k}" style="--lc:${c};--lb:${bg}">
 <span>${brandMark(mark)}<i></i><i></i></span><b>${name}</b></button>`).join('')}</div>
 <div class="sh2">Внешний вид</div><div class="grp"><div class="thp">${pv('system','Система','linear-gradient(90deg,#f2f2f7 50%,#161616 50%)')}${pv('light','Светлая','#f2f2f7')}${pv('dark','Тёмная','#161616')}</div></div>
 <div class="sh2">Логотип</div>${choose('mark',[['auto','По стилю'],['RD','RD'],['bat','Мышь']])}
 <div class="sh2">Акцент</div>${choose('accent',[['auto','По стилю'],['green','Зелёный'],['mono','Моно']])}
 <div class="sh2">Язык навигации</div>${choose('lang',[['auto','Русский'],['en','English']])}
 ${group(RW(ICO.spk,'Анимации',swt(!S.still),'toggleStill'))}`
}
A.prefPage=({k})=>{settingPage=k;render(false);$('#v').scrollTop=0;if(!NB.rm)$('#v .settings').animate([{opacity:.6,transform:'translateX(10px)'},{opacity:1,transform:'none'}],{duration:190});if(k==='health')RDCloud.measure()};
A.toggleStill=()=>{S.still=!S.still;render()};
A.pickLook=({k})=>{if(!Object.hasOwn(LOOKS,k))return;S.look=k;delete S.mark;delete S.accent;render();if(!NB.rm)$('#app').animate([{opacity:.78},{opacity:1}],{duration:220})};
A.lookOption=({field,k})=>{if(!['accent','mark','lang'].includes(field))return;if(k==='auto')delete S[field];else S[field]=k;render()};
A.wn=()=>modal(`<h3>RD ${VER} · Evolution</h3><p>Облачная синхронизация, закрытые профили, друзья и рейтинг. Сравнение недель и четыре оформления.</p><p>Данные хранятся на устройстве. После входа можно перенести их в аккаунт.</p><small>2.1.0 · Шкала дня, личный цикл, обводки и дневник тренировок.</small><p><button class="b" data-a="close">Готово</button></p>`);
A.rall=()=>modal(`<h3>Сбросить историю?</h3><p>Задачи, финансы, тренировки, фото и настройки будут сброшены${RDCloud.uid?' и на других устройствах этого аккаунта после синхронизации':''}. Перед сбросом создай копию.</p><button class="b" data-a="exp">Экспорт</button> <button class="b gh" data-a="close">Отмена</button><p><button class="b red" data-a="rallok">Сбросить историю</button></p>`);
A.rallok=async()=>{if(!confirm('Подтвердить сброс истории?'))return;await RDStore.reset();DR={};close();A.set()};
const bytes=b=>b==null?'—':b<1024?b+' Б':b<1048576?Math.ceil(b/1024)+' КБ':(b/1048576).toFixed(2)+' МБ';
const stamp3=t=>t?new Date(t).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'}):'—';
async function refreshHealth(){
 const el=$('#health3');if(!el)return;
 const s=await RDStore.stats(),c=RDCloud.status();
 if(!el.isConnected)return;
 el.innerHTML=[['Версия',VER],['Сеть',navigator.onLine?'Устройство онлайн':'Нет подключения'],['Supabase',c.busy?'Синхронизация':c.connected?'На связи':!c.uid?'Нет входа':'Нет связи'],['На устройстве · JSON',bytes(s.bytes)],['В облаке · JSON',bytes(c.cloudBytes)],['Синхронизация',stamp3(c.lastSync)],['В очереди',s.pending],['Конфликты',s.conflicts],['Последний экспорт',stamp3(s.lastBackup)],['Обновление',updateText],['Ошибки',s.error||c.error||'—']].map(([l,v])=>`<div class="rw"><span class="l">${l}</span><small>${esc(v)}</small></div>`).join('')
}
A.measureCloud=async()=>{await RDCloud.measure();refreshHealth()};
for(const e of ['online','offline','rd-sync','rd:store'])addEventListener(e,refreshHealth)
