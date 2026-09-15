# Meteorology

Site de previsão do tempo em HTML, CSS e JavaScript, com visual de observatório costeiro.

## Usar esta versão

Extraia o ZIP e use o conteúdo inteiro da pasta `Metereology-main` no projeto do site.
Mantenha os arquivos CSS, `interface.js`, a pasta `assets` e os arquivos já existentes juntos.
`index.html` é a página inicial; `clima.html` é o painel de previsão. Não há etapa de compilação.

O botão **Usar minha localização** solicita o GPS somente quando acionado. A busca por cidade funciona como alternativa.
A geolocalização precisa de HTTPS ou localhost. Os serviços de previsão e as fontes precisam de conexão com a internet.

## O que mudou

- Abertura com o núcleo Three.js original restaurado, textos maiores e layout ampliado.
- Corrigida a regra CSS que escondia ícones de chuva junto com os efeitos do fundo.
- Identidade compartilhada, navegação entre as páginas e componentes com foco visível.
- Painel de temperatura, cartões por hora com navegação e previsão diária com faixas de mínima e máxima.
- Interface adaptada a celular, tablet e computador, com suporte a movimento reduzido.
- Seleção do dia destacada e retorno à previsão atual. Dados atuais ficam ocultos enquanto a prévia de outro dia está aberta.
- Busca, carregamento e falhas com mensagens próprias. Respostas de cidades anteriores são descartadas.
- Horário local da cidade selecionada e valores ausentes representados por “—”.
- Probabilidade de precipitação obtida dos dados horários; índice do ar identificado como US AQI.

## Organização

`design.css` contém a identidade visual e as regras responsivas.
`landing-base.css` e `weather-base.css` preservam os estados visuais e as integrações existentes.
`interface.js` reúne formatação, fuso horário, faixa de temperatura e navegação pelos horários.
A página inicial usa Three.js r128 pelo CDN já utilizado no projeto. Não há fotografia na abertura ou no painel de clima.
A administração, as configurações, o manifesto e os áudios do projeto foram preservados.

## Verificação desta entrega

Conferidos: estrutura dos documentos, IDs, referências locais, âncoras, sintaxe JavaScript, blocos CSS e integridade do ZIP.
Verificados em execução os auxiliares de formatação, fuso horário, intervalos de temperatura, condições meteorológicas e escala AQI, incluindo valores ausentes e zero.
Não foi realizado teste visual ou de interação em navegador. As integrações externas precisam ser verificadas no endereço em que o site estiver hospedado; especialmente os avisos INMET e o Firebase mantidos do projeto original.

## Referências dos dados

- Previsão e códigos meteorológicos: https://open-meteo.com/en/docs
- Qualidade do ar e escala US AQI: https://open-meteo.com/en/docs/air-quality-api

A atualização do visual não publica automaticamente o site.

## Fundo dinâmico

Manhã azul; tarde com azul mais intenso; duas horas antes do pôr do sol, laranja suave. Nebulosidade diurna deixa o fundo cinza e chuva diurna mostra gotas. À noite, céu limpo mostra estrelas, céu nublado mostra nuvens suaves e chuva mantém o fundo preto sem efeitos.

O painel usa o horário, nascer/pôr do sol e condições da cidade consultada. Na inicial, a última consulta da mesma sessão é aproveitada por até 30 minutos; antes de uma consulta, usa apenas o horário do dispositivo. As condições meteorológicas não são inventadas. O fundo continua mostrando o clima atual quando uma prévia diária é selecionada.

Arquivos do fundo: `sky-theme.js` e `sky-theme.css`. Foram testados 11 cenários de horário/clima e a sintaxe dos scripts. Sem validação visual em navegador nesta entrega.

## Acabamento e áudio

Novas entradas suaves nos cartões, transições na atualização dos valores, foco de teclado, destaque da seleção e estados de carregamento. A preferência de movimento reduzido é respeitada e o conteúdo permanece visível se as animações falharem.

O áudio depende de um aviso ativo com `audioUrl` configurado no painel existente. Não toca automaticamente: o visitante usa Tocar áudio / Pausar áudio. O botão permite tentar novamente após falha e a reprodução para se o aviso for removido ou deixar de corresponder à cidade. Não foi consultado nem alterado o aviso remoto nesta entrega.

Verificados em teste isolado: ausência de autoplay, tocar/pausar, falha e recuperação, remoção do aviso e filtro de cidade. Sintaxe e referências locais conferidas. Sem teste visual de navegador nem teste do serviço Firebase remoto.


### Transições entre páginas — versão 6

A página inicial e a previsão agora compartilham transições de fade e deslocamento vertical de até 12px, com duração de 220–360ms. A navegação recebe uma transição separada para manter continuidade visual.

Em navegadores com transições nativas entre documentos, o efeito conecta as duas páginas na mesma origem. Nos demais, há uma entrada suave do conteúdo de destino. Nenhum clique é interceptado: links, âncoras, abrir em outra aba e histórico continuam sob controle do navegador, sem atraso artificial. O fundo dinâmico, Three.js e áudio permanecem integrados. Movimento reduzido desativa os efeitos.

Arquivos novos: `page-transitions.css` e `page-transitions.js`, referenciados no cabeçalho das duas páginas. Para atualizar, publique o pacote completo.

Validação desta versão: sintaxe JavaScript, referências locais e lógica de fallback, histórico restaurado e movimento reduzido verificadas. A revisão visual no navegador está pendente: o executável do navegador não estava disponível no ambiente.


### Gradiente animado — versão 7

Duas camadas de luz suave percorrem o fundo em ciclos de 26 e 34 segundos na página inicial e na previsão. As cores acompanham o céu dinâmico: azuis de dia, pêssego suave ao entardecer e tons discretos à noite ou sob nuvens. Na noite chuvosa, as camadas ficam desativadas para preservar o fundo preto. A animação pausa com a aba oculta e fica estática quando há preferência por movimento reduzido. O efeito usa CSS, sem imagens ou novas dependências.

Referências locais e sintaxe JavaScript verificadas; revisão visual em navegador permanece pendente.
