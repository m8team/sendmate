import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('pt');
/** Portuguese reads zero as plural ("0 formulários"), though the plural rules file it under "one". */
const plz = (n: number, forms: { one: string; other: string }) => (n === 0 ? forms.other : pl(n, forms));

export const rack: AppMessages['rack'] = {
  title: 'Formulários',
  newForm: 'Novo formulário',
  formCount: (v: { n: number }) => plz(v.n, { one: `${v.n} formulário`, other: `${v.n} formulários` }),
  formCountUnread: (v: { n: number; unread: string }) =>
    plz(v.n, { one: `${v.n} formulário · ${v.unread} sem ler`, other: `${v.n} formulários · ${v.unread} sem ler` }),
  loadFailed: 'Não foi possível carregar seus formulários',

  table: {
    label: 'Seus formulários',
    colForm: 'Formulário',
    colUnread: 'Sem ler',
    colMonth: 'Este mês',
    colLast: 'Último envio',
    colEndpoint: 'Endpoint',
    emptyTitle: 'Nenhum formulário ainda',
    emptyBody: 'Crie um formulário para ganhar um endpoint e aponte para ele o formulário do seu site.',
    monthlyLimit: (v: { limit: string }) => `Cada formulário aceita ${v.limit} envios por mês.`,
    listsElsewhere: 'Suas listas ficam em Listas',
  },

  row: {
    pending: (v: { address: string }) => `Confirme o e-mail que mandamos para ${v.address} para as entregas começarem.`,
    pendingNoAddress: 'Confirme o e-mail que mandamos para o endereço para as entregas começarem.',
    paused: 'Novos envios são recusados até você retomar o formulário.',
    disabled: 'Não está recebendo envios.',
    disabledFlag: (v: { flag: string }) => `Não está recebendo envios (${v.flag}).`,
    unreadSuffix: ' sem ler',
    monthSuffix: ' este mês',
    noneYet: 'Nenhum ainda',
    copyEndpoint: 'Copiar endpoint',
    copyEndpointFor: (v: { name: string }) => `Copiar endpoint de ${v.name}`,
    endpointCopied: 'Endpoint copiado',
  },

  otherAddress: {
    title: 'Esperava ver um formulário aqui?',
    sent: (v: { email: string }) => `Mandamos um link para ${v.email}. Clique nele e os formulários que enviam para esse endereço passam para cá.`,
    body: (v: { email: string }) =>
      `Formulários criados com um endereço na URL (como <code>/f/hello@yourbusiness.com</code>) pertencem a esse endereço. Você entrou como ${v.email}. Adicione o outro endereço para trazer os formulários dele para cá.`,
    inputLabel: 'O endereço para onde seu formulário envia',
    send: 'Enviar link',
    sending: 'Enviando…',
    invalid: 'Digite o endereço de e-mail para onde seu formulário envia.',
  },

  heardFrom: {
    title: 'Como você conheceu o sendm8?',
    sub: 'Uma pergunta, feita uma vez só. Ajuda a gente a saber o que está funcionando.',
    thanks: 'Valeu, isso ajuda.',
    choices: {
      search: 'Mecanismo de busca',
      ai_tool: 'Uma ferramenta de IA (ChatGPT, Claude, Lovable…)',
      github: 'GitHub',
      social: 'Redes sociais',
      friend: 'Um amigo ou colega',
      article: 'Um post de blog ou artigo',
      other: 'Outro lugar',
      skipped: 'Pulou a pergunta',
    },
    whichOne: 'Qual?',
    optional: '(opcional)',
    orTypeAnother: 'Ou digite outro',
    anythingToAdd: 'Quer acrescentar algo?',
    placeholderFriend: 'A quem devemos agradecer?',
    placeholderAi: 'Qual?',
    placeholderOther: 'Qual site, post ou pessoa?',
    skip: 'Pular',
  },
};
