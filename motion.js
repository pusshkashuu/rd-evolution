'use strict';
/* Только визуальный слой: данные и обработчики приложения не меняются. */
(()=>{
  const ease='cubic-bezier(.2,.8,.2,1)';
  const play=(el,frames,duration,delay=0)=>el.animate?.(frames,{duration,delay,easing:ease,fill:'backwards'});
  function enter(from){
    if(NB.rm||!rdReady||document.querySelector('#boot:not(.done)'))return;
    const v=document.querySelector('#v');
    let items=[...v.children];
    if(items.length===1)items=[...items[0].children];
    const order=NAVS().map(Number),a=order.indexOf(from),b=order.indexOf(tab);
    const x=a<0||b<0?0:b>a?18:-18;
    items.slice(0,8).forEach((el,i)=>play(el,[{opacity:0,transform:`translate(${x}px,${x?0:10}px)`},{opacity:1,transform:'none'}],215,i*15));
    v.querySelectorAll('.bar i').forEach(el=>play(el,[{width:'0px'},{width:el.style.width}],340,30));
    v.querySelectorAll('rect.bar-r').forEach((el,i)=>{
      el.style.transformBox='fill-box';el.style.transformOrigin='bottom';
      play(el,[{transform:'scaleY(0)'},{transform:'scaleY(1)'}],290,30+(i%7)*18);
    });
    v.querySelectorAll('svg polyline').forEach(el=>{
      const n=el.getTotalLength?.();
      if(n)play(el,[{strokeDasharray:n,strokeDashoffset:n},{strokeDasharray:n,strokeDashoffset:0}],700,150);
    });
  }
  const base=render;
  render=function(...args){
    const from=lastTab,result=base.apply(this,args);
    if(from!==lastTab)enter(from);
    return result;
  };
  const boot=document.querySelector('#boot');
  const ready=()=>setTimeout(()=>{boot?.classList.add('done');enter(-1);setTimeout(()=>boot?.remove(),400)},NB.rm?0:Math.max(0,420-performance.now()));
  window.addEventListener('rd-ready',ready,{once:true});
})();
