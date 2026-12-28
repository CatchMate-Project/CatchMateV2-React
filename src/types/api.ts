export type PagedResponse<T> = {
  content: T[];
  pageNumber: number;
  totalPages: number;
  totalElements: number;
  hasNext: boolean;
};

export type CursorPagedResponse<T> = {
  content: T[];
  hasNext: boolean;
  /** 서버가 준 불투명 커서. 다음 요청의 cursor 파라미터로 그대로 돌려준다. */
  nextCursor: string | null;
};

/** 서버 오프셋 페이징 원본 응답. 화면에는 toPaged() 로 PagedResponse 로 바꿔 넘긴다. */
export type OffsetPageResponse<T> = {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  hasNext: boolean;
};

export type ErrorResponse = {
  timestamp: string;
  status: number;
  error?: string;
  code: string;
  message: string;
};

export type Provider = 'GOOGLE' | 'NAVER' | 'KAKAO' | 'APPLE';
export type AlarmType = 'ALL' | 'CHAT' | 'ENROLL' | 'EVENT' | 'INQUIRY_ANSWER';
export type MessageType = 'TEXT' | 'SYSTEM';
export type InquiryType = 'ACCOUNT' | 'POST' | 'CHAT' | 'USER' | 'OTHER';
export type ReportReason =
  | 'PROFANITY'
  | 'DEFAMATION'
  | 'PRIVACY_INVASION'
  | 'SPAM'
  | 'ADVERTISEMENT'
  | 'FALSE_INFORMATION'
  | 'OTHER';
export type AcceptStatus =
  | 'ACCEPTED'
  | 'PENDING'
  | 'REJECTED'
  | 'CANCELLED'
  | 'ALREADY_ACCEPTED'
  | 'ALREADY_REJECTED'
  | 'NOT_APPLIED';
export type BoardButtonStatus = 'VIEW_CHAT' | 'APPLY' | 'CANCEL' | 'REJECTED' | 'CANCELLED';
export type Gender = 'M' | 'F';

export type Club = {
  clubId: number;
  name: string;
  homeStadium: string;
  region: string;
};

export type Authority = 'ROLE_USER' | 'ROLE_ADMIN';

export type User = {
  userId: number;
  nickName: string;
  email: string;
  profileImageUrl: string;
  gender: Gender;
  birthDate: string;
  watchStyle: string | null;
  club: Club;
  authority: Authority;
};

export type Game = {
  gameId: number;
  gameStartDate: string;
  location: string;
  homeClub: Club;
  awayClub: Club;
};

export type Board = {
  boardId: number;
  title: string;
  content: string;
  currentPerson: number;
  maxPerson: number;
  bookMarked: boolean;
  cheerClub: Club;
  gameResponse: Game;
  userResponse: User;
};

export type BoardDetail = Omit<Board, 'gameResponse' | 'userResponse'> & {
  preferredGender: string;
  preferredAgeRange: string[];
  liftUpDate: string;
  buttonStatus: BoardButtonStatus;
  myEnrollId: number | null;
  chatRoomId: number | null;
  /** 값이 있으면 선착순 모집 글 (승인 없이 오픈 시각부터 바로 참여) */
  firstComeOpenAt: string | null;
  game: Game;
  user: User;
};

export type ChatMessage = {
  messageId: number;
  chatRoomId: number;
  senderId: number;
  senderNickName: string;
  senderProfileImageUrl: string;
  content: string;
  messageType: MessageType;
  createdAt: string;
};

export type ChatRoom = {
  chatRoomId: number;
  /** 원본 모집글이 삭제된 채팅방은 null */
  board: Board | null;
  lastMessage: ChatMessage | null;
  unreadCount: number;
  chatRoomImageUrl: string | null;
  notificationOn: boolean;
  /** 차단으로 인한 읽기 전용 상태 (메시지 송신 불가) */
  readOnly: boolean;
  createdAt: string;
};

export type ChatRoomMember = {
  memberId: number;
  userId: number;
  nickName: string;
  profileImageUrl: string | null;
  joinedAt: string;
};

export type Notification = {
  id: number;
  title: string;
  alarmType: AlarmType;
  read: boolean;
  createdAt: string;
  senderProfileImageUrl: string | null;
  senderNickname: string | null;
  targetId: number | null;
  boardId: number | null;
  gameInfo: string | null;
  acceptStatus: AcceptStatus | null;
};

export type AuthReissueResponse = {
  accessToken: string;
};

export type UserRegisterRequest = {
  signupToken: string;
  gender: Gender;
  nickName: string;
  birthDate: string;
  favoriteClubId: number;
  watchStyle?: string;
};

export type UserRegisterResponse = {
  userId: number;
  accessToken: string;
  createdAt: string;
};

export type NicknameCheckResponse = {
  nickName: string;
  available: boolean;
};

export type BoardCreateResponse = {
  boardId: number;
  createdAt: string;
};

export type EnrollCreateResponse = {
  enrollId: number;
  requestAt: string;
};

export type SimpleMessage = {
  message: string;
};

export type LiftUpResponse = {
  state: boolean;
  remainTime: string;
};

export type EnrollClubView = {
  clubId: number;
  name: string;
  homeStadium: string;
  region: string;
};

export type EnrollGameView = {
  gameId: number;
  gameStartDate: string;
  location: string;
  homeClub: EnrollClubView;
  awayClub: EnrollClubView;
};

export type EnrollBoardView = {
  boardId: number;
  title: string;
  content: string;
  currentPerson: number;
  maxPerson: number;
  clubView: EnrollClubView | null;
  gameView: EnrollGameView | null;
};

export type EnrollApplicantView = {
  userId: number;
  nickname: string;
  profileImageUrl: string | null;
  gender: string;
  ageRange: string | null;
  favoriteClub: string | null;
  watchStyle: string | null;
};

export type EnrollApplicantDetailView = {
  userId: number;
  nickName: string;
  email: string;
  profileImageUrl: string | null;
  gender: string;
  birthDate: string;
  watchStyle: string | null;
  club: EnrollClubView | null;
  authority: string;
};

export type EnrollRequestItem = {
  enrollId: number;
  acceptStatus: AcceptStatus;
  description: string;
  requestDate: string;
  boardView: EnrollBoardView;
};

export type EnrollDetail = {
  enrollId: number;
  acceptStatus: AcceptStatus;
  description: string;
  requestDate: string;
  applicantDetailView: EnrollApplicantDetailView;
  boardView: EnrollBoardView;
};

export type BoardEnrollApplicantItem = {
  enrollId: number;
  description: string;
  requestDate: string;
  newEnroll: boolean;
  applicantView: EnrollApplicantView;
};

export type EnrollReceiveItem = {
  boardResponse: EnrollBoardView;
  enrollResponses: Array<{
    enrollId: number;
    description: string;
    newEnroll: boolean;
    requestDate: string;
    applicantView: EnrollApplicantView;
  }>;
};

export type EnrollAllReceiveResponse = EnrollReceiveItem;
export type EnrollReceiveResponse = BoardEnrollApplicantItem;
export type EnrollView = EnrollReceiveItem['enrollResponses'][number];
export type EnrollApplicant = EnrollApplicantView;

export type EnrollCountResponse = {
  count: number;
};

export type NotificationPushPayload = Notification;
export type ChatMessagePushPayload = ChatMessage;

export type UserAlarmSettings = {
  allAlarm: boolean;
  chatAlarm: boolean;
  enrollAlarm: boolean;
  eventAlarm: boolean;
};

export type BlockedUser = {
  blockId: number;
  userId: number;
  nickName: string;
  profileImageUrl: string | null;
  blockedAt: string | null;
};

export type NoticeListItem = {
  noticeId: number;
  title: string;
  writerNickname: string;
  createdAt: string;
};

export type NoticeDetail = NoticeListItem & {
  content: string;
};

export type InquiryDetail = {
  inquiryId: number;
  nickname: string;
  type: string;
  content: string;
  answer: string | null;
  status: string;
  createdAt: string;
};

export type ReportRequest = {
  reportedUserId: number;
  reason: ReportReason;
  description?: string;
};

// =========================
// Admin API types
// =========================

export type AdminDashboard = {
  totalUserCount: number;
  genderRatio: { maleCount: number; femaleCount: number };
  totalBoardCount: number;
  userCountByClub: Record<string, number>;
  userCountByWatchStyle: Record<string, number>;
  totalReportCount: number;
  pendingReportCount: number;
  totalInquiryCount: number;
  waitingInquiryCount: number;
};

export type AdminNoticeListItem = {
  noticeId: number;
  title: string;
  writerNickname: string;
  createdAt: string;
};

export type AdminNoticeDetail = AdminNoticeListItem & {
  content: string;
};

export type AdminNoticeCreatedResponse = {
  noticeId: number;
  createdAt: string;
};

export type AdminNoticeActionResponse = {
  noticeId: number;
  message: string;
};

export type AdminInquiryListItem = {
  inquiryId: number;
  userId: number;
  userNickname: string;
  type: string;
  content: string;
  status: string;
  createdAt: string;
};

export type AdminInquiryDetail = AdminInquiryListItem & {
  userEmail: string;
  userProfileImage: string | null;
  answer: string | null;
};

export type AdminInquiryAnswerResponse = {
  inquiryId: number;
  userId: number;
  answeredAt: string;
};

export type AdminReportListItem = {
  reportId: number;
  reporterId: number;
  reporterNickname: string;
  reason: string;
  description: string | null;
  createdAt: string;
  completed: boolean;
};

export type AdminReportDetail = {
  reportId: number;
  reporterId: number;
  reporterNickname: string;
  reporterEmail: string;
  reporterProfileImage: string | null;
  reportedUserId: number;
  reportedUserNickname: string;
  reportedUserEmail: string;
  reportedUserProfileImage: string | null;
  reason: string;
  description: string | null;
  createdAt: string;
  completed: boolean;
};

export type AdminReportActionResponse = {
  reportId: number;
  reportedUserId: number;
};

export type AdminUserListItem = {
  userId: number;
  profileImageUrl: string | null;
  nickName: string;
  email: string;
  clubName: string | null;
  gender: string;
  authority: string;
  createdAt: string;
};

export type AdminUserDetail = {
  userId: number;
  email: string;
  nickName: string;
  provider: string;
  gender: string;
  birthDate: string;
  clubName: string | null;
  watchStyle: string | null;
  role: string;
  reported: boolean;
  createdAt: string;
  updatedAt: string;
};

export type AdminBoardListItem = {
  boardId: number;
  title: string;
  content: string;
  completed: boolean;
  currentPerson: number;
  maxPerson: number;
  createdAt: string;
};

export type AdminEnrollmentItem = {
  enrollId: number;
  userId: number;
  profileImageUrl: string | null;
  nickName: string;
  clubName: string | null;
  gender: string | null;
  email: string;
  provider: string;
  status: string;
  requestedAt: string;
};

export type AdminBoardDetailWithEnroll = {
  boardId: number;
  title: string;
  content: string;
  writerNickname: string;
  gameStartDate: string | null;
  location: string | null;
  maxPerson: number;
  currentPerson: number;
  completed: boolean;
  createdAt: string;
  enrollments: AdminEnrollmentItem[];
};

export type AdminNoticeCreateBody = {
  title: string;
  content: string;
};

export type AdminNoticeUpdateBody = {
  title: string;
  content: string;
};

export type AdminInquiryAnswerBody = {
  content: string;
};
