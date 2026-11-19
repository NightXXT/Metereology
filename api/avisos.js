// Função da Vercel: /api/avisos
// Busca os avisos meteorológicos ativos do INMET (fonte usada pela
// Defesa Civil) e devolve uma lista enxuta, sem os polígonos e ícones
// que deixam a resposta original com ~700 KB.
//
//   GET /api/avisos                    -> avisos de hoje (formato usado pelo clima.html)
//   GET /api/avisos?cidade=X&uf=SP     -> só os avisos que citam a cidade (hoje e próximos dias)

const INMET_URL = 'https://apiprevmet3.inmet.gov.br/avisos/ativos';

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

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=1800');
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const r = await fetch(INMET_URL, { signal: controller.signal, headers: { 'User-Agent': 'Mozilla/5.0 (Meteorology)' } });
    clearTimeout(timer);
    if (!r.ok) throw new Error('INMET ' + r.status);
    const data = await r.json();
    const hoje = (data.hoje || []).map((i) => slim(i, 'hoje'));
    const futuro = (data.futuro || []).map((i) => slim(i, 'futuro'));

    const cidade = norm(req.query && req.query.cidade);
    const uf = norm(req.query && req.query.uf);
    if (!cidade || !uf) {
      res.status(200).json(hoje);
      return;
    }

    const tag = cidade + ' - ' + uf + ' (';
    const doLugar = hoje.concat(futuro)
      .filter((a) => norm(a.municipios).includes(tag))
      .map(({ municipios, estados, ...rest }) => rest)
      .sort((a, b) => (a.inicio < b.inicio ? -1 : a.inicio > b.inicio ? 1 : (b.id_severidade || 0) - (a.id_severidade || 0)));
    res.status(200).json(doLugar);
  } catch (e) {
    res.status(502).json({ erro: 'Avisos do INMET indisponíveis no momento.' });
  }
};
