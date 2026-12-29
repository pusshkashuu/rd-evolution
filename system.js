'use strict';
let updateText='Не проверено',registration,opening=false;
const pinKey='rd:device-pin';
const hasPin=()=>!!localStorage.getItem(pinKey);
const rdLocked=()=>!!document.getElementById('lock3');
async function verifier(pin,salt){
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits']);
 const value=await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(salt),iterations:310000,hash:'SHA-256'},key,256);
 return btoa(String.fromCharCode(...new Uint8Array(value)))
}
const codeField=(name,caption)=>`<label>${caption}<input type="password" inputmode="numeric" name="${name}" pattern="[0-9]{6}" maxlength="6" required autocomplete="off"></label>`;
A.setPin=()=>modal(`<h3>${hasPin()?'Отключить PIN':'Установить PIN'}</h3><form id="pin3">${codeField('code','6 цифр')}${hasPin()?'':codeField('repeat','Повтори PIN')}<p class="err"></p><button class="b">${hasPin()?'Отключить':'Установить'}</button> <button type="button" class="b gh" data-a="close">Отмена</button></form><small>Защищает только экран на этом устройстве. Запомни PIN и сохрани резервную копию.</small>`);
function lockScreen(){
 if(rdLocked()||!hasPin())return;
 const el=document.createElement('section');el.id='lock3';
 el.innerHTML=`<form id="unlock3">${RD_MARK}${codeField('code','PIN приложения')}<p class="err"></p><button class="b">Открыть RD</button></form>`;
 document.body.append(el);document.activeElement?.blur();for(const id of ['app','md','buddy'])$('#'+id).inert=true;
}
let tries=0,until=0;
document.addEventListener('submit',async e=>{
 const f=e.target;if(!['pin3','unlock3'].includes(f.id))return;e.preventDefault();
 const b=f.querySelector('button'),msg=f.querySelector('.err'),code=f.elements.code.value;
 if(b.disabled)return;
 if(Date.now()<until){msg.textContent='Подожди '+Math.ceil((until-Date.now())/1000)+' с';return}
 b.disabled=true;
 try{
   if(hasPin()){
     const {salt,hash}=JSON.parse(localStorage.getItem(pinKey));
     if(await verifier(code,salt)!==hash){if(++tries>=5)until=Date.now()+30000;msg.textContent='Неверный PIN';f.reset();return}
     tries=until=0;
     if(f.id==='unlock3'){
       $('#lock3').remove();$('#app').inert=modalOpen();$('#md').inert=$('#buddy').inert=false;
       if(!rdReady)startRD();dispatchEvent(new Event('rd-unlocked'));return
     }
     localStorage.removeItem(pinKey)
   }else{
     if(code!==f.elements.repeat.value){msg.textContent='Коды различаются';return}
     const salt=crypto.randomUUID();localStorage.setItem(pinKey,JSON.stringify({salt,hash:await verifier(code,salt)}))
   }
   close();render(false)
 }catch{msg.textContent='Не удалось проверить PIN. Проверь доступ к хранилищу.'}finally{b.disabled=false}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)lockScreen()});
addEventListener('pagehide',lockScreen);
addEventListener('storage',e=>{if(e.key===pinKey){if(e.newValue)lockScreen();else location.reload()}});
function updateNotice(){
 updateText='Доступно';refreshHealth();
 if($('#upgrade'))return;
 const b=document.createElement('button');b.className='b';b.id='upgrade';b.dataset.a='checkUpdate';b.textContent='Обновление RD доступно';document.body.append(b)
}
async function watchUpdates(){
 if(!navigator.serviceWorker){updateText='Недоступно';return}
 try{
   registration=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});
   if(registration.waiting)updateNotice();
   registration.addEventListener('updatefound',()=>{
     const worker=registration.installing;
     worker?.addEventListener('statechange',()=>{if(worker.state==='installed'&&navigator.serviceWorker.controller)updateNotice()})
   });
 }catch{updateText='Нет связи с сервером'}
}
A.checkUpdate=async()=>{
 if(!registration){await watchUpdates();if(!registration)return toast(updateText)}
 if(registration.waiting){
   if(dirty()||modalDirty||!await flush())return toast('Сохрани изменения перед обновлением');
   if(!confirm('Перезапустить RD? Сначала закрой другие окна RD.'))return;
   navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});
   registration.waiting.postMessage('apply-update');return
 }
 try{await registration.update();updateText=registration.installing?'Загрузка':'Установлена последняя версия'}catch{updateText='Не удалось проверить'}
 refreshHealth();toast(updateText)
};
async function startRD(){
 if(opening)return;opening=true;
 try{
   S=await RDStore.init();S.seenVer=VER;save();
   if(localStorage.getItem('rd3:auth')||new URLSearchParams(location.search).has('code')||location.hash.includes('access_token'))await RDCloud.init();
   rdReady=true;render(false);dispatchEvent(new Event('rd-ready'));
   setTimeout(checkRemind,1400);setTimeout(updRates,1800);setTimeout(checkBuddy,3400);
 }catch(e){
   rdReady=false;$('#boot')?.remove();$('#nv').hidden=true;
   $('#v').innerHTML='<section class="c"><h2>История не открылась</h2><p>Проверь свободное место и доступ к хранилищу. Не очищай данные браузера.</p><button class="b" data-a="expNow">Сохранить копию</button> <button class="b gh" data-a="reloadRD">Повторить</button></section>';
   console.error('RD bootstrap',e.name,e.message)
 }
}
A.reloadRD=()=>location.reload();
watchUpdates();
try{if(hasPin()){lockScreen();$('#boot')?.remove()}else startRD()}catch{startRD()}
