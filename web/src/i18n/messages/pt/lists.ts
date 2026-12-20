import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('pt');
/** Portuguese reads zero as plural ("0 pessoas"), though the plural rules file it under "one". */
const plz = (n: number, forms: { one: string; other: string }) => (n === 0 ? forms.other : pl(n, forms));

export const lists: AppMessages['lists'] = {
  newList: 'Nova lista',

  rack: {
    title: 'Listas',
    sub: 'Inscrições em listas de espera e newsletters. O sendm8 guarda as listas e nunca manda e-mails para quem está nelas.',
    label: 'Suas listas',
    colList: 'Lista',
    colPeople: 'Pessoas',
    count: (v: { n: number; people: number; count: string }) => `${plz(v.n, { one: '1 lista', other: `${v.n} listas` })} · ${plz(v.people, { one: '1 pessoa', other: `${v.count} pessoas` })}`,
    loadFailed: 'Não foi possível carregar suas listas',
    emptyTitle: 'Nenhuma lista ainda',
    howItWorks: 'Como as listas funcionam',
  },

  create: {
    title: 'Nova lista',
    sub: 'Um campo de inscrição para lista de espera ou newsletter. As pessoas se inscrevem no seu site, o sendm8 guarda a lista e você a exporta para mandar e-mails a elas da sua própria ferramenta.',
    nameLabel: 'Nome',
    namePlaceholder: 'Lista de espera do lançamento',
    create: 'Criar lista',
    creating: 'Criando…',
  },

  page: {
    title: 'Lista',
    pageTitle: (v: { name: string }) => `${v.name} · Lista`,
    count: (v: { n: number; count: string }) => plz(v.n, { one: '1 pessoa na lista', other: `${v.count} pessoas na lista` }),
    exportCsv: 'Exportar CSV',
  },

  noEmail: {
    title: 'O sendm8 nunca manda e-mails para as pessoas desta lista',
    body: 'Exporte a lista para escrever para elas da sua própria ferramenta de e-mail e respeite lá os cancelamentos de inscrição. Quando alguém pedir para sair, remova a pessoa aqui.',
  },

  state: {
    pendingBody: (v: { address: string }) =>
      `Mandamos um link para ${v.address}. Até alguém clicar nele, as inscrições ficam guardadas, mas a lista só aceita algumas.`,
    pausedTitle: 'As inscrições estão pausadas',
    pausedBody: 'Quem tenta entrar é recusado. Ninguém é removido da lista.',
    openSettings: 'Retomar nas configurações',
    disabledTitle: 'Esta lista foi desativada',
    disabledBody: (v: { flag: string | null }) => `Ela não está aceitando inscrições${v.flag ? ` (${v.flag})` : ''}.`,
  },

  setup: {
    title: 'Adicione ao seu site',
    intro:
      'Aponte o <code>action</code> de um formulário para este endpoint. Ele precisa de um campo <code>email</code>; um campo <code>name</code> e quaisquer outros campos também ficam guardados.',
    endpoint: 'Endpoint',
    snippetButton: 'Entrar na lista de espera',
    snippetCopied: 'HTML copiado',
    countNote: (v: { url: string }) => `Para mostrar quantas pessoas já se inscreveram, busque <code>${v.url}</code>.`,
  },

  people: {
    title: 'Pessoas',
    search: 'Buscar por endereço',
    colEmail: 'E-mail',
    colName: 'Nome',
    colSignedUp: 'Data da inscrição',
    colSource: 'Onde se inscreveu',
    colActions: 'Ações',
    consent: (v: { text: string }) => `Concordou com: “${v.text}”`,
    loading: 'Carregando as pessoas desta lista',
    empty: 'Ninguém se inscreveu ainda.',
    noMatches: (v: { q: string }) => `Nenhum endereço da lista contém “${v.q}”.`,
    loadFailed: 'Não foi possível carregar as pessoas desta lista',
    loadMore: 'Carregar mais',
    removeLabel: (v: { email: string }) => `Remover ${v.email}`,
    confirmRemove: (v: { email: string }) => `Remover ${v.email} da lista? Isso não pode ser desfeito.`,
    removed: (v: { email: string }) => `Removemos ${v.email}`,
    removeFailed: (v: { error: string }) => `Não foi possível remover: ${v.error}`,
  },

  removeAddress: {
    title: 'Remover um endereço',
    desc: 'Para pedidos de cancelamento de inscrição e de exclusão de dados. Remove quem se inscreveu com o endereço, como quer que tenha escrito.',
    label: 'Endereço de e-mail',
    submit: 'Remover',
    working: 'Removendo…',
    invalid: 'Digite um endereço de e-mail.',
    removed: (v: { n: number; email: string }) =>
      plz(v.n, { one: `Removemos ${v.email} da lista.`, other: `Removemos ${v.n} inscrições com ${v.email}.` }),
    none: (v: { email: string }) => `Ninguém na lista se inscreveu com ${v.email}.`,
  },

  summary: {
    sub: 'O que o sendm8 manda para você sobre esta lista.',
    title: 'E-mail de resumo diário',
    desc: (v: { time: string }) =>
      `Por volta das ${v.time}, nos dias em que alguém se inscreve: quantas pessoas entraram. Ele vai para você, nunca para as pessoas da lista.`,
  },

  spamSub: 'Um campo honeypot e seu próprio widget do Turnstile mantêm os robôs fora da lista.',

  danger: {
    resume: 'Retomar inscrições',
    pause: 'Pausar inscrições',
    tagActive: 'Aceitando inscrições',
    locked: 'O status desta lista não pode ser alterado por aqui agora.',
    pausedDesc: 'Novas inscrições são recusadas até você retomar a lista.',
    activeDesc: 'Parar de aceitar inscrições. Ninguém é removido da lista.',
    resumed: 'Inscrições retomadas.',
    paused: 'Inscrições pausadas. As novas são recusadas.',
    exportTitle: 'Exportar a lista',
    exportDesc: (v: { n: number; count: string }) =>
      plz(v.n, { one: 'A única pessoa da lista, em CSV.', other: `Todas as ${v.count} pessoas da lista, em CSV.` }),
    deleteTitle: 'Excluir esta lista',
    deleteDesc: (v: { n: number; count: string }) =>
      plz(v.n, {
        one: 'Exclui a lista e a única pessoa nela. Isso não pode ser desfeito.',
        other: `Exclui a lista e as ${v.count} pessoas nela. Isso não pode ser desfeito.`,
      }),
    deleteForm: 'Excluir lista',
  },

  loader: {
    loading: 'Carregando lista',
    notFoundTitle: 'Lista não encontrada',
    notFoundBody: 'Ela não existe ou é de outra conta. Confira o link ou escolha uma das suas listas.',
    allLists: 'Todas as listas',
    errorTitle: 'Não foi possível abrir esta lista',
  },

  settings: {
    tabsLabel: 'Configurações da lista',
    nameLabel: 'Nome da lista',
    endpointDesc: 'Use-o como <code>action</code> do seu formulário de inscrição.',
    redirectLabel: 'Redirecionar após a inscrição',
    redirectDesc: 'Para onde as pessoas vão depois de se inscrever. Deixe vazio para usar a nossa página de agradecimento.',
    domainsEmpty: 'Qualquer site pode enviar para esta lista até você adicionar um domínio.',
    nameError: 'Uma lista precisa de nome, nem que seja um bobo.',
    domainMax: 'Já são dez, o máximo que uma lista pode ter.',
    deleted: 'Excluída. Voltando para as suas listas…',
  },
};
