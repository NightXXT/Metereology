/* Playback is always user initiated. No remote settings are written here. */
(function(){
  'use strict';
  const banner=document.getElementById('global-alert-banner');
  const text=document.getElementById('global-alert-text');
  const button=document.getElementById('global-alert-play');
  const player=document.getElementById('global-audio-player');
  const status=document.getElementById('audioStatus');
  let latest=null,source='',generation=0;
  function space(){document.body.style.setProperty('--broadcast-height',banner.style.display==='none'?'0px':`${banner.offsetHeight+16}px`);}
  if('ResizeObserver' in window)new ResizeObserver(space).observe(banner);
  function sync(){
    const playing=!player.paused&&!player.ended;
    button.textContent=playing?'Pausar áudio':'Tocar áudio';
    button.setAttribute('aria-pressed',String(playing));
  }
  function stop(){generation++;player.pause();player.removeAttribute('src');player.load();source='';status.textContent='';button.disabled=false;sync();}
  function render(){
    const data=latest;
    const city=(window.currentCity||'')+(window.currentState?', '+window.currentState:'');
    const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    const matches=data && data.message && ((data.targetCity||'GLOBAL')==='GLOBAL'||(city&&norm(city).includes(norm(data.targetCity))));
    if(!matches){banner.style.display='none';stop();space();return;}
    text.textContent=data.message;
    const sev=['green','yellow','red'].includes(data.severity)?data.severity:'red';
    banner.className='sev-'+sev;
    banner.querySelector('h3').textContent={green:'INFORMATIVO',yellow:'AVISO DE ATENÇÃO',red:'AVISO IMPORTANTE'}[sev];
    banner.querySelector('.alert-icon').textContent=sev==='green'?'ⓘ':'!';
    const next=data.audioUrl||'';
    if(next!==source){stop();if(next){source=next;player.src=next;}}
    button.style.display=next?'inline-flex':'none';
    banner.style.display='block';sync();space();
  }
  button.addEventListener('click',async()=>{
    if(!source)return;
    if(!player.paused){player.pause();return;}
    const attempt=generation;button.disabled=true;status.textContent='Carregando áudio…';
    try{await player.play();if(attempt===generation)status.textContent='';}
    catch(_){if(attempt===generation)status.textContent='Não foi possível tocar. Confira a conexão e tente novamente.';}
    finally{if(attempt===generation){button.disabled=false;sync();}}
  });
  ['play','pause','ended'].forEach(event=>player.addEventListener(event,sync));
  player.addEventListener('error',()=>{if(source){status.textContent='Áudio indisponível. Confira o arquivo configurado no painel.';button.disabled=false;sync();}});
  window.addEventListener('weather-location-change',render);
  if(window.firebase && firebase.apps && firebase.apps.length){firebase.database().ref('global_alert').on('value',snapshot=>{latest=snapshot.val();render();},()=>{latest=null;render();});}
})();
