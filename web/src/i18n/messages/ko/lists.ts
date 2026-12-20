import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('ko');

export const lists: AppMessages['lists'] = {
  newList: '새 리스트',

  rack: {
    title: '리스트',
    sub: '대기자 명단과 뉴스레터 등록이에요. sendm8이 보관하지만, 리스트에 있는 사람들에게 절대 메일을 보내지 않아요.',
    label: '내 리스트',
    colList: '리스트',
    colPeople: '인원',
  },

  create: {
    title: '새 리스트',
    sub: '대기자 명단이나 뉴스레터 등록란이에요. 사람들이 사이트에서 등록하면 sendm8이 리스트를 보관하고, 리스트를 내보내서 사용하는 이메일 도구로 연락하면 돼요.',
    nameLabel: '이름',
    namePlaceholder: '출시 대기자 명단',
    create: '리스트 만들기',
    creating: '만드는 중…',
  },

  page: {
    title: '리스트',
    pageTitle: (v: { name: string }) => `${v.name} · 리스트`,
    count: (v: { n: number; count: string }) => pl(v.n, { other: `리스트에 ${v.count}명` }),
    exportCsv: 'CSV 내보내기',
  },

  noEmail: {
    title: 'sendm8은 이 리스트에 있는 사람들에게 절대 메일을 보내지 않아요',
    body: '리스트를 내보내서 사용하는 이메일 도구로 연락하고, 수신 거부도 그 도구에서 처리하세요. 누군가 삭제를 요청하면 여기서도 삭제하세요.',
  },

  state: {
    pendingBody: (v: { address: string }) =>
      `${v.address} 주소로 링크를 보냈어요. 링크를 클릭할 때까지 등록은 저장되지만, 리스트는 몇 건만 받을 수 있어요.`,
    pausedTitle: '등록이 일시 중지됐어요',
    pausedBody: '등록하려는 사람은 거부돼요. 리스트에서 삭제되는 사람은 없어요.',
    openSettings: '설정에서 다시 시작',
    disabledTitle: '이 리스트는 꺼져 있어요',
    disabledBody: (v: { flag: string | null }) => `등록을 받지 않아요${v.flag ? `(${v.flag})` : ''}.`,
  },

  setup: {
    title: '사이트에 추가하기',
    intro: '폼의 <code>action</code>을 이 엔드포인트로 지정하세요. <code>email</code> 필드가 있어야 하고, <code>name</code>을 비롯한 다른 필드도 함께 저장돼요.',
    endpoint: '엔드포인트',
    snippetButton: '대기자 명단에 등록하기',
    snippetCopied: 'HTML을 복사했어요',
    countNote: (v: { url: string }) => `등록한 사람 수를 보여 주려면 <code>${v.url}</code>을 가져오세요.`,
  },

  people: {
    title: '등록자',
    search: '주소로 검색',
    colEmail: '이메일',
    colName: '이름',
    colSignedUp: '등록일',
    colSource: '등록한 곳',
    colActions: '작업',
    consent: (v: { text: string }) => `동의한 내용: “${v.text}”`,
    loading: '리스트의 등록자를 불러오는 중',
    empty: '아직 등록한 사람이 없어요.',
    noMatches: (v: { q: string }) => `리스트에 “${v.q}” 검색어가 포함된 주소가 없어요.`,
    loadFailed: '리스트의 등록자를 불러오지 못했어요',
    loadMore: '더 불러오기',
    removeLabel: (v: { email: string }) => `${v.email} 삭제`,
    confirmRemove: (v: { email: string }) => `리스트에서 ${v.email} 주소를 삭제할까요? 되돌릴 수 없어요.`,
    removed: (v: { email: string }) => `${v.email} 주소를 삭제했어요`,
    removeFailed: (v: { error: string }) => `삭제하지 못했어요: ${v.error}`,
  },

  removeAddress: {
    title: '주소 삭제',
    desc: '수신 거부와 개인정보 삭제 요청용이에요. 표기 방식과 관계없이 이 주소로 등록한 사람을 모두 삭제해요.',
    label: '이메일 주소',
    submit: '삭제',
    working: '삭제 중…',
    invalid: '이메일 주소를 입력해 주세요.',
    removed: (v: { n: number; email: string }) => pl(v.n, { other: `${v.email} 주소로 된 등록 ${v.n}건을 삭제했어요.` }),
    none: (v: { email: string }) => `리스트에 ${v.email} 주소로 등록한 사람이 없어요.`,
  },

  summary: {
    sub: '이 리스트에 관해 sendm8이 보내 드리는 메일이에요.',
    title: '일일 요약 메일',
    desc: (v: { time: string }) =>
      `등록이 있는 날 ${v.time}쯤 몇 명이 등록했는지 알려 드려요. 이 메일은 나에게만 가고, 리스트에 있는 사람들에게는 절대 가지 않아요.`,
  },

  spamSub: '허니팟 필드와 내 Turnstile 위젯이 봇의 등록을 막아요.',

  danger: {
    resume: '등록 다시 시작',
    pause: '등록 일시 중지',
    tagActive: '등록 받는 중',
    locked: '지금은 여기서 이 리스트의 상태를 바꿀 수 없어요.',
    pausedDesc: '다시 시작할 때까지 새 등록은 거부돼요.',
    activeDesc: '등록 받기를 멈춰요. 리스트에서 삭제되는 사람은 없어요.',
    resumed: '등록을 다시 시작했어요.',
    paused: '등록을 일시 중지했어요. 새 등록은 거부돼요.',
    exportTitle: '리스트 내보내기',
    exportDesc: (v: { n: number; count: string }) => pl(v.n, { other: `등록자 ${v.count}명 전체를 CSV로 내보내요.` }),
    deleteTitle: '이 리스트 삭제',
    deleteDesc: (v: { n: number; count: string }) => pl(v.n, { other: `리스트와 등록자 ${v.count}명을 삭제해요. 되돌릴 수 없어요.` }),
    deleteForm: '리스트 삭제',
  },
};
