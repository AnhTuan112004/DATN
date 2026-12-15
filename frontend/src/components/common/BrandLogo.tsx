/**
 * [Giao diện Chung] Biểu trưng (Logo) thương hiệu PeopleInsight AI dùng thống nhất trên header, sidebar và màn hình đăng nhập.
 * @author nat
 */
export function BrandLogo({ className }: { className: string }) {
  return (
    <span role="img" aria-label="PeopleInsight AI" className={`block min-w-0 max-w-full ${className}`}>
      <img alt="" width="540" height="80" className="block w-full dark:hidden" src="/images/px18/brand-logos/logo-horizontal-light.svg" />
      <img alt="" width="540" height="80" className="hidden w-full dark:block" src="/images/px18/brand-logos/logo-horizontal-dark.svg" />
    </span>
  );
}
