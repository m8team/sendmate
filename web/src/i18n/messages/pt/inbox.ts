import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('pt');
/** Portuguese reads zero as plural ("0 envios"), though the plural rules file it under "one". */
const plz = (n: number, forms: { one: string; other: string }) => (n === 0 ? forms.other : pl(n, forms));
const submissions = (n: number) => plz(n, { one: `${n} envio`, other: `${n} envios` });
const searchTip = 'Tente um nome, um e-mail ou uma palavra da mensagem.';

export const inbox: AppMessages['inbox'] = {
  title: 'Caixa de entrada',
  pageTitle: (v: { name: string }) => `${v.name} · caixa de entrada`,
  crumbForms: 'Formulários',
  submissions: (v: { n: number }) => submissions(v.n),

  topbar: {
    copyEndpoint: 'Copiar endpoint',
    endpointCopied: 'Endpoint copiado',
    settings: 'Configurações',
    export: 'Exportar',
  },

  exportMenu: {
    label: 'Exportar envios',
    scopeDefault: 'Exporta tudo da pasta atual',
    csvHint: 'Para planilhas',
    jsonHint: 'Tudo, inclusive o histórico de entregas',
    scopeSearch: (v: { folder: string; query: string }) => `Exporta os itens da pasta ${v.folder} que correspondem a “${v.query}”`,
    scopeAll: (v: { folder: string }) => `Exporta tudo da pasta ${v.folder}`,
    scopeAllUnread: (v: { folder: string }) => `Exporta tudo da pasta ${v.folder} (lidos e não lidos)`,
    packing: (v: { folder: string; format: string }) => `Empacotando ${v.folder} em ${v.format}…`,
    packingSearch: (v: { folder: string; format: string }) => `Empacotando ${v.folder} (resultados da busca) em ${v.format}…`,
    nothing: 'Nada para exportar nesta visualização',
    exported: (v: { format: string }) => `Exportado em ${v.format}`,
    exportedN: (v: { n: number; format: string }) => `${submissions(v.n)} exportado${v.n === 1 ? '' : 's'} em ${v.format}`,
    failed: (v: { reason: string }) => `Falha na exportação: ${v.reason}`,
  },

  loader: {
    loading: 'Carregando formulário',
    notFoundCrumb: 'Não encontrado',
    notFoundTitle: 'Formulário não encontrado',
    notFoundBody: 'Ele não existe ou é de outra conta. Confira o link ou escolha um dos seus formulários.',
    allForms: 'Todos os formulários',
    errorTitle: 'Não foi possível abrir este formulário',
  },

  folders: { inbox: 'Caixa de entrada', unread: 'Não lidos', starred: 'Favoritos', spam: 'Spam', held: 'Retidos', all: 'Todos' },
  /** With their article, so they drop into "Empacotando … em CSV". */
  foldersInline: { inbox: 'a caixa de entrada', unread: 'os não lidos', starred: 'os favoritos', spam: 'o spam', held: 'os retidos', all: 'tudo' },
  filterLabel: 'Filtrar envios',

  list: {
    label: 'Envios',
    search: 'Buscar envios',
    clearSearch: 'Limpar busca',
    count: (v: { n: number; more: boolean }) => (v.more ? `${v.n}+ itens` : plz(v.n, { one: `${v.n} item`, other: `${v.n} itens` })),
    countFound: (v: { n: number; more: boolean }) =>
      v.more ? `${v.n}+ itens encontrados` : plz(v.n, { one: `${v.n} item encontrado`, other: `${v.n} itens encontrados` }),
    loading: 'Carregando envios',
    loadFailed: 'Não foi possível carregar os envios',
    loadOlder: 'Carregar mais antigos',
    loadOlderSubmissions: 'Carregar envios mais antigos',
    backToInbox: 'Voltar para a caixa de entrada',
    refreshFailed: (v: { reason: string }) => `Não foi possível atualizar: ${v.reason}`,
    loadMoreFailed: (v: { reason: string }) => `Não foi possível carregar mais: ${v.reason}`,
    openLinkFailed: (v: { reason: string }) => `Não foi possível abrir o envio vinculado: ${v.reason}`,
  },

  keys: { move: 'navegar', open: 'abrir', star: 'favoritar', select: 'selecionar', search: 'buscar' },

  empty: {
    noMatches: 'Nada encontrado',
    noMatchesBody: {
      inbox: (v: { query: string }) => `Nenhum envio da caixa de entrada corresponde a “${v.query}”. ${searchTip}`,
      unread: (v: { query: string }) => `Nenhum envio não lido corresponde a “${v.query}”. ${searchTip}`,
      starred: (v: { query: string }) => `Nenhum envio favorito corresponde a “${v.query}”. ${searchTip}`,
      spam: (v: { query: string }) => `Nenhum envio do spam corresponde a “${v.query}”. ${searchTip}`,
      held: (v: { query: string }) => `Nenhum envio retido corresponde a “${v.query}”. ${searchTip}`,
      all: (v: { query: string }) => `Nenhum envio corresponde a “${v.query}”. ${searchTip}`,
    },
    unreadTitle: 'Tudo em dia',
    unreadBody: 'Nada sem ler.',
    starredTitle: 'Nenhum favorito',
    starredBody: 'Favorite um envio (ou aperte s) para guardá-lo aqui.',
    spamTitle: 'Nada de spam',
    spamBody: 'Tudo o que o filtro de spam pegar aparece aqui.',
    heldTitle: 'Nada retido',
    heldBody: 'Os envios retidos pela verificação de phishing aparecem aqui para análise.',
    inboxTitle: 'Nenhum envio ainda',
    inboxBody: (v: { endpoint: string }) => `Quando alguém enviar um formulário apontado para ${v.endpoint}, ele aparece aqui.`,
    detailTitle: 'Nenhum envio selecionado',
    detailBody: 'Escolha um na lista para ver o conteúdo, para onde ele foi entregue e a verificação de spam.',
  },

  bulk: {
    deselectAll: 'Desmarcar todos',
    selectAll: (v: { n: number }) => `Selecionar os ${v.n} visíveis`,
    selected: (v: { n: number }) => plz(v.n, { one: `${v.n} selecionado`, other: `${v.n} selecionados` }),
    read: 'Marcar lido',
    star: 'Favoritar',
    unstar: 'Desfavoritar',
    spam: 'Spam',
    notSpam: 'Não é spam',
  },

  row: {
    select: (v: { name: string }) => `Selecionar envio de ${v.name}`,
    star: (v: { name: string }) => `Favoritar envio de ${v.name}`,
    unread: 'Não lido.',
    noMessage: '(sem mensagem)',
    hasAttachment: 'Tem anexo',
    chipSpam: (v: { score: string }) => `Spam ${v.score}`,
    chipHeld: 'Retido',
    chipCaptcha: 'Captcha',
    chipFailed: 'Falha na entrega',
    chipRetrying: 'Tentando de novo',
  },

  undo: {
    deletedOne: (v: { name: string }) => `${v.name} excluído.`,
    deletedN: (v: { n: number }) => plz(v.n, { one: `${v.n} excluído.`, other: `${v.n} excluídos.` }),
    dismiss: 'Dispensar',
    failed: (v: { reason: string }) => `Não foi possível excluir: ${v.reason}`,
    restored: 'Restaurado',
    restoredN: (v: { n: number }) => plz(v.n, { one: `${v.n} restaurado`, other: `${v.n} restaurados` }),
  },

  goLive: {
    title: 'Coloque o formulário no seu site',
    body: 'Ainda não recebemos nenhuma mensagem do seu site. Passe o prompt para a sua ferramenta de IA ou para quem faz o seu site, ou adicione o HTML por conta própria. Este aviso some quando chegar uma mensagem do seu site.',
    copyPrompt: 'Copiar prompt para IA',
    promptCopied: 'Prompt copiado',
    copyHtml: 'Copiar HTML',
    htmlCopied: 'HTML copiado',
  },

  banners: {
    spamWeek: (v: { n: number }) =>
      plz(v.n, { one: `${v.n} mensagem foi para o spam esta semana.`, other: `${v.n} mensagens foram para o spam esta semana.` }),
    reviewSpam: 'Revisar spam',
    dismiss: 'Dispensar',
    underReview: 'Este formulário está em análise',
    someHeld: 'Alguns envios estão retidos',
    flagged: (v: { flag: string }) =>
      `Ele foi sinalizado (${v.flag}), então os novos envios ficam retidos e não são entregues até a análise terminar.`,
    heldBody: 'Eles parecem pedir senhas ou dados de cartão, então não foram entregues.',
    reviewHeld: 'Revisar retidos',
    awaiting: (v: { email: string }) => `Aguardando a confirmação de ${v.email}`,
    awaitingNoEmail: 'Aguardando a confirmação do endereço',
    awaitingBody: (v: { ago: string }) =>
      `Enviamos um e-mail de confirmação ${v.ago}. Até alguém clicar no link, os envios ficam guardados aqui, mas não são entregues.`,
    disabledTitle: 'Este formulário foi desativado',
    disabledBody: 'Ele não está recebendo novos envios. Os que já chegaram continuam aqui.',
    disabledBodyFlag: (v: { flag: string }) => `Ele não está recebendo novos envios (${v.flag}). Os que já chegaram continuam aqui.`,
    resumedTitle: 'Formulário retomado',
    pausedTitle: 'Este formulário está pausado',
    resumedBody: 'Os novos envios voltaram a chegar. O que foi enviado durante a pausa foi recusado.',
    pausedBody: 'Novos envios são recusados (HTTP 423) e não são guardados.',
    accepting: 'Aceitando envios',
    resume: 'Retomar o formulário',
    resumedToast: 'Retomado. O formulário voltou a receber correspondência.',
    pausedToast: 'Pausado. Novos envios serão devolvidos ao remetente.',
    resumeFailed: (v: { reason: string }) => `Não foi possível retomar o formulário: ${v.reason}`,
    pauseFailed: (v: { reason: string }) => `Não foi possível pausar o formulário: ${v.reason}`,
  },

  detail: {
    label: 'Detalhes do envio',
    newer: 'Envio mais recente',
    older: 'Envio mais antigo',
    message: 'Mensagem',
    delivery: 'Entrega',
    spamCheck: 'Verificação de spam',
    details: 'Detalhes',
    reply: 'Responder',
    star: 'Favoritar',
    starred: 'Favorito',
    notSpam: 'Não é spam',
    markAsSpam: 'Marcar como spam',
    spamShort: 'Spam',
    copyJson: 'Copiar JSON',
    copyAsJson: 'Copiar como JSON',
    copiedAsJson: 'Copiado como JSON',
    noReplyHeld: 'O conteúdo fica oculto enquanto o envio está retido, então não há a quem responder.',
    noReplyNoEmail: 'Este envio não tem campo de e-mail, então não há a quem responder.',
    leftBlank: 'Em branco',
    filesLabel: 'Arquivos anexados',
    fileMeta: (v: { size: string; type: string; field: string }) => `${v.size} · ${v.type} · campo “${v.field}”`,
    fileTypeUnknown: 'ARQUIVO',
    filesDropped: (v: { names: string }) => `Arquivos não guardados: ${v.names}`,
  },

  notice: {
    heldTitle: 'Retido para análise',
    heldBody:
      'Parece que ele pede senhas ou dados de cartão, então não foi entregue e o conteúdo está oculto. Envios retidos não podem ser liberados.',
    spamTitle: 'Marcado como spam',
    spamBody: (v: { days: number }) =>
      plz(v.days, { one: `Não foi entregue e será excluído depois de ${v.days} dia.`, other: `Não foi entregue e será excluído depois de ${v.days} dias.` }),
    notSpamMove: 'Não é spam, mover para a caixa de entrada',
    notSpamDeliver: 'Não é spam, entregar',
    captchaTitle: 'Aguardando um captcha',
    captchaBody: 'O visitante precisa passar por um captcha. O envio é entregue assim que ele passar.',
  },

  meta: {
    country: 'País',
    browser: 'Navegador',
    referrer: 'Origem',
    unknown: 'Desconhecido',
    direct: 'Nenhuma (acesso direto)',
    ip: 'Endereço IP',
    ipNotStored: 'Não guardado (hash)',
    reference: 'Referência',
    id: 'ID',
  },

  gauge: {
    axisHuman: '0 · humano',
    axisSpam: (v: { line: string }) => `spam a partir de ${v.line}`,
    label: (v: { score: string; line: string; verdict: string }) =>
      `Pontuação de spam ${v.score} de 1. Tudo a partir de ${v.line} conta como spam. Veredito: ${v.verdict}.`,
  },

  verdict: {
    held: 'Retido para análise',
    captcha: 'Aguardando um captcha',
    spam: 'Spam',
    markedByYou: 'Marcado como spam por você',
    letThrough: 'Com cara de spam, mas você liberou',
    suspicious: 'Um pouco suspeito',
    probablyFine: 'Provavelmente ok',
    human: 'Parece humano',
  },

  sender: {
    held: 'Retido para análise',
    anonymous: 'Anônimo',
  },
  previewHeld: (v: { fields: string }) => `Campos: ${v.fields}`,

  channels: { channel: 'Canal', email: 'E-mail', webhook: 'Webhook' },

  status: {
    spam: 'Spam',
    held: 'Retido',
    captcha: 'Aguardando captcha',
    inboxOnly: 'Só na caixa de entrada',
    partlyDelivered: 'Entregue em parte',
    notDelivered: 'Não entregue',
    retrying: 'Tentando de novo',
    queuedDigest: 'Na fila do resumo',
    delivered: 'Entregue',
  },

  journey: {
    stoppedSpam: 'Não entregue: marcado como spam.',
    stoppedHeld: 'Não é entregue enquanto estiver retido.',
    stoppedCaptcha: 'Será entregue quando o visitante passar pelo captcha.',
    setUpChannel: 'Configurar um canal',
    trying: 'Tentando…',
    retryAll: (v: { n: number }) => `Tentar as ${v.n} de novo`,
    retryNow: 'Tentar agora',
    retryFailed: (v: { reason: string }) => `Não foi possível tentar de novo: ${v.reason}`,
    retryStillFailed: (v: { n: number }) =>
      plz(v.n, { one: `Tentamos de novo. ${v.n} entrega ainda falhou.`, other: `Tentamos de novo. ${v.n} entregas ainda falharam.` }),
    retryAllWent: 'Tentamos de novo. Tudo foi entregue.',

    received: 'Recebido',
    saved: 'Guardado',
    onHold: 'Retido',
    notSent: 'Não enviado para lugar nenhum',
    origin: (v: { country: string | null; referrer: string | null }) =>
      `${v.country ? `De ${v.country}` : 'De origem desconhecida'}, ${v.referrer ? `via ${v.referrer}` : 'sem página de origem'}.`,
    confirmFirst: 'Nada sai até o endereço ser confirmado.',
    noChannels: 'Não há canais configurados, então ele só foi guardado aqui.',

    tagHeld: 'Retido',
    tagCaptcha: 'Captcha',
    tagSpam: 'Spam',
    tagLetThrough: 'Liberado',
    tagPassed: 'Aprovado',
    checkHeld: (v: { score: string }) => `Pontuação ${v.score}. Retido para análise, então parou aqui.`,
    checkCaptcha: (v: { score: string }) =>
      `Pontuação ${v.score}. Pareceu um pouco suspeito, então o visitante precisou passar por um captcha rápido antes.`,
    checkSpamOver: (v: { score: string; line: string }) => `Pontuação ${v.score}, acima do limite de ${v.line}.`,
    checkSpamByYou: (v: { score: string }) => `Pontuação ${v.score}. Você marcou como spam.`,
    checkLetThrough: (v: { score: string }) => `Pontuação ${v.score}, acima do limite, mas você disse que não é spam.`,
    checkPassedWarn: (v: { score: string; verdict: string; line: string }) =>
      `Pontuação ${v.score}. ${v.verdict}, mas abaixo do limite de spam de ${v.line}.`,
    checkPassed: (v: { score: string; verdict: string }) => `Pontuação ${v.score}. ${v.verdict}.`,

    storedSpam: (v: { date: string }) => `Na pasta de spam. Será excluído de vez por volta de ${v.date}, a menos que você o resgate.`,
    storedHeld: 'Na pasta de retidos, sem ser enviado para lugar nenhum.',
    storedCaptcha: 'Aguardando o visitante passar pelo captcha. Será entregue assim que ele passar.',
    storedOk: 'Guardado nesta caixa de entrada.',

    tagInDigest: 'No resumo',
    tagDelivered: 'Entregue',
    tagDigest: 'Resumo',
    tagRetrying: 'Tentando de novo',
    tagFailed: 'Falhou',
    wentInDigest: (v: { date: string }) => `Saiu no resumo de ${v.date}.`,
    gotThereOnAttempt: (v: { n: number }) => `Chegou na ${v.n}ª tentativa.`,
    took: (v: { seconds: string }) => `Levou ${v.seconds} s.`,
    delivered: 'Entregue.',
    due: (v: { time: string }) => `previsto para ${v.time} UTC`,
    nextDigest: 'próximo resumo',
    next: (v: { time: string }) => `próxima: ${v.time} UTC`,
    digestAt: (v: { time: string }) => `Chega no resumo das ${v.time} UTC, junto com o resto da correspondência do dia.`,
    queuedNextDigest: 'Na fila do próximo e-mail de resumo.',
    attemptFailed: (v: { n: number; max: number; reason: string }) => `Tentativa ${v.n} de ${v.max} falhou: ${v.reason}`,
    retryAt: (v: { time: string; in: string }) => `Nova tentativa automática às ${v.time} UTC, daqui a ${v.in}.`,
    retryDueNow: 'A próxima tentativa automática é agora.',
    keepTrying: 'Vamos continuar tentando automaticamente.',
    notDelivered: (v: { reason: string }) => `Não entregue: ${v.reason}`,
    gaveUp: (v: { n: number }) => `Desistimos depois de ${v.n} tentativas.`,
    noAutoRetry: 'Não haverá novas tentativas automáticas.',
    noResponse: 'sem resposta',
  },

  reply: {
    subject: (v: { subject: string }) => `Re: ${v.subject}`,
    subjectDefault: (v: { form: string }) => `Re: sua mensagem via ${v.form}`,
    quoteIntro: (v: { date: string; who: string }) => `Em ${v.date}, ${v.who} escreveu:`,
  },

  actions: {
    starred: (v: { name: string }) => `${v.name} favoritado`,
    starRemoved: 'Removido dos favoritos',
    starFailed: (v: { reason: string }) => `Não foi possível favoritar: ${v.reason}`,
    unstarFailed: (v: { reason: string }) => `Não foi possível desfavoritar: ${v.reason}`,
    heldNoSpam: 'Envios retidos não podem ir para o spam. Exclua se não for seu.',
    movedToSpam: (v: { days: number }) =>
      plz(v.days, { one: `Movido para o spam. Vai para o lixo em ${v.days} dia.`, other: `Movido para o spam. Vai para o lixo em ${v.days} dias.` }),
    spamFailed: (v: { reason: string }) => `Não foi possível mover para o spam: ${v.reason}`,
    heldNoRelease: 'Envios retidos ficam onde estão até serem analisados. Você pode favoritar ou excluir.',
    rescued: 'Resgatado. Está de volta na caixa de entrada e na fila de entrega para seus canais.',
    notSpam: 'Não é spam. Está de volta na sua caixa de entrada.',
    moveFailed: (v: { reason: string }) => `Não foi possível mover: ${v.reason}`,
    markedRead: (v: { n: number }) => `${submissions(v.n)} marcado${v.n === 1 ? '' : 's'} como lido${v.n === 1 ? '' : 's'}`,
    bulkFailed: (v: { reason: string }) => `Não deu certo: ${v.reason}`,
    starredN: (v: { n: number }) => `${submissions(v.n)} favoritado${v.n === 1 ? '' : 's'}`,
    unstarredN: (v: { n: number }) => `${submissions(v.n)} removido${v.n === 1 ? '' : 's'} dos favoritos`,
    heldStay: 'Envios retidos ficam onde estão até serem analisados.',
    heldOnesStay: 'Os retidos ficam onde estão.',
    movedNToSpam: (v: { n: number }) => `${submissions(v.n)} movido${v.n === 1 ? '' : 's'} para o spam.`,
    rescuedN: (v: { n: number }) => `${submissions(v.n)} de volta na caixa de entrada.`,
    rescuedNQueued: (v: { n: number; queued: number }) =>
      `${submissions(v.n)} de volta na caixa de entrada, ${v.queued} na fila de entrega.`,
    rescueCapped: (v: { max: number }) => `Só ${v.max} são entregues por vez, então o resto fica sem entregar.`,
  },

  formStatus: {
    active: 'Ativo',
    paused: 'Pausado',
    awaiting: 'Aguardando confirmação',
    disabled: 'Desativado',
  },

  time: {
    months: ['jan.', 'fev.', 'mar.', 'abr.', 'mai.', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'],
    dayMonth: (v: { day: number; month: string }) => `${v.day} de ${v.month}`,
    at: (v: { date: string; time: string }) => `${v.date}, ${v.time} UTC`,
    utc: (v: { time: string }) => `${v.time} UTC`,
    inMinutes: (v: { n: number }) => `${v.n} min`,
    inHours: (v: { n: number }) => `${v.n} h`,
    justNow: 'agora mesmo',
    minutesAgo: (v: { n: number }) => `há ${v.n} min`,
    hoursAgo: (v: { n: number }) => `há ${v.n} h`,
    yesterday: 'ontem',
    daysAgo: (v: { n: number }) => plz(v.n, { one: `há ${v.n} dia`, other: `há ${v.n} dias` }),
  },
};
