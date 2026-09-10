/* Shared presentation helpers. Data comes from the weather services, never from demo values. */
(function (root) {
  'use strict';
  const number = value => typeof value === 'number' && Number.isFinite(value);
  function format(value, unit) { return number(value) ? Math.round(value) + (unit || '') : '—'; }
  function localISO(timeZone, date = new Date()) {
    const options = {year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hourCycle:'h23'};
    if (timeZone) options.timeZone = timeZone;
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', options).formatToParts(date).map(p => [p.type, p.value]));
    return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
  }
  function hourlyIndex(times, timeZone, date) {
    const hour = localISO(timeZone, date).slice(0,13);
    return (times || []).findIndex(t => typeof t === 'string' && t.slice(0,13) === hour);
  }
  function temperatureRange(min, max, lows, highs) {
    const values = [...lows, ...highs].filter(number);
    if (!number(min) || !number(max) || !values.length) return '';
    const floor = Math.min(...values), ceiling = Math.max(...values);
    const span = ceiling - floor;
    const start = span ? (min - floor) / span * 100 : 0;
    const width = span ? (max - min) / span * 100 : 100;
    return `<span class="temp-range" aria-hidden="true" style="--range-start:${start.toFixed(2)}%;--range-width:${width.toFixed(2)}%"><i></i></span>`;
  }
  function weatherKind(code) {
    if (!number(code)) return 'unknown';
    if ([95,96,99].includes(code)) return 'thunder';
    if ([71,73,75,77,85,86].includes(code)) return 'snow';
    if ([51,53,55,56,57,61,63,65,66,67,80,81,82].includes(code)) return 'rain';
    if ([0,1].includes(code)) return 'sun';
    if (code === 2) return 'partly';
    if ([45,48].includes(code)) return 'fog';
    return 'cloudy';
  }
  function usAQI(value) {
    if (!number(value)) return null;
    if (value <= 50) return {label:'Boa',color:'#79d3a3'};
    if (value <= 100) return {label:'Moderada',color:'#e2c37f'};
    if (value <= 150) return {label:'Ruim para grupos sensíveis',color:'#edac7f'};
    if (value <= 200) return {label:'Ruim',color:'#f39591'};
    if (value <= 300) return {label:'Muito ruim',color:'#cba4e2'};
    return {label:'Perigosa',color:'#e391b0'};
  }
  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
  root.MeteorologyUI = {number, format, localISO, hourlyIndex, temperatureRange, weatherKind, usAQI, escapeHTML};
  if (typeof document === 'undefined') return;
  const byId = id => document.getElementById(id);
  const scroller = byId('hourScroll');
  const prev = byId('hoursPrev'), next = byId('hoursNext');
  function updateArrows() {
    if (!scroller || !prev || !next) return;
    prev.disabled = scroller.scrollLeft <= 2;
    next.disabled = scroller.scrollLeft + scroller.clientWidth >= scroller.scrollWidth - 2;
  }
  [[prev,-1],[next,1]].forEach(([button,direction]) => {
    if (button && scroller) button.addEventListener('click', () => scroller.scrollBy({left: direction * Math.max(160, scroller.clientWidth * .8), behavior: root.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'}));
  });
  if (scroller) {
    scroller.addEventListener('scroll', updateArrows, {passive:true});
    root.addEventListener('resize', updateArrows, {passive:true});
    new MutationObserver(updateArrows).observe(scroller, {childList:true});
    updateArrows();
  }
  root.MeteorologyUI.updateClock = function () {
    const now = localISO(root.weatherTimeZone), hour = Number(now.slice(11,13)), minute = Number(now.slice(14,16));
    if (byId('liveClock')) byId('liveClock').textContent = now.slice(11,16);
    if (byId('currentDate') && byId('currentWeather').dataset.view !== 'forecast') byId('currentDate').textContent = new Intl.DateTimeFormat('pt-BR', {day:'numeric', month:'short', ...(root.weatherTimeZone ? {timeZone:root.weatherTimeZone} : {})}).format(new Date());
    const marker = byId('nowMarker');
    if (marker) {
      marker.style.left = Math.max(3, Math.min(97, ((hour + minute / 60 - 6) / 18) * 100)) + '%';
      marker.hidden = hour < 6 || !root.hourlyWeatherReady;
    }
  };
  root.MeteorologyUI.updateClock();
  setInterval(root.MeteorologyUI.updateClock, 30000);
})(typeof window !== "undefined" ? window : globalThis);
