/**
 * [Quản trị Doanh nghiệp] Cấu hình tham số động của doanh nghiệp: ca làm việc, ngày lễ 2026, trần BHXH/ăn ca và biểu thuế TNCN 5 bậc.
 * @author nat
 */
import React, { useState, useEffect } from 'react';
import {
  Monitor,
  SlidersHorizontal,
  Save,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  DollarSign,
  Shield,
  Clock,
  Receipt,
} from 'lucide-react';
import { companiesApi } from '../api/companies';
import { useAuth } from '../context/AuthContext';

import { KioskDevices } from '../components/KioskDevices';
import type { KioskDevice } from '../api/companies';

type ParamCategory = 'ALL' | 'TAX' | 'INSURANCE' | 'ATTENDANCE_OT' | 'KIOSK';

// [nat] Component giao diện SettingsPage (cấu hình hệ thống trang giao diện)
export const SettingsPage: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [category, setCategory] = useState<ParamCategory>(
    new URLSearchParams(window.location.search).get('tab') === 'kiosk' ? 'KIOSK' : 'ALL'
  );
  const [devices, setDevices] = useState<KioskDevice[]>([]);
  const [deviceBusy, setDeviceBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Tham số thuế TNCN 2026 (mốc đang hiệu lực)
  const [personalDeduction, setPersonalDeduction] = useState(15500000);
  const [dependentDeduction, setDependentDeduction] = useState(6200000);
  const [mealAllowanceExemptCap, setMealAllowanceExemptCap] = useState(1200000);
  const [otExemption, setOtExemption] = useState(true);

  // Tham số bảo hiểm
  const [employeeRatePct, setEmployeeRatePct] = useState(10.5);
  const [employerRatePct, setEmployerRatePct] = useState(21.5);
  const [capBhxhBhyt, setCapBhxhBhyt] = useState(50600000);
  const [region, setRegion] = useState<'I' | 'II' | 'III' | 'IV'>('I');

  // Tham số chấm công & OT
  const [shiftStart, setShiftStart] = useState('08:30');
  const [shiftEnd, setShiftEnd] = useState('17:30');
  const [graceMinutes, setGraceMinutes] = useState(15);
  const [otWeekday, setOtWeekday] = useState(1.5);
  const [otWeekend, setOtWeekend] = useState(2.0);
  const [otHoliday, setOtHoliday] = useState(3.0);
  const [nightShiftRatePct, setNightShiftRatePct] = useState(30);
  const [otDailyMax, setOtDailyMax] = useState(4);
  const [otYearMax, setOtYearMax] = useState(200);

  // Đọc cấu hình công ty và đưa chính sách đang áp dụng gần nhất vào các ô chỉnh sửa.
  const fetchSettings = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await companiesApi.getSettings();
      const s = res.data?.settings || {};
      setDevices(s.devices || []);
      if (s.region) setRegion(s.region);

      // Danh sách chính sách được lưu theo thời điểm; phần tử cuối cùng là phiên bản mới nhất.
      const taxList = s.taxPolicies || [];
      const activeTax = taxList[taxList.length - 1];
      if (activeTax) {
        setPersonalDeduction(activeTax.personalDeduction ?? 15500000);
        setDependentDeduction(activeTax.dependentDeduction ?? 6200000);
        setMealAllowanceExemptCap(activeTax.mealAllowanceExemptCap ?? 1200000);
        setOtExemption(activeTax.otExemption ?? true);
      }

      // API lưu tỷ lệ dạng thập phân, còn biểu mẫu nhập phần trăm nên nhân 100 khi nạp.
      const insList = s.insuranceRates || [];
      const activeIns = insList[insList.length - 1];
      if (activeIns) {
        setEmployeeRatePct(Number(((activeIns.employeeRate ?? 0.105) * 100).toFixed(2)));
        setEmployerRatePct(Number(((activeIns.employerRate ?? 0.215) * 100).toFixed(2)));
        setCapBhxhBhyt(activeIns.capBhxhBhyt ?? 50600000);
      }

      // Hiện cấu hình của ca đầu tiên; mặc định được dùng khi doanh nghiệp chưa tạo ca.
      const firstShift = (s.shifts || [])[0];
      if (firstShift) {
        setShiftStart(firstShift.startTime || '08:30');
        setShiftEnd(firstShift.endTime || '17:30');
        setGraceMinutes(firstShift.gracePeriodMinutes ?? 15);
      }

      if (s.otRates) {
        setOtWeekday(s.otRates.weekday ?? 1.5);
        setOtWeekend(s.otRates.weekend ?? 2.0);
        setOtHoliday(s.otRates.holiday ?? 3.0);
      }
      setNightShiftRatePct(Math.round((s.nightShiftRate ?? 0.3) * 100));
      setOtDailyMax(s.otDailyMaxHours ?? 4);
      setOtYearMax(s.otMaxHoursPerYear ?? 200);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Không thể tải cấu hình tham số hệ thống');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  // Lưu riêng từng nhóm tham số để chỉnh thuế không ghi đè cấu hình ca hoặc bảo hiểm.
  const saveSection = async (key: string, payload: any, label: string) => {
    setSavingKey(key);
    setError(null);
    try {
      await companiesApi.updateSettings(payload);
      setToast(`Đã lưu "${label}" vào cơ sở dữ liệu!`);
      setTimeout(() => setToast(null), 3500);
    } catch (err: any) {
      setError(err.response?.data?.error || `Lỗi khi lưu ${label}`);
    } finally {
      setSavingKey(null);
    }
  };

  const tabs: { id: ParamCategory; label: string; icon: React.ReactNode }[] = [
    { id: 'ALL', label: 'Tất cả Tham số', icon: <SlidersHorizontal className="w-3.5 h-3.5" /> },
    { id: 'TAX', label: 'Thuế TNCN 2026', icon: <Receipt className="w-3.5 h-3.5" /> },
    { id: 'INSURANCE', label: 'Bảo hiểm & Lương vùng', icon: <Shield className="w-3.5 h-3.5" /> },
    { id: 'KIOSK', label: 'Thiết bị Kiosk', icon: <Monitor className="w-3.5 h-3.5" /> },
    { id: 'ATTENDANCE_OT', label: 'Ca làm việc & OT', icon: <Clock className="w-3.5 h-3.5" /> },
  ];

  // Chọn nhóm tab nào thì chỉ hiện nhóm tham số tương ứng; ALL hiện toàn bộ.
  const showTax = category === 'ALL' || category === 'TAX';
  const showIns = category === 'ALL' || category === 'INSURANCE';
  const showOt = category === 'ALL' || category === 'ATTENDANCE_OT';

  // Trang cấu hình hiển thị biểu mẫu thuế, bảo hiểm và ca/OT theo tab đang chọn.
  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-14 font-sans animate-fadeIn text-fg">
      {toast && (
        <div className="fixed top-20 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-xl bg-surface border border-emerald-200 shadow-lg text-xs font-semibold text-emerald-700">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-line">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-bold text-primary bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
              Quản trị Hệ thống · {user?.role === 'CEO' ? 'Tổng Giám Đốc' : 'Nhân Sự (HR)'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-fg tracking-tight">
            Cấu hình Tham số Động (2026)
          </h1>
          <p className="text-xs sm:text-sm text-muted max-w-2xl">
            Điều chỉnh trực tiếp các thông số Thuế TNCN, Bảo hiểm bắt buộc, Ca làm việc và Hệ số làm thêm giờ của doanh nghiệp.
          </p>
        </div>

        <button
          onClick={fetchSettings}
          disabled={loading || deviceBusy}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-line bg-surface hover:bg-surface-2 text-xs font-semibold text-fg transition cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-primary' : ''}`} />
          <span>Làm mới</span>
        </button>
      </div>

      {/* Filter Pills giống màn hình Cấu hình Tham số */}
      <div className="flex flex-wrap items-center gap-2 pb-2 border-b border-line">
        {tabs.map((t) => {
          const active = category === t.id;
          return (
            <button
              key={t.id}
              disabled={deviceBusy}
              onClick={() => setCategory(t.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold border transition cursor-pointer ${
                active
                  ? 'bg-primary text-white border-primary shadow-sm'
                  : 'bg-surface text-muted border-line hover:text-fg hover:bg-surface-2'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {(category === 'KIOSK' || category === 'ALL') && (
        <KioskDevices devices={devices} disabled={loading || deviceBusy} setBusy={setDeviceBusy}
          onChange={device => setDevices(previous => [device, ...previous.filter(d => d.deviceId !== device.deviceId)])} />
      )}

      {/* Lưới thẻ tham số */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* 1. Giảm trừ bản thân */}
        {showTax && (
          <div className="p-5 rounded-2xl bg-surface border border-line shadow-sm flex flex-col justify-between space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-fg">Giảm trừ Bản thân (TNCN)</h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-50 text-primary border border-blue-200">
                  Thuế TNCN
                </span>
              </div>
              <p className="text-xs text-muted">Mức giảm trừ gia cảnh cho chính người lao động mỗi tháng (NQ 110/2025).</p>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted block">
                Giá trị cấu hình
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={personalDeduction}
                  onChange={(e) => setPersonalDeduction(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-surface-2 border border-line text-sm font-mono font-bold text-fg focus:outline-none focus:border-primary"
                />
                <span className="text-xs font-mono text-muted shrink-0">VNĐ</span>
              </div>
              <p className="text-[11px] font-mono text-muted">= {personalDeduction.toLocaleString('vi-VN')} đ</p>
            </div>
            <div className="pt-2 border-t border-line flex justify-end">
              <button
                onClick={() => saveSection('personalDed', { activeTaxPolicy: { personalDeduction } }, 'Giảm trừ bản thân')}
                disabled={savingKey === 'personalDed'}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary hover:bg-blue-700 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingKey === 'personalDed' ? 'Đang lưu...' : 'Lưu'}</span>
              </button>
            </div>
          </div>
        )}

        {/* 2. Giảm trừ người phụ thuộc */}
        {showTax && (
          <div className="p-5 rounded-2xl bg-surface border border-line shadow-sm flex flex-col justify-between space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-fg">Giảm trừ Người phụ thuộc</h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-50 text-primary border border-blue-200">
                  Thuế TNCN
                </span>
              </div>
              <p className="text-xs text-muted">Mức giảm trừ áp dụng cho mỗi người phụ thuộc đã đăng ký/tháng.</p>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted block">
                Giá trị cấu hình
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={dependentDeduction}
                  onChange={(e) => setDependentDeduction(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-surface-2 border border-line text-sm font-mono font-bold text-fg focus:outline-none focus:border-primary"
                />
                <span className="text-xs font-mono text-muted shrink-0">VNĐ</span>
              </div>
              <p className="text-[11px] font-mono text-muted">= {dependentDeduction.toLocaleString('vi-VN')} đ</p>
            </div>
            <div className="pt-2 border-t border-line flex justify-end">
              <button
                onClick={() => saveSection('depDed', { activeTaxPolicy: { dependentDeduction } }, 'Giảm trừ người phụ thuộc')}
                disabled={savingKey === 'depDed'}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary hover:bg-blue-700 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingKey === 'depDed' ? 'Đang lưu...' : 'Lưu'}</span>
              </button>
            </div>
          </div>
        )}

        {/* 3. Trần ăn ca miễn thuế & Miễn thuế OT */}
        {showTax && (
          <div className="p-5 rounded-2xl bg-surface border border-line shadow-sm flex flex-col justify-between space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-fg">Trần Ăn ca & Miễn thuế OT</h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-50 text-primary border border-blue-200">
                  Thuế TNCN
                </span>
              </div>
              <p className="text-xs text-muted">Tiền ăn ca miễn thuế tối đa (1.2M từ 01/07/2026) và cơ chế miễn 100% OT Điều 98.</p>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted block mb-1">
                  Trần ăn ca miễn thuế
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={mealAllowanceExemptCap}
                    onChange={(e) => setMealAllowanceExemptCap(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-surface-2 border border-line text-sm font-mono font-bold text-fg focus:outline-none focus:border-primary"
                  />
                  <span className="text-xs font-mono text-muted shrink-0">VNĐ</span>
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs font-medium text-fg cursor-pointer">
                <input
                  type="checkbox"
                  checked={otExemption}
                  onChange={(e) => setOtExemption(e.target.checked)}
                  className="rounded border-line text-primary focus:ring-primary"
                />
                <span>Miễn thuế 100% tiền OT trong hạn mức 2026</span>
              </label>
            </div>
            <div className="pt-2 border-t border-line flex justify-end">
              <button
                onClick={() =>
                  saveSection('mealOt', { activeTaxPolicy: { mealAllowanceExemptCap, otExemption } }, 'Trần ăn ca & Miễn thuế OT')
                }
                disabled={savingKey === 'mealOt'}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary hover:bg-blue-700 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingKey === 'mealOt' ? 'Đang lưu...' : 'Lưu'}</span>
              </button>
            </div>
          </div>
        )}

        {/* 4. Trần đóng BHXH / BHYT */}
        {showIns && (
          <div className="p-5 rounded-2xl bg-surface border border-line shadow-sm flex flex-col justify-between space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-fg">Trần Đóng BHXH / BHYT</h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Bảo hiểm
                </span>
              </div>
              <p className="text-xs text-muted">Mức lương tối đa tính đóng BHXH/BHYT (50.600.000 đ từ 01/07/2026).</p>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted block">
                Trần BHXH / BHYT
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={capBhxhBhyt}
                  onChange={(e) => setCapBhxhBhyt(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-surface-2 border border-line text-sm font-mono font-bold text-fg focus:outline-none focus:border-primary"
                />
                <span className="text-xs font-mono text-muted shrink-0">VNĐ</span>
              </div>
              <p className="text-[11px] font-mono text-muted">= {capBhxhBhyt.toLocaleString('vi-VN')} đ</p>
            </div>
            <div className="pt-2 border-t border-line flex justify-end">
              <button
                onClick={() => saveSection('capBh', { activeInsuranceRate: { capBhxhBhyt } }, 'Trần BHXH/BHYT')}
                disabled={savingKey === 'capBh'}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary hover:bg-blue-700 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingKey === 'capBh' ? 'Đang lưu...' : 'Lưu'}</span>
              </button>
            </div>
          </div>
        )}

        {/* 5. Tỷ lệ trích đóng Bảo hiểm & Vùng */}
        {showIns && (
          <div className="p-5 rounded-2xl bg-surface border border-line shadow-sm flex flex-col justify-between space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-fg">Tỷ lệ Bảo hiểm & Vùng Lương</h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Bảo hiểm
                </span>
              </div>
              <p className="text-xs text-muted">Tỷ lệ trích đóng của NLĐ (10.5%) và Doanh nghiệp (21.5%), kèm Vùng lương tối thiểu.</p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[10px] font-mono font-bold text-muted block mb-1">NLĐ (%)</label>
                <input
                  type="number"
                  step="0.5"
                  value={employeeRatePct}
                  onChange={(e) => setEmployeeRatePct(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl bg-surface-2 border border-line text-xs font-mono font-bold text-fg"
                />
              </div>
              <div>
                <label className="text-[10px] font-mono font-bold text-muted block mb-1">DN (%)</label>
                <input
                  type="number"
                  step="0.5"
                  value={employerRatePct}
                  onChange={(e) => setEmployerRatePct(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl bg-surface-2 border border-line text-xs font-mono font-bold text-fg"
                />
              </div>
              <div>
                <label className="text-[10px] font-mono font-bold text-muted block mb-1">Vùng</label>
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value as 'I' | 'II' | 'III' | 'IV')}
                  className="w-full px-2 py-2 rounded-xl bg-surface-2 border border-line text-xs font-mono font-bold text-fg"
                >
                  <option value="I">Vùng I</option>
                  <option value="II">Vùng II</option>
                  <option value="III">Vùng III</option>
                  <option value="IV">Vùng IV</option>
                </select>
              </div>
            </div>
            <div className="pt-2 border-t border-line flex justify-end">
              <button
                onClick={() =>
                  saveSection(
                    'insRate',
                    {
                      region,
                      activeInsuranceRate: {
                        employeeRate: Number((employeeRatePct / 100).toFixed(4)),
                        employerRate: Number((employerRatePct / 100).toFixed(4)),
                      },
                    },
                    'Tỷ lệ Bảo hiểm & Vùng'
                  )
                }
                disabled={savingKey === 'insRate'}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary hover:bg-blue-700 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingKey === 'insRate' ? 'Đang lưu...' : 'Lưu'}</span>
              </button>
            </div>
          </div>
        )}

        {/* 6. Ca làm việc hành chính */}
        {showOt && (
          <div className="p-5 rounded-2xl bg-surface border border-line shadow-sm flex flex-col justify-between space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-fg">Ca Làm Việc Hành Chính</h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                  Chấm công
                </span>
              </div>
              <p className="text-xs text-muted">Khung giờ vào/tan ca tiêu chuẩn và số phút ân hạn trước khi tính đi muộn.</p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[10px] font-mono font-bold text-muted block mb-1">Giờ vào</label>
                <input
                  type="time"
                  value={shiftStart}
                  onChange={(e) => setShiftStart(e.target.value)}
                  className="w-full px-2 py-2 rounded-xl bg-surface-2 border border-line text-xs font-mono font-bold text-fg"
                />
              </div>
              <div>
                <label className="text-[10px] font-mono font-bold text-muted block mb-1">Giờ ra</label>
                <input
                  type="time"
                  value={shiftEnd}
                  onChange={(e) => setShiftEnd(e.target.value)}
                  className="w-full px-2 py-2 rounded-xl bg-surface-2 border border-line text-xs font-mono font-bold text-fg"
                />
              </div>
              <div>
                <label className="text-[10px] font-mono font-bold text-muted block mb-1">Ân hạn (p)</label>
                <input
                  type="number"
                  value={graceMinutes}
                  onChange={(e) => setGraceMinutes(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl bg-surface-2 border border-line text-xs font-mono font-bold text-fg"
                />
              </div>
            </div>
            <div className="pt-2 border-t border-line flex justify-end">
              <button
                onClick={() =>
                  saveSection(
                    'shift',
                    { primaryShift: { startTime: shiftStart, endTime: shiftEnd, gracePeriodMinutes: graceMinutes } },
                    'Ca làm việc'
                  )
                }
                disabled={savingKey === 'shift'}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary hover:bg-blue-700 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingKey === 'shift' ? 'Đang lưu...' : 'Lưu'}</span>
              </button>
            </div>
          </div>
        )}

        {/* 7. Hệ số Làm thêm giờ (OT) & Phụ cấp đêm */}
        {showOt && (
          <div className="p-5 rounded-2xl bg-surface border border-line shadow-sm flex flex-col justify-between space-y-4 md:col-span-2">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-fg flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4 text-primary" />
                  Hệ số Làm Thêm Giờ (OT) &amp; Hạn Mức Điều 98 BLLĐ
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                  Làm thêm giờ
                </span>
              </div>
              <p className="text-xs text-muted">Cấu hình hệ số nhân lương OT ngày thường/cuối tuần/lễ, phụ cấp đêm và trần giờ OT.</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
              <div>
                <label className="text-[10px] font-mono font-bold text-muted block mb-1">Ngày thường</label>
                <input
                  type="number"
                  step="0.1"
                  value={otWeekday}
                  onChange={(e) => setOtWeekday(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl bg-surface-2 border border-line text-xs font-mono font-bold text-fg"
                />
              </div>
              <div>
                <label className="text-[10px] font-mono font-bold text-muted block mb-1">Cuối tuần</label>
                <input
                  type="number"
                  step="0.1"
                  value={otWeekend}
                  onChange={(e) => setOtWeekend(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl bg-surface-2 border border-line text-xs font-mono font-bold text-fg"
                />
              </div>
              <div>
                <label className="text-[10px] font-mono font-bold text-muted block mb-1">Ngày lễ</label>
                <input
                  type="number"
                  step="0.1"
                  value={otHoliday}
                  onChange={(e) => setOtHoliday(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl bg-surface-2 border border-line text-xs font-mono font-bold text-fg"
                />
              </div>
              <div>
                <label className="text-[10px] font-mono font-bold text-muted block mb-1">Ca đêm (%)</label>
                <input
                  type="number"
                  value={nightShiftRatePct}
                  onChange={(e) => setNightShiftRatePct(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl bg-surface-2 border border-line text-xs font-mono font-bold text-fg"
                />
              </div>
              <div>
                <label className="text-[10px] font-mono font-bold text-muted block mb-1">Trần/ngày (h)</label>
                <input
                  type="number"
                  value={otDailyMax}
                  onChange={(e) => setOtDailyMax(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl bg-surface-2 border border-line text-xs font-mono font-bold text-fg"
                />
              </div>
              <div>
                <label className="text-[10px] font-mono font-bold text-muted block mb-1">Trần/năm (h)</label>
                <input
                  type="number"
                  value={otYearMax}
                  onChange={(e) => setOtYearMax(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl bg-surface-2 border border-line text-xs font-mono font-bold text-fg"
                />
              </div>
            </div>
            <div className="pt-2 border-t border-line flex justify-end">
              <button
                onClick={() =>
                  saveSection(
                    'otConfig',
                    {
                      otRates: { weekday: otWeekday, weekend: otWeekend, holiday: otHoliday },
                      nightShiftRate: Number((nightShiftRatePct / 100).toFixed(2)),
                      otDailyMaxHours: otDailyMax,
                      otMaxHoursPerYear: otYearMax,
                    },
                    'Hệ số & Hạn mức OT'
                  )
                }
                disabled={savingKey === 'otConfig'}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary hover:bg-blue-700 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingKey === 'otConfig' ? 'Đang lưu...' : 'Lưu'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SettingsPage;
