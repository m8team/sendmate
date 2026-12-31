import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('pt');
/** Portuguese reads zero as plural ("0 links"), though the plural rules file it under "one". */
const plz = (n: number, forms: { one: string; other: string }) => (n === 0 ? forms.other : pl(n, forms));

export const data: AppMessages['data'] = {
  spamReason: {
    aiSure: (v: { pct: number }) => `Revisão por IA: ${v.pct}% de certeza de que é spam`,
    ai: 'A revisão por IA achou que parecia spam',
    links: (v: { n: number }) => plz(v.n, { one: `${v.n} link em uma só mensagem`, other: `${v.n} links em uma só mensagem` }),
    linksMany: 'Muitos links em uma só mensagem',
    phrases: (v: { n: number }) => plz(v.n, { one: 'Uma frase típica de spam', other: `${v.n} frases típicas de spam` }),
    phrasesMany: 'Várias frases típicas de spam',
    markupLinks: 'Links escritos em HTML ou BBCode, os favoritos dos robôs de spam',
    urlOnly: 'A mensagem é só um link',
    disposable: 'Enviado de um provedor de e-mail descartável',
    disposableFrom: (v: { domain: string }) => `Enviado de um provedor de e-mail descartável (${v.domain})`,
    gibberish: 'A mensagem parece tecla batida a esmo',
    noBrowser: 'Enviado por um script: sem navegador e sem página de origem',
    honeypot: 'O campo honeypot oculto foi preenchido',
    sensitive: 'Tem um campo que parece pedir senhas ou dados de cartão',
    sensitiveField: (v: { field: string }) => `Tem um campo que parece pedir senhas ou dados de cartão (“${v.field}”)`,
    phishingLure: 'Parece phishing: um problema com uma conta e um link para a verificar',
    walletAddress: 'Contém um endereço de carteira de criptomoedas',
    botSender: 'Enviado de um endereço que a nossa deteção de bots apanhou noutro formulário',
    sameText: 'O mesmo texto abriu vários formulários novos em poucos minutos',
    formFlagged: 'O formulário está marcado para análise',
    marketplacePhish: 'Parece golpe de marketplace: “seu item foi vendido”, com um link para receber o dinheiro',
    leadgenSender: 'Enviado de um domínio usado para prospecção em massa',
    placeholderPhone: 'Tem um telefone falso que um robô de spam conhecido preenche',
    generatedCompany: 'O nome da empresa parece inventado por um robô',
    botLead: 'Preenchido com os dados inventados que um robô de formulários conhecido usa',
    botCompany: 'Informa uma grande marca como empresa, como faz um robô de formulários conhecido',
    botName: 'Nome e sobrenome grudados, como um robô de formulários conhecido escreve',
    other: 'Sinalizado por uma das nossas verificações automáticas',
  },
  deliveryError: {
    recipient_removed: 'o endereço foi removido da sua conta',
    channel_disabled: 'o canal foi desativado antes do envio do resumo',
    recipient_unverified: 'o endereço ainda não foi verificado',
    byok_key_rejected: 'o Resend recusou sua chave de API, então fica para o resumo',
    instant_limit_reached: 'os e-mails instantâneos de hoje acabaram, então fica para o resumo',
    channel_type_unsupported: 'este tipo de canal não é compatível com este formulário',
  },
  removedChannel: 'Canal removido',
  request: {
    serverError: 'Algo deu errado do nosso lado. Tente de novo em instantes.',
    failed: 'Não deu certo. Tente de novo.',
    network: 'Não foi possível acessar o sendm8. Verifique sua conexão, ou se um bloqueador de anúncios está barrando a solicitação, e tente de novo.',
    networkShort: 'Não foi possível acessar o sendm8. Verifique sua conexão e tente de novo.',
    badResponse: 'O servidor mandou algo que não entendemos. Tente de novo.',
  },
};
