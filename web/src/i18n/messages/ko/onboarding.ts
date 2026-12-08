import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('ko');

export const onboarding: AppMessages['onboarding'] = {
  title: '새 폼',
  crumbForms: '폼',
  heading: '새 폼',
  sub: '이름을 정하고, 제출을 보낼 곳을 고른 다음, 사이트에 코드 조각을 넣으세요.',

  step: {
    open: '열기',
    editName: '이름 편집',
    editDestinations: '보낼 곳 편집',
    openSnippet: '코드 조각 열기',
    continue: '계속',
  },

  name: {
    heading: '이름 정하기',
    label: '폼 이름',
    placeholder: '포트폴리오 문의',
    hint: '나만 볼 수 있어요.',
    creating: '만드는 중…',
    required: '이름을 지어 주세요. 목록에서 알아볼 수 있으면 뭐든 좋아요.',
    tooLong: (v: { max: number }) => pl(v.max, { other: `${v.max}자 이내로 써 주세요. 라벨에 들어가야 하거든요.` }),
  },

  destinations: {
    heading: '제출을 보낼 곳',
    intro: '제출은 항상 받은편지함에 들어가요. 다른 곳으로도 받고 싶다면 추가하세요. 나중에 바꿀 수 있어요.',
    otherChannels: '다른 채널',
    optional: '(선택)',
    notVerified: '{email} 주소는 아직 인증되지 않았어요. 인증되면 메일이 가기 시작해요.',
    errorTitle: '아직 다 설정되지 않았어요',
    emailFailed: (v: { error: string }) => `이메일: ${v.error}`,
    channelFailed: (v: { channel: string; error: string }) => `${v.channel}: ${v.error}`,
  },

  email: {
    name: '이메일',
    sub: '제출 1건당 메일 1통',
    sendTo: '받는 주소',
    notVerified: '인증 안 됨',
    pendingLabel: (v: { email: string }) => `${v.email}, 인증 대기 중`,
    different: '다른 주소',
    newLabel: '새 주소',
    placeholder: 'hello@yourdomain.com',
    newHint: '이 주소로 인증 링크를 보내 드려요.',
    required: '어느 주소로 보낼까요?',
    invalid: '이메일 주소가 조금 이상해요. 오타가 없는지 확인해 주세요.',
    alreadyVerified: '좋은 소식이에요. 그 주소는 이미 인증됐어요. 위 목록에서 골라 주세요.',
  },

  channel: {
    webhookSub: '서명된 JSON POST',
    telegramSub: '봇 메시지',
    chatSub: 'Webhook 메시지',
    label: '라벨',
    webhookPlaceholder: 'Zapier, CRM…',
    telegramPlaceholder: '내 휴대폰',
    chatPlaceholder: '#form-submissions',
    botToken: '봇 토큰',
    chatId: 'Chat ID',
    endpointUrl: '엔드포인트 URL',
    webhookUrl: (v: { channel: string }) => `${v.channel} webhook URL`,
  },

  snippet: {
    heading: '사이트에 추가하기',
    intro: '엔드포인트가 준비됐어요. 폼의 <code>action</code> 값으로 쓰세요.',
    endpointCopied: '엔드포인트를 복사했어요',
    secretCopied: '서명 비밀 키를 복사했어요',
    snippetCopied: '코드 조각을 복사했어요',
    secretTitle: 'Webhook 서명 비밀 키를 지금 복사하세요',
    secretBody: '딱 한 번만 보여 드려요. 폼 설정에서 새로 발급할 수 있어요.',
    framework: '프레임워크',
    testTitle: '테스트 보내기',
    testBody: '고른 모든 곳으로 실제 제출을 하나 보내요.',
    sendTest: '테스트 보내기',
    sending: '보내는 중…',
    goToInbox: '받은편지함으로 가기',
    testInTransit: '테스트 제출 배송 중…',
    testFailed: (v: { error: string }) => `테스트가 전달되지 않았어요: ${v.error}`,
    testSent: (v: { tracking: string; list: string }) => `${v.tracking} 접수 완료. 다음 곳으로 보내는 중이에요: ${v.list}.`,
    listSeparator: ', ',
    yourInbox: '받은편지함',
    emailHeld: '이메일(주소를 인증할 때까지 보류)',
    testName: '테스트 메이트',
    testMessage: '안녕하세요! sendm8 설정 페이지에서 보낸 테스트 제출이에요.',
  },

  dest: {
    inbox: '대시보드 받은편지함',
    alwaysOn: '항상 켜짐',
    email: '이메일',
    addressToCome: '주소 입력 예정',
    awaitingVerification: '인증 대기 중',
    detailsToCome: '정보 입력 예정',
  },
};
