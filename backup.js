'use strict';
// Self-contained ZIP (stored entries), so recovery also works completely offline.
const RDBackup = (() => {
  const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
  const groups={
    all:['Все разделы',null],
    tasks:['Задачи и план',['daily','wdaily','plan','wplan','pastCycles','once','done','goals','g','mig13']],
    body:['Тело и дневник',['body','programs','programArchive','diaryIds','logs','mGoal']],
    money:['Финансы',['tx','cards','budget','goal','defCur','pc']],
    streaks:['Стрики',['st','mainSt','rb','ex','fz']],
    profile:['Фото и оформление',['avatar','buddyAvatar','buddyName','theme','season','navSet','look','mark','accent','lang','still','mascot','buddy','own']]
  };
  const media=['avatar','buddyAvatar'];
  const hash=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',typeof b==='string'?enc.encode(b):b))].map(x=>x.toString(16).padStart(2,'0')).join('');
  const checksum=async o=>hash(JSON.stringify(o));
  const guard=(ok,message='Повреждённая или неполная копия RD.')=>{if(!ok)throw Error(message)};
  const fail=e=>{const target=$('#md.open #rdBackError');const msg=e instanceof SyntaxError?'Не удалось прочитать данные RD.':e.message||'Ошибка чтения данных.';if(target)target.textContent=msg;else toast(msg)};
  const run=fn=>async(...args)=>{try{return await fn(...args)}catch(e){fail(e)}};
  const btn=(name,label,secondary=true,attrs='')=>'<button class="b'+(secondary?' gh':'')+'" style="width:100%;margin-top:9px" data-a="'+name+'" '+attrs+'>'+esc(label)+'</button>';
  const errorArea='<div id="rdBackError" class="err" role="alert"></div>';
  const sheet=(title,body)=>modal('<h3>'+esc(title)+'</h3>'+body+errorArea+btn('close','Закрыть'));
  const bytes=b64=>Uint8Array.from(atob(b64),c=>c.charCodeAt(0));
  function base64(buf){
    let s='';for(let i=0;i<buf.length;i+=0x6000)s+=String.fromCharCode(...buf.subarray(i,i+0x6000));
    return btoa(s);
  }
  const crcTable=Uint32Array.from({length:256},(_,c)=>{
    for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);
    return c;
  });
  function crc(data){
    let n=0xffffffff;
    for(const byte of data)n=crcTable[(n^byte)&255]^(n>>>8);
    return (n^0xffffffff)>>>0;
  }
  function block(n,words,ints){
    const buf=new Uint8Array(n),d=new DataView(buf.buffer);
    for(const [off,v] of words)d.setUint16(off,v,true);
    for(const [off,v] of ints)d.setUint32(off,v,true);
    return buf;
  }
  function zip(files){
    let offset=0,size=0;const local=[],directory=[];
    for(const [path,data] of files){
      const name=enc.encode(path),n=name.length,sum=crc(data),len=data.length;
      const d=new Date(),date=((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate();
      const time=(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1);
      local.push(block(30,[[4,20],[10,time],[12,date],[26,n]],[[0,0x04034b50],[14,sum],[18,len],[22,len]]),name,data);
      directory.push(block(46,[[4,20],[6,20],[12,time],[14,date],[28,n]],[[0,0x02014b50],[16,sum],[20,len],[24,len],[42,offset]]),name);
      offset+=30+n+len;size+=46+n;
    }
    return new Blob([...local,...directory,block(22,[[8,files.size],[10,files.size]],[[0,0x06054b50],[12,size],[16,offset]])],{type:'application/zip'});
  }
  function unzip(buf){
    const d=new DataView(buf.buffer,buf.byteOffset,buf.byteLength);
    const u=n=>d.getUint16(n,true),v=n=>d.getUint32(n,true);
    const out=new Map(),end=buf.length-22;
    guard(end>=0&&v(end)===0x06054b50&&u(end+10)<=3&&v(end+16)+v(end+12)===end);
    let p=0,dir=v(end+16);
    for(let i=0;i<u(end+10);i++){
      guard(v(p)===0x04034b50&&v(dir)===0x02014b50&&v(dir+42)===p&&u(p+8)===0&&u(p+6)===0);
      guard(u(p+4)===20&&u(dir+6)===20&&u(dir+8)===0&&u(dir+10)===0&&v(p+10)===v(dir+12));
      const size=v(p+18),n=u(p+26),start=p+30+n+u(p+28);
      guard(v(p+22)===size&&v(dir+20)===size&&start+size<=v(end+16));
      const name=dec.decode(buf.subarray(p+30,p+30+n));
      guard((name==='rd.json'||/^media\/(?:avatar|buddyAvatar)\.(?:png|jpeg|jpg|webp|gif)$/i.test(name))&&!out.has(name));
      guard(name===dec.decode(buf.subarray(dir+46,dir+46+u(dir+28))));
      const data=buf.subarray(start,start+size);guard(crc(data)===v(p+14)&&v(dir+16)===v(p+14));
      out.set(name,data);p=start+size;dir+=46+u(dir+28)+u(dir+30)+u(dir+32);
    }
    guard(p===v(end+16)&&dir===end&&out.has('rd.json'));
    return out;
  }
  async function create(type='json',part='all'){
    guard(Object.hasOwn(groups,part));
    const data=JSON.parse(JSON.stringify(S)),selected=groups[part][1];
    if(selected)for(const k of Object.keys(data))if(!selected.includes(k))delete data[k];
    const packet={app:'RD',ver:VER,format:3,at:new Date().toISOString(),part,data,media:{}};
    const files=new Map();
    if(type==='zip')for(const key of media){
      if(!data[key])continue;
      const [mime,payload]=data[key].split(';base64,');
      const ext=mime.split('/')[1],path='media/'+key+'.'+ext;
      const blob=bytes(payload);files.set(path,blob);
      packet.media[key]={path,mime,sha256:await hash(blob)};
      delete data[key];
    }
    const result=JSON.stringify({...packet,sha256:await checksum(packet)});
    if(type!=='zip')return new Blob([result],{type:'application/json'});
    files.set('rd.json',enc.encode(result));return zip(files);
  }
  async function parse(file){
    guard(file.size<=128*1024*1024,'Размер копии превышает 128 МБ. Выбери отдельные разделы.');
    const data=new Uint8Array(await file.arrayBuffer());
    const files=data[0]===80&&data[1]===75?unzip(data):null;
    const input=JSON.parse(dec.decode(files?files.get('rd.json'):data));
    guard(input&&typeof input==='object'&&!Array.isArray(input));
    const packet=input.app==='RD',ver=input.ver||input.version;
    if(ver)guard(/^\d+(?:\.\d+){0,2}$/.test(String(ver))&&String(ver).split('.').every((v,i,a)=>{
      const max=VER.split('.');return i>0&&a.slice(0,i).some((n,j)=>+n<+max[j])||+v<=+max[i];
    }),'Копия создана в более новой или неизвестной версии RD.');
    const current=packet&&(+String(ver).split('.')[0]>=3||input.format!=null||input.sha256!=null);
    let part='all',state=packet?input.data:input;
    if(current){
      const {sha256,...payload}=input;
      guard(input.format===3&&typeof sha256==='string'&&sha256===await checksum(payload),'Контрольная сумма не совпала. Восстановление отменено.');
      guard(Object.hasOwn(groups,input.part));part=input.part;
      for(const [k,desc] of Object.entries(input.media||{})){
        guard(media.includes(k)&&files?.has(desc.path)&&/^data:image\/(?:jpeg|png|jpg|webp|gif)$/.test(desc.mime));
        const content=files.get(desc.path);
        guard(await hash(content)===desc.sha256,'Не совпала контрольная сумма изображения.');
        state[k]=desc.mime+';base64,'+base64(content);
      }
    }
    guard(state&&!state.dm,'Это отдельный архив прежнего режима. Его содержимое не заменяет основную историю.');
    if(part==='all')guard(Array.isArray(state.plan)&&state.plan.length===7&&Array.isArray(state.tx)&&Array.isArray(state.cards)&&Array.isArray(state.st)&&state.done&&typeof state.done==='object','Файл не содержит полной копии RD.');
    const keys=groups[part][1];
    if(keys)guard(Object.keys(state).every(k=>keys.includes(k)));
    return {state:RDStore.validate(state),part,version:ver||'ранняя версия',at:input.at,legacy:!current,dual:!!input.dark};
  }
  function download(blob,name){
    const a=document.createElement('a'),url=URL.createObjectURL(blob);
    a.download=name;a.href=url;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  function plain(o){return new Blob([JSON.stringify(o)],{type:'application/json'})}
  A.exp=()=>sheet('Экспорт данных','<p>Полная копия включает личные записи и фото. Храни её в надёжном месте.</p><label>Раздел<select id="rd-part">'+Object.entries(groups).map(([k,[name]])=>'<option value="'+k+'">'+name+'</option>').join('')+'</select></label>'+btn('rdExport','Скачать JSON',false)+btn('rdExport','Скачать ZIP с фото',true,'data-type="zip"'));
  A.rdExport=run(async({type='json',part=$('#rd-part')?.value||'all'}={})=>{
    const owner=RDStore.scope;
    const blob=await create(type,part);
    guard(owner===RDStore.scope,'Аккаунт изменился.');
    download(blob,'RD-'+part+'-'+T()+'.'+type);
    if(part==='all'&&RDStore.ready){S.lastExp=T();save();await RDStore.noteBackup(owner)}
    toast('Файл подготовлен. Проверь загрузки.');
  });
  A.expNow=run(async()=>{
    if(RDStore.ready)return A.rdExport({part:'all'});
    const raw=localStorage.getItem('rd2')||localStorage.getItem('rd')||localStorage.getItem('chal26');
    guard(raw,'Не удалось найти локальный архив для восстановления.');
    download(new Blob([raw],{type:'application/json'}),'RD-original-'+T()+'.json');
  });
  let preview=null;
  const releasePreview=()=>{preview=null;observer.disconnect()};
  const observer=new MutationObserver(()=>{if(!$('#md.open [data-a="rdRestore"]'))releasePreview()});
  addEventListener('rd:scope',releasePreview);
  function describe(state,part){
    const group=groups[part][1],values=[
      ['done','Дней с отметками',Object.keys(state.done).length],['once','Разовых задач',Object.values(state.once).reduce((a,b)=>a+b.length,0)],
      ['body','Дней с замерами',Object.keys(state.body).length],['programs','Программ',state.programs.length],
      ['tx','Операций',state.tx.length],['st','Стриков',state.st.length],['avatar','Фото',media.filter(k=>state[k]).length]
    ];
    return values.filter(([key])=>!group||group.includes(key)).map(([,label,n])=>'<p class="row sp"><small>'+label+'</small><b>'+n+'</b></p>').join('');
  }
  function showPreview(o,title,owner){
    guard(owner===RDStore.scope,'Аккаунт изменился.');
    preview={...o,owner};
    observer.observe($('#md'),{childList:true,attributes:true,attributeFilter:['class']});
    const when=o.at&&Number.isFinite(Date.parse(o.at))?new Date(o.at).toLocaleString('ru-RU'):'';
    const legend=o.legacy?'Старая копия без контрольной суммы. Структура проверена.':'';
    const dual=o.dual?' В отдельном архиве прежнего режима данные останутся в исходном файле.':'';
    sheet(title,'<p>'+esc(groups[o.part][0])+' · '+esc(o.version)+'<br><small>'+esc(when)+'</small></p>'+describe(o.state,o.part)+'<p>'+legend+dual+'</p><p>Выбранные данные будут заменены. Перед восстановлением RD сохранит предыдущую версию на устройстве.'+(owner==='guest'?'':' Изменения попадут в синхронизацию.')+'</p>'+btn('rdRestore','Восстановить',false));
  }
  A.imp=()=>{
    preview=null;
    sheet('Импорт данных','<p>Выбери JSON или ZIP. Сначала покажем, что внутри.</p><label class="b" style="display:block;text-align:center;margin:14px 0">Выбрать файл<input hidden id="rd-file" type="file" accept=".json,.zip,application/json,application/zip"></label><details><summary>Вставить текст старой копии</summary><textarea id="rd-paste" aria-label="Данные RD"></textarea>'+btn('rdPaste','Проверить копию')+'</details>');
    const picker=$('#rd-file');
    picker.onchange=run(async()=>{
      const f=picker.files?.[0],owner=RDStore.scope;if(!f)return;
      const parsed=await parse(f);
      if(picker.isConnected&&modalOpen())showPreview(parsed,'Проверка копии',owner);
    });
  };
  A.rdPaste=run(async()=>{
    const input=$('#rd-paste'),owner=RDStore.scope,parsed=await parse(new Blob([input.value.trim()]));
    if(input.isConnected&&modalOpen())showPreview(parsed,'Проверка копии',owner);
  });
  A.rdRestore=run(async()=>{
    const p=preview;
    guard(p&&p.owner===RDStore.scope,'Заново открой копию.');
    if(!confirm('Продолжить восстановление? Изменения в выбранных разделах после даты копии будут заменены.'))return;
    preview=null;
    const n=await RDStore.replace(p.state,groups[p.part][1]);close();render(false);
    toast(n?'Копия восстановлена':'Записи уже совпадают');
  });
  A.backup=run(async()=>{
    const s=await RDStore.stats();
    sheet('Резервные копии','<p>Копии создаются на этом устройстве. После загрузки проверь файл в «Загрузках».</p>'+btn('exp','Экспортировать',false)+btn('imp','Импортировать')+(s.undoAt?btn('rdUndo','Вернуть состояние от '+new Date(s.undoAt).toLocaleString('ru-RU')):'')+(RDStore.hasLegacy()?btn('legacyDark','Архив прежнего режима'):''));
  });
  A.rdUndo=run(async()=>{
    const owner=RDStore.scope,state=await RDStore.readUndo();guard(state);
    showPreview({state:RDStore.validate(state),part:'all',version:VER},'Предыдущее состояние',owner);
  });
  // This read-only path does not activate or import the old isolated mode.
  A.legacyDark=()=>sheet('Архив прежнего режима','<p>Экспорт сохраняет записи и фото отдельным файлом. На устройстве всё останется без изменений.</p><label>Прежний код<input id="rd-legacy" type="password" maxlength="5" autocomplete="off" inputmode="numeric"></label>'+btn('rdLegacyFile','Скачать архив',false));
  let validating=false;
  A.rdLegacyFile=run(async()=>{
    if(validating)return;
    const input=$('#rd-legacy'),pin=input.value;
    guard(/^\d{5}$/.test(pin),'Введи пять цифр.');
    validating=true;
    try{
      const p=JSON.parse(localStorage.getItem('rd2_pin')||'{}');
      guard(!(Date.now()<p.until),'Доступ временно приостановлен. Попробуй позже.');
      const correct=await hash('rd-dm:'+pin)==='aa7199ccab630bb6c40be140f076da50c265f3cdc86df0e7b88c1049d0782025';
      if(!input.isConnected||!modalOpen())return;
      input.value='';
      if(!correct){
        p.n=(+p.n||0)+1;
        if(p.n>=5){p.l=Math.min(3,(+p.l||0)+1);p.until=Date.now()+[0,30000,300000,3600000][p.l];p.n=0}
        localStorage.setItem('rd2_pin',JSON.stringify(p));
        throw Error('Неверный код.');
      }
      const dark=JSON.parse(localStorage.getItem('rd2_dm')||'null');guard(dark,'Архив не найден.');
      localStorage.setItem('rd2_pin','{}');
      download(plain({app:'RD',ver:'2.1.0',at:new Date().toISOString(),mode:'dark',dark}),'RD-legacy-'+T()+'.json');close();
    }finally{validating=false}
  });
  A.conflicts=()=>{
    const list=RDStore.conflicts(),r=list[0];
    if(!r)return sheet('Расхождения','<p>Все изменения согласованы.</p>');
    const summary=x=>x.deleted?'Удалено':media.includes(x.key)?'Изображение · '+Math.round(x.raw.length*0.75/1024)+' КБ':x.raw.slice(0,600)+(x.raw.length>600?'…':'');
    const field=r.key.split(':')[0],section=Object.values(groups).find(g=>g[1]?.includes(field))?.[0]||'Параметры';
    const option=(x,label,id)=>'<div class="c" style="overflow-wrap:anywhere"><small>'+esc(summary(x))+'</small>'+btn('rdResolve',label,true,'data-i="'+esc(r.localId)+'" data-k="'+id+'"')+'</div>';
    sheet('Расхождения · '+list.length,'<p>'+esc(section)+(r.key.includes(':')?' · '+esc(r.key.slice(field.length+1)):'')+'</p><p>Выбери версию для всех устройств. Сначала можно скачать свою копию.</p>'+option(r,'Оставить с устройства','local')+option(r.remote,'Принять из облака','remote')+btn('expNow','Скачать мою копию'));
  };
  A.rdResolve=run(async({i,k})=>{await RDStore.resolveConflict(i,k);A.conflicts()});
  return {create,parse};
})();
