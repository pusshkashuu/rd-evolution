'use strict';
const RDCommunity=(()=>{
 let channel,refresh,tracked=false,online=new Set(),me=null,request=0,nonce=null;
 const quit='<button class="b gh sm" data-a="close">Готово</button>';
 const head=t=>`<div class="row sp"><h3>${esc(t)}</h3>${quit}</div>`;
 const btn=(a,t,x='')=>`<button class="b gh sm" data-a="${a}" ${x}>${esc(t)}</button>`;
 const link=(p,k,t)=>btn('peerAction',t,`data-i="${p.id}" data-k="${k}"`);
 const pic=p=>p.photo?`<img class="peer" src="${esc(p.photo)}" alt="">`:`<span class="peer">${esc(Array.from(p.label)[0].toUpperCase())}</span>`;
 const msg=e=>e.code==='23505'?'Этот ник уже занят':e.code==='42501'?'Профиль закрыт или нет доступа':'Проверь данные и подключение к сети';
 async function api(name,params={}){
   const id=RDCloud.uid;
   if(!id)throw Error('session');
   const {data,error}=await RDCloud.client.rpc('rd3_'+name,params);
   if(error||id!==RDCloud.uid)throw error||Error('session');
   return data
 }
 async function screen(fn){
   if(!RDCloud.uid)return A.account();
   if(!navigator.onLine||!RDCloud.client)return toast("Для сообщества нужен интернет");
   const n=++request;
   modal('<div class="social-wait">Загрузка…</div>'+quit);
   const mount=$('.social-wait');
   try{
     if(!me){const data=await api('me');if(n!==request)return;me=data}
     if(!mount.isConnected||!modalOpen()||request!==n)return;
     if(!me)return edit();
     const html=await fn();
     if(mount.isConnected&&modalOpen()&&request===n)modal(html)
   }catch(e){if(mount.isConnected)mount.textContent=msg(e)}
 }
 function edit(){
   const p=me||{};
   modal(head(p.handle?'Мой профиль':'Профиль RD')+`<div id="identity"><label>Имя<input id="peer-name" maxlength="36" value="${esc(p.label||'')}"></label><label>Ник · 3–24 символа, a–z, 0–9 и _<input autocapitalize="none" id="peer-nick" value="${esc(p.handle||'')}" maxlength="24"></label><label>О себе<textarea maxlength="180" id="peer-bio">${esc(p.bio||'')}</textarea></label>
   <label>Фото профиля<input id="peer-img" type="file" accept="image/*"></label>${p.photo?'<label><input id="peer-remove" type="checkbox"> Убрать фото</label>':''}
   <small>${p.visible?'Твой профиль виден участникам.':'Профиль скрыт. Видимость и участие в рейтинге включаются отдельно.'}</small>
   <p role="alert"></p><button class="b" data-a="identitySave">Сохранить</button></div>`)
 }
 A.editIdentity=edit;
 A.identitySave=async(_,button)=>{
   const name=$('#peer-name').value.trim(),nick=$('#peer-nick').value.trim().toLowerCase(),bio=$('#peer-bio').value.trim(),file=$('#peer-img').files[0],err=$('#identity p');
   if(!name||!/^[a-z0-9_]{3,24}$/.test(nick)){err.textContent='Проверь имя и ник';return}
   button.disabled=true;
   try{
     let avatar=$('#peer-remove')?.checked?null:me?.photo||null;
     if(file){
       if(!file.type.startsWith('image/')||file.size>15000000)throw Error('file');
       const img=new Image(),src=URL.createObjectURL(file);
       try{img.src=src;await img.decode();
         const c=document.createElement('canvas'),n=Math.min(img.width,img.height);c.width=c.height=112;
         c.getContext('2d').drawImage(img,(img.width-n)/2,(img.height-n)/2,n,n,0,0,112,112);avatar=c.toDataURL('image/jpeg',.72)
       }finally{URL.revokeObjectURL(src)}
     }
     if(!button.isConnected||!modalOpen())return;
     me=await api('identify',{nick,display_name:name,description:bio,avatar});
     if(button.isConnected&&modalOpen())A.community()
   }catch(e){err.textContent=msg(e)}finally{button.disabled=false}
 };
 const options={visible:'Видимость профиля',ranked:'Участие в рейтинге',stats:'Показывать статистику',online:'Статус в сети',seen:'Последнее посещение'};
 A.privacy=()=>screen(async()=>{me=await api('me');return head('Конфиденциальность')+'<p><small>Скрытый профиль недоступен для поиска, рейтинга и переписки. Личные записи остаются закрытыми.</small></p>'+Object.entries(options).map(([k,t])=>`<label class="rw"> <span class="l">${t}</span><input type="checkbox" id="vis-${k}" ${me[k]?'checked':''}></label>`).join('')+'<p><button class="b" data-a="privacySave">Сохранить</button></p>'});
 A.privacySave=async()=>{
   const [listed,participating,show_stats,show_online,show_seen]=Object.keys(options).map(k=>$('#vis-'+k).checked);
   me=await api('visibility',{listed,participating,show_stats,show_online,show_seen});
   await presence();A.community()
 };
 A.community=()=>screen(()=>head('Сообщество')+`<button class="person" data-a="onlineProfile">${pic(me)}<span>${esc(me.label)}<small>@${esc(me.handle)} · ${me.visible?'Профиль открыт':'Профиль скрыт'}</small></span>›</button>
 <div class="grp">${RW(ICO.gem,'Рейтинг',chv(me.ranked?'Участвую':''),'leaders')}${RW(PEOPLE,'Друзья и чат',chv(''),'friends')}${RW(USER,'Изменить профиль',chv(''),'editIdentity')}${RW(EYE1,'Приватность',chv(''),'privacy')}</div>`);
 function seen(p){
   if(p.active&&online.has(p.id))return 'В сети';
   if(!p.last_seen)return '';
   const d=new Date(p.last_seen),m=Math.floor((Date.now()-d)/60000);
   return 'Был '+(m<1?'только что':m<60?m+' мин назад':ymd(d)===T()?Math.floor(m/60)+' ч назад':ymd(d)===add(T(),-1)?'вчера':d.toLocaleDateString('ru-RU'))
 }
 const peers=p=>p.status==='friend'?btn('chat','Написать','data-i="'+p.id+'"')+link(p,'remove','Убрать из друзей'):p.status==='sent'?link(p,'remove','Отозвать заявку'):p.status==='incoming'?link(p,'accept','Принять')+link(p,'remove','Отклонить'):link(p,'request','Добавить в друзья');
 A.peerAction=async({i,k})=>{await api('link',{peer:i,action:k});A.friends()};
 const month=d=>new Date(d+'T12:00:00').toLocaleDateString('ru',{month:'long',year:'numeric'});
 const directory=(view_name,params)=>api('directory',{view_name,...params});
 const detail=p=>[p.status==='incoming'?'Входящая заявка':p.status==='sent'?'Заявка отправлена':'@'+p.handle,seen(p),p.weekly==null?'':p.weekly+' зад. за неделю'].filter(Boolean).map(esc).join(' · ');
 function list(d,k,n,o,q){
   const rank=k==='global'||k==='circle';
   return `<section id="social-list" data-k="${k}" data-n="${n}" data-o="${o}" data-q="${esc(q)}">${d.rows.map(p=>`<button class="person" data-a="onlineProfile" data-i="${p.id}" data-n="${n}">
    ${rank?`<b class="place ${p.place<=3?'growth':''}">${p.place}</b>`:''}${pic(p)}<span>${esc(p.label)}<small>${detail(p)}</small></span>${rank?`<b>${p.score}<small class="${p.movement>0?'growth':''}">${p.movement>0?'↑ '+p.movement:p.movement<0?'↓ '+(-p.movement):''}</small></b>`:'›'}</button>`).join('')||'<p class="mu">Пока никого нет</p>'}
    ${o?btn('browsePeers','Назад','data-step="-25"'):''} ${d.rows.length===25?btn('browsePeers','Дальше','data-step="25"'):''}</section>`
 }
 function browse(k,n=0,o=0,q=''){
   return screen(async()=>{
     const d=await directory(k,{months_back:n,skip_rows:o,query_text:q}),r=d.rule;
     return (['friends','find'].includes(k)?head('Друзья')+`<div class="row"><input id="peer-search" placeholder="Имя или ник" value="${esc(q)}" maxlength="36"><button class="b sm" data-a="findPeer">Найти</button></div><p>${btn('friends','Мои друзья')}</p>`:
     head('Рейтинг')+`<div class="row">${['global','circle'].map((v,i)=>`<button class="b sm ${k===v?'':'gh'}" data-a="leaders" data-k="${v}" data-n="${n}">${i?'Друзья':'Все'}</button>`).join('')}</div>
     <p class="row sp">${n<120?btn('leaders','‹',`data-k="${k}" data-n="${n+1}"`):''} ${month(d.month)} ${n?btn('leaders','›',`data-k="${k}" data-n="${n-1}"`):''}</p>
     <small>${d.mine?'Твоё место · '+d.mine:'Ты вне рейтинга'} · +${r.task} за задачу, до ${r.cap} в день. +${r.workout} за день с тренировкой. Сезон по UTC.</small>
     <p>${btn('onlineProfile','Мои очки','data-n="'+n+'"')} ${btn('privacy','Участие')}</p>`)+list(d,k,n,o,q)
   })
 }
 A.leaders=({k,n}={})=>browse(k||'global',+n||0);
 A.friends=()=>browse('friends');A.findPeer=()=>{const q=$('#peer-search').value.trim().replace(/^@/,'');if(q.length<2)return toast('Введи хотя бы два символа');browse('find',0,0,q)};
 A.browsePeers=({step})=>{const {k,n,o,q}=$('#social-list').dataset;browse(k,+n,+o+ +step,q)};
 A.onlineProfile=({i,n}={})=>screen(async()=>{
   const id=i||RDCloud.uid,d=await directory('profile',{peer:id,months_back:+n||0}),p=d.rows[0];
   if(!p)return head('Профиль скрыт');
   return head(p.label)+`<div class="person">${pic(p)}<span>@${esc(p.handle)}<small>${seen(p)}</small></span></div><p>${esc(p.bio)}</p><small>В RD с ${new Date(p.joined).toLocaleDateString('ru')} · ID ${p.id}</small>
   <p>${p.id===RDCloud.uid?btn('editIdentity','Изменить')+btn('privacy','Приватность'):peers(p)}</p>
   <b>${month(d.month)} · ${p.place?'№ '+p.place:'Вне рейтинга'} ${p.score==null?'':'· '+p.score+' очк.'}</b>
   ${p.tasks==null?'':`<div class="stats">${metric('Задачи',p.tasks)}${metric('Тренировки',p.training)}${metric('Дни',p.days)}</div><p>${[p.days>=1?'Первый шаг':'',p.days>=7?'7 активных дней':'',p.tasks>=100?'100 задач':'',p.training>=10?'10 тренировок':''].filter(Boolean).join(' · ')||'Достижений пока нет'}</p>`}
   ${(d.history||[]).map(h=>`<div class="t row sp"><small>${dateLabel(h.day)} · ${h.tasks} зад.${h.trained?' + тренировка':''}</small><b class="growth">+${h.score}</b></div>`).join('')}${btn('community','Сообщество')}`
 });
 const messages=rows=>(rows.length===60?btn('earlierMessages','Ранее','data-id="'+rows[0].id+'"'):'')+(rows.map(m=>`<div class="msg ${m.mine?'mine':''}">${esc(m.body)}<small>${new Date(m.sent).toLocaleString('ru-RU')} ${m.mine?btn('removeMessage','Удалить','data-id="'+m.id+'"'):''}</small></div>`).join('')||'<p>Начни переписку</p>');
 A.earlierMessages=async({id},b)=>{const box=$('#messages'),height=box.scrollHeight;b.disabled=true;try{const rows=await api('chat',{peer:box.dataset.i,older_than:+id});b.remove();if(rows.length)box.insertAdjacentHTML('afterbegin',messages(rows));box.scrollTop+=box.scrollHeight-height}finally{b.disabled=false}};
 A.chat=({i}={})=>!i?A.friends():screen(async()=>{
   const row=(await directory('profile',{peer:i})).rows[0],d=await api('chat',{peer:i});
   nonce=null;
   setTimeout(()=>{if($('#messages'))$('#messages').scrollTop=1e6},40);
   return head(row.label)+`<section id="messages" data-i="${i}">${messages(d)}</section><div class="row"><input id="message3" placeholder="Сообщение" maxlength="2000"><button class="b sm" data-a="sendMessage">Отправить</button></div>`
 });
 async function chatUpdate(args={},target=$('#messages')){
   if(!target)return;
   const rows=await api('chat',{peer:target.dataset.i,...args});
   if(!target.isConnected)return;
   const bottom=target.scrollTop+target.clientHeight>=target.scrollHeight-40;
   if(!bottom&&!args.message&&!args.remove_id)return;target.innerHTML=messages(rows);if(bottom||args.message)target.scrollTop=1e6
 }
 A.sendMessage=async(_,b)=>{
   const f=$('#message3'),message=f.value.trim();if(!message||b.disabled)return;
   if(!nonce||nonce.message!==message)nonce={message,token:crypto.randomUUID()};
   b.disabled=true;try{await chatUpdate(nonce);if(f.value.trim()===message)f.value='';nonce=null;modalDirty=!!f.value}finally{b.disabled=false}
 };
 A.removeMessage=({id})=>{if(confirm('Удалить сообщение?'))return chatUpdate({remove_id:+id})};
 function invalidate(){
   clearTimeout(refresh);refresh=setTimeout(async()=>{
     if(!modalOpen()||!RDCloud.uid||document.hidden)return;
     const el=$('#social-list');
     try{
       if($('#messages'))await chatUpdate();
       if(!el)return;
       const {k,n,o,q}=el.dataset,d=await directory(k,{months_back:+n,skip_rows:+o,query_text:q});
       if(!el.isConnected)return;
       const old=new Map([...el.querySelectorAll('.person')].map(e=>[e.dataset.i,e.offsetTop]));
       const t=document.createElement('template');t.innerHTML=list(d,k,+n,+o,q);el.replaceChildren(...t.content.firstChild.childNodes);
       if(!NB.rm)el.querySelectorAll('.person').forEach(e=>{const y=old.get(e.dataset.i)-e.offsetTop;if(y)e.animate([{transform:'translateY('+y+'px)'},{transform:'none'}],{duration:280})})
     }catch{if(el?.isConnected)el.textContent='Нет доступа или соединения';if($('#messages'))$('#messages').textContent='Чат недоступен'}
   },350)
 }
 async function presence(){
   const c=channel,id=RDCloud.uid;
   if(!c||!id)return;
   if(document.hidden||!navigator.onLine||rdLocked()){if(tracked)c.untrack();tracked=false;return}
   try{
     const allowed=await api('touch');
     if(channel!==c||document.hidden||rdLocked())return;
     if(allowed&&!tracked)tracked=(await c.track({user:id}))==='ok';
     if(!allowed&&tracked){tracked=false;await c.untrack()}
     if(modalOpen()&&$('#social-list'))invalidate()
   }catch{tracked=false}
 }
 function connect(){
   if(channel)RDCloud.client?.removeChannel(channel);
   channel=null;tracked=false;online.clear();me=null;request++;
   if(!RDCloud.uid||!RDCloud.client)return;
   const c=channel=RDCloud.client.channel('rd3:lounge',{config:{private:true}});
   c.on('presence',{event:'sync'},()=>{if(channel===c){online=new Set(Object.values(c.presenceState()).flat().map(x=>x.user));invalidate()}})
     .on('postgres_changes',{event:'*',schema:'public',table:'rd3_social_updates'},invalidate)
     .subscribe(s=>{if(s==='SUBSCRIBED')presence();else tracked=false});
 }
 addEventListener('rd-auth',connect);
 for(const e of ['offline','online','rd-unlocked'])addEventListener(e,presence);
 document.addEventListener('visibilitychange',presence);setInterval(presence,45000);
 return {connect}
})();
