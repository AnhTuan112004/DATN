/**
 * [Kiểu dữ liệu TypeScript] Định nghĩa kiểu dữ liệu Trạng thái đăng ký sinh trắc học và phản hồi Kiosk FaceID.
 * @author nat
 */
export interface FaceConsentInfo {
  hasConsent: boolean;
  consentTimestamp: string;
  consentWitnessedAt?: string;
  consentWitnessedBy?: string | null;
  consentPolicyVersion: string;
  registeredAt: string;
  enrolledBy: {
    _id: string;
    fullName: string;
    employeeCode: string;
    role: string;
  } | null;
}

export interface FaceStatusResponse {
  hasFaceRegistered: boolean;
  sampleCount: number;
  vectorDimension: number;
  modelName?: string;
  modelVersion?: string;
  consent: FaceConsentInfo | null;
  pendingRequest?: {
    requestId: string;
    status: 'PENDING';
    sampleCount: number;
    requestedAt: string;
    requestedBy: string | null;
  } | null;
}

export interface EnrollFacePayload {
  descriptors: number[][];
  hasConsent: true;
  subjectConsentConfirmed: true;
  hrWitnessConfirmed: boolean;
  consentPolicyVersion?: string;
  modelName?: string;
  modelVersion?: string;
}

export interface EnrollFaceResponse {
  success: boolean;
  message: string;
  data: {
    hasFaceRegistered: boolean;
    sampleCount: number;
    consentPolicyVersion: string;
    registeredAt: string;
    pendingApproval?: boolean;
  };
}
