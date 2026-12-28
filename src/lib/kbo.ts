// KBO 10개 구단 시드 데이터
// 백엔드의 Club 데이터(clubId/name)를 보조하여 팀 컬러/마스코트/홈구장/주요 선수 등을 정적으로 제공한다.
// 백엔드 club 시드 순서:
//   1=LG, 2=두산, 3=키움, 4=SSG, 5=KT, 6=한화, 7=삼성, 8=롯데, 9=KIA, 10=NC

export type KboTeamId =
  | 'doosan'
  | 'lg'
  | 'kiwoom'
  | 'kt'
  | 'ssg'
  | 'lotte'
  | 'samsung'
  | 'kia'
  | 'hanwha'
  | 'nc';

export type KboPlayer = {
  name: string;
  position: string;
  number: number;
  hand: string;
  highlight?: string;
};

export type KboTeam = {
  id: KboTeamId;
  clubId: number;
  name: string;
  shortName: string;
  fullName: string;
  primary: string;
  secondary: string;
  accent: string;
  textOnPrimary: 'light' | 'dark';
  homeStadium: string;
  region: string;
  mascot: string;
  founded: number;
  championships: number;
  bannerUrl: string;
  logoEmoji: string;
  /** 외부 로고 이미지 URL (위키미디어). 실패 시 /teams/{id}.png → 모노그램 순으로 폴백 */
  logoUrl?: string;
  players: KboPlayer[];
};

export const KBO_TEAMS: KboTeam[] = [
  {
    id: 'lg',
    clubId: 1,
    name: 'LG',
    shortName: 'LG',
    fullName: 'LG 트윈스',
    primary: '#C30452',
    secondary: '#000000',
    accent: '#E11D6F',
    textOnPrimary: 'light',
    homeStadium: '잠실야구장',
    region: '서울',
    mascot: '럭키 & 스타',
    founded: 1990,
    championships: 3,
    bannerUrl:
      'https://images.unsplash.com/photo-1566577739112-5180d4bf9390?w=1600&q=70&auto=format&fit=crop',
    logoEmoji: '🧢',
    logoUrl: '/teams/lg.svg',
    players: [
      { name: '오스틴', position: '1B', number: 13, hand: '우투우타' },
      { name: '문보경', position: '3B', number: 22, hand: '우투좌타' },
      { name: '임찬규', position: 'P', number: 1, hand: '우투우타' },
    ],
  },
  {
    id: 'doosan',
    clubId: 2,
    name: '두산',
    shortName: '두산',
    fullName: '두산 베어스',
    primary: '#13294B',
    secondary: '#C41230',
    accent: '#1B3A6B',
    textOnPrimary: 'light',
    homeStadium: '잠실야구장',
    region: '서울',
    mascot: '철웅이',
    founded: 1982,
    championships: 6,
    bannerUrl:
      'https://images.unsplash.com/photo-1508344928928-7165b67de128?w=1600&q=70&auto=format&fit=crop',
    logoEmoji: '🐻',
    logoUrl: '/teams/doosan.svg',
    players: [
      { name: '양석환', position: '1B', number: 53, hand: '우투우타' },
      { name: '김재환', position: 'OF', number: 32, hand: '좌투좌타' },
      { name: '곽빈', position: 'P', number: 26, hand: '우투우타' },
    ],
  },
  {
    id: 'kiwoom',
    clubId: 3,
    name: '키움',
    shortName: '키움',
    fullName: '키움 히어로즈',
    primary: '#570514',
    secondary: '#B07F35',
    accent: '#7B1A2C',
    textOnPrimary: 'light',
    homeStadium: '고척스카이돔',
    region: '서울',
    mascot: '동글이 & 텐드리',
    founded: 2008,
    championships: 0,
    bannerUrl:
      'https://images.unsplash.com/photo-1471295253337-3ceaaedca402?w=1600&q=70&auto=format&fit=crop',
    logoEmoji: '🦸',
    logoUrl: '/teams/kiwoom.svg',
    players: [
      { name: '김혜성', position: '2B', number: 7, hand: '우투좌타' },
      { name: '이주형', position: 'OF', number: 10, hand: '좌투좌타' },
      { name: '안우진', position: 'P', number: 21, hand: '우투우타' },
    ],
  },
  {
    id: 'ssg',
    clubId: 4,
    name: 'SSG',
    shortName: 'SSG',
    fullName: 'SSG 랜더스',
    primary: '#CE0E2D',
    secondary: '#FFB81C',
    accent: '#E11D2D',
    textOnPrimary: 'light',
    homeStadium: '인천SSG랜더스필드',
    region: '인천',
    mascot: '랜디 & 비키',
    founded: 2000,
    championships: 5,
    bannerUrl:
      'https://images.unsplash.com/photo-1540552965707-d83f5b88f3f1?w=1600&q=70&auto=format&fit=crop',
    logoEmoji: '🚀',
    logoUrl: '/teams/ssg.svg',
    players: [
      { name: '추신수', position: 'OF', number: 17, hand: '좌투좌타' },
      { name: '최정', position: '3B', number: 14, hand: '우투우타' },
      { name: '김광현', position: 'P', number: 29, hand: '좌투좌타' },
    ],
  },
  {
    id: 'kt',
    clubId: 5,
    name: 'KT',
    shortName: 'KT',
    fullName: 'KT 위즈',
    primary: '#000000',
    secondary: '#EB1C24',
    accent: '#1F1F1F',
    textOnPrimary: 'light',
    homeStadium: '수원KT위즈파크',
    region: '수원',
    mascot: '빅 & 위즈',
    founded: 2013,
    championships: 1,
    bannerUrl:
      'https://images.unsplash.com/photo-1542882051-21b2c10f4d40?w=1600&q=70&auto=format&fit=crop',
    logoEmoji: '🪄',
    logoUrl: '/teams/kt.svg',
    players: [
      { name: '강백호', position: '1B', number: 50, hand: '우투좌타' },
      { name: '문상철', position: '3B', number: 25, hand: '우투우타' },
      { name: '고영표', position: 'P', number: 17, hand: '우투우타' },
    ],
  },
  {
    id: 'hanwha',
    clubId: 6,
    name: '한화',
    shortName: '한화',
    fullName: '한화 이글스',
    primary: '#FC4E00',
    secondary: '#000000',
    accent: '#FF7B33',
    textOnPrimary: 'light',
    homeStadium: '한화생명이글스파크',
    region: '대전',
    mascot: '수리 & 위니',
    founded: 1986,
    championships: 1,
    bannerUrl:
      'https://images.unsplash.com/photo-1593766827228-8a4abce80a5b?w=1600&q=70&auto=format&fit=crop',
    logoEmoji: '🦅',
    logoUrl: '/teams/hanwha.svg',
    players: [
      { name: '문동주', position: 'P', number: 1, hand: '우투우타' },
      { name: '노시환', position: '3B', number: 8, hand: '우투우타' },
      { name: '채은성', position: 'OF', number: 9, hand: '우투우타' },
    ],
  },
  {
    id: 'samsung',
    clubId: 7,
    name: '삼성',
    shortName: '삼성',
    fullName: '삼성 라이온즈',
    primary: '#074CA1',
    secondary: '#C0C0C0',
    accent: '#1565C0',
    textOnPrimary: 'light',
    homeStadium: '대구삼성라이온즈파크',
    region: '대구',
    mascot: '블레오',
    founded: 1982,
    championships: 8,
    bannerUrl:
      'https://images.unsplash.com/photo-1531415074968-036ba1b575da?w=1600&q=70&auto=format&fit=crop',
    logoEmoji: '🦁',
    logoUrl: '/teams/samsung.svg',
    players: [
      { name: '구자욱', position: 'OF', number: 5, hand: '좌투좌타' },
      { name: '김지찬', position: '2B', number: 3, hand: '우투양타' },
      { name: '원태인', position: 'P', number: 16, hand: '우투우타' },
    ],
  },
  {
    id: 'lotte',
    clubId: 8,
    name: '롯데',
    shortName: '롯데',
    fullName: '롯데 자이언츠',
    primary: '#041E42',
    secondary: '#ED1C24',
    accent: '#0A2E61',
    textOnPrimary: 'light',
    homeStadium: '사직야구장',
    region: '부산',
    mascot: '누리 & 아라',
    founded: 1982,
    championships: 2,
    bannerUrl:
      'https://images.unsplash.com/photo-1473483414665-1e498dfe8be4?w=1600&q=70&auto=format&fit=crop',
    logoEmoji: '🌊',
    logoUrl: '/teams/lotte.svg',
    players: [
      { name: '전준우', position: 'OF', number: 8, hand: '우투우타' },
      { name: '윤동희', position: 'OF', number: 51, hand: '우투우타' },
      { name: '박세웅', position: 'P', number: 21, hand: '우투우타' },
    ],
  },
  {
    id: 'kia',
    clubId: 9,
    name: 'KIA',
    shortName: 'KIA',
    fullName: 'KIA 타이거즈',
    primary: '#EA0029',
    secondary: '#06141F',
    accent: '#F71735',
    textOnPrimary: 'light',
    homeStadium: '광주-기아챔피언스필드',
    region: '광주',
    mascot: '호걸이',
    founded: 1982,
    championships: 12,
    bannerUrl:
      'https://images.unsplash.com/photo-1567427017947-545c5f8d16ad?w=1600&q=70&auto=format&fit=crop',
    logoEmoji: '🐯',
    logoUrl: '/teams/kia.svg',
    players: [
      { name: '김도영', position: '3B', number: 5, hand: '우투우타' },
      { name: '나성범', position: 'OF', number: 47, hand: '우투좌타' },
      { name: '양현종', position: 'P', number: 54, hand: '좌투좌타' },
    ],
  },
  {
    id: 'nc',
    clubId: 10,
    name: 'NC',
    shortName: 'NC',
    fullName: 'NC 다이노스',
    primary: '#1D467C',
    secondary: '#C8A464',
    accent: '#2A5B98',
    textOnPrimary: 'light',
    homeStadium: '창원NC파크',
    region: '창원',
    mascot: '단디 & 쎄리',
    founded: 2011,
    championships: 1,
    bannerUrl:
      'https://images.unsplash.com/photo-1599981049943-37d83b50edd3?w=1600&q=70&auto=format&fit=crop',
    logoEmoji: '🦖',
    logoUrl: '/teams/nc.svg',
    players: [
      { name: '박민우', position: '2B', number: 2, hand: '우투좌타' },
      { name: '손아섭', position: 'OF', number: 31, hand: '우투좌타' },
      { name: '구창모', position: 'P', number: 59, hand: '좌투좌타' },
    ],
  },
];

const FALLBACK: KboTeam = {
  id: 'doosan',
  clubId: 0,
  name: '미지정',
  shortName: 'KBO',
  fullName: 'KBO 리그',
  primary: '#0F766E',
  secondary: '#FBBF24',
  accent: '#10B981',
  textOnPrimary: 'light',
  homeStadium: '-',
  region: '-',
  mascot: '-',
  founded: 1982,
  championships: 0,
  bannerUrl:
    'https://images.unsplash.com/photo-1508344928928-7165b67de128?w=1600&q=70&auto=format&fit=crop',
  logoEmoji: '⚾',
  players: [],
};

function normalize(s: string): string {
  return s.replace(/\s+/g, '').toLowerCase();
}

/**
 * 이름으로 KBO 팀 메타 조회. 정규화 + 부분일치까지 시도.
 * 백엔드의 club 이름이 "키움", "키움 히어로즈", "키움히어로즈" 등 어느 형태여도 매칭.
 */
function findByName(rawName: string): KboTeam | null {
  const n = normalize(rawName);
  if (!n) return null;
  for (const t of KBO_TEAMS) {
    if (
      normalize(t.id) === n ||
      normalize(t.name) === n ||
      normalize(t.shortName) === n ||
      normalize(t.fullName) === n
    ) {
      return t;
    }
  }
  // 부분 일치 (백엔드 풀네임이 더 길거나 짧은 변형 대응)
  for (const t of KBO_TEAMS) {
    const cands = [t.id, t.name, t.shortName, t.fullName].map(normalize);
    if (cands.some((c) => c && (n.includes(c) || c.includes(n)))) {
      return t;
    }
  }
  return null;
}

/** clubId 또는 이름으로 KBO 팀 메타 조회. 없으면 fallback 반환. */
export function getKboTeam(input: number | string | null | undefined): KboTeam {
  if (input == null) return FALLBACK;
  if (typeof input === 'number') {
    const byId = KBO_TEAMS.find((t) => t.clubId === input);
    if (byId) return byId;
    return FALLBACK;
  }
  return findByName(String(input)) ?? FALLBACK;
}

/**
 * 백엔드 Club 객체에서 KBO 팀 메타를 안전하게 가져온다.
 * 이름 우선 매칭(백엔드와 일치 확률 높음) → clubId fallback → FALLBACK.
 */
export function resolveTeam(
  club: { clubId?: number | null; name?: string | null } | null | undefined,
): KboTeam {
  if (!club) return FALLBACK;
  if (club.name) {
    const byName = findByName(club.name);
    if (byName) return byName;
  }
  if (club.clubId != null) {
    const byId = KBO_TEAMS.find((t) => t.clubId === club.clubId);
    if (byId) return byId;
  }
  return FALLBACK;
}
