import { api } from '@/lib/axios';
import type {
  BoardEnrollApplicantItem,
  EnrollCountResponse,
  EnrollCreateResponse,
  EnrollDetail,
  EnrollReceiveItem,
  EnrollApplicantDetailView,
  EnrollApplicantView,
  EnrollBoardView,
  EnrollRequestItem,
  Game,
  OffsetPageResponse,
  PagedResponse,
  SimpleMessage,
} from '@/types/api';
import { toPaged } from '@/lib/paging';

// 서버는 신청 응답의 게시글을 게시글 공통 모양(cheerClub/gameResponse)으로 주고,
// 신청 화면은 이전 이름(clubView/gameView, applicantView …)을 쓴다. 여기서 한 번에 맞춘다.
type RawEnrollBoard = Omit<EnrollBoardView, 'clubView' | 'gameView'> & {
  cheerClub: EnrollBoardView['clubView'];
  gameResponse: Game | null;
};

function toBoardView(raw: RawEnrollBoard): EnrollBoardView {
  return {
    boardId: raw.boardId,
    title: raw.title,
    content: raw.content,
    currentPerson: raw.currentPerson,
    maxPerson: raw.maxPerson,
    clubView: raw.cheerClub ?? null,
    gameView: raw.gameResponse ?? null,
  };
}

type RawRequestItem = Omit<EnrollRequestItem, 'boardView'> & { boardResponse: RawEnrollBoard };
type RawDetail = Omit<EnrollDetail, 'boardView' | 'applicantDetailView'> & {
  boardResponse: RawEnrollBoard;
  applicant: EnrollApplicantDetailView;
};
type RawBoardApplicant = Omit<BoardEnrollApplicantItem, 'applicantView'> & {
  applicantResponse: EnrollApplicantView;
};
type RawReceiveItem = {
  boardResponse: RawEnrollBoard;
  enrollResponses: Array<
    Omit<EnrollReceiveItem['enrollResponses'][number], 'applicantView'> & {
      applicant: EnrollApplicantView;
    }
  >;
};

export async function createEnroll(
  boardId: number,
  description: string,
): Promise<EnrollCreateResponse> {
  const { data } = await api.post<EnrollCreateResponse>(
    `/api/boards/${boardId}/enrolls`,
    { description },
  );
  return data;
}

// 선착순 글은 승인 없이 바로 참여가 확정된다. 일반 신청 API 로 보내면 서버가 거절한다.
export async function joinFirstCome(
  boardId: number,
  description: string,
): Promise<EnrollCreateResponse> {
  const { data } = await api.post<EnrollCreateResponse>(
    `/api/boards/${boardId}/first-come-enrolls`,
    { description },
  );
  return data;
}

export async function cancelFirstCome(enrollId: number): Promise<void> {
  await api.delete(`/api/enrolls/${enrollId}/first-come`);
}

export async function cancelEnroll(enrollId: number): Promise<void> {
  await api.delete(`/api/enrolls/${enrollId}`);
}

export async function fetchEnrollDetail(enrollId: number): Promise<EnrollDetail> {
  const { data } = await api.get<RawDetail>(`/api/enrolls/${enrollId}`);
  const { boardResponse, applicant, ...rest } = data;
  return { ...rest, boardView: toBoardView(boardResponse), applicantDetailView: applicant };
}

export async function acceptEnroll(enrollId: number): Promise<SimpleMessage & { enrollId: number }> {
  const { data } = await api.post(`/api/enrolls/${enrollId}/accept`);
  return data;
}

export async function rejectEnroll(enrollId: number): Promise<SimpleMessage & { enrollId: number }> {
  const { data } = await api.post(`/api/enrolls/${enrollId}/reject`);
  return data;
}

export async function readEnroll(enrollId: number): Promise<void> {
  await api.post(`/api/enrolls/${enrollId}/read`);
}

export async function fetchSentEnrolls(
  page: number,
  size = 10,
): Promise<PagedResponse<EnrollRequestItem>> {
  const { data } = await api.get<OffsetPageResponse<RawRequestItem>>('/api/enrolls/me', {
    params: { page, size },
  });
  return toPaged(data, ({ boardResponse, ...rest }) => ({
    ...rest,
    boardView: toBoardView(boardResponse),
  }));
}

export async function fetchReceivedEnrolls(
  page: number,
  size = 10,
): Promise<PagedResponse<EnrollReceiveItem>> {
  const { data } = await api.get<OffsetPageResponse<RawReceiveItem>>('/api/enrolls/received', {
    params: { page, size },
  });
  return toPaged(data, (item) => ({
    boardResponse: toBoardView(item.boardResponse),
    enrollResponses: item.enrollResponses.map(({ applicant, ...rest }) => ({
      ...rest,
      applicantView: applicant,
    })),
  }));
}

export async function fetchEnrollCount(): Promise<EnrollCountResponse> {
  const { data } = await api.get<EnrollCountResponse>('/api/enrolls/received/pending-count');
  return data;
}

export async function fetchBoardEnrollApplicants(
  boardId: number,
  page: number,
  size = 20,
): Promise<PagedResponse<BoardEnrollApplicantItem>> {
  const { data } = await api.get<OffsetPageResponse<RawBoardApplicant>>(
    `/api/boards/${boardId}/enrolls`,
    { params: { page, size } },
  );
  return toPaged(data, ({ applicantResponse, ...rest }) => ({
    ...rest,
    applicantView: applicantResponse,
  }));
}
