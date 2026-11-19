/* =================================================================
   Resumo do dia numa frase + índice UV com dica.
   Usado na página inicial e no clima.

   Resumo.build(dados)  -> { titulo, frase, dicas[], uv }   (dados da Open-Meteo)
   Resumo.render(el, r) -> desenha dentro do elemento
   Resumo.load(el, lat, lon) -> busca os dados e desenha (usado no clima)

   Os dados precisam de: hourly temperature_2m, precipitation_probability,
   weather_code, uv_index; daily temperature_2m_max/min, uv_index_max;
   timezone=auto e forecast_days=2.
   ================================================================= */
(function (root) {
  'use strict';

  const RAIN = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99];
  const STORM = [95, 96, 99];
  const HEAVY = [65, 67, 82, 96, 99];
  const CLEAR = [0, 1];

  const num = (v) => typeof v === 'number' && isFinite(v);
  const round = (v) => Math.round(v);

  function url(lat, lon) {
    return 'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon +
      '&hourly=temperature_2m,precipitation_probability,weather_code,uv_index' +
      '&daily=temperature_2m_max,temperature_2m_min,uv_index_max' +
      '&timezone=auto&forecast_days=2';
  }

  // "YYYY-MM-DDTHH" da hora atual no fuso da cidade
  function cityNowKey(data, now) {
    const offset = (data.utc_offset_seconds || 0) * 1000;
    return new Date((now || Date.now()) + offset).toISOString().slice(0, 13);
  }

  function uvLevel(v) {
    if (v < 3) return { nome: 'Baixo', cor: '#4ade80', chave: 'baixo' };
    if (v < 6) return { nome: 'Moderado', cor: '#facc15', chave: 'moderado' };
    if (v < 8) return { nome: 'Alto', cor: '#fb923c', chave: 'alto' };
    if (v < 11) return { nome: 'Muito alto', cor: '#f87171', chave: 'muito-alto' };
    return { nome: 'Extremo', cor: '#c084fc', chave: 'extremo' };
  }

  function build(data, now) {
    const h = data && data.hourly, d = data && data.daily;
    if (!h || !h.time || !d || !d.time) return null;

    const nowKey = cityNowKey(data, now);
    const today = nowKey.slice(0, 10);
    const hourNow = Number(nowKey.slice(11, 13));

    // Depois das 20h o resumo já fala de amanhã
    const tomorrow = hourNow >= 20;
    const dayIdx = tomorrow ? 1 : 0;
    const dayKey = d.time[dayIdx] || today;
    const titulo = tomorrow ? 'Amanhã' : 'Hoje';

    // Horas que contam: de agora até 23h (hoje) ou 6h–22h (amanhã)
    const idx = [];
    h.time.forEach((t, i) => {
      if (t.slice(0, 10) !== dayKey) return;
      const hr = Number(t.slice(11, 13));
      if (tomorrow ? (hr >= 6 && hr <= 22) : (t.slice(0, 13) >= nowKey)) idx.push(i);
    });
    if (!idx.length) return null;

    const tmax = d.temperature_2m_max ? d.temperature_2m_max[dayIdx] : null;
    const tmin = d.temperature_2m_min ? d.temperature_2m_min[dayIdx] : null;

    // ---- Temperatura ----
    let temp = '';
    if (num(tmax)) {
      const M = round(tmax);
      if (M >= 33) temp = 'muito calor, até ' + M + '°';
      else if (M >= 29) temp = 'calor de ' + M + '°';
      else if (M >= 24) temp = 'tempo agradável, até ' + M + '°';
      else if (M >= 18) temp = 'tempo ameno, até ' + M + '°';
      else temp = 'frio, máxima de ' + M + '°';
    }

    // ---- Chuva ----
    const prob = (i) => (h.precipitation_probability && num(h.precipitation_probability[i]) ? h.precipitation_probability[i] : null);
    const code = (i) => (h.weather_code ? h.weather_code[i] : null);
    const rainy = idx.filter((i) => {
      const p = prob(i), c = code(i);
      return (RAIN.includes(c) && (p === null || p >= 40)) || (p !== null && p >= 60);
    });
    let chuva, temChuva = false, tempestade = false;
    if (rainy.length) {
      temChuva = true;
      tempestade = rainy.some((i) => STORM.includes(code(i)));
      const forte = rainy.some((i) => HEAVY.includes(code(i)));
      const tipo = tempestade ? 'risco de tempestade' : forte ? 'chuva forte' : 'chuva';
      const first = Number(h.time[rainy[0]].slice(11, 13));
      const last = Number(h.time[rainy[rainy.length - 1]].slice(11, 13));
      const pmax = Math.max(...rainy.map((i) => prob(i) || 0));
      const chance = pmax ? ' (' + pmax + '%)' : '';
      if (!tomorrow && rainy[0] === idx[0]) {
        chuva = (tempestade ? 'tempestade' : forte ? 'chuva forte' : 'chuva') + ' agora' + (last > first + 1 ? ' até umas ' + (last + 1) + 'h' : '');
      } else if (last - first <= 5 && last < 23) {
        chuva = tipo + ' entre ' + first + 'h e ' + (last + 1) + 'h' + chance;
      } else {
        chuva = tipo + ' a partir das ' + first + 'h' + chance;
      }
    } else {
      const pmax = Math.max(0, ...idx.map((i) => prob(i) || 0));
      if (pmax >= 30) chuva = 'pode chover um pouco (' + pmax + '%)';
      else {
        const clear = idx.filter((i) => CLEAR.includes(code(i))).length;
        chuva = clear >= idx.length / 2 ? 'céu limpo e sem chuva' : 'sem chuva prevista';
      }
    }

    const partes = [temp, chuva].filter(Boolean);
    let frase = partes.join(', ') + '.';
    frase = frase.charAt(0).toUpperCase() + frase.slice(1);

    // ---- UV ----
    let uv = null;
    const uvMax = d.uv_index_max ? d.uv_index_max[dayIdx] : null;
    if (num(uvMax)) {
      const lvl = uvLevel(uvMax);
      // Faixa de horas com UV acima de um limite (3 = precisa de protetor, 6 = evitar o sol)
      const faixa = (limite) => {
        const hs = [];
        h.time.forEach((t, i) => {
          if (t.slice(0, 10) === dayKey && h.uv_index && num(h.uv_index[i]) && h.uv_index[i] >= limite) hs.push(Number(t.slice(11, 13)));
        });
        return hs.length ? { de: hs[0], ate: hs[hs.length - 1] + 1 } : null;
      };
      const janela = faixa(3), forte = faixa(6);
      let dica;
      if (uvMax < 3) dica = 'Não precisa de protetor solar';
      else if (!tomorrow && janela && hourNow >= janela.ate) dica = 'O sol forte de hoje já passou';
      else if (uvMax < 6) dica = 'Use protetor se for ficar no sol' + (janela ? ', das ' + janela.de + 'h às ' + janela.ate + 'h' : '');
      else dica = 'Use protetor e chapéu' + (forte ? '; evite o sol das ' + forte.de + 'h às ' + forte.ate + 'h' : '');
      uv = { valor: round(uvMax), nivel: lvl.nome, cor: lvl.cor, chave: lvl.chave, janela, dica, pos: Math.min(100, (uvMax / 12) * 100) };
    }

    // ---- Dicas rápidas ----
    const dicas = [];
    if (tempestade) dicas.push({ icone: 'raio', texto: 'Evite a rua durante a tempestade' });
    else if (temChuva) dicas.push({ icone: 'guarda', texto: 'Leve guarda-chuva' });
    if (uv && uv.valor >= 6 && !(uv.dica.indexOf('já passou') >= 0)) dicas.push({ icone: 'sol', texto: 'Passe protetor solar' });
    if (num(tmax) && tmax >= 32) dicas.push({ icone: 'agua', texto: 'Beba bastante água' });
    if (num(tmin) && tmin <= 15) dicas.push({ icone: 'casaco', texto: 'Leve um casaco à noite' });

    return { titulo, frase, dicas, uv };
  }

  const ICONS = {
    guarda: '<path d="M12 3a9 9 0 0 1 9 9H3a9 9 0 0 1 9-9Z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M12 12v6.5a2 2 0 0 1-4 0" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
    raio: '<path d="M13 2 5 13h6l-1 9 8-11h-6l1-9Z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>',
    sol: '<circle cx="12" cy="12" r="4" stroke="currentColor" stroke-width="1.9"/><path d="M12 2v2.5M12 19.5V22M4.2 4.2 6 6M18 18l1.8 1.8M2 12h2.5M19.5 12H22M4.2 19.8 6 18M18 6l1.8-1.8" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
    agua: '<path d="M12 3s6 6.8 6 11a6 6 0 0 1-12 0c0-4.2 6-11 6-11Z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>',
    casaco: '<path d="M8 3 4 6v15h5v-7h6v7h5V6l-4-3-4 3-4-3Z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>'
  };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  function render(el, r) {
    if (!el) return;
    if (!r) { el.hidden = true; el.innerHTML = ''; return; }
    let html = '<p class="resumo__frase"><span class="resumo__tag">' + esc(r.titulo) + '</span>' + esc(r.frase) + '</p>';
    if (r.dicas.length) {
      html += '<ul class="resumo__dicas">' + r.dicas.map((d) =>
        '<li><svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' + ICONS[d.icone] + '</svg>' + esc(d.texto) + '</li>').join('') + '</ul>';
    }
    if (r.uv) {
      html += '<div class="uv" style="--uv:' + r.uv.cor + '">' +
        '<div class="uv__badge"><span>UV</span><b>' + r.uv.valor + '</b></div>' +
        '<div class="uv__info"><b>' + esc(r.uv.nivel) + (r.titulo === 'Amanhã' ? ' amanhã' : '') + '</b><span>' + esc(r.uv.dica) + '</span>' +
        '<div class="uv__scale" aria-hidden="true"><i style="left:' + r.uv.pos.toFixed(1) + '%"></i></div></div></div>';
    }
    el.innerHTML = html;
    el.hidden = false;
  }

  let version = 0;
  function load(el, lat, lon) {
    const my = ++version;
    return fetch(url(lat, lon))
      .then((res) => { if (!res.ok) throw new Error('http'); return res.json(); })
      .then((data) => { if (my === version) render(el, build(data)); })
      .catch(() => { if (my === version) render(el, null); });
  }

  root.Resumo = { url, build, render, load, uvLevel };
})(typeof window !== 'undefined' ? window : globalThis);
