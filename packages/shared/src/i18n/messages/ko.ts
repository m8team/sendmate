import { plural } from "../locales";
import type { Messages } from "./en";

const pl = plural("ko");
const messages = (n: number) => pl(n, { other: `메시지 ${n}건` });
const submissions = (n: number) => pl(n, { other: `새 제출 ${n}건` });
const people = (n: number) => pl(n, { other: `${n}명` });
const newSignUps = (n: number) => pl(n, { other: `새 등록 ${n}건` });
const signUps = (n: number) => pl(n, { other: `등록 ${n}건` });
const on = (site: string | null) => (site ? `${site}의 ` : "");

// Particles after inserted values are kept invariant (에, 에서, 의, 주소로), since 이/가 and 을/를 depend on how the value ends.
export const ko: Messages = {
  languageName: "한국어",

  email: {
    /** The link in the footer to the page where an owner picks their language. */
    changeLanguage: "변경",
    notification: {
      subject: (v: { form: string }) => `새 폼 제출: ${v.form}`,
      testPrefix: "[테스트]",
      testTag: "테스트",
      preheader: (v: { form: string }) => `${v.form}에 새 제출이 들어왔어요.`,
      heading: (v: { form: string }) => `${v.form}에 메일이 왔어요.`,
      newMessage: (v: { site: string | null }) => (v.site ? `${v.site} 폼에 새 메시지가 왔어요` : "폼에 새 메시지가 왔어요"),
      received: (v: { when: string; site: string | null }) => (v.site ? `${v.when} · ${v.site}에서` : v.when),
      message: "메시지",
      leftBlank: "비워 둠",
      noFields: "제출된 항목이 없어요.",
      attachments: "첨부 파일",
      attachmentsNote: "다운로드 링크는 일주일 후 만료돼요. 파일은 대시보드에 계속 남아 있어요.",
      claim: (v: { email: string }) =>
        `이 폼은 아직 계정에 연결되지 않았어요. ${v.email} 주소로 로그인하면 계정으로 옮겨져서 모든 메시지가 보관되고, 스팸함도 생기고, 원하면 Discord나 Slack 알림도 받을 수 있어요. 무료예요.`,
      signIn: "sendm8에 로그인",
      reply: (v: { email: string }) => `이 메일에 답장하면 ${v.email} 주소로 전달돼요.`,
      open: "sendm8에서 열기",
      settings: "알림 설정",
      report: "악용 신고",
      markSpam: "스팸으로 표시",
      stopForm: "이 폼의 메일 멈추기",
      inviteHeading: "방문자들이 폼을 찾아온 것 같아요.",
      invite: (v: { email: string; limit: string; accountLimit: string }) =>
        `${v.email} 주소로 무료 로그인하면(Google, GitHub 또는 메일로 받은 코드로 1분) 폼이 계정으로 옮겨져요. 한도는 월 ${v.limit}건에서 ${v.accountLimit}건으로 늘고, 검색과 CSV 내보내기가 되는 받은편지함, 확인할 수 있는 스팸함, webhook이나 Discord, Slack, Telegram 알림도 쓸 수 있어요.`,
    },
    confirm: {
      subject: (v: { site: string | null }) => (v.site ? `${v.site}의 폼 제출을 확인해 주세요` : "폼 제출을 확인해 주세요"),
      preheader: (v: { waiting: number }) => `${messages(v.waiting)}이 기다리고 있어요. 확인하면 받아 볼 수 있어요.`,
      tag: "대기 중",
      heading: "기다리는 메일이 있어요.",
      lead: (v: { site: string | null; email: string; waiting: number }) =>
        `${v.site ? `${v.site}의` : "어떤"} 폼이 sendm8로 제출 내용을 ${v.email} 주소로 보내도록 설정되어 있어요. ${messages(v.waiting)}이 기다리고 있어요.`,
      scriptedHeading: "폼이 설정되어 있어요.",
      scriptedLead: (v: { site: string | null; email: string; waiting: number }) =>
        `AI 어시스턴트나 설정 스크립트가 ${on(v.site)}폼을 설정하고 테스트 메시지를 보냈어요. 이 폼은 sendm8 서비스를 사용해서, 방문자가 폼으로 보낸 내용을 이메일로 전달해요. 확인하면 사이트에서 오는 메시지가 ${v.email} 주소로 도착해요.`,
      claimedSite: (v: { site: string }) => `설정한 사람에 따르면 이 폼은 ${v.site} 사이트용이에요. 저희가 확인한 내용은 아니에요.`,
      button: "확인하고 받기",
      notMe: "제가 아니에요",
      notExpecting: (v: { notMe: string }) =>
        `받을 일이 없었나요? 링크를 열고 '${v.notMe}'를 선택해 주세요. 폼을 중지하고, 이 건으로 다시는 메일을 보내지 않을게요.`,
      tip: (v: { endpoint: string }) => `팁: 페이지 소스에 주소를 드러내고 싶지 않다면, 폼 action에 대신 ${v.endpoint} 주소를 쓰세요.`,
      footer: "폼 제출에 이 주소가 적혀 있어서 이 메일을 한 번만 보내 드려요. 링크는 24시간 후 만료돼요.",
      linkLabel: "확인하기(본인이 아니라면 알려 주세요)",
    },
    confirmList: {
      subject: (v: { site: string | null }) => (v.site ? `${v.site}의 등록 리스트를 확인해 주세요` : "등록 리스트를 확인해 주세요"),
      preheader: (v: { waiting: number }) => `지금까지 ${people(v.waiting)}이 등록했어요. 내 리스트가 맞는지 확인해 주세요.`,
      tag: "대기 중",
      heading: "리스트에 등록하는 사람들이 있어요.",
      lead: (v: { site: string | null; email: string; waiting: number }) =>
        `${v.site ? `${v.site}의` : "어떤"} 등록 폼이 ${v.email} 주소를 위해 sendm8에 리스트를 보관하고 있어요. 지금까지 ${people(v.waiting)}이 등록했어요.`,
      scriptedHeading: "등록 리스트가 설정되어 있어요.",
      scriptedLead: (v: { site: string | null; email: string; waiting: number }) =>
        `AI 어시스턴트나 설정 스크립트가 ${on(v.site)}등록 리스트(대기자 명단이나 뉴스레터 신청란 등)를 설정하고 테스트 주소를 등록했어요. sendm8은 이 리스트를 ${v.email} 주소를 위해 보관하고, 내보낼 수 있게 해 드려요.`,
      claimedSite: (v: { site: string }) => `설정한 사람에 따르면 이 리스트는 ${v.site} 사이트용이에요. 저희가 확인한 내용은 아니에요.`,
      button: "리스트 확인하기",
      notExpecting: (v: { notMe: string }) =>
        `받을 일이 없었나요? 링크를 열고 '${v.notMe}'를 선택해 주세요. 리스트를 중지하고 등록 내용을 삭제하며, 이 건으로 다시는 메일을 보내지 않을게요.`,
      noEmail: "sendm8은 리스트에 등록한 사람들에게 절대 메일을 보내지 않아요. 이 주소로 로그인하면 누가 등록했는지 보고, 사용하는 이메일 도구로 리스트를 내보낼 수 있어요.",
      footer: "등록 폼에 이 주소가 리스트 소유자로 적혀 있어서 이 메일을 한 번만 보내 드려요. 링크는 24시간 후 만료돼요.",
    },
    listSummary: {
      subject: (v: { total: number }) => `sendm8 리스트: ${newSignUps(v.total)}`,
      preheader: (v: { total: number }) => `지난 24시간 동안 ${newSignUps(v.total)}이 들어왔어요.`,
      heading: (v: { total: number }) => `${newSignUps(v.total)}이 있어요.`,
      intro: "지난 24시간 동안 리스트가 이만큼 늘었어요.",
      growth: (v: { added: string; total: string }) => `새로 ${v.added}건, 전체 ${v.total}건`,
      open: "리스트 열기",
      unclaimed: (v: { email: string }) => `${v.email} 주소로 로그인하면 누가 등록했는지 보고 리스트를 내보낼 수 있어요. 무료예요.`,
      signIn: "로그인해서 리스트 보기",
      noEmail: "sendm8은 리스트에 등록한 사람들에게 절대 메일을 보내지 않아요. 리스트를 내보내서 사용하는 이메일 도구로 연락하세요.",
      footer: "하루에 한 번, 등록이 있는 날에만 보내 드려요.",
      /** A no-account list's footer link to turn its summaries off, and back on (page.listSummaries). */
      stop: "이 요약 메일 멈추기",
    },
    reminder: {
      subject: (v: { waiting: number; site: string | null }) => `아직 대기 중: ${on(v.site)}${messages(v.waiting)}`,
      preheader: (v: { waiting: number }) => `${messages(v.waiting)}이 기다리고 있어요. 확인하면 받아 볼 수 있어요. 다시 알려 드리는 건 이번 한 번뿐이에요.`,
      tag: "다시 알림",
      heading: "폼에 온 우편이 쌓이고 있어요.",
      lead: (v: { date: string; email: string; site: string | null; waiting: number }) =>
        `${v.date}에 ${v.email} 주소로 ${on(v.site)}폼 제출을 받을지 여쭤봤어요. 아직 답이 없고, ${messages(v.waiting)}이 기다리고 있어요.`,
      notYours: (v: { notMe: string }) => `본인 것이 아닌가요? 링크를 열고 '${v.notMe}'를 선택하면 폼이 완전히 중지돼요.`,
      footer: "이 폼에 대해 다시 알려 드리는 건 이번이 마지막이에요. 링크는 24시간 후 만료돼요.",
    },
    /** The one reminder for a no-account list whose confirmation went unanswered while people signed up. To the owner only. */
    reminderList: {
      subject: (v: { waiting: number; site: string | null }) => `아직 대기 중: ${on(v.site)}${signUps(v.waiting)}`,
      preheader: (v: { waiting: number }) => `지금까지 ${people(v.waiting)}이 등록했어요. 내 리스트가 맞는지 확인해 주세요. 다시 알려 드리는 건 이번 한 번뿐이에요.`,
      tag: "다시 알림",
      heading: "리스트가 아직 확인을 기다리고 있어요.",
      lead: (v: { date: string; email: string; site: string | null; waiting: number }) =>
        `${v.date}에 ${v.site ? `${v.site}의` : "어떤"} 등록 리스트가 ${v.email} 주소의 것인지 여쭤봤어요. 아직 답이 없고, 지금까지 ${people(v.waiting)}이 등록했어요.`,
      /** The number comes formatted for the language. */
      cap: (v: { limit: string }) => `확인하기 전까지 이 리스트에는 최대 ${v.limit}명까지만 등록할 수 있어요. 그다음에 등록하려는 사람에게는 나중에 다시 시도해 달라고 안내해요.`,
      notYours: (v: { notMe: string }) => `본인 것이 아닌가요? 링크를 열고 '${v.notMe}'를 선택해 주세요. 리스트를 중지하고 등록 내용을 삭제할게요.`,
      footer: "이 리스트에 대해 다시 알려 드리는 건 이번이 마지막이에요. 링크는 24시간 후 만료돼요.",
    },
    limit: {
      subject: (v: { site: string | null; used: number; limit: number; full: boolean }) =>
        v.full ? `${on(v.site)}폼이 월 한도에 도달했어요` : `${on(v.site)}폼이 무료 제출 ${v.limit}건 중 ${v.used}건을 사용했어요`,
      preheader: (v: { full: boolean }) =>
        v.full ? "새 제출이 거부되고 있어요. 로그인하면 한도가 늘어나요." : "한도가 다 차기 전에 로그인해서 한도를 늘리세요.",
      tag: (v: { used: number; limit: number; full: boolean }) => (v.full ? "한도 도달" : `${v.used}/${v.limit}건 사용`),
      heading: (v: { full: boolean }) => (v.full ? "폼이 월 한도에 도달했어요." : "폼이 인기를 끌고 있어요."),
      lead: (v: { site: string | null; used: number; limit: number; full: boolean }) =>
        v.full
          ? `${on(v.site)}sendm8 폼이 이번 달 무료 제출 ${v.limit}건을 모두 사용해서, 다음 달 1일이 되거나 로그인할 때까지 새 제출이 거부돼요.`
          : `${on(v.site)}sendm8 폼이 계정 없는 폼에 매달 주어지는 무료 제출 ${v.limit}건 중 ${v.used}건을 사용했어요. ${v.limit}건이 되면 새 제출이 거부돼요.`,
      fix: (v: { email: string; accountLimit: string }) =>
        `${v.email} 주소로 로그인하는 건 무료이고 1분이면 돼요(Google, GitHub 또는 메일로 받은 코드). 한도도 월 ${v.accountLimit}건으로 늘어나요. 폼은 모든 제출 내용과 검색, CSV 내보내기가 있는 대시보드로 옮겨지고, Discord, Slack, Telegram이나 webhook으로도 보낼 수 있어요.`,
      instant: (v: { perDay: number; hour: string }) =>
        `계정이 없으면 즉시 보내는 메일은 하루 ${v.perDay}통까지예요. 나머지는 ${v.hour}에 다이제스트 한 통으로 모아서 보내 드려요.`,
      button: "로그인하고 한도 늘리기",
      otherAddress: "그 주소로 로그인할 수 없나요? 아무 계정으로나 로그인한 다음 '설정 → 이메일 주소'에서 이 주소를 추가하세요. 인증이 끝나면 폼이 옮겨져요.",
      footer: "이 메일은 폼마다 한 달에 최대 두 번, 한도에 가까워졌을 때와 도달했을 때 보내요.",
    },
    spam: {
      subject: (v: { total: number }) => `${messages(v.total)}이 스팸함으로 들어갔어요`,
      headline: (v: { total: number }) => `이번 주에 ${messages(v.total)}이 스팸으로 분류됐어요.`,
      keptOut: (_v: { total: number }) => "받은편지함에는 들어가지 않게 막아 뒀어요.",
      check: (v: { total: number; borderline: number }) =>
        v.borderline === 0
          ? `${v.total === 1 ? "" : "모두 "}확실한 스팸으로 보였지만, 필터도 틀릴 수 있어요.`
          : v.borderline === 1
            ? `${v.total === 1 ? "" : "그중 1건은 "}판단이 애매했으니 한번 살펴보면 좋겠어요.`
            : `${v.borderline}건은 판단이 애매했으니 한번 살펴보면 좋겠어요.`,
      inSpam: (v: { n: number }) => `스팸 ${v.n}건`,
      closeCalls: (v: { n: number }) => pl(v.n, { other: `애매한 판정 ${v.n}건` }),
      reviewFolder: "이 폼의 스팸함 확인하기",
      reviewButton: "스팸 확인",
      unclaimed: (_v: { total: number }) => "이 이메일 주소로 로그인하면 내용을 확인하고, 진짜 메시지는 받은편지함으로 되돌릴 수 있어요.",
      signInButton: "로그인해서 확인",
      footer: (v: { days: number }) => `이 메일은 스팸이 들어왔을 때만, 일주일에 최대 한 번 보내요. 스팸은 ${v.days}일 동안 보관된 뒤 삭제돼요.`,
      notSpam: "스팸 아님",
      notSpamHint: "판정이 애매했던 메시지를 아래에 모았어요. 진짜 메시지가 있나요? ‘스팸 아님’ 링크를 누르면 받은편지함으로 옮겨지고 바로 전달돼요.",
    },
    accountLimit: {
      subject: (v: { form: string }) => `${v.form} 폼이 월 한도에 가까워졌어요`,
      preheader: "한도에 도달하면 다음 달 1일까지 새 제출은 거절돼요.",
      tag: "한도 임박",
      heading: "폼이 월 한도에 가까워졌어요.",
      lead: (v: { limit: string }) => `폼마다 달력 기준 한 달(UTC)에 ${v.limit}건의 제출을 받을 수 있어요. 이번 달 지금까지:`,
      row: (v: { form: string; used: string; limit: string }) => `${v.form}: ${v.used} / ${v.limit}건`,
      atCap: "한도에 도달하면 새 제출은 대기열에 쌓이지 않고 거절돼요. 방문자에게는 폼이 월 한도에 도달했다는 오류가 표시돼요. 횟수는 매월 1일에 다시 시작돼요.",
      fix: "스팸도 횟수에 포함돼요. 봇이 폼을 채우고 있다면 스팸함에서 확인할 수 있고, 폼 설정의 허니팟 필드, 캡차, 허용 사이트 목록으로 막을 수 있어요. 진짜 메시지이고 더 필요하다면 sendm8을 한도 없이 직접 호스팅할 수 있어요.",
      button: "스팸함 확인하기",
      footer: "이 메일은 한 달에 한 번까지만 보내요.",
    },
    needMore: {
      ask: "더 필요하세요?",
      tell: "어떤 추가 기능이 필요한지, 월 약 12달러를 낼 의향이 있는지 알려 주세요",
      subject: "sendm8 한도가 더 필요해요",
      need: "어떤 기능이 필요하세요? 방문자에게 자동 답장, sendm8 브랜드 표시 제거, 더 높은 한도. 아직 만들어진 기능은 없고, 지금 무료인 것은 계속 무료예요.",
      pay: "여기에 월 약 12달러를 낼 의향이 있으세요?",
    },
    storage: {
      subject: (v: { used: string; limit: string }) => `sendm8 파일 저장 공간: ${v.limit} 중 ${v.used} 사용`,
      tag: "저장 공간",
      heading: "파일 저장 공간이 차고 있어요.",
      lead: (v: { used: string; limit: string; account: boolean }) =>
        v.account
          ? `폼으로 업로드된 파일이 계정 저장 공간 ${v.limit} 중 ${v.used}만큼 사용하고 있어요.`
          : `폼으로 업로드된 파일이 계정 없는 폼의 저장 공간 ${v.limit} 중 ${v.used}만큼 사용하고 있어요.`,
      atCap: "공간이 가득 차도 메시지는 계속 들어오지만, 함께 보낸 파일은 저장되지 않아요.",
      fixAccount: "더 이상 필요 없는 메시지를 삭제하면 파일도 함께 삭제되어 공간이 확보돼요.",
      fixUnclaimed: (v: { email: string; accountLimit: string }) =>
        `${v.email} 주소로 무료로 로그인하면 새 파일은 계정 저장 공간 ${v.accountLimit}에 포함돼요. 거기서 오래된 메시지를 삭제해 파일 공간을 확보할 수도 있어요.`,
      buttonAccount: "내 폼 열기",
      buttonUnclaimed: "로그인",
      footer: "저장 공간이 80% 넘게 차 있는 동안 한 달에 한 번까지만 보내요.",
    },
    /** To a list's owner when it passes 80% of the most people it can hold, and again when it's full (pipeline/limit-warnings.ts). Numbers come formatted. */
    listCap: {
      subject: (v: { list: string; full: boolean }) => (v.full ? `${v.list} 리스트가 가득 찼어요` : `${v.list} 리스트가 거의 다 찼어요`),
      preheader: (v: { full: boolean }): string => (v.full ? "새 등록을 받지 않고 있어요." : "가득 차면 새 등록을 받지 않아요."),
      tag: (v: { count: string; limit: string; full: boolean }) => (v.full ? "가득 참" : `${v.count}/${v.limit}명`),
      heading: (v: { full: boolean }): string => (v.full ? "리스트가 가득 찼어요." : "리스트가 거의 다 찼어요."),
      lead: (v: { list: string; count: string; limit: string; full: boolean }) =>
        v.full
          ? `${v.list} 리스트에 ${v.limit}명이 등록해서, 받을 수 있는 최대 인원이 찼어요. 새 등록은 받지 않고 있어요. 등록하려는 사람에게는 리스트가 가득 찼다고 표시돼요.`
          : `${v.list} 리스트에 ${v.count}명이 등록했고, 최대 ${v.limit}명까지 받을 수 있어요. 그다음부터는 새 등록을 받지 않고, 등록하려는 사람에게는 리스트가 가득 찼다고 표시돼요.`,
      fixUnclaimed: (v: { email: string; accountLimit: string }) =>
        `${v.email} 주소로 무료로 로그인하면 리스트가 계정으로 옮겨져서 ${v.accountLimit}명까지 받을 수 있어요. 계정에서 누가 등록했는지 보고 리스트를 내보낼 수 있어요.`,
      fixAccount: "리스트를 내보낸 뒤 더 이상 리스트에 있을 필요가 없는 사람을 삭제하거나, 사용하는 이메일 도구로 리스트를 옮기세요. 더 큰 리스트가 필요하다면 sendm8을 한도 없이 직접 호스팅할 수 있어요.",
      buttonUnclaimed: "로그인하고 한도 늘리기",
      buttonAccount: "리스트 열기",
      footer: "이 메일은 리스트마다 한 달에 최대 두 번, 거의 찼을 때와 가득 찼을 때 보내요.",
    },
    digest: {
      subject: (v: { total: number }) => `sendm8 다이제스트: ${submissions(v.total)}`,
      preheader: (v: { total: number }) => `오늘 ${submissions(v.total)}이 들어왔어요.`,
      heading: (v: { total: number }) => `${submissions(v.total)}이 있어요.`,
      intro: "지난 다이제스트 이후 들어온 내용이에요.",
      more: (v: { n: number }) => `…그리고 ${v.n}건 더 있어요. 대시보드에서 확인하세요.`,
      noFields: "(항목 없음)",
      footer: "바로 받고 싶나요? 직접 Resend 키를 추가하면 즉시 메일을 무제한으로 보낼 수 있어요.",
      settings: "이메일 설정",
      instantCap: (v: { perDay: number }) =>
        `왜 요약 메일로 왔을까요? 하루 즉시 메일이 sendm8 공용 발신 서버의 일일 한도인 ${v.perDay}건에 도달해서, 나머지는 이 메일로 모아 보냈어요.`,
      instantCapFix: "직접 Resend 키를 등록하면 한도가 없어져요(대시보드의 ‘Email & BYOK’). Discord, Slack, Telegram, 웹훅에는 한도가 없어요.",
      instantCapFixUnclaimed: "무료로 로그인하면 한도를 없애 주는 Resend 키를 등록하거나, 한도가 없는 Discord, Slack, Telegram, 웹훅으로 모든 메시지를 받을 수 있어요.",
    },
    signInCode: {
      subject: (v: { code: string }) => `${v.code}: sendm8 로그인 코드`,
      preheader: (v: { minutes: number }) => `로그인 페이지에 입력하세요. 한 번, ${`${v.minutes}분`} 동안 쓸 수 있어요.`,
      heading: "로그인 코드",
      lead: (v: { email: string }) => `${v.email}(으)로 로그인하려면 sendm8 로그인 페이지에 이 코드를 입력하세요.`,
      codeLabel: "로그인 코드",
      expires: (v: { minutes: number }) => `한 번, ${`${v.minutes}분`} 동안 쓸 수 있어요.`,
      notYou: "요청한 적이 없나요? 이 메일은 무시하셔도 돼요. 코드 없이는 아무도 로그인할 수 없고, 코드는 저절로 만료돼요.",
      footer: "누군가 이 주소로 sendm8에 로그인하려고 해서 이 메일을 보냈어요.",
    },
    signInAttached: {
      subject: "sendm8 로그인",
      preheader: "이 주소는 sendm8 계정에 속해 있어서 로그인 코드를 받지 않아요.",
      heading: "평소처럼 로그인하세요.",
      lead: (v: { email: string }) => `누군가 ${v.email}의 sendm8 로그인 코드를 요청했어요. 이 주소는 sendm8 계정에 연결되어 있어서 코드를 보내지 않아요.`,
      fix: "그 계정에 평소 쓰던 방법으로 로그인하세요. 폼은 거기 있어요.",
      button: "로그인하러 가기",
      notYou: "요청한 적이 없나요? 이 메일은 무시하셔도 돼요. 바뀐 건 없어요.",
      footer: "누군가 이 주소로 sendm8에 로그인하려고 해서 이 메일을 보냈어요.",
    },
  },

  page: {
    languagePage: {
      title: "메일 언어",
      heading: "어떤 언어로 보내 드릴까요?",
      lead: (v: { email: string }) => `아직 계정에 연결되지 않은 폼에 대해 sendm8이 ${v.email} 주소로 보내는 메일의 언어를 선택해 주세요.`,
      saved: "저장했어요. 앞으로 이 언어로 보내 드릴게요.",
      none: "여기서 바꿀 건 없어요. 이 주소의 폼은 이미 계정에 연결되어 있고, 계정 메일은 지금은 영어로만 보내요.",
    },
    poweredBy: (v: { sendm8: string }) => `${v.sendm8} 제공`,
    language: "언어",
    back: (v: { host: string }) => `${v.host} 사이트로 돌아가기`,
    goBack: "돌아가기",
    expired: {
      title: "링크 만료",
      heading: "이 링크는 유통기한이 지났어요.",
      body: "확인 링크는 24시간 동안 한 번만 쓸 수 있어요. 더 최근에 받은 링크가 있다면 그 링크를 쓰세요. 다음 제출이 들어오면 새 링크를 보내 드려요.",
      resendBody: "확인 링크는 24시간 동안 유효해요. 같은 주소로 새 링크를 보내 드릴 수 있어요.",
      resend: "새 링크 받기",
      /** Instead of body, for a list's link. */
      listBody: "확인 링크는 24시간 동안 한 번만 쓸 수 있어요. 더 최근에 받은 링크가 있다면 그 링크를 쓰세요. 다음 등록이 들어오면 새 링크를 보내 드려요.",
    },
    resend: {
      title: "새 링크를 보냈어요",
      heading: "받은편지함을 확인해 주세요.",
      body: "같은 주소로 새 확인 링크를 보냈어요. 24시간 동안 유효해요. 몇 분이 지나도 오지 않으면 스팸함을 확인해 주세요.",
      failedTitle: "링크를 보내지 못했어요",
      failedHeading: "새 링크를 보내지 못했어요.",
      failedBody: "내일 다시 시도해 주세요. 또는 이 주소로 sendm8에 로그인하세요. 폼이 계정으로 옮겨지고 기다리던 메시지가 도착해요.",
      /** Instead of failedBody, for a list. */
      failedBodyList: "내일 다시 시도해 주세요. 또는 이 주소로 sendm8에 로그인하세요. 리스트가 지금까지 등록한 사람들과 함께 계정으로 옮겨져요.",
    },
    confirm: {
      title: "폼 제출 확인",
      heading: "제출 내용을 받아 보시겠어요?",
      lead: (v: { email: string }) => `웹사이트의 폼이 제출 내용을 ${v.email} 주소로 보내려고 해요.`,
      yes: "네, 받을게요",
      no: "제가 아니에요, 중지해 주세요",
    },
    confirmList: {
      title: "등록 리스트 확인",
      heading: "내 리스트가 맞나요?",
      lead: (v: { email: string }) => `웹사이트의 등록 폼이 ${v.email} 주소를 위해 등록자 리스트를 보관하고 있어요.`,
      yes: "네, 제 리스트예요",
    },
    confirmedList: {
      heading: "됐어요. 리스트가 활성화됐어요.",
      body: (v: { email: string }) =>
        `이제 이 리스트는 ${v.email} 주소의 것이에요. 등록이 있는 날에는 짧은 요약을 보내 드려요. sendm8은 리스트에 있는 사람들에게 절대 메일을 보내지 않아요.`,
      pitch:
        "이 이메일로 로그인하면 누가 등록했는지 보고, 요청한 사람을 삭제하고, 사용하는 이메일 도구에 맞게 리스트를 CSV로 내보낼 수 있어요. 무료예요. Google, GitHub 또는 이 주소로 보내 드리는 코드로 로그인하세요.",
      signIn: "로그인해서 리스트 보기",
    },
    declined: {
      title: "중지됨",
      heading: "완료. 중지했어요.",
      body: (v: { email: string }) =>
        `이제 그 폼은 ${v.email} 주소로 아무것도 보낼 수 없고, 이 건으로 다시 메일을 보내지 않을게요. 대기 중이던 메시지는 삭제했어요.`,
    },
    /** Instead of declined.body when what stopped was a list, or forms and lists together. */
    declinedList: {
      body: (v: { email: string }) =>
        `그 등록 리스트는 중지됐어요. 더 이상 등록을 받지 않고, 이 건으로 ${v.email} 주소로 다시 메일을 보내지 않을게요. 지금까지 모인 등록 내용은 삭제했어요.`,
      mixedBody: (v: { email: string }) =>
        `그 폼과 등록 리스트는 중지됐고, 이 건으로 ${v.email} 주소로 다시 메일을 보내지 않을게요. 대기 중이던 메시지와 리스트에 모인 등록 내용은 삭제했어요.`,
    },
    unsubscribe: {
      title: "수신 거부",
      heading: "이 주소로 폼 제출 메일을 그만 보낼까요?",
      lead: (v: { email: string }) =>
        `sendm8이 폼으로 들어온 메시지를 더 이상 ${v.email} 주소로 보내지 않아요. 메시지는 계속 보관되고, 로그인한 뒤 폼 설정에서 메일을 다시 켤 수 있어요.`,
      stop: "메일 중지하기",
      done: "완료. 더 이상 제출 메일을 보내지 않아요.",
      doneBody: (v: { email: string }) =>
        `sendm8이 이제 폼 제출 내용을 ${v.email} 주소로 보내지 않아요. 제출 내용은 계속 보관돼요. 이 주소로 로그인하면 읽거나 메일을 다시 켤 수 있어요.`,
      stopForm: "이 폼을 중지할까요?",
      /** Instead of stopForm, when what waits for the address is a list. */
      stopList: "이 리스트를 중지할까요?",
    },
    /** The unsubscribe page once a no-account address has confirmed, when all it has are lists: what follows a list's confirmation is its daily summary. */
    unsubscribeList: {
      heading: "일일 요약 메일을 그만 받을까요?",
      lead: (v: { email: string }) =>
        `sendm8이 리스트에 등록한 사람 수를 매일 ${v.email} 주소로 알려 드리는 걸 멈춰요. 사람들은 계속 등록할 수 있고 리스트에 보관돼요. 이 주소로 로그인하면 요약 메일을 다시 켤 수 있어요.`,
      done: "완료. 더 이상 일일 요약 메일을 보내지 않아요.",
      doneBody: (v: { email: string }) =>
        `sendm8이 이제 일일 요약 메일을 ${v.email} 주소로 보내지 않아요. 사람들은 계속 등록할 수 있어요. 이 주소로 로그인하면 리스트를 보거나 요약 메일을 다시 켤 수 있어요.`,
    },
    verdict: {
      title: "스팸 여부",
      spamHeading: "이 메시지를 스팸으로 표시할까요?",
      spamLead: (v: { form: string }) => `${v.form}의 스팸함으로 옮겨져요. 같은 발신자가 이 폼으로 보내는 다음 메시지도 스팸으로 분류될 가능성이 높아져요.`,
      spam: "스팸으로 표시",
      notSpamHeading: "이 메시지를 받은편지함으로 옮길까요?",
      notSpamLead: (v: { form: string }) => `${v.form}의 스팸함에서 빠져나와요. 같은 발신자의 다음 메시지는 스팸으로 걸러질 가능성이 낮아져요.`,
      notSpam: "스팸 아님",
      spamDone: "스팸으로 표시했어요.",
      spamDoneBody: (v: { form: string }) => `이제 ${v.form}의 스팸함에 있어요.`,
      notSpamDone: "받은편지함으로 옮겼어요.",
      notSpamDoneBody: (v: { form: string }) => `이제 ${v.form}의 받은편지함에 있어요.`,
      delivering: "원래 받았어야 했던 대로 지금 보내 드릴게요.",
      undo: "실행 취소",
      stuckHeading: "이 메시지는 여기서 옮길 수 없어요.",
      stuckBody: "검토를 위해 보류 중이거나, 더 이상 받은편지함이나 스팸함에 없어요. 로그인해서 확인하세요.",
      expired: "메시지를 표시하는 링크는 한 달 동안 유효해요. 로그인해서 대시보드에서 옮겨 주세요.",
      signIn: "로그인",
    },
    formEmails: {
      title: "이 폼의 메일",
      stopHeading: (v: { form: string }) => `${v.form}의 메일을 멈출까요?`,
      stopLead: (v: { form: string; email: string }) => `sendm8이 ${v.form}에 들어온 메시지를 더 이상 ${v.email} 주소로 보내지 않아요. 메시지는 계속 보관되고, 다른 폼의 메일은 그대로 받으며, 이 링크로 언제든 메일을 다시 켤 수 있어요.`,
      stop: "이 폼의 메일 멈추기",
      offHeading: (v: { form: string }) => `${v.form}의 메일이 꺼져 있어요.`,
      offBody: (v: { email: string }) => `새 메시지는 계속 보관되고, 메일로만 보내지 않아요. ${v.email} 주소로 로그인하면 읽을 수 있어요. 마음이 바뀌었나요? 이 링크로 언제든 다시 켤 수 있어요.`,
      resume: "메일 다시 켜기",
      onHeading: (v: { form: string }) => `${v.form}의 메일을 다시 켰어요.`,
      onBody: (v: { email: string }) => `새 메시지가 다시 ${v.email} 주소로 전송돼요. 메일이 꺼져 있던 동안 들어온 메시지는 보내지 않았어요. 이 주소로 로그인해서 읽어 보세요.`,
      signIn: "로그인해서 메시지 읽기",
      claimedHeading: "이 폼은 이제 계정에 속해 있어요.",
      claimedBody: "로그인한 뒤 폼의 알림 설정에서 메일을 켜거나 끌 수 있어요.",
      settings: "알림 설정 열기",
    },
    /** A list summary's "Stop these summaries" link: one no-account list's daily summaries, off and back on (routes/unsubscribe.ts). */
    listSummaries: {
      title: "이 리스트의 일일 요약 메일",
      stopHeading: (v: { list: string }) => `${v.list}의 일일 요약 메일을 멈출까요?`,
      stopLead: (v: { list: string; email: string }) =>
        `sendm8이 ${v.list}에 등록한 사람 수를 매일 ${v.email} 주소로 알려 드리는 걸 멈춰요. 사람들은 계속 등록할 수 있고 리스트에 보관되며, 이 링크로 언제든 요약 메일을 다시 켤 수 있어요.`,
      stop: "이 요약 메일 멈추기",
      offHeading: (v: { list: string }) => `${v.list}의 일일 요약 메일이 꺼져 있어요.`,
      offBody: (v: { email: string }) =>
        `사람들은 계속 등록할 수 있고 리스트에 보관돼요. ${v.email} 주소로 로그인하면 누가 등록했는지 볼 수 있어요. 마음이 바뀌었나요? 이 링크로 언제든 다시 켤 수 있어요.`,
      resume: "요약 메일 다시 켜기",
      onHeading: (v: { list: string }) => `${v.list}의 일일 요약 메일을 다시 켰어요.`,
      onBody: (v: { email: string }) => `등록이 있는 날에는 다시 ${v.email} 주소로 요약 메일을 보내 드려요.`,
      claimedHeading: "이 리스트는 이제 계정에 속해 있어요.",
      claimedBody: "로그인한 뒤 리스트 설정에서 일일 요약 메일을 켜거나 끌 수 있어요.",
      dashboard: "대시보드 열기",
    },
    confirmed: {
      title: "확인됨",
      heading: "됐어요. 메일이 가고 있어요.",
      body: (v: { email: string }) => `이제 제출 내용이 ${v.email} 주소로 도착해요. 대기 중이던 것부터 보내 드릴게요.`,
      pitch:
        "이 이메일로 로그인하면 폼이 계정으로 옮겨져요. 모든 메시지를 한곳에 보관하고, 스팸함도 확인하고, 원하면 Discord, Slack, Telegram 알림도 받을 수 있어요. 무료예요. Google, GitHub 또는 이 주소로 보내 드리는 코드로 로그인하세요.",
      signIn: "로그인해서 메시지 보기",
    },
    goLive: {
      heading: "이제 하나만 남았어요: 웹사이트에 폼 넣기",
      body: "아직 웹사이트에서 온 메시지가 없어요. 폼을 이미 넣었다면 공개된 사이트에서 직접 메시지를 보내 확인해 보세요. 아직이라면 아래 내용을 사용 중인 AI 도구나 사이트를 만드는 분에게 전해 주세요.",
      html: "HTML로 폼 직접 추가하기",
    },
    openDashboard: {
      button: "대시보드 열기",
      note: (v: { email: string; minutes: number }) => `비밀번호 없이 ${v.email}(으)로 로그인해요. 버튼은 ${`${v.minutes}분`} 동안 쓸 수 있어요.`,
      pitch: "폼에는 무료 대시보드도 함께 있어요. 모든 메시지를 한곳에 보관하고, 스팸함을 확인하고, 원하면 Discord, Slack, Telegram으로 알림도 받을 수 있어요.",
      listPitch: "리스트에는 무료 대시보드도 함께 있어요. 누가 신청했는지 보고, 요청한 사람을 지우고, 리스트를 CSV로 내보내 내 이메일 도구에서 쓸 수 있어요.",
      signedInOther: (v: { email: string; current: string }) =>
        `${v.current}(으)로 로그인되어 있어요. ${v.email}의 폼과 리스트를 이 계정으로 가져오려면 '설정 → 이메일 주소'에서 이 주소를 추가하세요.`,
      attached: (v: { email: string }) => `${v.email}은(는) sendm8 계정에 속해 있어요. 그 계정에 평소 쓰던 방법으로 로그인하세요.`,
      title: "로그인",
      expiredHeading: "버튼이 만료됐어요.",
      expiredBody: "이 버튼은 확인 후 몇 분 동안 한 번만 쓸 수 있어요. 대신 GitHub, Google 또는 메일로 받은 코드로 로그인하세요.",
      attachedHeading: "평소처럼 로그인하세요.",
      signedInHeading: "다른 계정으로 로그인되어 있어요.",
      signIn: "로그인",
    },
    heardFrom: {
      title: "sendm8, 어떻게 알게 되셨나요?",
      oneTap: "선택 사항이에요. 한 번만 누르면 돼요.",
      choices: {
        search: "검색 엔진",
        ai_tool: "AI 도구(ChatGPT, Claude, Lovable…)",
        github: "GitHub",
        social: "소셜 미디어",
        friend: "친구나 동료",
        article: "블로그 글이나 기사",
        other: "기타",
      },
      thanks: "고마워요, 도움이 됐어요.",
      whichOne: "어느 것인가요?",
      optional: "(선택)",
      orTypeAnother: "또는 직접 입력",
      anythingToAdd: "덧붙일 말이 있나요?",
      placeholderFriend: "누구에게 고마워하면 될까요?",
      placeholderAi: "어느 것인가요?",
      placeholderOther: "어떤 사이트, 글, 사람인가요?",
      save: "저장",
      saved: "저장됨",
      expiredHeading: "이 질문은 마감되었어요.",
      expiredBody: "확인 후 몇 분 동안 한 번만 답할 수 있어요. 확인한 내용은 그대로 작동해요.",
    },
    challenge: {
      title: "간단한 확인",
      heading: "간단한 확인이에요.",
      lead: (v: { form: string }) => `${v.form}에 보낼 메시지가 준비됐어요. 사람인지만 확인할게요.`,
      noScript: "이 확인에는 JavaScript가 필요해요. JavaScript를 켜고 새로고침해 주세요.",
      send: "메시지 보내기",
      tooMany: "시도 횟수가 너무 많아요. 1분 후에 다시 시도해 주세요.",
      unavailable: "지금은 확인을 진행할 수 없었어요. 다시 시도해 주세요.",
      failed: "확인을 통과하지 못했어요. 다시 시도해 주세요.",
      expiredTitle: "링크 만료",
      expiredHeading: "이 확인은 만료됐어요.",
      expiredBody: "폼으로 돌아가서 메시지를 다시 보내 주세요.",
    },
    ownForm: {
      title: "폼으로 스팸이 오나요?",
      heading: "폼으로 스팸이 오고 있나요?",
      lead: "이 링크는 폼으로 온 메시지를 알리는 sendm8 메일에 있던 링크예요. 악용 신고는 폼을 작성한 사람이 아니라 폼 자체를 신고하는 거라서, 스팸을 막아 주지는 않아요.",
      fix: "이 메일을 받는 주소로 로그인하세요. 무료이고, 폼과 스팸함을 바로 볼 수 있어요. 스팸을 스팸함으로 옮기면 다음번엔 그 발신자를 더 빨리 걸러 내요. 이 메일을 하루 한 번 요약으로 받거나 끌 수도 있어요.",
      signIn: "로그인해서 정리하기",
      misused: "폼 자체가 피싱, 사기 같은 악용에 쓰이고 있나요?",
      report: "폼 신고하기",
    },
    error: {
      title: "제출되지 않음",
      heading: "전송되지 않았어요.",
      slowDown: "잠깐만요.",
      /** Instead of title, for a sign-up to a list. */
      listTitle: "등록되지 않음",
    },
  },

  visitor: {
    rate_limited: "잠깐만요, 제출이 너무 많아요. 1분 후에 다시 시도해 주세요.",
    form_not_found: "존재하지 않는 폼이에요. 폼의 action URL을 확인해 주세요.",
    form_disabled: "이 폼은 비활성화됐어요.",
    form_paused: "이 폼은 지금 제출을 받지 않고 있어요.",
    origin_not_allowed: "이 폼은 이 웹사이트에서 보낸 제출을 받지 않아요.",
    blocked: "이 제출은 차단됐어요.",
    site_blocked: "이 웹사이트에서의 제출이 차단되었습니다.",
    new_endpoints_paused: "새 이메일 엔드포인트가 일시 중지되어 이 메시지는 전송되지 않았습니다. 나중에 다시 시도해 주세요.",
    domain_bouncing: "오늘 이 주소의 도메인으로 보낸 이메일이 계속 반송되어, 이 도메인의 새 이메일 엔드포인트는 UTC 자정까지 일시 중지되었고 이 메시지는 전송되지 않았습니다. 주소가 맞는지 확인하거나 내일 다시 시도해 주세요.",
    quota_exceeded: "이 폼은 월 제출 한도에 도달했어요.",
    captcha_unavailable: "지금은 캡차를 확인할 수 없었어요. 다시 시도해 주세요.",
    captcha_failed: "캡차를 완료한 후 다시 시도해 주세요.",
    too_many_new_forms: "지금은 새 폼 엔드포인트가 너무 많아요. 내일 다시 시도해 주세요.",
    tor_not_allowed: "이 폼은 Tor를 거친 제출을 받지 않아요. Tor 없이 다시 보내 주세요.",
    unconfirmed_forms_waiting: "이 이메일 주소에는 이미 확인을 기다리는 새 폼이 있어요. 보내 드린 이메일의 링크로 먼저 확인하거나(스팸함도 확인해 주세요) 이 주소로 sendm8에 로그인한 뒤 다시 시도해 주세요.",
    new_forms_paused: "지난 한 시간 동안 sendm8에서 새 이메일 엔드포인트가 너무 많이 만들어져서 새로 만드는 것을 잠시 멈췄어요. 한 시간 뒤에 다시 시도하거나, sendm8에 로그인해 지금 바로 폼을 만들어 주세요.",
    inbox_declined: "이 이메일 주소의 주인이 폼 제출 내용을 보내지 말라고 요청했어요. 본인이라면 이 주소로 sendm8에 로그인해 폼을 설정해 주세요.",
    internal_error: "저희 쪽에 문제가 생겼어요. 다시 시도해 주세요.",
    invalid_email: "올바른 이메일 주소를 입력해 주세요.",
    list_not_found: "존재하지 않는 등록 리스트예요. 폼의 action URL을 확인해 주세요.",
    list_paused: "이 리스트는 지금 등록을 받지 않고 있어요.",
    list_full: "이 리스트는 가득 차서 새 등록을 받지 않아요.",
    list_waiting: "새로 만든 리스트라서 소유자가 확인하기 전까지는 더 등록할 수 없어요. 나중에 다시 시도해 주세요.",
    email_required: "이메일 주소를 입력해 주세요.",
    disposable_email: (v: { domain: string }) => `계속 쓸 주소를 입력해 주세요. ${v.domain} 주소는 임시 주소예요.`,
    payload_too_large: (v: { size: string }) => `제출은 ${v.size}까지만 가능해요.`,
    field_too_large: (v: { field: string; size: string }) => `'${v.field}' 항목이 너무 길어요(최대 ${v.size}).`,
    file_too_large: (v: { file: string; size: string }) => `'${v.file}' 파일이 너무 커요. 파일은 ${v.size}까지 올릴 수 있어요.`,
    too_many_files: (v: { n: number }) => `파일은 ${v.n}개까지 제출할 수 있어요.`,
  },

  /** The same refusals on a list's endpoint (`/l/`), worded for a sign-up. Codes not here read as in `visitor`. */
  visitorList: {
    rate_limited: "잠깐만요, 등록이 너무 많아요. 1분 후에 다시 시도해 주세요.",
    origin_not_allowed: "이 리스트는 이 웹사이트에서 보낸 등록을 받지 않아요.",
    blocked: "이 등록은 차단됐어요.",
    site_blocked: "이 웹사이트에서의 등록이 차단됐어요.",
    tor_not_allowed: "이 리스트는 Tor를 거친 등록을 받지 않아요. Tor 없이 다시 시도해 주세요.",
    new_endpoints_paused: "새 리스트가 일시 중지되어 등록되지 않았어요. 나중에 다시 시도해 주세요.",
    domain_bouncing: "오늘 이 리스트 주인의 도메인으로 보낸 이메일이 계속 반송되어, 이 도메인의 새 리스트는 UTC 자정까지 일시 중지되었고 등록되지 않았어요. 내일 다시 시도해 주세요.",
    too_many_new_forms: "지금은 새 폼과 리스트가 너무 많아서 이 새 리스트를 아직 시작할 수 없고, 등록되지 않았어요. 내일 다시 시도해 주세요.",
    new_forms_paused: "지난 한 시간 동안 sendm8에서 새 폼과 리스트가 너무 많이 만들어져서 새로 만드는 것을 잠시 멈췄고, 등록되지 않았어요. 한 시간 뒤에 다시 시도하거나, sendm8에 로그인해 지금 바로 리스트를 만들어 주세요.",
    unconfirmed_forms_waiting: "이 이메일 주소에는 이미 확인을 기다리는 새 폼이나 리스트가 있어요. 보내 드린 이메일의 링크로 먼저 확인하거나(스팸함도 확인해 주세요) 이 주소로 sendm8에 로그인한 뒤 다시 시도해 주세요.",
    inbox_declined: "이 이메일 주소의 주인이 등록 리스트를 보관하지 말라고 요청했어요. 본인이라면 이 주소로 sendm8에 로그인해 리스트를 설정해 주세요.",
    payload_too_large: (v: { size: string }) => `등록은 ${v.size}까지만 가능해요.`,
  },

  thanks: {
    language: "언어",
    title: "감사합니다",
    titleNamed: "감사합니다 · {name}",
    sent: "메시지 전송됨",
    headingStrong: "감사합니다.",
    heading: "메시지가 전달되고 있어요.",
    body: "사이트 운영자에게 전달했어요. 답장이 필요하면 입력하신 연락처로 연락할 거예요.",
    bodyNamed: "{name}에게 전달했어요. 답장이 필요하면 입력하신 연락처로 연락할 거예요.",
    pendingHeading: "메시지가 저장됐어요.",
    pending: "새로 만든 폼이라서, 사이트 운영자가 이메일 주소를 확인하는 대로 메시지가 전달돼요.",
    ownerSent: "이 폼의 운영자이신가요? 확인 링크를 이메일로 보내드렸어요. 받은편지함과 스팸함을 확인해 주세요.",
    ownerSending: "이 폼의 운영자이신가요? 확인 링크를 이메일로 보내드리고 있어요. 받은편지함과 스팸함을 확인해 주세요.",
    listSent: "등록 완료",
    listHeading: "리스트에 등록됐어요.",
    listBody: "등록해 주셔서 감사합니다.",
    listBodyNamed: "{name}에 등록해 주셔서 감사합니다.",
    listPosition: "{n}번째로 등록하셨어요.",
    listOwnerSent: "이 리스트의 운영자이신가요? 확인 링크를 이메일로 보내드렸어요. 받은편지함과 스팸함을 확인해 주세요.",
    listOwnerSending: "이 리스트의 운영자이신가요? 확인 링크를 이메일로 보내드리고 있어요. 받은편지함과 스팸함을 확인해 주세요.",
    back: "돌아가기",
    backTo: "{host} 사이트로 돌아가기",
    received: "{time} 접수",
    justNow: "방금",
    ref: "참조 번호",
    poweredBy: "{sendm8} 제공",
    report: "악용 신고",
  },
};
