/* =================================================================
   Ícones animados do tempo — usados na página inicial e no clima.
   WxIcons.svg(tipo, deDia) devolve o SVG; WxIcons.paint(el, tipo, deDia)
   desenha dentro de um elemento. Tipos: clear, partly, cloudy, fog,
   rain, storm, snow. As animações ficam em wx-icons.css.
   ================================================================= */
(function (root) {
  'use strict';
  let uid = 0;
  const CLOUD = 'M26 74h48a17 17 0 0 0 1-34 23 23 0 0 0-44-5 19 19 0 0 0-5 39z';
  const CLOUD_BACK = 'M44 52h34a12 12 0 0 0 1-24 16 16 0 0 0-31-3 13 13 0 0 0-4 27z';

  function sunSVG(id, cx, cy, r) {
    let rays = '';
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI / 4) * i;
      const x1 = cx + Math.cos(a) * (r + 6), y1 = cy + Math.sin(a) * (r + 6);
      const x2 = cx + Math.cos(a) * (r + 13), y2 = cy + Math.sin(a) * (r + 13);
      rays += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
    }
    return `<defs><radialGradient id="s${id}" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#fff7c2"/><stop offset=".55" stop-color="#ffd25a"/><stop offset="1" stop-color="#ff9f3d"/></radialGradient></defs>
      <g class="sun-rays" stroke="#ffd25a" stroke-width="3.5" stroke-linecap="round" style="transform-origin:${cx}px ${cy}px">${rays}</g>
      <circle class="sun" cx="${cx}" cy="${cy}" r="${r}" fill="url(#s${id})" style="transform-origin:${cx}px ${cy}px"/>`;
  }
  function moonSVG(id, cx, cy, r) {
    return `<defs><linearGradient id="m${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#b9c3ff"/></linearGradient></defs>
      <path class="moon" fill="url(#m${id})" d="M${cx + r * .35} ${cy - r} a${r} ${r} 0 1 0 ${r * .65} ${r * 1.55} a${r * .8} ${r * .8} 0 0 1 -${r * .65} -${r * 1.55}z"/>`;
  }
  function cloudSVG(id, dark) {
    const top = dark ? '#aab3d6' : '#ffffff', bottom = dark ? '#5d6690' : '#c9d2f5';
    return `<defs><linearGradient id="c${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>
      <path class="cloud" d="${CLOUD}" fill="url(#c${id})" stroke="rgba(255,255,255,.6)" stroke-width="1"/>`;
  }
  function drops(n, color) {
    let out = '';
    const xs = n === 3 ? [36, 52, 68] : [40, 60];
    xs.forEach((x, i) => {
      out += `<path class="drop" style="--d:${(i * .35).toFixed(2)}s" d="M${x} 80c-2.4 4-3.6 6.2-3.6 7.8a3.6 3.6 0 0 0 7.2 0c0-1.6-1.2-3.8-3.6-7.8z" fill="${color}"/>`;
    });
    return out;
  }

  function weatherSVG(kind, isDay) {
    const id = ++uid;
    let inner = '';
    const sky = (cx, cy, r) => (isDay ? sunSVG(id, cx, cy, r) : moonSVG(id, cx, cy, r));
    switch (kind) {
      case 'clear':
        inner = isDay ? sunSVG(id, 50, 50, 22) : moonSVG(id, 48, 50, 24);
        break;
      case 'partly':
        inner = sky(36, 36, 15) + cloudSVG(id, false);
        break;
      case 'cloudy':
        inner = `<path class="cloud cloud--back" d="${CLOUD_BACK}" fill="rgba(200,210,245,.55)"/>` + cloudSVG(id, false);
        break;
      case 'fog':
        inner = cloudSVG(id, false).replace('class="cloud"', 'class="cloud" opacity=".85"') +
          [70, 80, 90].map((y, i) => `<line class="fogline" style="--d:${i * .5}s" x1="${22 + i * 4}" y1="${y}" x2="${78 - i * 4}" y2="${y}" stroke="#dfe5ff" stroke-width="4" stroke-linecap="round"/>`).join('');
        break;
      case 'rain':
        inner = cloudSVG(id, true) + drops(3, '#6cc4ff');
        break;
      case 'storm':
        inner = cloudSVG(id, true) + drops(2, '#6cc4ff') +
          '<path class="bolt" d="M52 66 42 84h9l-4 14 14-20h-9l5-12z" fill="#ffe27a"/>';
        break;
      case 'snow':
        inner = cloudSVG(id, false) + [34, 50, 66].map((x, i) => `<circle class="flake" style="--d:${i * .6}s" cx="${x}" cy="84" r="3.4" fill="#fff"/>`).join('');
        break;
      default:
        inner = cloudSVG(id, false);
    }
    return `<svg viewBox="0 0 100 100" fill="none">${inner}</svg>`;
  }
  function paint(el, kind, isDay) {
    el.innerHTML = weatherSVG(kind, isDay);
    el.dataset.kind = kind;
  }


  // Tipos usados pelo clima.html (MeteorologyUI.weatherKind) -> tipos daqui
  function fromUIKind(kind) {
    return ({ sun: 'clear', thunder: 'storm', unknown: 'cloudy' })[kind] || kind;
  }
  function kindOf(code) {
    if (code === 0 || code === 1) return 'clear';
    if (code === 2) return 'partly';
    if (code === 3) return 'cloudy';
    if (code === 45 || code === 48) return 'fog';
    if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
    if ([95, 96, 99].includes(code)) return 'storm';
    if (code >= 51 && code <= 82) return 'rain';
    return 'cloudy';
  }

  root.WxIcons = { svg: weatherSVG, paint, kindOf, fromUIKind };

  // Ícones decorativos que já estão no HTML (data-kind)
  function paintStatic() {
    document.querySelectorAll('.wx[data-kind]:empty').forEach((el) => paint(el, el.dataset.kind, el.dataset.day !== '0'));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paintStatic);
  else paintStatic();
})(window);
