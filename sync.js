'use strict';
const RDCloud=(()=>{
 let client,user=null,busy=false,error='',connected=false,lastSync=null,cloudBytes=null,channel,wake,backoff=0,rerun=false,transition=Promise.resolve(),recovering=false;
 let offlineAccount=false,onlineRetry;
 const ping=()=>dispatchEvent(new Event('rd-sync'));
 const active=id=>!!id&&user?.id===id&&RDStore.scope===id;
 const check=id=>{if(!active(id))throw Error('account changed')};
 const status=()=>({configured:!!RDConfig.key,connected,error,busy,lastSync,email:user?.email,uid:user?.id,cloudBytes});
 const mediaKey=k=>k==='avatar'||k==='buddyAvatar';
 const sha=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await data.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');
 async function pack(row,id){
   if(!mediaKey(row.key)||row.deleted||!row.value)return row;
   const data=await (await fetch(row.value)).blob(),media=await sha(data);
   check(id);
   const {error}=await client.storage.from('rd3-private').upload(id+'/'+media,data,{contentType:data.type,upsert:false});
   if(error&&+error.statusCode!==409&&!/already exists/i.test(error.message))throw error;
   return {...row,value:{media}};
 }
 async function unpack(row,id,cache){
   if(!mediaKey(row.key)||row.deleted||!row.value)return row;
   const digest=row.value.media;
   if(!/^[a-f0-9]{64}$/.test(digest))throw Error('media');
   if(cache.has(digest))return {...row,value:cache.get(digest)};
   const {data,error}=await client.storage.from('rd3-private').download(id+'/'+digest);
   if(error||data.size>5242880||await sha(data)!==digest)throw Error('media');
   const value=await new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=no;reader.readAsDataURL(data)});
   return {...row,value};
 }
 function schedule(delay=750){
   if(!user)return;
   if(busy){rerun=true;return}
   clearTimeout(wake);wake=setTimeout(sync,delay)
 }
 async function sync(){
   const id=user?.id;
   if(!client||offlineAccount||!active(id)||!navigator.onLine||document.hidden||rdLocked())return;
   if(busy){rerun=true;return}
   if(modalOpen()||dirty()||fieldFocused()){schedule(3500);return}
   busy=true;ping();
   try{
     let cursor=await RDStore.getCursor();
     for(let round=0;round<300;round++){
       check(id);
       if(modalOpen()||dirty()||fieldFocused()||document.hidden){rerun=true;return}
       const pending=await RDStore.pending(80),cache=new Map(),batch=[];
       let bytes=0;
       for(const item of pending){
         const row=await pack(item,id);
         bytes+=new Blob([JSON.stringify(row)]).size;
         if(bytes>1700000&&batch.length)break;
         if(row.value?.media)cache.set(row.value.media,item.value);
         batch.push(row);
       }
       check(id);
       const writing=batch.length>0;
       const {data,error:err}=await client.rpc(writing?'rd3_push':'rd3_pull',writing?
         {p_owner:id,p_changes:batch}:{p_owner:id,p_after:cursor,p_count:400});
       if(err||!data||data.head<cursor)throw err||Error('revision');
       const rows=await Promise.all(data.records.map(r=>unpack(r,id,cache)));
       check(id);
       if(modalOpen()||dirty()||fieldFocused()){rerun=true;return}
       if(rows.length)await RDStore.applyRemote(rows,id);
       check(id);
       if(writing&&data.before===cursor)cursor=data.head;
       else if(!writing&&rows.length)cursor=rows.at(-1).rev;
       await RDStore.setCursor(cursor,id);
       if(!writing&&cursor===data.head){
         lastSync=Date.now();connected=true;error='';backoff=0;
         try{localStorage.setItem('rd3:time:'+id,String(lastSync))}catch{}
         return;
       }
     }
     rerun=true
   }catch(e){
     if(active(id)){error='Синхронизация прервана. Локальные изменения сохранены в очереди. '+(e.code||'');connected=false;backoff=Math.min(120000,backoff?backoff*2:4000)}
   }finally{
     busy=false;ping();
     if(rerun||backoff){rerun=false;schedule(backoff||1200)}
   }
 }
 async function change(next){
   if(user?.id===next?.id&&RDStore.scope===(next?.id||'guest'))return;
   user=null;connected=false;error='';lastSync=cloudBytes=null;backoff=0;clearTimeout(wake);
   if(channel){client?.removeChannel(channel);channel=null}
   dispatchEvent(new Event('rd-auth'));
   close();clearTimeout(buddyTimer);$('#buddy').classList.remove('on');$('#md').replaceChildren();$('#app').inert=true;
   try{
     await RDStore.switchUser(next?.id);
     user=next;tab=0;lastTab=-1;sel=T();DR={};openedProgram=null;ps=0;render(false);
     if(user){
       try{lastSync=Number(localStorage.getItem('rd3:time:'+user.id))||null}catch{}
       if(!client){ping();return}
       channel=client.channel('rd3:changes:'+user.id).on('postgres_changes',{event:'*',schema:'public',table:'rd3_heads',filter:'owner=eq.'+user.id},()=>schedule()).subscribe(state=>{if(state==='SUBSCRIBED')schedule()});
       schedule(20)
     }
     dispatchEvent(new Event('rd-auth'));ping()
   }catch(e){user=null;error='Не удалось открыть историю. Закрой другие окна RD и проверь свободное место.';document.documentElement.classList.add('session-failed');const box=document.createElement('div');box.id='session-error';box.textContent=error;const retry=document.createElement('button');retry.className='b';retry.textContent='Повторить';retry.onclick=()=>location.reload();box.append(retry);document.body.append(box);throw e}
   finally{$('#app').inert=modalOpen()||rdLocked()}
 }
 function enqueue(next){return transition=transition.catch(()=>{}).then(()=>change(next))}
 let booting;
 function init(){return booting||(booting=loadClient().finally(()=>{booting=null}))}
 async function loadClient(){
   if(client)return;
   try{
     if(!navigator.onLine&&!client){
       const cached=JSON.parse(localStorage.getItem('rd3:auth')||'null');
       if(cached?.user?.id){offlineAccount=true;await enqueue(cached.user);return}
     }
     if(!window.supabase)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='./supabase.js';s.onload=ok;s.onerror=no;document.head.append(s)});
     if(offlineAccount){offlineAccount=false;user=null}
     client=window.supabase.createClient(RDConfig.url,RDConfig.key,{auth:{storageKey:'rd3:auth',detectSessionInUrl:true,flowType:'pkce'}});
     client.auth.onAuthStateChange((event,session)=>{
       if(event==='PASSWORD_RECOVERY')recovering=true;
       setTimeout(()=>enqueue(session?.user||null).then(()=>{if(recovering&&session){recovering=false;A.newPassword()}}).catch(()=>ping()),0);
     });
     const {data}=await client.auth.getSession();await enqueue(data.session?.user||null)
   }catch{error='Не удалось открыть сессию Supabase';ping()}
 }
 async function measure(){
   const id=user?.id;if(!id||!client||!navigator.onLine)return;
   const r=await client.rpc('rd3_size');if(active(id)){cloudBytes=r.error?null:r.data;ping()}
 }
 A.syncNow=async()=>{if(!navigator.onLine)return toast('Нет сети. Изменения останутся на устройстве.');if(!user)return A.account();close();await sync();toast(error||(busy?'Синхронизация…':RDStore.conflicts().length?'Проверь версии записей':connected?'Проверка завершена':'Синхронизация ожидает подключения'))};
 A.account=async({k='login'}={})=>{
   if(!client&&!offlineAccount)await init();
   if(!client)return toast('Аккаунт доступен при подключении к сети. История сохранена на устройстве.');
   if(user){
     modal(`<h3>Аккаунт RD</h3><p>${esc(user.email)}</p><p><small>После выхода история останется в этом браузере для повторного входа. На общем устройстве используй отдельный профиль браузера.</small></p><button class="b gh" data-a="newPassword">Изменить пароль</button> <button class="b red" data-a="logout3">Выйти</button> <button class="b gh" data-a="close">Закрыть</button>`);return
   }
   const signup=k==='signup',reset=k==='reset';
   modal(`<h3>${signup?'Создать аккаунт':reset?'Восстановить доступ':'Войти в RD'}</h3>
   <form id="cloud-form" data-mode="${k}"><label>Электронная почта<input type="email" name="email" required autocomplete="email"></label>
   ${reset?'':`<label>Пароль<input name="pass" type="password" minlength="8" required autocomplete="${signup?'new':'current'}-password"></label>`}
   <div class="err" role="status"></div><button class="b">${signup?'Зарегистрироваться':reset?'Получить ссылку':'Войти'}</button></form>
   <div class="row sp"><button class="link" data-a="account" data-k="${signup||reset?'login':'signup'}">${signup||reset?'Уже есть аккаунт':'Регистрация'}</button>${signup||reset?'':'<button class="link" data-a="account" data-k="reset">Забыл пароль</button>'}</div>
   <button class="b gh" data-a="close">Продолжить на устройстве</button>`)
 };
 A.newPassword=()=>modal('<h3>Новый пароль</h3><form id="cloud-form" data-mode="password"><label>Минимум 8 символов<input name="pass" type="password" autocomplete="new-password" required minlength="8"></label><div class="err"></div><button class="b">Сохранить</button> <button type="button" class="b gh" data-a="close">Отмена</button></form>');
 document.addEventListener('submit',async e=>{
   const f=e.target;if(f.id!=='cloud-form')return;e.preventDefault();
   const k=f.dataset.mode,button=f.querySelector('button'),msg=f.querySelector('.err');
   if(button.disabled)return;button.disabled=true;msg.textContent='Подключение…';
   const fields=new FormData(f), email=String(fields.get('email')).trim(),password=fields.get('pass'),redirectTo=location.origin+location.pathname;
   try{
     const auth=client.auth;
     const r=await (k==='password'?auth.updateUser({password}):k==='reset'?auth.resetPasswordForEmail(email,{redirectTo}):k==='signup'?auth.signUp({email,password,options:{emailRedirectTo:redirectTo}}):auth.signInWithPassword({email,password}));
     if(r.error)throw r.error;
     if(k==='password'){close();toast('Пароль изменён')}
     else if(k==='reset'||!r.data.session){msg.textContent='Проверь почту. Открой ссылку в этом же браузере.';f.reset()}
     else await enqueue(r.data.user)
   }catch(e){msg.textContent=e.status===429?'Слишком много попыток. Попробуй позже.':e.message?.includes('Invalid login')?'Проверь почту и пароль.':String(e.message||'Нет подключения')}
   finally{button.disabled=false}
 });
 A.logout3=async()=>{
   if(!await flush())return;
   if(!confirm('Выйти из аккаунта на этом устройстве? Несинхронизированные записи останутся на нём.'))return;
   const {error}=await client.auth.signOut({scope:'local'});
   if(error)return toast('Для выхода проверь соединение');
   await enqueue(null)
 };
 addEventListener('rd:dirty',()=>schedule());
 addEventListener('online',()=>{if(offlineAccount){clearTimeout(onlineRetry);onlineRetry=setTimeout(init,100)}else schedule(200)});
 addEventListener('offline',()=>{connected=false;ping()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule(400)});
 setInterval(()=>{if(user&&!busy&&!document.hidden&&navigator.onLine)schedule()},120000);
 return {get client(){return client},get uid(){return user?.id},init,status,measure};
})();
