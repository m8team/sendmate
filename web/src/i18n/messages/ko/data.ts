import { plural } from '@sendm8/shared/i18n';
import type { AppMessages } from '../en';

const pl = plural('ko');

export const data: AppMessages['data'] = {
  spamReason: {
    aiSure: (v: { pct: number }) => `AI 재확인: ${v.pct}% 확률로 스팸`,
    ai: 'AI 재확인 결과 스팸으로 보임',
    links: (v: { n: number }) => pl(v.n, { other: `메시지 하나에 링크 ${v.n}개` }),
    linksMany: '메시지 하나에 링크가 너무 많음',
    phrases: (v: { n: number }) => pl(v.n, { other: `알려진 스팸 문구 ${v.n}개` }),
    phrasesMany: '알려진 스팸 문구 여러 개',
    markupLinks: 'HTML이나 BBCode로 쓴 링크(스팸 봇이 즐겨 쓰는 방식)',
    urlOnly: '메시지가 링크 하나뿐임',
    disposable: '일회용 이메일 서비스에서 보냄',
    disposableFrom: (v: { domain: string }) => `일회용 이메일 서비스에서 보냄(${v.domain})`,
    gibberish: '키보드를 마구 두드린 것 같은 메시지',
    noBrowser: '스크립트로 전송됨: 브라우저도, 출발 페이지도 없음',
    honeypot: '숨겨진 허니팟 필드가 채워져 있음',
    sensitive: '비밀번호나 카드 정보를 수집하는 것 같은 항목이 있음',
    sensitiveField: (v: { field: string }) => `비밀번호나 카드 정보를 수집하는 것 같은 항목이 있음('${v.field}')`,
    phishingLure: '피싱으로 보이는 내용: 계정 문제와 확인 링크',
    walletAddress: '암호화폐 지갑 주소가 들어 있음',
    botSender: '다른 폼에서 봇으로 감지된 주소에서 보냄',
    sameText: '같은 내용으로 몇 분 사이에 새 폼이 여러 개 열림',
    formFlagged: '폼이 검토 대상으로 지정됨',
    marketplacePhish: '중고거래 사기로 보이는 내용: ‘상품이 판매됐어요’와 대금 수령 링크',
    leadgenSender: '영업 메일을 대량으로 보내는 데 쓰이는 도메인에서 보냄',
    placeholderPhone: '알려진 스팸 봇이 입력하는 가짜 전화번호가 있음',
    generatedCompany: '회사 이름이 봇이 지어낸 것으로 보임',
    botLead: '알려진 폼 봇이 쓰는 지어낸 정보로 채워져 있음',
    botCompany: '알려진 폼 봇처럼 회사 이름에 유명 브랜드를 적음',
    botName: '알려진 폼 봇처럼 이름과 성을 붙여 씀',
    other: '자동 검사 중 하나에서 감지됨',
  },
  deliveryError: {
    recipient_removed: '계정에서 이 주소가 삭제됨',
    channel_disabled: '다이제스트가 나가기 전에 채널이 꺼짐',
    recipient_unverified: '주소가 아직 인증되지 않음',
    byok_key_rejected: 'Resend가 API 키를 거부해서 다이제스트로 보낼 예정',
    instant_limit_reached: '오늘 즉시 메일을 다 써서 다이제스트로 보낼 예정',
    channel_type_unsupported: '이 폼에서 지원하지 않는 채널 유형',
  },
  removedChannel: '삭제된 채널',
  request: {
    serverError: '저희 쪽에 문제가 생겼어요. 잠시 후 다시 시도해 주세요.',
    failed: '잘 안 됐어요. 다시 시도해 주세요.',
    network: 'sendm8에 연결할 수 없었어요. 인터넷 연결을 확인하고, 광고 차단기가 요청을 막고 있지 않은지 확인한 다음 다시 시도해 주세요.',
    networkShort: 'sendm8에 연결할 수 없었어요. 인터넷 연결을 확인하고 다시 시도해 주세요.',
    badResponse: '서버에서 이해할 수 없는 응답이 왔어요. 다시 시도해 주세요.',
  },
};
