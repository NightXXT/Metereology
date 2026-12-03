/* Avisos do INMET direto do navegador (substitui a antiga função
   /api/avisos da Vercel, que não roda no GitHub Pages).

   buscarAvisos()            -> avisos de hoje (formato usado pelo clima.html)
   buscarAvisos(cidade, uf)  -> só os avisos que citam a cidade (hoje e próximos dias)

   A resposta original do INMET tem centenas de KB, então ela fica guardada
   na sessão por 10 minutos e é reaproveitada pelas duas páginas. */
(function () {
  const INMET_URL = 'https://apiprevmet3.inmet.gov.br/avisos/ativos';
  const CACHE_KEY = 'avisosInmet';
  const CACHE_MS = 10 * 60 * 1000;
  let pendente = null;

  function norm(v) {
    return String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  }

  function slim(item, quando) {
    return {
      id: item.id,
      quando,
      descricao: item.descricao || '',
      severidade: item.severidade || '',
      id_severidade: item.id_severidade,
      aviso_cor: item.aviso_cor || '',
      inicio: item.inicio || '',
      fim: item.fim || '',
      riscos: item.riscos || [],
      instrucoes: item.instrucoes || [],
      estados: item.estados || '',
      municipios: item.municipios || ''
    };
  }

  function lerCache() {
    try {
      const c = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
      if (c && Date.now() - c.t < CACHE_MS) return c.d;
    } catch (e) {}
    return null;
  }

  function carregar() {
    const c = lerCache();
    if (c) return Promise.resolve(c);
    if (pendente) return pendente;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    pendente = fetch(INMET_URL, { signal: controller.signal })
      .then((r) => { if (!r.ok) throw new Error('INMET ' + r.status); return r.json(); })
      .then((data) => {
        const d = {
          hoje: (data.hoje || []).map((i) => slim(i, 'hoje')),
          futuro: (data.futuro || []).map((i) => slim(i, 'futuro'))
        };
        try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), d })); } catch (e) {}
        return d;
      })
      .finally(() => { clearTimeout(timer); pendente = null; });
    return pendente;
  }

  window.buscarAvisos = function (cidade, uf) {
    return carregar().then((d) => {
      const c = norm(cidade), u = norm(uf);
      if (!c || !u) return d.hoje;
      const tag = c + ' - ' + u + ' (';
      return d.hoje.concat(d.futuro)
        .filter((a) => norm(a.municipios).includes(tag))
        .map(({ municipios, estados, ...rest }) => rest)
        .sort((a, b) => (a.inicio < b.inicio ? -1 : a.inicio > b.inicio ? 1 : (b.id_severidade || 0) - (a.id_severidade || 0)));
    });
  };
})();
