/**
 * [Tuyển dụng & Cổng công khai] Tiện ích kiểm tra nguồn hình ảnh hợp lệ (ảnh doanh nghiệp tải lên vs ảnh tài nguyên hệ thống).
 * @author nat
 */
export const isBundledConceptAsset = (value = '') => {
  try {
    const pathname = new URL(value, 'https://peopleinsight.invalid').pathname;
    return /^\/images\/(?:careers|master-design-v1-6|design-reference-v1-6|art-v1-6)\//i.test(pathname);
  } catch {
    return false;
  }
};
