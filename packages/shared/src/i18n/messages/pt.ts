import { plural } from "../locales";
import type { Messages } from "./en";

const pl = plural("pt");
const messages = (n: number) => pl(n, { one: `${n} mensagem`, other: `${n} mensagens` });
const youHaveWaiting = (n: number) => pl(n, { one: `Você tem ${n} mensagem esperando`, other: `Você tem ${n} mensagens esperando` });
const isWaiting = (n: number) => pl(n, { one: `há ${n} mensagem esperando`, other: `há ${n} mensagens esperando` });
const receiveThem = (n: number) => pl(n, { one: "recebê-la", other: "recebê-las" });
const newSubmissions = (n: number) => pl(n, { one: `${n} envio novo`, other: `${n} envios novos` });
const onSite = (site: string | null) => (site ? ` em ${site}` : "");
const signedUp = (n: number) => pl(n, { one: `${n} pessoa se inscreveu`, other: `${n} pessoas se inscreveram` });
const newSignUps = (n: number) => pl(n, { one: `${n} inscrição nova`, other: `${n} inscrições novas` });
const signUps = (n: number) => pl(n, { one: `${n} inscrição`, other: `${n} inscrições` });

export const pt: Messages = {
  languageName: "Português",

  email: {
    /** The link in the footer to the page where an owner picks their language. */
    changeLanguage: "Alterar",
    notification: {
      subject: (v: { form: string }) => `Novo envio: ${v.form}`,
      testPrefix: "[Teste]",
      testTag: "Teste",
      preheader: (v: { form: string }) => `${v.form} recebeu um novo envio.`,
      heading: (v: { form: string }) => `Chegou mensagem em ${v.form}.`,
      newMessage: (v: { site: string | null }) => (v.site ? `Nova mensagem do formulário de ${v.site}` : "Nova mensagem do seu formulário"),
      received: (v: { when: string; site: string | null }) => (v.site ? `${v.when}, de ${v.site}` : v.when),
      message: "Mensagem",
      leftBlank: "Em branco",
      noFields: "Nenhum campo foi enviado.",
      attachments: "Anexos",
      attachmentsNote: "Os links de download expiram depois de uma semana. Os arquivos continuam no seu painel.",
      claim: (v: { email: string }) =>
        `Este formulário ainda não está em nenhuma conta. Entre com ${v.email} e ele passa para uma, com todas as mensagens guardadas, uma pasta de spam e alertas no Discord ou no Slack, se você quiser. É grátis.`,
      signIn: "Entre no sendm8",
      reply: (v: { email: string }) => `Responda a este e-mail para falar com ${v.email}.`,
      open: "Abrir no sendm8",
      settings: "Configurações de notificação",
      report: "Denunciar abuso",
      markSpam: "Marcar como spam",
      stopForm: "Parar os e-mails deste formulário",
      inviteHeading: "Parece que os visitantes encontraram o seu formulário.",
      invite: (v: { email: string; limit: string; accountLimit: string }) =>
        `Entre de graça com ${v.email} (leva um minuto, com Google, GitHub ou um código por e-mail) e o formulário passa para uma conta: ${v.accountLimit} mensagens por mês em vez de ${v.limit}, uma caixa de entrada com busca e exportação em CSV, uma pasta de spam que você pode conferir, e webhooks ou alertas no Discord, Slack ou Telegram.`,
    },
    confirm: {
      subject: (v: { site: string | null }) => (v.site ? `Confirme os envios do formulário em ${v.site}` : "Confirme os envios do formulário"),
      preheader: (v: { waiting: number }) => `${youHaveWaiting(v.waiting)}. Confirme para ${receiveThem(v.waiting)}.`,
      tag: "Esperando por você",
      heading: "Tem mensagem esperando por você.",
      lead: (v: { site: string | null; email: string; waiting: number }) =>
        `Um formulário${onSite(v.site)} está configurado para enviar as mensagens recebidas para ${v.email} pelo sendm8. No momento, ${isWaiting(v.waiting)}.`,
      scriptedHeading: "Configuraram um formulário para você.",
      scriptedLead: (v: { site: string | null; email: string; waiting: number }) =>
        `Um assistente de IA ou um script de configuração acabou de configurar um formulário${onSite(v.site)} para você e enviou uma mensagem de teste. O formulário usa o sendm8, que manda para o seu e-mail o que os visitantes enviam por ele. Confirme, e as mensagens do seu site vão chegar em ${v.email}.`,
      claimedSite: (v: { site: string }) => `Quem configurou diz que o formulário é para ${v.site}. Não verificamos isso.`,
      button: "Confirmar e entregar",
      notMe: "Não sou eu",
      notExpecting: (v: { notMe: string }) =>
        `Não estava esperando por isso? Abra o link e escolha “${v.notMe}”. Vamos desativar o formulário e nunca mais mandar e-mails sobre ele.`,
      tip: (v: { endpoint: string }) => `Dica: para não deixar seu endereço exposto no código da página, use ${v.endpoint} como action do formulário.`,
      footer: "Você está recebendo este e-mail uma única vez porque alguém enviou um formulário destinado a este endereço. O link expira em 24 horas.",
      linkLabel: "Confirmar (ou dizer que não é você)",
    },
    confirmList: {
      subject: (v: { site: string | null }) => (v.site ? `Confirme sua lista de inscrição em ${v.site}` : "Confirme sua lista de inscrição"),
      preheader: (v: { waiting: number }) => `Até agora, ${signedUp(v.waiting)}. Confirme que a lista é sua.`,
      tag: "Esperando por você",
      heading: "Tem gente se inscrevendo na sua lista.",
      lead: (v: { site: string | null; email: string; waiting: number }) =>
        `Um formulário de inscrição${onSite(v.site)} guarda a lista dele no sendm8, para ${v.email}. Até agora, ${signedUp(v.waiting)}.`,
      scriptedHeading: "Configuraram uma lista de inscrição para você.",
      scriptedLead: (v: { site: string | null; email: string; waiting: number }) =>
        `Um assistente de IA ou um script de configuração configurou uma lista de inscrição${onSite(v.site)} para você, como uma lista de espera ou um campo de inscrição em newsletter, e inscreveu um endereço de teste. O sendm8 guarda a lista para ${v.email}, para que você possa exportá-la.`,
      claimedSite: (v: { site: string }) => `Quem configurou diz que a lista é para ${v.site}. Não verificamos isso.`,
      button: "Confirmar a lista",
      notExpecting: (v: { notMe: string }) =>
        `Não estava esperando por isso? Abra o link e escolha “${v.notMe}”. Vamos desativar a lista, apagar as inscrições dela e nunca mais mandar e-mails sobre ela.`,
      noEmail:
        "O sendm8 nunca manda e-mails para as pessoas da sua lista. Entre com este endereço para ver quem se inscreveu e exportar a lista para a sua própria ferramenta de e-mail.",
      footer: "Você está recebendo este e-mail uma única vez porque um formulário de inscrição indicou este endereço como dono da lista. O link expira em 24 horas.",
    },
    listSummary: {
      subject: (v: { total: number }) => `Suas listas do sendm8: ${newSignUps(v.total)}`,
      preheader: (v: { total: number }) => `${newSignUps(v.total)} nas últimas 24 horas.`,
      heading: (v: { total: number }) => `${newSignUps(v.total)}.`,
      intro: "Veja como suas listas cresceram nas últimas 24 horas.",
      growth: (v: { added: string; total: string }) => `novas: ${v.added}, total: ${v.total}`,
      open: "Abrir suas listas",
      unclaimed: (v: { email: string }) => `Entre com ${v.email} para ver quem se inscreveu e exportar a lista. É grátis.`,
      signIn: "Entre para ver sua lista",
      noEmail: "O sendm8 nunca manda e-mails para as pessoas da sua lista: exporte a lista e escreva para elas da sua própria ferramenta de e-mail.",
      footer: "Um e-mail por dia, e só nos dias em que alguém se inscreve.",
      stop: "Parar estes resumos",
    },
    reminder: {
      subject: (v: { waiting: number; site: string | null }) => `Ainda esperando: ${messages(v.waiting)}${onSite(v.site)}`,
      preheader: (v: { waiting: number }) => `${youHaveWaiting(v.waiting)}. Confirme para ${receiveThem(v.waiting)}. Este é o único lembrete.`,
      tag: "Lembrete",
      heading: "As mensagens do seu formulário estão se acumulando.",
      lead: (v: { date: string; email: string; site: string | null; waiting: number }) =>
        `Em ${v.date}, perguntamos se ${v.email} deveria receber os envios de um formulário${onSite(v.site)}. Não tivemos resposta, e ${isWaiting(v.waiting)}.`,
      notYours: (v: { notMe: string }) => `Não é seu? Abra o link e escolha “${v.notMe}”, e o formulário para de vez.`,
      footer: "Este é o único lembrete que vamos mandar sobre este formulário. O link expira em 24 horas.",
    },
    reminderList: {
      subject: (v: { waiting: number; site: string | null }) => `Ainda esperando: ${signUps(v.waiting)}${onSite(v.site)}`,
      preheader: (v: { waiting: number }) => `Até agora, ${signedUp(v.waiting)}. Confirme que a lista é sua. Este é o único lembrete.`,
      tag: "Lembrete",
      heading: "Sua lista ainda está esperando por você.",
      lead: (v: { date: string; email: string; site: string | null; waiting: number }) =>
        `Em ${v.date}, perguntamos se uma lista de inscrição${onSite(v.site)} era de ${v.email}. Não tivemos resposta, e até agora ${signedUp(v.waiting)}.`,
      cap: (v: { limit: string }) =>
        `Até você confirmar, a lista guarda no máximo ${v.limit} pessoas. Depois disso, quem tentar se inscrever vai ser avisado para tentar de novo mais tarde.`,
      notYours: (v: { notMe: string }) => `Não é sua? Abra o link e escolha “${v.notMe}”. Vamos desativar a lista e apagar as inscrições dela.`,
      footer: "Este é o único lembrete que vamos mandar sobre esta lista. O link expira em 24 horas.",
    },
    limit: {
      subject: (v: { site: string | null; used: number; limit: number; full: boolean }) =>
        v.full
          ? `Seu formulário${onSite(v.site)} atingiu o limite mensal`
          : `Seu formulário${onSite(v.site)} já usou ${v.used} de ${v.limit} envios grátis`,
      preheader: (v: { full: boolean }) =>
        (v.full ? "Novos envios estão sendo recusados. Entrando na sua conta, o limite deixa de existir." : "Entre para tirar o limite antes que ele acabe."),
      tag: (v: { used: number; limit: number; full: boolean }) => (v.full ? "Limite atingido" : `${v.used} de ${v.limit} usados`),
      heading: (v: { full: boolean }) => (v.full ? "Seu formulário atingiu o limite mensal." : "Seu formulário está fazendo sucesso."),
      lead: (v: { site: string | null; used: number; limit: number; full: boolean }) =>
        v.full
          ? `Seu formulário do sendm8${onSite(v.site)} já usou todos os ${v.limit} envios grátis deste mês, então novos envios serão recusados até o dia 1º ou até você entrar na sua conta.`
          : `Seu formulário do sendm8${onSite(v.site)} já usou ${v.used} dos ${v.limit} envios grátis que um formulário sem conta tem por mês. Ao chegar a ${v.limit}, novos envios são recusados.`,
      fix: (v: { email: string; accountLimit: string }) =>
        `Entrar com ${v.email} é grátis, leva um minuto (com Google, GitHub ou um código por e-mail) e aumenta o limite para ${v.accountLimit} por mês. Seu formulário passa para um painel com todos os envios, busca e exportação em CSV, e também pode publicar no Discord, Slack, Telegram ou em um webhook.`,
      instant: (v: { perDay: number; hour: string }) =>
        pl(v.perDay, {
          one: `Sem conta, só ${v.perDay} e-mail instantâneo é enviado por dia. O resto chega em um resumo às ${v.hour}.`,
          other: `Sem conta, só ${v.perDay} e-mails instantâneos são enviados por dia. O resto chega em um resumo às ${v.hour}.`,
        }),
      button: "Entrar e tirar o limite",
      otherAddress:
        "Não consegue entrar com esse endereço? Entre com qualquer conta e adicione-o em Configurações → Endereços de e-mail. Assim que ele for verificado, o formulário passa para a sua conta.",
      footer: "Mandamos este aviso no máximo duas vezes por mês para cada formulário: uma perto do limite e outra quando ele é atingido.",
    },
    spam: {
      subject: (v: { total: number }) =>
        pl(v.total, { one: `${v.total} mensagem foi para a sua pasta de spam`, other: `${v.total} mensagens foram para a sua pasta de spam` }),
      headline: (v: { total: number }) =>
        pl(v.total, { one: `${v.total} mensagem foi para o spam esta semana.`, other: `${v.total} mensagens foram para o spam esta semana.` }),
      keptOut: (v: { total: number }) => pl(v.total, { one: "Ela ficou fora da sua caixa de entrada.", other: "Elas ficaram fora da sua caixa de entrada." }),
      check: (v: { total: number; borderline: number }) =>
        v.borderline === 0
          ? v.total === 1
            ? "Parecia um caso claro, mas filtros também erram."
            : "Todas pareciam casos claros, mas filtros também erram."
          : v.borderline === 1
            ? v.total === 1
              ? "Foi um caso duvidoso, então vale dar uma olhada rápida."
              : "Uma delas foi um caso duvidoso, então vale dar uma olhada rápida."
            : `${v.borderline} foram casos duvidosos, então vale dar uma olhada rápida.`,
      inSpam: (v: { n: number }) => `${v.n} no spam`,
      closeCalls: (v: { n: number }) => pl(v.n, { one: `${v.n} duvidosa`, other: `${v.n} duvidosas` }),
      reviewFolder: "Revisar a pasta de spam deste formulário",
      reviewButton: "Revisar spam",
      unclaimed: (v: { total: number }) =>
        `Entre com este endereço de e-mail para ${pl(v.total, { one: "vê-la", other: "vê-las" })} e devolver à caixa de entrada o que for de verdade.`,
      signInButton: "Entrar para revisar",
      footer: (v: { days: number }) =>
        `Você recebe isto no máximo uma vez por semana, e só quando algo cai no spam. O spam fica guardado por ${pl(v.days, { one: `${v.days} dia`, other: `${v.days} dias` })} e depois é apagado.`,
      notSpam: "Não é spam",
      notSpamHint: "Os casos mais duvidosos estão listados abaixo. Tem algo de verdade entre eles? O link “Não é spam” move a mensagem para a sua caixa de entrada e a envia para você.",
    },
    accountLimit: {
      subject: (v: { form: string }) => `${v.form} está perto do limite mensal`,
      preheader: "No limite, novos envios são recusados até o dia 1º.",
      tag: "Perto do limite",
      heading: "Um formulário está perto do limite mensal.",
      lead: (v: { limit: string }) => `Cada formulário aceita ${v.limit} envios por mês (UTC). Até agora neste mês:`,
      row: (v: { form: string; used: string; limit: string }) => `${v.form}: ${v.used} de ${v.limit}`,
      atCap: "No limite, novos envios são recusados, não ficam na fila: os visitantes veem um erro dizendo que o formulário atingiu o limite mensal. A contagem recomeça no dia 1º.",
      fix: "Spam também conta. Se um bot estiver preenchendo um formulário, a pasta de spam dele vai mostrar, e um campo honeypot, um captcha ou uma lista de sites permitidos nas configurações do formulário vão barrá-lo. Se as mensagens forem reais e você precisar de mais, dá para hospedar o sendm8 por conta própria, sem o limite.",
      button: "Ver a pasta de spam",
      footer: "Enviamos isto no máximo uma vez por mês.",
    },
    needMore: {
      ask: "Precisa de mais?",
      tell: "Conte quais extras você gostaria de ter e se pagaria cerca de US$ 12 por mês",
      subject: "Preciso de mais do sendm8",
      need: "Quais você gostaria de ter: respostas automáticas para seus visitantes, remoção da marca do sendm8 ou limites maiores? Nenhum deles existe ainda, e tudo o que é grátis hoje continua grátis.",
      pay: "Você pagaria cerca de US$ 12 por mês por isso?",
    },
    storage: {
      subject: (v: { used: string; limit: string }) => `Seu armazenamento de arquivos no sendm8: ${v.used} de ${v.limit} usados`,
      tag: "Armazenamento",
      heading: "Seu armazenamento de arquivos está enchendo.",
      lead: (v: { used: string; limit: string; account: boolean }) =>
        v.account
          ? `Os arquivos enviados pelos seus formulários ocupam ${v.used} dos ${v.limit} da sua conta.`
          : `Os arquivos enviados pelo seu formulário ocupam ${v.used} dos ${v.limit} que um formulário sem conta tem.`,
      atCap: "Quando encher, as mensagens continuam chegando, mas os arquivos enviados com elas não são guardados.",
      fixAccount: "Apagar as mensagens de que você não precisa mais apaga também os arquivos delas e libera o espaço.",
      fixUnclaimed: (v: { email: string; accountLimit: string }) =>
        `Entre de graça com ${v.email} e os novos arquivos passam a contar nos ${v.accountLimit} de uma conta. Lá você também pode apagar mensagens antigas, o que libera o espaço dos arquivos delas.`,
      buttonAccount: "Abrir seus formulários",
      buttonUnclaimed: "Entrar",
      footer: "Enviamos isto no máximo uma vez por mês, enquanto o armazenamento estiver mais de 80% cheio.",
    },
    listCap: {
      subject: (v: { list: string; full: boolean }) => (v.full ? `A lista ${v.list} está cheia` : `A lista ${v.list} está quase cheia`),
      preheader: (v: { full: boolean }): string => (v.full ? "Novas inscrições estão sendo recusadas." : "Quando ela encher, novas inscrições serão recusadas."),
      tag: (v: { count: string; limit: string; full: boolean }) => (v.full ? "Cheia" : `${v.count} de ${v.limit}`),
      heading: (v: { full: boolean }): string => (v.full ? "Sua lista está cheia." : "Sua lista está quase cheia."),
      lead: (v: { list: string; count: string; limit: string; full: boolean }) =>
        v.full
          ? `A lista ${v.list} tem ${v.limit} pessoas, o máximo que ela comporta. Novas inscrições estão sendo recusadas: quem tenta se inscrever é avisado de que a lista está cheia.`
          : `A lista ${v.list} tem ${v.count} pessoas e comporta ${v.limit}. Depois disso, novas inscrições serão recusadas: quem tentar se inscrever vai ser avisado de que a lista está cheia.`,
      fixUnclaimed: (v: { email: string; accountLimit: string }) =>
        `Entre de graça com ${v.email} e a lista passa para uma conta, onde ela comporta ${v.accountLimit} pessoas. Lá você vê quem se inscreveu e pode exportar a lista.`,
      fixAccount:
        "Exporte a lista e remova quem não precisa mais estar nela, ou leve-a para a sua própria ferramenta de e-mail. Se precisar de uma lista maior, dá para hospedar o sendm8 por conta própria, sem o limite.",
      buttonUnclaimed: "Entrar e tirar o limite",
      buttonAccount: "Abrir sua lista",
      footer: "Mandamos este aviso no máximo duas vezes por mês para cada lista: uma quando ela está quase cheia e outra quando enche.",
    },
    digest: {
      subject: (v: { total: number }) => `Seu resumo do sendm8: ${newSubmissions(v.total)}`,
      preheader: (v: { total: number }) => `${newSubmissions(v.total)} hoje.`,
      heading: (v: { total: number }) => `${newSubmissions(v.total)}.`,
      intro: "Veja o que chegou desde o último resumo.",
      more: (v: { n: number }) => `…e mais ${v.n} no seu painel.`,
      noFields: "(sem campos)",
      footer: "Quer receber na hora? Adicione sua própria chave do Resend e tenha e-mails instantâneos ilimitados.",
      settings: "Configurações de e-mail",
      instantCap: (v: { perDay: number }) =>
        `Por que um resumo? Você chegou a ${v.perDay} e-mails instantâneos em um dia, o limite diário do remetente compartilhado do sendm8, então o resto esperou por este e-mail.`,
      instantCapFix: "Sua própria chave do Resend remove o limite (em “Email & BYOK” no painel). Discord, Slack, Telegram e webhooks nunca têm limite.",
      instantCapFixUnclaimed: "Entre de graça para adicionar sua própria chave do Resend, que remove o limite, ou para receber cada mensagem no Discord, Slack, Telegram ou num webhook, que nunca têm limite.",
    },
    signInCode: {
      subject: (v: { code: string }) => `${v.code} é o seu código para entrar no sendm8`,
      preheader: (v: { minutes: number }) => `Digite-o na página de entrada. Ele vale uma vez, por ${pl(v.minutes, { one: "1 minuto", other: `${v.minutes} minutos` })}.`,
      heading: "Seu código para entrar",
      lead: (v: { email: string }) => `Digite este código na página de entrada do sendm8 para entrar como ${v.email}.`,
      codeLabel: "Código de acesso",
      expires: (v: { minutes: number }) => `Ele vale uma vez, por ${pl(v.minutes, { one: "1 minuto", other: `${v.minutes} minutos` })}.`,
      notYou: "Não pediu? Pode ignorar este e-mail. Ninguém entra sem o código, e ele expira sozinho.",
      footer: "Você recebeu este e-mail porque alguém pediu para entrar no sendm8 com este endereço.",
    },
    signInAttached: {
      subject: "Entrar no sendm8",
      preheader: "Este endereço faz parte de uma conta do sendm8, então não recebe códigos de acesso.",
      heading: "Entre como você costuma entrar.",
      lead: (v: { email: string }) => `Alguém pediu um código de acesso do sendm8 para ${v.email}. Esse endereço está vinculado a uma conta do sendm8, então não enviamos códigos para ele.`,
      fix: "Entre nessa conta como você costuma entrar. Os formulários dela estão lá.",
      button: "Ir para a entrada",
      notYou: "Não pediu? Pode ignorar este e-mail. Nada mudou.",
      footer: "Você recebeu este e-mail porque alguém pediu para entrar no sendm8 com este endereço.",
    },
  },

  page: {
    languagePage: {
      title: "Idioma dos e-mails",
      heading: "Em qual idioma devemos escrever para você?",
      lead: (v: { email: string }) => `Escolha o idioma dos e-mails que o sendm8 envia para ${v.email} sobre formulários que ainda não estão em uma conta.`,
      saved: "Salvo. A partir de agora, vamos escrever para você neste idioma.",
      none: "Não há nada para alterar aqui: os formulários deste endereço já estão em uma conta, e por enquanto os e-mails das contas são em inglês.",
    },
    poweredBy: (v: { sendm8: string }) => `Feito com ${v.sendm8}`,
    language: "Idioma",
    back: (v: { host: string }) => `Voltar para ${v.host}`,
    goBack: "Voltar",
    expired: {
      title: "Link expirado",
      heading: "Esse link já era.",
      body: "Os links de confirmação valem por 24 horas e funcionam uma vez só. Se já enviamos um mais recente, use esse. Um novo é enviado junto com o próximo envio.",
      resendBody: "Os links de confirmação valem por 24 horas. Podemos enviar um novo para o mesmo endereço.",
      resend: "Me envie um novo link",
      listBody: "Os links de confirmação valem por 24 horas e funcionam uma vez só. Se já enviamos um mais recente, use esse. Um novo é enviado junto com a próxima inscrição.",
    },
    resend: {
      title: "Novo link enviado",
      heading: "Confira sua caixa de entrada.",
      body: "Enviamos um novo link de confirmação para o mesmo endereço. Ele vale por 24 horas. Se não chegar em alguns minutos, olhe no spam.",
      failedTitle: "Link não enviado",
      failedHeading: "Não conseguimos enviar um novo link.",
      failedBody: "Tente de novo amanhã. Ou entre no sendm8 com este endereço: o formulário passa para a sua conta e as mensagens que estão esperando chegam.",
      failedBodyList: "Tente de novo amanhã. Ou entre no sendm8 com este endereço: a lista passa para a sua conta, com todo mundo que se inscreveu.",
    },
    confirm: {
      title: "Confirmar envios do formulário",
      heading: "Entregar estas mensagens para você?",
      lead: (v: { email: string }) => `Um formulário de um site quer enviar as mensagens recebidas para ${v.email}.`,
      yes: "Sim, pode entregar",
      no: "Não sou eu, desative",
    },
    confirmList: {
      title: "Confirme sua lista de inscrição",
      heading: "Esta lista é sua?",
      lead: (v: { email: string }) => `O formulário de inscrição de um site guarda a lista de inscritos dele para ${v.email}.`,
      yes: "Sim, é minha",
    },
    confirmedList: {
      heading: "Tudo certo. Sua lista está no ar.",
      body: (v: { email: string }) =>
        `A lista agora é de ${v.email}. Você vai receber um resumo curto nos dias em que alguém se inscrever. O sendm8 nunca manda e-mails para as pessoas da lista.`,
      pitch:
        "Entre com este e-mail para ver quem se inscreveu, remover quem pedir e exportar a lista em CSV para a sua própria ferramenta de e-mail. É grátis: entre com Google, GitHub ou um código que enviamos para este endereço.",
      signIn: "Entre para ver sua lista",
    },
    declined: {
      title: "Desativado",
      heading: "Pronto. Está desativado.",
      body: (v: { email: string }) =>
        `Esse formulário não pode mais enviar nada para ${v.email}, e não vamos mandar mais e-mails sobre ele. As mensagens que estavam esperando foram apagadas.`,
    },
    declinedList: {
      body: (v: { email: string }) =>
        `Essa lista de inscrição foi desativada: ela não aceita mais inscrições, e não vamos mandar mais e-mails para ${v.email} sobre ela. As inscrições que ela reuniu foram apagadas.`,
      mixedBody: (v: { email: string }) =>
        `Esses formulários e listas de inscrição foram desativados, e não vamos mandar mais e-mails para ${v.email} sobre eles. As mensagens que estavam esperando e as inscrições reunidas pelas listas foram apagadas.`,
    },
    unsubscribe: {
      title: "Cancelar inscrição",
      heading: "Parar de enviar os envios dos formulários para cá?",
      lead: (v: { email: string }) =>
        `O sendm8 vai parar de enviar para ${v.email} as mensagens que seus formulários recebem. Elas continuam guardadas, e você pode reativar os e-mails nas configurações do formulário depois de entrar.`,
      stop: "Parar os e-mails",
      done: "Pronto. Sem mais e-mails de envios.",
      doneBody: (v: { email: string }) =>
        `O sendm8 não vai mais enviar os envios dos formulários para ${v.email}. Eles continuam guardados: entre com este endereço para lê-los ou reativar os e-mails.`,
      stopForm: "Desativar este formulário?",
      stopList: "Desativar esta lista?",
    },
    unsubscribeList: {
      heading: "Parar os resumos diários?",
      lead: (v: { email: string }) =>
        `O sendm8 vai parar de enviar para ${v.email} a contagem diária de pessoas que se inscreveram na sua lista. As pessoas ainda podem se inscrever, e a lista continua guardando todas. Entre com este endereço para reativar os resumos.`,
      done: "Pronto. Sem mais resumos diários.",
      doneBody: (v: { email: string }) =>
        `O sendm8 não vai mais enviar resumos diários para ${v.email}. As pessoas ainda podem se inscrever: entre com este endereço para ver a lista ou reativar os resumos.`,
    },
    verdict: {
      title: "Spam ou não",
      spamHeading: "Marcar esta mensagem como spam?",
      spamLead: (v: { form: string }) => `Ela vai para a pasta de spam de ${v.form}, e a próxima mensagem do mesmo remetente para este formulário tem mais chance de ir para lá também.`,
      spam: "Marcar como spam",
      notSpamHeading: "Mover esta mensagem para a caixa de entrada?",
      notSpamLead: (v: { form: string }) => `Ela sai da pasta de spam de ${v.form}, e a próxima mensagem do mesmo remetente tem menos chance de ser barrada.`,
      notSpam: "Não é spam",
      spamDone: "Marcada como spam.",
      spamDoneBody: (v: { form: string }) => `Ela está agora na pasta de spam de ${v.form}.`,
      notSpamDone: "Movida para a caixa de entrada.",
      notSpamDoneBody: (v: { form: string }) => `Ela está agora na caixa de entrada de ${v.form}.`,
      delivering: "Ela está sendo entregue a você agora, como deveria ter sido.",
      undo: "Desfazer",
      stuckHeading: "Esta mensagem não pode ser movida daqui.",
      stuckBody: "Ela está retida para revisão, ou não está mais nem na caixa de entrada nem no spam. Entre para vê-la.",
      expired: "Os links para marcar uma mensagem valem por um mês. Entre para movê-la pelo painel.",
      signIn: "Entrar",
    },
    formEmails: {
      title: "E-mails deste formulário",
      stopHeading: (v: { form: string }) => `Parar os e-mails de ${v.form}?`,
      stopLead: (v: { form: string; email: string }) => `O sendm8 vai parar de enviar para ${v.email} as mensagens que ${v.form} recebe. As mensagens continuam guardadas, seus outros formulários continuam enviando e-mails, e este mesmo link reativa os e-mails.`,
      stop: "Parar os e-mails deste formulário",
      offHeading: (v: { form: string }) => `Os e-mails de ${v.form} estão desativados.`,
      offBody: (v: { email: string }) => `As novas mensagens continuam guardadas, só não são enviadas por e-mail. Entre com ${v.email} para lê-las. Mudou de ideia? Reative-os aqui quando quiser, com este mesmo link.`,
      resume: "Reativar os e-mails",
      onHeading: (v: { form: string }) => `Os e-mails de ${v.form} foram reativados.`,
      onBody: (v: { email: string }) => `As novas mensagens voltarão a ser enviadas para ${v.email}. As que chegaram enquanto os e-mails estavam desativados não foram enviadas: entre com este endereço para lê-las.`,
      signIn: "Entrar para ler as mensagens",
      claimedHeading: "Este formulário agora está em uma conta.",
      claimedBody: "Ative ou desative os e-mails dele nas configurações de notificação do formulário depois de entrar.",
      settings: "Abrir configurações de notificação",
    },
    listSummaries: {
      title: "Resumos diários desta lista",
      stopHeading: (v: { list: string }) => `Parar os resumos diários de ${v.list}?`,
      stopLead: (v: { list: string; email: string }) =>
        `O sendm8 vai parar de enviar para ${v.email} a contagem diária de pessoas que se inscreveram em ${v.list}. As pessoas ainda podem se inscrever, a lista continua guardando todas, e este mesmo link reativa os resumos.`,
      stop: "Parar estes resumos",
      offHeading: (v: { list: string }) => `Os resumos diários de ${v.list} estão desativados.`,
      offBody: (v: { email: string }) =>
        `As pessoas ainda podem se inscrever, e a lista continua guardando todas. Entre com ${v.email} para ver quem se inscreveu. Mudou de ideia? Reative os resumos aqui quando quiser, com este mesmo link.`,
      resume: "Reativar os resumos",
      onHeading: (v: { list: string }) => `Os resumos diários de ${v.list} foram reativados.`,
      onBody: (v: { email: string }) => `${v.email} vai voltar a receber um resumo nos dias em que alguém se inscrever.`,
      claimedHeading: "Esta lista agora está em uma conta.",
      claimedBody: "Ative ou desative o resumo diário dela nas configurações da lista depois de entrar.",
      dashboard: "Abrir seu painel",
    },
    confirmed: {
      title: "Confirmado",
      heading: "Tudo certo. As mensagens estão a caminho.",
      body: (v: { email: string }) => `A partir de agora, os envios chegam em ${v.email}, começando pelos que estavam esperando.`,
      pitch:
        "Entre com este e-mail e o formulário passa para uma conta: todas as mensagens num só lugar, uma pasta de spam para conferir e alertas no Discord, Slack ou Telegram, se você quiser. É grátis: entre com Google, GitHub ou um código que enviamos para este endereço.",
      signIn: "Entre para ver suas mensagens",
    },
    goLive: {
      heading: "Só falta uma coisa: o seu site",
      body: "Ainda não recebemos nenhuma mensagem do seu site. Se o formulário já está nele, envie uma mensagem para você pelo site publicado para conferir. Se não, passe este texto para a sua ferramenta de IA ou para quem faz o seu site:",
      html: "Ou adicione o formulário por conta própria com HTML",
    },
    openDashboard: {
      button: "Abrir seu painel",
      note: (v: { email: string; minutes: number }) => `Entra como ${v.email}, sem senha. O botão funciona por ${pl(v.minutes, { one: "1 minuto", other: `${v.minutes} minutos` })}.`,
      pitch: "Seu formulário também vem com um painel grátis: todas as mensagens num só lugar, uma pasta de spam para conferir e, se quiser, alertas no Discord, Slack ou Telegram.",
      listPitch: "Sua lista também vem com um painel grátis: veja quem se inscreveu, remova quem pedir e exporte a lista em CSV para sua própria ferramenta de e-mail.",
      signedInOther: (v: { email: string; current: string }) =>
        `Você entrou como ${v.current}. Para trazer os formulários e listas de ${v.email} para essa conta, adicione o endereço em Configurações → Endereços de e-mail.`,
      attached: (v: { email: string }) => `${v.email} faz parte de uma conta do sendm8. Entre nessa conta como você costuma entrar.`,
      title: "Entrar",
      expiredHeading: "Esse botão expirou.",
      expiredBody: "Ele funciona uma vez, por alguns minutos depois da confirmação. Entre de outra forma: com GitHub, Google ou um código que enviamos por e-mail.",
      attachedHeading: "Entre como você costuma entrar.",
      signedInHeading: "Você entrou em outra conta.",
      signIn: "Entrar",
    },
    heardFrom: {
      title: "Como você conheceu o sendm8?",
      oneTap: "Opcional, só um toque.",
      choices: {
        search: "Mecanismo de busca",
        ai_tool: "Uma ferramenta de IA (ChatGPT, Claude, Lovable…)",
        github: "GitHub",
        social: "Redes sociais",
        friend: "Um amigo ou colega",
        article: "Um post de blog ou artigo",
        other: "Outro lugar",
      },
      thanks: "Valeu, isso ajuda.",
      whichOne: "Qual?",
      optional: "(opcional)",
      orTypeAnother: "Ou digite outro",
      anythingToAdd: "Quer acrescentar algo?",
      placeholderFriend: "A quem devemos agradecer?",
      placeholderAi: "Qual?",
      placeholderOther: "Qual site, post ou pessoa?",
      save: "Salvar",
      saved: "Salvo",
      expiredHeading: "Esta pergunta já foi encerrada.",
      expiredBody: "Ela fica aberta por alguns minutos depois de confirmar e aceita uma resposta. O que você confirmou já está funcionando de qualquer forma.",
    },
    challenge: {
      title: "Uma verificação rápida",
      heading: "Uma verificação rápida.",
      lead: (v: { form: string }) => `Sua mensagem para ${v.form} está pronta para sair. Só precisamos confirmar que você é humano.`,
      noScript: "Esta verificação precisa de JavaScript. Ative-o e recarregue a página.",
      send: "Enviar minha mensagem",
      tooMany: "Tentativas demais. Espere um minuto e tente de novo.",
      unavailable: "Não conseguimos fazer a verificação agora. Tente de novo.",
      failed: "Não passou. Tente a verificação de novo.",
      expiredTitle: "Link expirado",
      expiredHeading: "Esta verificação expirou.",
      expiredBody: "Volte ao formulário e envie sua mensagem de novo.",
    },
    ownForm: {
      title: "Spam pelo seu formulário?",
      heading: "Está recebendo spam pelo seu formulário?",
      lead: "Este link veio de um e-mail do sendm8 sobre uma mensagem enviada pelo seu formulário. Denunciar abuso denuncia o próprio formulário, não quem o preencheu, então não vai parar o spam.",
      fix: "Entre com o endereço que recebe estes e-mails. É grátis, e seu formulário está lá com uma pasta de spam: mova o spam para ela e da próxima vez vamos pegar esse remetente mais rápido. Você também pode receber estes e-mails num resumo diário, ou desativá-los.",
      signIn: "Entrar e resolver",
      misused: "O próprio formulário está sendo usado para phishing, golpes ou outro abuso?",
      report: "Denunciar o formulário",
    },
    error: {
      title: "Mensagem não enviada",
      heading: "Não deu certo.",
      slowDown: "Calma aí, só um segundo.",
      listTitle: "Inscrição não enviada",
    },
  },

  visitor: {
    rate_limited: "Opa, mais devagar. Envios demais; tente de novo em um minuto.",
    form_not_found: "Este formulário não existe. Confira a URL de action do formulário.",
    form_disabled: "Este formulário foi desativado.",
    form_paused: "Este formulário não está aceitando envios no momento.",
    origin_not_allowed: "Este formulário não aceita envios deste site.",
    blocked: "Este envio foi bloqueado.",
    site_blocked: "Os envios a partir deste site foram bloqueados.",
    new_endpoints_paused: "Os novos endpoints de email estão em pausa por agora, por isso esta mensagem não foi enviada. Tente novamente mais tarde.",
    domain_bouncing: "Nossos emails para o domínio deste endereço estão voltando hoje, por isso os novos endpoints de email nele estão em pausa até a meia-noite UTC e esta mensagem não foi enviada. Confira se o endereço está certo ou tente de novo amanhã.",
    quota_exceeded: "Este formulário atingiu o limite mensal de envios.",
    captcha_unavailable: "Não conseguimos verificar o captcha agora. Tente de novo.",
    captcha_failed: "Complete o captcha e tente de novo.",
    too_many_new_forms: "Há formulários novos demais no momento. Tente de novo amanhã.",
    tor_not_allowed: "Este formulário não aceita envios feitos pelo Tor. Envie de novo sem o Tor.",
    unconfirmed_forms_waiting: "Este endereço de e-mail já tem formulários novos aguardando confirmação. Confirme-os pelos links nos e-mails que enviamos para ele (veja o spam) ou entre no sendm8 com este endereço e tente de novo.",
    new_forms_paused: "Muitos formulários novos foram criados no sendm8 na última hora, então a criação está pausada. Tente de novo daqui a uma hora ou entre no sendm8 para criar um formulário agora.",
    inbox_declined: "O dono deste endereço de e-mail pediu para não enviarmos mensagens de formulários para ele. Se for você, entre no sendm8 com este endereço para configurar formulários.",
    internal_error: "Algo deu errado do nosso lado. Tente de novo.",
    invalid_email: "Digite um endereço de e-mail válido.",
    list_not_found: "Esta lista de inscrição não existe. Confira a URL de action do formulário.",
    list_paused: "Esta lista não está aceitando inscrições no momento.",
    list_full: "Esta lista está cheia e não está aceitando novas inscrições.",
    list_waiting: "Esta lista é nova e não pode aceitar mais inscrições até que o dono a confirme. Tente de novo mais tarde.",
    email_required: "Digite seu endereço de e-mail.",
    disposable_email: (v: { domain: string }) => `Use um endereço que você vai manter: endereços ${v.domain} são temporários.`,
    payload_too_large: (v: { size: string }) => `Os envios têm limite de ${v.size}.`,
    field_too_large: (v: { field: string; size: string }) => `O campo “${v.field}” é longo demais (máximo de ${v.size}).`,
    file_too_large: (v: { file: string; size: string }) => `“${v.file}” é grande demais. Os arquivos têm limite de ${v.size}.`,
    too_many_files: (v: { n: number }) =>
      pl(v.n, { one: `Cada envio pode ter no máximo ${v.n} arquivo.`, other: `Cada envio pode ter no máximo ${v.n} arquivos.` }),
  },

  visitorList: {
    rate_limited: "Opa, mais devagar. Inscrições demais; tente de novo em um minuto.",
    origin_not_allowed: "Esta lista não aceita inscrições deste site.",
    blocked: "Esta inscrição foi bloqueada.",
    site_blocked: "As inscrições a partir deste site foram bloqueadas.",
    tor_not_allowed: "Esta lista não aceita inscrições feitas pelo Tor. Tente de novo sem o Tor.",
    new_endpoints_paused: "As novas listas estão em pausa por agora, por isso sua inscrição não foi feita. Tente de novo mais tarde.",
    domain_bouncing: "Nossos emails para o domínio do dono desta lista estão voltando hoje, por isso as novas listas nele estão em pausa até a meia-noite UTC e sua inscrição não foi feita. Tente de novo amanhã.",
    too_many_new_forms:
      "Há formulários e listas novos demais no momento, então esta lista nova ainda não pode começar e sua inscrição não foi feita. Tente de novo amanhã.",
    new_forms_paused:
      "Muitos formulários e listas novos foram criados no sendm8 na última hora, então a criação está pausada e sua inscrição não foi feita. Tente de novo daqui a uma hora ou entre no sendm8 para criar uma lista agora.",
    unconfirmed_forms_waiting:
      "Este endereço de e-mail já tem formulários ou listas novos aguardando confirmação. Confirme-os pelos links nos e-mails que enviamos para ele (veja o spam) ou entre no sendm8 com este endereço e tente de novo.",
    inbox_declined:
      "O dono deste endereço de e-mail pediu para não mantermos listas de inscrição para ele. Se for você, entre no sendm8 com este endereço para configurar uma lista.",
    payload_too_large: (v: { size: string }) => `As inscrições têm limite de ${v.size}.`,
  },

  thanks: {
    language: "Idioma",
    title: "Obrigado",
    titleNamed: "Obrigado · {name}",
    sent: "Mensagem enviada",
    headingStrong: "Obrigado.",
    heading: "Sua mensagem está a caminho.",
    body: "Ela foi encaminhada para quem cuida do site. Se precisarem falar com você, vão usar os dados que você informou.",
    bodyNamed: "Ela foi encaminhada para {name}. Se precisarem falar com você, vão usar os dados que você informou.",
    pendingHeading: "Sua mensagem está guardada.",
    pending:
      "Este formulário é novo, então sua mensagem será encaminhada assim que quem cuida do site confirmar o endereço de e-mail.",
    ownerSent: "Este formulário é seu? Enviamos por e-mail um link para você confirmá-lo. Confira a caixa de entrada e a pasta de spam.",
    ownerSending: "Este formulário é seu? Estamos enviando por e-mail um link para você confirmá-lo. Confira a caixa de entrada e a pasta de spam.",
    listSent: "Inscrição feita",
    listHeading: "Você está na lista.",
    listBody: "Obrigado por se inscrever.",
    listBodyNamed: "Obrigado por se inscrever na lista de {name}.",
    listPosition: "Você é o número {n}.",
    listOwnerSent: "Esta lista é sua? Enviamos por e-mail um link para você confirmá-la. Confira a caixa de entrada e a pasta de spam.",
    listOwnerSending: "Esta lista é sua? Estamos enviando por e-mail um link para você confirmá-la. Confira a caixa de entrada e a pasta de spam.",
    back: "Voltar",
    backTo: "Voltar para {host}",
    received: "Recebida: {time}",
    justNow: "agora mesmo",
    ref: "Ref.",
    poweredBy: "Feito com {sendm8}",
    report: "Denunciar abuso",
  },
};
