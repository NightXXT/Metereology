(function(){
  'use strict';
  const preference=matchMedia('(prefers-reduced-motion: reduce)');
  function enter(element,delay=0){
    if(preference.matches || document.hidden || typeof element.animate!=='function')return;
    element.animate([{opacity:.35,transform:'translateY(9px)'},{opacity:1,transform:'translateY(0)'}],{duration:420,delay,easing:'cubic-bezier(.2,.7,.2,1)'});
  }
  const panels=document.querySelectorAll('.weather-page .card, .landing-page .diff');
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>entries.forEach((entry,i)=>{if(entry.isIntersecting){enter(entry.target,Math.min(i*55,165));observer.unobserve(entry.target);}}),{threshold:.08});
    panels.forEach(panel=>observer.observe(panel));
  }
  ['dayList','hourScroll'].forEach(id=>{
    const list=document.getElementById(id);if(!list)return;
    new MutationObserver(records=>{
      let i=0;records.forEach(record=>record.addedNodes.forEach(node=>{if(node.nodeType===1)enter(node,Math.min(i++*30,150));}));
    }).observe(list,{childList:true});
  });
  ['tempValue','conditionText'].forEach(id=>{
    const node=document.getElementById(id);if(!node)return;
    let value=node.textContent;
    new MutationObserver(()=>{if(value!==node.textContent){value=node.textContent;enter(node);}}).observe(node,{childList:true,characterData:true,subtree:true});
  });
  preference.addEventListener('change',()=>{if(preference.matches)document.getAnimations().forEach(a=>a.cancel());});
})();
