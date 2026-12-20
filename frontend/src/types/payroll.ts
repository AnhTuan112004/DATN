/**
 * [Kiểu dữ liệu TypeScript] Định nghĩa kiểu dữ liệu Bảng lương, Phiếu lương 2026 và các khoản khấu trừ thuế/BHXH.
 * @author nat
 */
// Mô tả một bậc thuế tại thời điểm tính lương; snapshot giữ nguyên quy tắc đã áp dụng cho kỳ đó.
export interface TaxBracketSnapshot {
  bracket: number;
  maxIncome: number | null;
  rate: number;
}

export interface TaxPolicySnapshot {
  personalDeduction: number;
  dependentDeduction: number;
  mealAllowanceExemptCap: number;
  brackets: TaxBracketSnapshot[];
}

export interface InsuranceRatesSnapshot {
  employee: {
    social: number;
    health: number;
    unemployment: number;
    total: number;
  };
  employer: {
    social: number;
    health: number;
    unemployment: number;
    total: number;
  };
}

// Bản chụp chính sách được lưu cùng phiếu lương để có thể giải thích phép tính về sau.
export interface PolicySnapshot {
  taxPolicy: TaxPolicySnapshot;
  insuranceRates: InsuranceRatesSnapshot;
  socialInsuranceCap: number;
  unemploymentInsuranceCap: number;
}

// Dữ liệu công dùng để tính lương, gồm ngày công, nghỉ phép và giờ làm thêm theo loại ngày.
export interface AttendanceBreakdown {
  standardWorkingDays: number;
  actualWorkingDays: number;
  paidLeaveDays: number;
  sickLeaveDays: number;
  unpaidLeaveDays: number;
  otHoursWeekday: number;
  otHoursWeekend: number;
  otHoursHoliday: number;
  otHoursNight: number;
  totalOtHours: number;
  monthlyOtCapHours: number;
  dailyOverCapHours: number;
  yearlyOverCapHours: number;
  hasDaytimeOtBeforeNight: boolean;
  nightWorkHours: number;
}

// Phân rã thu nhập trước khấu trừ; từng khoản phân biệt phần chịu thuế và miễn thuế.
export interface IncomeBreakdown {
  baseSalary: number;
  effectiveWorkingDays: number;
  proratedBaseSalary: number;
  allowances: {
    meal: number;
    transport: number;
    phone: number;
    housing: number;
    other: number;
    total: number;
  };
  otPay: {
    exempt: number;
    taxable: number;
    total: number;
  };
  nightWorkPay: {
    exempt: number;
    taxable: number;
    total: number;
  };
  unusedLeaveComp: {
    days: number;
    amount: number;
    exempt: boolean;
  };
  bonus: number;
  grossIncome: number;
}

// Cơ sở đóng và số tiền bảo hiểm của người lao động cũng như phần doanh nghiệp đóng.
export interface InsuranceBreakdown {
  insurableSalary: number;
  isSickLeaveExempt: boolean;
  employee: {
    social: number;
    health: number;
    unemployment: number;
    total: number;
  };
  employer: {
    social: number;
    health: number;
    unemployment: number;
    total: number;
  };
}

// Giải thích thu nhập chịu thuế, khoản miễn/giảm trừ và số thuế TNCN cuối cùng.
export interface TaxBreakdown {
  taxableIncome: number;
  exemptions: {
    mealAllowance: number;
    otExempt: number;
    nightExempt: number;
    unusedLeaveExempt: number;
    total: number;
  };
  deductions: {
    personal: number;
    dependents: number;
    dependentCount: number;
    insurance: number;
    total: number;
  };
  assessableIncome: number;
  pitAmount: number;
}

// Một bản ghi phiếu lương theo nhân viên và kỳ YYYY-MM; các breakdown là chi tiết để tra soát.
export interface PayrollRecord {
  _id: string;
  companyId: string;
  userId: {
    _id: string;
    fullName: string;
    email: string;
    employeeCode?: string;
    departmentId?: {
      _id: string;
      name: string;
    } | string;
    position?: string;
    role?: string;
  } | string;
  period: string; // Kỳ lương dạng YYYY-MM.
  periodLockedAt: string | null;
  policySnapshot?: PolicySnapshot;
  attendanceBreakdown?: AttendanceBreakdown;
  incomeBreakdown?: IncomeBreakdown;
  insuranceBreakdown?: InsuranceBreakdown;
  taxBreakdown?: TaxBreakdown;
  grossIncome?: number;
  netSalary: number;
  employerTotalCost?: number;
  baseSalaryProrated?: number;
  mealAllowanceTotal?: number;
  allowanceTotal?: number;
  bonusTotal?: number;
  otPayTotal?: number;
  nightPayTotal?: number;
  taxExemptOt?: number;
  taxExemptNight?: number;
  taxExemptMeal?: number;
  taxExemptLeave?: number;
  taxableIncome?: number;
  insurableSalary?: number;
  bhxhEmployee?: number;
  bhytEmployee?: number;
  bhtnEmployee?: number;
  totalInsuranceEmployee?: number;
  totalInsuranceEmployer?: number;
  personalDeductionAmount?: number;
  dependentDeductionAmount?: number;
  assessableIncome?: number;
  personalIncomeTax?: number;
  standardWorkingDays?: number;
  actualWorkingDays?: number;
  otHoursWeekday?: number;
  otHoursWeekend?: number;
  otHoursHoliday?: number;
  otHoursNight?: number;
  nightWorkHours?: number;
  paidLeaveDays?: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}
