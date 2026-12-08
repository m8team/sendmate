import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('pt');

export const onboarding: AppMessages['onboarding'] = {
  title: 'Novo formulário',
  crumbForms: 'Formulários',
  heading: 'Novo formulário',
  sub: 'Dê um nome, escolha para onde vão os envios e depois adicione o código ao seu site.',

  step: {
    open: 'Abrir',
    editName: 'Editar nome',
    editDestinations: 'Editar destinos',
    openSnippet: 'Abrir código',
    continue: 'Continuar',
  },

  name: {
    heading: 'Dê um nome',
    label: 'Nome do formulário',
    placeholder: 'Contato do portfólio',
    hint: 'Só você vê isso.',
    creating: 'Criando…',
    required: 'Dê um nome a ele. Qualquer coisa que você reconheça numa lista serve.',
    tooLong: (v: { max: number }) =>
      pl(v.max, {
        one: `Use menos de ${v.max} caractere. Tem que caber na etiqueta.`,
        other: `Use menos de ${v.max} caracteres. Tem que caber na etiqueta.`,
      }),
  },

  destinations: {
    heading: 'Para onde vão os envios',
    intro: 'Os envios sempre vão para a sua caixa de entrada. Adicione outros lugares, se quiser. Dá para mudar isso depois.',
    otherChannels: 'Outros canais',
    optional: '(opcional)',
    notVerified: '{email} ainda não foi verificado. Os e-mails começam assim que for.',
    errorTitle: 'Ainda falta configurar algumas coisas',
    emailFailed: (v: { error: string }) => `E-mail: ${v.error}`,
    channelFailed: (v: { channel: string; error: string }) => `${v.channel}: ${v.error}`,
  },

  email: {
    name: 'E-mail',
    sub: 'Um e-mail por envio',
    sendTo: 'Enviar para',
    notVerified: 'Não verificado',
    pendingLabel: (v: { email: string }) => `${v.email}, aguardando verificação`,
    different: 'Outro endereço',
    newLabel: 'Novo endereço',
    placeholder: 'hello@yourdomain.com',
    newHint: 'Vamos mandar um link de verificação para ele.',
    required: 'Para qual endereço devemos enviar?',
    invalid: 'Esse e-mail não parece estar certo. Confira se há erros de digitação.',
    alreadyVerified: 'Boa notícia: esse já está verificado. Escolha-o na lista acima.',
  },

  channel: {
    webhookSub: 'POST de JSON assinado',
    telegramSub: 'Mensagem do bot',
    chatSub: 'Mensagem via webhook',
    label: 'Rótulo',
    webhookPlaceholder: 'Zapier, CRM…',
    telegramPlaceholder: 'Meu celular',
    chatPlaceholder: '#envios-do-formulario',
    botToken: 'Token do bot',
    chatId: 'ID do chat',
    endpointUrl: 'URL do endpoint',
    webhookUrl: (v: { channel: string }) => `URL do webhook do ${v.channel}`,
  },

  snippet: {
    heading: 'Adicione ao seu site',
    intro: 'Seu endpoint está no ar. Use-o como <code>action</code> do seu formulário.',
    endpointCopied: 'Endpoint copiado',
    secretCopied: 'Segredo de assinatura copiado',
    snippetCopied: 'Código copiado',
    secretTitle: 'Copie agora o segredo de assinatura do webhook',
    secretBody: 'Ele só aparece uma vez. Você pode trocá-lo nas configurações do formulário.',
    framework: 'Framework',
    testTitle: 'Envie um teste',
    testBody: 'Faz um envio de verdade para todos os destinos que você escolheu.',
    sendTest: 'Enviar teste',
    sending: 'Enviando…',
    goToInbox: 'Ir para a caixa de entrada',
    testInTransit: 'Envio de teste a caminho…',
    testFailed: (v: { error: string }) => `O teste não passou: ${v.error}`,
    testSent: (v: { tracking: string; list: string }) => `Postado: ${v.tracking}. Enviando para ${v.list}.`,
    listSeparator: ', ',
    yourInbox: 'sua caixa de entrada',
    emailHeld: 'E-mail (retido até você verificar o endereço)',
    testName: 'Test Mate',
    testMessage: 'Opa! Este é um envio de teste feito pela página de configuração do sendm8.',
  },

  dest: {
    inbox: 'Caixa de entrada do painel',
    alwaysOn: 'Sempre ativo',
    email: 'E-mail',
    addressToCome: 'endereço a definir',
    awaitingVerification: 'Aguardando verificação',
    detailsToCome: 'dados a definir',
  },
};
