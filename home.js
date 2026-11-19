/* =================================================================
   Meteorology — página inicial
   - Mostra o tempo de agora direto na entrada (GPS ou busca).
   - Lembra a última cidade neste aparelho (localStorage), assim quem
     volta já vê o tempo sem tocar em nada.
   - O fundo segue a hora e o tempo da cidade.
   Dados: Open-Meteo (previsão e busca) e BigDataCloud (nome do local).
   ================================================================= */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const body = document.body;
  const live = $('live');
  const STORE_KEY = 'meteorology-home-loc-v1';
  const REFRESH_MS = 10 * 60 * 1000;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let current = null;       // { lat, lon, name, src }
  let lastLoad = 0;
  let requestId = 0;

  /* ---------------- Relógio e saudação ---------------- */
  function moodForHour(h) {
    if (h >= 5 && h < 12) return 'morning';
    if (h >= 12 && h < 17) return 'afternoon';
    if (h >= 17 && h < 19) return 'evening';
    return 'night';
  }
  function greetingFor(h) {
    if (h >= 5 && h < 12) return 'Bom dia';
    if (h >= 12 && h < 18) return 'Boa tarde';
    return 'Boa noite';
  }
  let cityTimeZone = null;
  function tick() {
    const opts = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };
    if (cityTimeZone) opts.timeZone = cityTimeZone;
    const hhmm = new Intl.DateTimeFormat('pt-BR', opts).format(new Date());
    $('clock').textContent = hhmm;
    $('greeting').textContent = greetingFor(Number(hhmm.slice(0, 2)));
    if (!current) body.dataset.mood = moodForHour(new Date().getHours());
  }
  tick();
  setInterval(tick, 15000);

  /* ---------------- Fundo: estrelas e chuva ---------------- */
  (function buildSky() {
    const small = Math.min(innerWidth, innerHeight) < 500;
    const stars = $('skyStars'), rain = $('skyRain');
    const frag1 = document.createDocumentFragment();
    for (let i = 0; i < (small ? 45 : 80); i++) {
      const s = document.createElement('i');
      s.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 70}%;--s:${(1 + Math.random() * 1.8).toFixed(1)}px;--t:${(3 + Math.random() * 4).toFixed(1)}s;--d:${(-Math.random() * 6).toFixed(1)}s`;
      frag1.appendChild(s);
    }
    stars.appendChild(frag1);
    const frag2 = document.createDocumentFragment();
    for (let i = 0; i < (small ? 28 : 50); i++) {
      const r = document.createElement('i');
      r.style.cssText = `left:${Math.random() * 115}%;--h:${(30 + Math.random() * 40).toFixed(0)}px;--t:${(.7 + Math.random() * .7).toFixed(2)}s;--d:${(-Math.random() * 2).toFixed(2)}s`;
      frag2.appendChild(r);
    }
    rain.appendChild(frag2);
  })();

  /* ---------------- Ícones animados (wx-icons.js) ---------------- */
  const paintIcon = window.WxIcons.paint;

  /* ---------------- Códigos do tempo (WMO) ---------------- */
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
  const LABEL = {
    clear: ['Céu limpo', 'Noite limpa'], partly: ['Sol entre nuvens', 'Algumas nuvens'],
    cloudy: ['Nublado', 'Nublado'], fog: ['Neblina', 'Neblina'], rain: ['Chuva', 'Chuva'],
    storm: ['Tempestade', 'Tempestade'], snow: ['Neve', 'Neve']
  };
  function label(kind, isDay, code) {
    if (kind === 'rain' && code >= 51 && code <= 57) return 'Garoa';
    if (kind === 'rain' && (code === 65 || code === 82)) return 'Chuva forte';
    return LABEL[kind][isDay ? 0 : 1];
  }
  function wxMood(kind) {
    if (kind === 'storm') return 'storm';
    if (kind === 'rain' || kind === 'snow') return 'rain';
    if (kind === 'cloudy' || kind === 'fog') return 'cloudy';
    return 'clear';
  }
  const r0 = (v) => (typeof v === 'number' && isFinite(v) ? Math.round(v) : '—');

  /* ---------------- Estados do cartão ---------------- */
  function setState(s) { live.dataset.state = s; }
  function msg(text) { $('liveMsg').textContent = text || ''; }

  /* ---------------- Buscar previsão ---------------- */
  function load(loc, quiet) {
    const myId = ++requestId;
    current = loc;
    if (!quiet) setState('loading');
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + loc.lat + '&longitude=' + loc.lon +
      '&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,is_day,wind_speed_10m,precipitation' +
      '&hourly=temperature_2m,weather_code,precipitation_probability,is_day,uv_index' +
      '&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset,uv_index_max' +
      '&timezone=auto&forecast_days=2';
    return fetch(url)
      .then((r) => { if (!r.ok) throw new Error('http'); return r.json(); })
      .then((data) => {
        if (myId !== requestId) return;
        render(loc, data);
        lastLoad = Date.now();
        try {
          localStorage.setItem(STORE_KEY, JSON.stringify(loc));
          localStorage.setItem(DATA_KEY, JSON.stringify({ loc, data, savedAt: Date.now() }));
        } catch (_) {}
        loadAlerts(loc, myId);
      })
      .catch(() => {
        if (myId !== requestId) return;
        if (quiet && live.dataset.state === 'ready') return; // mantém o que já está na tela
        // Sem internet: mostra os últimos dados guardados neste aparelho
        const cached = readCache();
        if (cached && cached.loc.lat === loc.lat && cached.loc.lon === loc.lon) {
          render(loc, cached.data, cached.savedAt);
          return;
        }
        current = null;
        body.classList.remove('has-city');
        setState('empty');
        msg('Não foi possível carregar o tempo agora. Confira a internet e tente de novo.');
      });
  }

  const DATA_KEY = 'meteorology-home-data-v1';
  function readCache() {
    try {
      const c = JSON.parse(localStorage.getItem(DATA_KEY));
      // Dados de mais de 12 horas não servem mais nem como reserva
      if (c && c.loc && c.data && Date.now() - c.savedAt < 12 * 60 * 60 * 1000) return c;
    } catch (_) {}
    return null;
  }

  /* ---------------- Aviso oficial do INMET ---------------- */
  function levelOf(sev) {
    const s = String(sev || '').toLowerCase();
    if (s.includes('grande')) return 'grande';
    if (s.includes('perigo') && !s.includes('potencial')) return 'perigo';
    return 'potencial';
  }
  function whenText(a) {
    const today = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const todayKey = today.getFullYear() + '-' + pad(today.getMonth() + 1) + '-' + pad(today.getDate());
    const t = new Date(today.getTime() + 864e5);
    const tomorrowKey = t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
    const day = a.inicio.slice(0, 10), hour = a.inicio.slice(11, 16);
    if (a.quando === 'hoje' || day <= todayKey) return a.severidade + ' · hoje até ' + a.fim.slice(11, 16);
    if (day === tomorrowKey) return a.severidade + ' · amanhã a partir das ' + hour;
    return a.severidade + ' · ' + day.slice(8, 10) + '/' + day.slice(5, 7) + ' a partir das ' + hour;
  }
  function loadAlerts(loc, myId) {
    const box = $('alertBox');
    // Cidades salvas por versões antigas desta página não têm city/uf
    const city = loc.city || loc.query || '';
    const uf = loc.uf || (String(loc.name).match(/ - ([A-Z]{2})$/) || [])[1] || '';
    if (!city || !uf) { box.hidden = true; return; }
    fetch('/api/avisos?cidade=' + encodeURIComponent(city) + '&uf=' + encodeURIComponent(uf))
      .then((r) => { if (!r.ok) throw new Error('http'); return r.json(); })
      .then((list) => {
        if (myId !== requestId) return;
        if (!Array.isArray(list) || !list.length) { box.hidden = true; return; }
        // Prioridade: o de hoje mais grave; senão o próximo
        const hoje = list.filter((a) => a.quando === 'hoje').sort((a, b) => (b.id_severidade || 0) - (a.id_severidade || 0));
        const a = hoje[0] || list[0];
        $('alertTitle').textContent = 'Aviso do INMET: ' + (a.descricao || 'tempo severo');
        $('alertWhen').textContent = whenText(a);
        box.dataset.level = levelOf(a.severidade);
        box.href = $('fullBtn').getAttribute('href');
        box.setAttribute('aria-label', 'Aviso do INMET: ' + a.descricao + ', ' + whenText(a) + '. Ver detalhes na previsão completa.');
        box.hidden = false;
      })
      .catch(() => { box.hidden = true; });
  }

  function render(loc, data, cachedAt) {
    const c = data.current, d = data.daily, h = data.hourly;
    const isDay = c.is_day === 1;
    const kind = kindOf(c.weather_code);
    cityTimeZone = data.timezone || null;

    // Fundo segue a hora local da cidade e o tempo
    const hour = Number(String(c.time).slice(11, 13));
    body.dataset.mood = isDay ? moodForHour(hour === 18 || hour === 17 ? 17 : hour) : 'night';
    body.dataset.wx = wxMood(kind);
    tick();

    $('place').textContent = loc.name;
    if (cachedAt) {
      const t = new Date(cachedAt);
      $('when').textContent = 'Sem internet · dados das ' + String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0');
    } else {
      $('when').textContent = 'Agora · atualizado às ' + String(c.time).slice(11, 16);
    }
    body.classList.add('has-city');
    paintIcon($('nowIcon'), kind, isDay);
    $('temp').textContent = r0(c.temperature_2m);
    $('cond').textContent = label(kind, isDay, c.weather_code);
    $('feel').textContent = 'Sensação de ' + r0(c.apparent_temperature) + '°';
    $('maxmin').textContent = r0(d.temperature_2m_max[0]) + '° / ' + r0(d.temperature_2m_min[0]) + '°';
    $('rainToday').textContent = r0(d.precipitation_probability_max[0]) + '%';
    $('wind').textContent = r0(c.wind_speed_10m) + ' km/h';
    $('humid').textContent = r0(c.relative_humidity_2m) + '%';

    // Próximas 12 horas
    const nowKey = String(c.time).slice(0, 13);
    let start = h.time.findIndex((t) => t.slice(0, 13) === nowKey);
    if (start < 0) start = 0;
    const box = $('hours');
    box.innerHTML = '';
    for (let i = 0; i < 12 && start + i < h.time.length; i++) {
      const j = start + i;
      const k = kindOf(h.weather_code[j]);
      const prob = h.precipitation_probability ? h.precipitation_probability[j] : null;
      const el = document.createElement('div');
      el.className = 'hour' + (i === 0 ? ' is-now' : '');
      el.style.setProperty('--i', i);
      const hr = i === 0 ? 'Agora' : h.time[j].slice(11, 13) + 'h';
      el.setAttribute('aria-label', hr + ', ' + r0(h.temperature_2m[j]) + ' graus, ' + label(k, h.is_day[j] === 1, h.weather_code[j]));
      el.innerHTML = '<span class="hour__t">' + hr + '</span><div class="wx wx--hour"></div>' +
        '<span class="hour__v">' + r0(h.temperature_2m[j]) + '°</span>' +
        '<span class="hour__p">' + (typeof prob === 'number' && prob >= 20 ? prob + '%' : '') + '</span>';
      paintIcon(el.querySelector('.wx'), k, h.is_day[j] === 1);
      box.appendChild(el);
    }

    // Resumo do dia numa frase + UV (resumo.js), com os mesmos dados
    if (window.Resumo) window.Resumo.render($('resumoBox'), window.Resumo.build(data));

    // "Ver previsão completa" abre o painel já na mesma cidade
    $('fullBtn').href = loc.src === 'gps' ? 'clima.html?gps=1' : 'clima.html?cidade=' + encodeURIComponent(loc.query || loc.name);
    setState('ready');
  }

  /* ---------------- GPS ---------------- */
  $('gpsBtn').addEventListener('click', () => {
    msg('');
    if (!('geolocation' in navigator)) { msg('Este aparelho não oferece localização. Busque pela cidade.'); return; }
    const btn = $('gpsBtn');
    btn.disabled = true;
    navigator.geolocation.getCurrentPosition((pos) => {
      btn.disabled = false;
      const lat = +pos.coords.latitude.toFixed(4), lon = +pos.coords.longitude.toFixed(4);
      setState('loading');
      fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=' + lat + '&longitude=' + lon + '&localityLanguage=pt')
        .then((r) => r.json())
        .then((g) => {
          const city = g.city || g.locality || '';
          const uf = g.countryCode === 'BR' ? (g.principalSubdivisionCode || '').split('-')[1] || '' : '';
          return { city, uf };
        })
        .catch(() => ({ city: '', uf: '' }))
        .then((g) => load({ lat, lon, name: (g.city || 'Sua localização') + (g.uf ? ' - ' + g.uf : ''), city: g.city, uf: g.uf, src: 'gps' }));
    }, (err) => {
      btn.disabled = false;
      msg(err.code === 1 ? 'Permissão de localização negada. Você pode buscar a cidade pelo nome.' : 'Não deu para achar sua localização. Busque a cidade pelo nome.');
    }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 10 * 60 * 1000 });
  });

  /* ---------------- Busca por cidade ---------------- */
  $('searchForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const q = $('cityInput').value.trim();
    if (!q) { msg('Digite o nome de uma cidade.'); $('cityInput').focus(); return; }
    msg('');
    setState('loading');
    fetch('https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(q) + '&count=1&language=pt&format=json')
      .then((r) => r.json())
      .then((data) => {
        const r = data.results && data.results[0];
        if (!r) { setState('empty'); msg('Cidade não encontrada. Tente outro nome.'); return; }
        const isBR = r.country_code === 'BR';
        const uf = isBR && r.admin1 ? (UF[r.admin1] || '') : '';
        const suffix = isBR ? uf : (r.country || '');
        load({ lat: r.latitude, lon: r.longitude, name: r.name + (suffix ? ' - ' + suffix : ''), city: r.name, uf, query: r.name, src: 'search' });
      })
      .catch(() => { setState('empty'); msg('Não foi possível buscar agora. Tente de novo.'); });
  });
  const UF = {
    'Acre':'AC','Alagoas':'AL','Amapá':'AP','Amazonas':'AM','Bahia':'BA','Ceará':'CE','Distrito Federal':'DF',
    'Espírito Santo':'ES','Goiás':'GO','Maranhão':'MA','Mato Grosso':'MT','Mato Grosso do Sul':'MS',
    'Minas Gerais':'MG','Pará':'PA','Paraíba':'PB','Paraná':'PR','Pernambuco':'PE','Piauí':'PI',
    'Rio de Janeiro':'RJ','Rio Grande do Norte':'RN','Rio Grande do Sul':'RS','Rondônia':'RO',
    'Roraima':'RR','Santa Catarina':'SC','São Paulo':'SP','Sergipe':'SE','Tocantins':'TO'
  };

  /* ---------------- Trocar cidade ---------------- */
  $('changeBtn').addEventListener('click', () => {
    requestId++;
    current = null;
    cityTimeZone = null;
    try { localStorage.removeItem(STORE_KEY); localStorage.removeItem(DATA_KEY); } catch (_) {}
    body.classList.remove('has-city');
    $('alertBox').hidden = true;
    body.dataset.wx = 'clear';
    tick();
    msg('');
    setState('empty');
    $('cityInput').value = '';
  });

  /* ---------------- Atualização automática ---------------- */
  function refreshIfStale() {
    if (document.hidden || !current || live.dataset.state !== 'ready') return;
    if (Date.now() - lastLoad >= REFRESH_MS) load(current, true);
  }
  setInterval(refreshIfStale, 60 * 1000);
  document.addEventListener('visibilitychange', refreshIfStale);

  /* ---------------- Última cidade usada ---------------- */
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY));
    if (saved && typeof saved.lat === 'number' && typeof saved.lon === 'number' && saved.name) load(saved);
  } catch (_) {}

  /* ---------------- Entrada ao rolar ---------------- */
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach((el, i) => { el.style.transitionDelay = (i % 4) * 80 + 'ms'; io.observe(el); });
  } else {
    reveals.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------------- Instalar como app ---------------- */
  let installEvent = null;
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (isStandalone) {
    const sec = document.querySelector('.install');
    if (sec) sec.hidden = true;
  }
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installEvent = e;
    $('installBtn').hidden = false;
  });
  $('installBtn').addEventListener('click', async () => {
    if (!installEvent) return;
    installEvent.prompt();
    try { await installEvent.userChoice; } catch (_) {}
    installEvent = null;
    $('installBtn').hidden = true;
  });
  window.addEventListener('appinstalled', () => { $('installBtn').hidden = true; });

  /* ---------------- Modo offline (service worker) ---------------- */
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
  }
})();
