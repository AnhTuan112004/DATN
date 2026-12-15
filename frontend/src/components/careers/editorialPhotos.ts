import {copyText} from '../common/usePublicLanguage';
/**
 * [Tuyển dụng & Cổng công khai] Danh sách ảnh văn hóa, đội ngũ và không gian làm việc hiển thị trên cổng công khai.
 */
const collection = [
  { group: 'team', id: 'wireframes', title: copyText('Nhóm thiết kế trao đổi trên bản phác thảo','Designers reviewing wireframes') },
  { group: 'team', id: 'engineering', title: copyText('Hai kỹ sư cùng rà soát sản phẩm','Engineers reviewing a product') },
  { group: 'team', id: 'recruitment', title: copyText('Buổi trao đổi với nhóm tuyển dụng','Meeting the recruiting team') },
  { group: 'team', id: 'studio', title: copyText('Chân dung nhóm sản phẩm','Product team portrait') },
  { group: 'office', id: 'atrium', title: copyText('Sảnh đón khách bên vườn cây','Reception by the garden') },
  { group: 'office', id: 'library', title: copyText('Thư viện bên cửa sổ','Library by the window') },
  { group: 'office', id: 'meeting', title: copyText('Phòng họp với vách kính cong','Glass meeting room') },
  { group: 'office', id: 'cafe', title: copyText('Quầy cà phê trong studio','Studio coffee bar') },
  { group: 'office', id: 'focus', title: copyText('Góc tập trung cá nhân','Quiet workspace') },
  { group: 'culture', id: 'mentoring', title: copyText('Đồng nghiệp hướng dẫn nhau','Peer mentoring') },
  { group: 'culture', id: 'coffee', title: copyText('Chuyện trò bên quầy cà phê','Coffee conversations') },
  { group: 'culture', id: 'demo', title: copyText('Giới thiệu sản phẩm nội bộ','Internal demo') },
  { group: 'culture', id: 'lunch', title: copyText('Bữa trưa cùng đồng nghiệp','Team lunch') },
  { group: 'culture', id: 'volunteer', title: copyText('Ngày trồng cây','Tree planting day') },
  { group: 'culture', id: 'workshop', title: copyText('Buổi học thiết kế','Design workshop') },
  { group: 'culture', id: 'walk', title: copyText('Trao đổi ngoài trời','An outdoor conversation') },
  { group: 'culture', id: 'welcome', title: copyText('Lời chào ngày đầu tiên','First-day welcome') },
  { group: 'culture', id: 'books', title: copyText('Góc trao đổi sách','Book exchange') },
  { group: 'culture', id: 'hybrid', title: copyText('Cuộc họp kết hợp','Hybrid meeting') },
  { group: 'culture', id: 'music', title: copyText('Âm nhạc sau giờ làm','Music after work') },
  { group: 'culture', id: 'run', title: copyText('Chạy bộ buổi sáng','Morning run') },
  { group: 'culture', id: 'recognition', title: copyText('Khoảnh khắc ghi nhận','Recognizing teammates') },
  { group: 'culture', id: 'retrospective', title: copyText('Nhìn lại chặng đường dự án','Project retrospective') },
];

export function editorialPhotos(group: 'team' | 'office' | 'culture') {
  return collection.filter(item => item.group === group).map(({ title, id }) => ({
    id, title, imageUrl: '/images/art-v1-6/' + group + '-concepts/' + id + '.webp',
    altText: copyText('Ảnh minh họa AI · ','AI illustration · ') + title,
  }));
}

export const photoOptions = (group: Parameters<typeof editorialPhotos>[0]) =>
  editorialPhotos(group).map(item => ({ title: item.title + ' · concept AI', url: item.imageUrl }));
