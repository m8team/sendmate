import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('pt');
/** Portuguese reads zero as plural ("0 e-mails"), though the plural rules file it under "one". */
const plz = (n: number, forms: { one: string; other: string }) => (n === 0 ? forms.other : pl(n, forms));

export const account: AppMessages['account'] = {
  title: 'Configurações',
  sub: 'Seus endereços de e-mail e como as notificações são enviadas. As configurações de cada formulário ficam no próprio formulário.',
  loadFailed: 'Não foi possível carregar suas configurações de e-mail',

  addresses: {
    title: 'Endereços de e-mail',
    help: 'Endereços que podem receber notificações. Cada um é confirmado por e-mail antes.',
    claimNote: 'Formulários configurados para um endereço, como <code>/f/hello@yourbusiness.com</code>, podem passar para esta conta: adicione o endereço, abra o link que mandamos para ele e escolha mover. Para um formulário criado depois, adicione o endereço de novo.',
    bounced: 'Devolvido',
    bouncedHint: 'Os e-mails para este endereço voltaram ou foram denunciados como spam, então paramos de enviar para ele.',
    verified: (v: { date: string | null; login: boolean }) =>
      `${v.date ? `Verificado em ${v.date}` : 'Verificado'}${v.login ? ' · seu login' : ''}`,
    notVerified: 'Não verificado',
    sent: 'Enviado',
    sentStop: 'Enviado.',
    resendIn: (v: { time: string }) => `Reenviar em ${v.time}`,
    resendLink: 'Reenviar link',
    resendLinkTo: (v: { email: string }) => `Reenviar link para ${v.email}`,
    sending: 'Enviando…',
    removeAddress: (v: { email: string }) => `Remover ${v.email}`,
    addLabel: 'Adicionar um endereço',
    add: 'Adicionar e verificar',
    linkSent: (v: { email: string }) => `Link de verificação enviado para ${v.email}.`,
    added: (v: { email: string }) => `${v.email} adicionado.`,
    checkInbox: (v: { email: string }) => `Procure o link de verificação em ${v.email}.`,
    removed: (v: { email: string }) => `${v.email} removido. Os canais de e-mail que enviavam para ele pararam.`,
    newEmpty: 'Digite o endereço que deve receber as notificações.',
    newBad: 'Esse e-mail não parece estar certo. Confira se há erros de digitação.',
  },

  usage: {
    title: 'Limite diário de e-mails',
    help: 'Compartilhado por todos os seus formulários. Zera às 00:00 UTC.',
    noLimit: (v: { from: string }) => `Sem limite. Os e-mails saem pela sua própria conta do Resend, de ${v.from}.`,
    sentToday: (v: { used: number; limit: number }) => `${v.used} de ${v.limit} enviados hoje`,
    meterLabel: 'E-mails enviados hoje pelo nosso remetente',
    meterValue: (v: { used: number; limit: number }) => `${v.used} de ${v.limit} e-mails enviados hoje`,
    note: (v: { limit: number; digestAt: string }) =>
      `Depois de ${v.limit}, os e-mails ficam para o resumo das ${v.digestAt}. Discord, Slack, Telegram e webhooks não contam.`,
  },

  key: {
    title: 'Sua própria chave do Resend',
    help: 'Tira o limite diário e envia do seu próprio domínio.',
    security: 'Guardada com criptografia. Só os últimos quatro caracteres aparecem.',

    keyLabel: 'Chave de API do Resend',
    show: 'Mostrar',
    hide: 'Ocultar',
    showKey: 'Mostrar chave',
    hideKey: 'Ocultar chave',
    keyHint: 'No Resend: API Keys → Create API key (acesso total).',
    fromLabel: 'Enviar notificações de',
    fromHint: 'Precisa ser de um domínio que você verificou no Resend.',
    checking: 'Verificando…',
    replace: 'Trocar chave',
    connect: 'Conectar',

    checkingWithResend: 'Verificando com o Resend…',
    checkFormat: 'A chave parece uma chave do Resend',
    checkWho: 'Perguntando ao Resend quem é você',
    checkDomain: 'Verificando seu domínio de envio',
    stepDone: '(concluído)',
    stepNow: '(em andamento)',

    rejectedTitle: 'O Resend não aceitou essa chave',
    checkFailedTitle: 'Não foi possível verificar a chave',
    nothingSaved: (v: { message: string }) => `${v.message} Nada foi salvo.`,
    verifiedToast: 'Chave verificada. Seus e-mails agora são ilimitados.',

    connected: 'Conectada',
    rejected: 'O Resend recusou sua chave',
    rejectedHelp: 'Os e-mails ficam para o resumo até você trocar a chave.',
    whatResendSaid: 'O que o Resend disse',
    savedKey: 'Chave salva:',
    canSend: 'Pode enviar',
    rejectedTag: 'Recusada',
    remove: 'Remover chave',
    removeTitle: 'Remover sua chave?',
    removeBody: (v: { limit: number }) => `Os e-mails voltam para o nosso remetente, com limite de ${v.limit} por dia.`,
    keep: 'Manter',
    removing: 'Removendo…',
    confirmRemove: 'Sim, remover chave',
    removedToast: (v: { n: number }) =>
      `Chave removida. Você voltou para o nosso remetente, com ${plz(v.n, { one: `${v.n} e-mail instantâneo por dia`, other: `${v.n} e-mails instantâneos por dia` })}.`,
    removeFailed: (v: { error: string }) => `Não foi possível remover a chave: ${v.error}`,

    formatEmpty: 'Cole sua chave primeiro. Ela começa com re_.',
    formatSpace: 'Tem um espaço aí. Chaves não têm espaços, então algo a mais foi copiado.',
    formatPrefix: 'As chaves de API do Resend começam com re_. Confira se você copiou a própria chave, e não o nome ou o ID dela.',
    formatShort: 'Isso é curto demais para ser uma chave do Resend. O final ficou de fora?',
    formatChars: 'Isso tem caracteres que as chaves do Resend não usam. Tente copiar de novo.',
  },

  sender: {
    legend: 'Enviar notificações de',
    nameLabel: 'Nome do remetente',
    localLabel: 'Nome antes do @',
    domainLabel: 'Domínio verificado',
    freeLabel: 'Endereço do remetente',
    you: 'Você',
    restricted: 'Essa é uma chave só de envio, então não conseguimos listar seus domínios. Digite um endereço de um domínio que você verificou no Resend.',
    domainsError: (v: { error: string }) => `${v.error} Digite o endereço em vez disso.`,
    onlyVerified: 'Só aparecem aqui os domínios que você verificou no Resend.',
    noDomains: 'Nenhum domínio verificado encontrado no Resend ainda. Digite um endereço de um domínio que você verificou.',
    inboxesSay: (v: { from: string }) => `As caixas de entrada vão mostrar ${v.from}.`,
    checking: 'Verificando com o Resend…',
    save: 'Salvar remetente',
    savedToast: (v: { from: string }) => `Remetente salvo: ${v.from}`,
    fromEmpty: 'De qual endereço as notificações devem sair? Ele precisa ser de um domínio que você verificou no Resend.',
    fromBad: 'Use um endereço como hello@yourdomain.com, ou Seu Nome <hello@yourdomain.com>.',
    localBad: 'Use letras, números, pontos, hifens ou sinais de mais antes do @.',
  },
};
