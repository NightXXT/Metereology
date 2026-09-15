/* Background atmosphere; actual weather is supplied by the selected city. */
(function (root) {
  'use strict';
  function localTime(date, zone) {
    const opts = {year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'};
    if (zone) opts.timeZone = zone;
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA',opts).formatToParts(date).map(v=>[v.type,v.value]));
    return {day:`${p.year}-${p.month}-${p.day}`,hour:Number(p.hour)+Number(p.minute)/60};
  }
  function resolve(snapshot, date = new Date()) {
    const t = localTime(date, snapshot && snapshot.timezone);
    const c = snapshot && snapshot.current;
    const daily = snapshot && snapshot.daily;
    const solarHour = str => Number(str.slice(11,13))+Number(str.slice(14,16))/60;
    const index = daily && daily.time ? daily.time.indexOf(t.day) : -1;
    const rise = index >= 0 && daily.sunrise && daily.sunrise[index];
    const set = index >= 0 && daily.sunset && daily.sunset[index];
    const hasSolar = typeof rise === 'string' && typeof set === 'string';
    const sunset = hasSolar ? solarHour(set) : 19;
    const night = hasSolar ? t.hour < solarHour(rise) || t.hour >= sunset : t.hour < 6 || t.hour >= 19;
    const rain = !!c && ((typeof c.precipitation === 'number' && c.precipitation > 0) || [51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99].includes(c.weather_code));
    const snow = !!c && [71,73,75,77,85,86].includes(c.weather_code);
    const cloudy = !!c && (c.cloud_cover >= 50 || [2,3,45,48].includes(c.weather_code) || snow);
    const clear = !!c && !cloudy && !rain && ([0,1].includes(c.weather_code) || (typeof c.cloud_cover === 'number' && c.cloud_cover <= 20));
    if (night) return rain ? 'night-rain' : cloudy ? 'night-cloudy' : clear ? 'night-clear' : 'night';
    if (rain) return 'day-rain';
    if (cloudy) return 'day-cloudy';
    if (t.hour >= Math.max(15, sunset - 2)) return 'evening';
    return t.hour < 12 ? 'morning' : 'afternoon';
  }
  const api = root.SkyTheme = {resolve};
  if (typeof document === 'undefined') return;
  let weather = null, state = '';
  const key = 'meteorology-sky-v1';
  try {
    const stored = JSON.parse(sessionStorage.getItem(key));
    if (stored && Date.now()-stored.savedAt < 30*60*1000) weather = stored;
  } catch (_) {}
  const layer = document.createElement('div');
  layer.id = 'skyEffects';layer.setAttribute('aria-hidden','true');
  layer.dataset.paused = String(document.hidden);
  layer.innerHTML = '<div class="sky-stars"></div><div class="sky-clouds"><i></i><i></i><i></i></div><div class="sky-rain"></div>';
  document.body.prepend(layer);
  const stars = layer.querySelector('.sky-stars'), rain = layer.querySelector('.sky-rain');
  for(let i=0;i<65;i++) {
    const star=document.createElement('i');
    star.style.cssText=`left:${Math.random()*100}%;top:${Math.random()*85}%;--size:${1+Math.random()*1.5}px;--delay:${-Math.random()*6}s;`;
    stars.appendChild(star);
  }
  for(let i=0;i<34;i++) {
    const drop=document.createElement('i');
    drop.style.cssText=`left:${Math.random()*100}%;--delay:${-Math.random()*3}s;--speed:${.8+Math.random()*.8}s;`;
    rain.appendChild(drop);
  }
  api.refresh = function () {
    if (weather && Date.now()-weather.savedAt > 30*60*1000) weather = null;
    const next = resolve(weather);
    document.body.dataset.skyState = next;
    const core = root.stormCoreInstance;
    if (core && (state !== next || core.skyState !== next)) {
      const theme = next.startsWith('night') ? 'night' : next.includes('cloudy') || next.includes('rain') ? 'cloudy' : next === 'evening' ? 'evening' : 'sunny';
      core.setTheme(theme);core.skyState=next;
      if(core.reducedMotion) {
        if(core.targetColors) {
          core.coreMaterial.uniforms.uColorA.value.copy(core.targetColors.a);
          core.coreMaterial.uniforms.uColorB.value.copy(core.targetColors.b);
          core.coreMaterial.uniforms.uColorC.value.copy(core.targetColors.c);
          core.wire.material.color.copy(core.targetColors.w);
        }
        core.renderer.render(core.scene,core.camera);
      }
    }
    state=next;
  };
  api.update = function(data) {
    weather={current:data.current,daily:data.daily,timezone:data.timezone,savedAt:Date.now()};
    try {sessionStorage.setItem(key,JSON.stringify(weather));}catch(_){}
    api.refresh();
  };
  api.clear = function () {weather=null;try{sessionStorage.removeItem(key);}catch(_){}api.refresh();};
  api.refresh();
  root.addEventListener('load',api.refresh);
  document.addEventListener('visibilitychange',()=>{
    layer.dataset.paused = String(document.hidden);
    if(!document.hidden)api.refresh();
  });
  setInterval(api.refresh,60000);
})(typeof window !== 'undefined' ? window : globalThis);
