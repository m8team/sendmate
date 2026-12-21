import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('ko');

export const rack: AppMessages['rack'] = {
  title: '폼',
  newForm: '새 폼',
  formCount: (v: { n: number }) => pl(v.n, { other: `폼 ${v.n}개` }),
  formCountUnread: (v: { n: number; unread: string }) => pl(v.n, { other: `폼 ${v.n}개 · 읽지 않음 ${v.unread}건` }),
  loadFailed: '폼을 불러오지 못했어요',

  table: {
    label: '내 폼',
    colForm: '폼',
    colUnread: '읽지 않음',
    colMonth: '이번 달',
    colLast: '최근 제출',
    colEndpoint: '엔드포인트',
    emptyTitle: '아직 폼이 없어요',
    emptyBody: '폼을 만들어 엔드포인트를 받은 다음, 사이트의 폼을 그 주소로 연결하세요.',
    monthlyLimit: (v: { limit: string }) => `폼마다 한 달에 ${v.limit}건의 제출을 받을 수 있어요.`,
    listsElsewhere: '리스트는 ‘리스트’ 메뉴에 있어요',
  },

  row: {
    pending: (v: { address: string }) => `${v.address} 주소로 보낸 메일에서 확인을 눌러야 전달이 시작돼요.`,
    pendingNoAddress: '그 주소로 보낸 메일에서 확인을 눌러야 전달이 시작돼요.',
    paused: '다시 시작할 때까지 새 제출은 거부돼요.',
    disabled: '제출을 받지 않아요.',
    disabledFlag: (v: { flag: string }) => `제출을 받지 않아요(${v.flag}).`,
    unreadSuffix: ' 읽지 않음',
    monthSuffix: ' (이번 달)',
    noneYet: '아직 없음',
    copyEndpoint: '엔드포인트 복사',
    copyEndpointFor: (v: { name: string }) => `${v.name} 폼의 엔드포인트 복사`,
    endpointCopied: '엔드포인트를 복사했어요',
  },

  otherAddress: {
    title: '여기 있어야 할 폼이 안 보이나요?',
    sent: (v: { email: string }) => `${v.email} 주소로 링크를 보냈어요. 링크를 클릭하면 그 주소로 보내는 폼이 모두 여기로 옮겨져요.`,
    body: (v: { email: string }) =>
      `URL에 주소를 넣어 만든 폼(<code>/f/hello@yourbusiness.com</code> 같은)은 그 주소의 것이에요. 지금은 ${v.email} 계정으로 로그인되어 있어요. 다른 주소를 추가하면 그 주소의 폼을 여기로 가져올 수 있어요.`,
    inputLabel: '폼이 보내는 주소',
    send: '링크 보내기',
    sending: '보내는 중…',
    invalid: '폼이 보내는 이메일 주소를 입력해 주세요.',
  },

  heardFrom: {
    title: 'sendm8, 어떻게 알게 되셨나요?',
    sub: '질문 하나, 딱 한 번만 물어볼게요. 어떤 게 효과가 있는지 아는 데 도움이 돼요.',
    thanks: '고마워요, 도움이 됐어요.',
    choices: {
      search: '검색 엔진',
      ai_tool: 'AI 도구(ChatGPT, Claude, Lovable…)',
      github: 'GitHub',
      social: '소셜 미디어',
      friend: '친구나 동료',
      article: '블로그 글이나 기사',
      other: '기타',
      skipped: '질문 건너뜀',
    },
    whichOne: '어느 것인가요?',
    optional: '(선택)',
    orTypeAnother: '또는 직접 입력',
    anythingToAdd: '덧붙일 말이 있나요?',
    placeholderFriend: '누구에게 고마워하면 될까요?',
    placeholderAi: '어느 것인가요?',
    placeholderOther: '어떤 사이트, 글, 사람인가요?',
    skip: '건너뛰기',
  },
};
