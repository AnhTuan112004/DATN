/**
 * [Tuyển dụng & Cổng công khai] Danh sách ảnh văn hóa, đội ngũ và không gian làm việc hiển thị trên cổng công khai.
 * @author nat
 */
const collection = [
  { group: 'team', id: 'wireframes', title: 'Nhóm thiết kế trao đổi trên bản phác thảo' },
  { group: 'team', id: 'engineering', title: 'Hai kỹ sư cùng rà soát sản phẩm' },
  { group: 'team', id: 'recruitment', title: 'Buổi trao đổi với nhóm tuyển dụng' },
  { group: 'team', id: 'studio', title: 'Chân dung nhóm sản phẩm' },
  { group: 'office', id: 'atrium', title: 'Sảnh đón khách bên vườn cây' },
  { group: 'office', id: 'library', title: 'Thư viện bên cửa sổ' },
  { group: 'office', id: 'meeting', title: 'Phòng họp với vách kính cong' },
  { group: 'office', id: 'cafe', title: 'Quầy cà phê trong studio' },
  { group: 'office', id: 'focus', title: 'Góc tập trung cá nhân' },
  { group: 'culture', id: 'mentoring', title: 'Đồng nghiệp hướng dẫn nhau' },
  { group: 'culture', id: 'coffee', title: 'Chuyện trò bên quầy cà phê' },
  { group: 'culture', id: 'demo', title: 'Giới thiệu sản phẩm nội bộ' },
  { group: 'culture', id: 'lunch', title: 'Bữa trưa cùng đồng nghiệp' },
  { group: 'culture', id: 'volunteer', title: 'Ngày trồng cây' },
  { group: 'culture', id: 'workshop', title: 'Buổi học thiết kế' },
  { group: 'culture', id: 'walk', title: 'Trao đổi ngoài trời' },
  { group: 'culture', id: 'welcome', title: 'Lời chào ngày đầu tiên' },
  { group: 'culture', id: 'books', title: 'Góc trao đổi sách' },
  { group: 'culture', id: 'hybrid', title: 'Cuộc họp kết hợp' },
  { group: 'culture', id: 'music', title: 'Âm nhạc sau giờ làm' },
  { group: 'culture', id: 'run', title: 'Chạy bộ buổi sáng' },
  { group: 'culture', id: 'recognition', title: 'Khoảnh khắc ghi nhận' },
  { group: 'culture', id: 'retrospective', title: 'Nhìn lại chặng đường dự án' },
];

// [nat] Xử lý editorial photos (editorialPhotos)
export function editorialPhotos(group: 'team' | 'office' | 'culture') {
  return collection.filter(item => item.group === group).map(({ title, id }) => ({
    id, title, imageUrl: '/images/art-v1-6/' + group + '-concepts/' + id + '.webp',
    altText: 'Ảnh minh họa AI · ' + title,
  }));
}

// [nat] Xử lý photo options (photoOptions)
export const photoOptions = (group: Parameters<typeof editorialPhotos>[0]) =>
  editorialPhotos(group).map(item => ({ title: item.title + ' · concept AI', url: item.imageUrl }));
