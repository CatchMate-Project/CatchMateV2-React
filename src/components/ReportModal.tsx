import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { submitReport } from '@/features/report/api';
import { Modal } from '@/components/Modal';
import { toast } from '@/stores/toastStore';
import { getErrorCode, getErrorMessage } from '@/lib/axios';
import type { ReportReason } from '@/types/api';

const REASONS: { value: ReportReason; label: string }[] = [
  { value: 'PROFANITY', label: '욕설/비속어' },
  { value: 'DEFAMATION', label: '명예훼손' },
  { value: 'PRIVACY_INVASION', label: '개인정보 침해' },
  { value: 'SPAM', label: '스팸' },
  { value: 'ADVERTISEMENT', label: '광고' },
  { value: 'FALSE_INFORMATION', label: '허위 정보' },
  { value: 'OTHER', label: '기타' },
];

type Props = {
  open: boolean;
  targetUserId: number | null;
  onClose: () => void;
};

export function ReportModal({ open, targetUserId, onClose }: Props) {
  const [reason, setReason] = useState<ReportReason>('PROFANITY');
  const [description, setDescription] = useState('');

  const mut = useMutation({
    mutationFn: () => {
      if (targetUserId == null) throw new Error('no target');
      return submitReport({
        reportedUserId: targetUserId,
        reason,
        description: description.trim() || undefined,
      });
    },
    onSuccess: () => {
      toast.success('신고가 접수되었습니다.');
      setDescription('');
      onClose();
    },
    onError: (e) => {
      const code = getErrorCode(e);
      if (code === 'CANNOT_REPORT_SELF') {
        toast.error('자기 자신을 신고할 수 없습니다.');
      } else {
        toast.error(getErrorMessage(e));
      }
    },
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="유저 신고"
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>
            취소
          </button>
          <button
            className="btn-danger"
            disabled={mut.isPending || targetUserId == null}
            onClick={() => mut.mutate()}
          >
            {mut.isPending ? '제출 중...' : '신고하기'}
          </button>
        </>
      }
    >
      <div className="space-y-3">
        <div>
          <label className="label">사유</label>
          <select
            className="input"
            value={reason}
            onChange={(e) => setReason(e.target.value as ReportReason)}
          >
            {REASONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">상세 (선택)</label>
          <textarea
            className="input min-h-[100px]"
            placeholder="구체적인 상황을 알려주시면 처리에 도움이 됩니다"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
      </div>
    </Modal>
  );
}
