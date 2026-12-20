import type { AppMessages } from '../en';

export const shell: AppMessages['shell'] = {
  rail: {
    label: '대시보드',
    sections: '대시보드 섹션',
    openMenu: '메뉴 열기',
    closeMenu: '메뉴 닫기',
    forms: '폼',
    newForm: '새 폼',
    settings: '설정',
    admin: '관리자',
    emailsToday: '오늘 보낸 메일',
    ownKey: '내 키 · ∞',
    signOut: '로그아웃',
    noForms: '아직 폼이 없어요.',
    noLists: '아직 리스트가 없어요.',
    loadFailed: '폼을 불러오지 못했어요.',
    listsLoadFailed: '리스트를 불러오지 못했어요.',
    inbox: '받은편지함',
    formSettings: '설정',
    unread: (v: { n: number; more: boolean }) => `읽지 않음 ${v.n}건${v.more ? ' 이상' : ''}`,
  },
  breadcrumb: '탐색 경로',
  language: '언어',
  languageSaveFailed: '언어를 저장하지 못했어요. 이 브라우저에서만 바뀌었어요.',
};
