/**
 * [Chấm công & FaceID Kiosk] Vỏ tải lười (React.lazy) cho FaceEnrollmentModal giúp giảm dung lượng gói tải ban đầu.
 * @author nat
 */
import React, { lazy, Suspense } from 'react';
import { LoaderCircle } from 'lucide-react';
import { UserItem } from '../../types/user';

const FaceEnrollmentModal = lazy(() =>
  import('./FaceEnrollmentModal').then((module) => ({ default: module.FaceEnrollmentModal }))
);

interface LazyFaceEnrollmentModalProps {
  user: UserItem;
  isOpen: boolean;
  onClose: () => void;
  onEnrollmentSuccess: () => void;
}

// [nat] Component giao diện LazyFaceEnrollmentModal (Lazy khuôn mặt Enrollment hộp thoại)
export const LazyFaceEnrollmentModal: React.FC<LazyFaceEnrollmentModalProps> = (props) => (
  <Suspense
    fallback={
      <div
        className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
        role="status"
        aria-live="polite"
      >
        <div className="flex items-center gap-3 rounded-xl border border-line bg-surface px-5 py-4 text-fg shadow-lg">
          <LoaderCircle className="h-5 w-5 animate-spin text-primary" aria-hidden="true" />
          <span>Đang tải công cụ đăng ký FaceID…</span>
        </div>
      </div>
    }
  >
    <FaceEnrollmentModal {...props} />
  </Suspense>
);
