/**
 * [Kiểu dữ liệu TypeScript] Định nghĩa kiểu dữ liệu Bảng lương, Phiếu lương 2026 và các khoản khấu trừ thuế/BHXH.
 */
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

export interface PolicySnapshot {
  taxPolicy: TaxPolicySnapshot;
  insuranceRates: InsuranceRatesSnapshot;
  socialInsuranceCap: number;
  unemploymentInsuranceCap: number;
}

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
  period: string; // YYYY-MM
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

export interface PayrollSummary {
  period: string;
  isLocked: boolean;
  periodLockedAt: string | null;
  totalEmployees: number;
  totalGrossSalary: number;
  totalNetSalary: number;
  totalEmployeeInsurance: number;
  totalEmployerInsurance: number;
  totalPit: number;
  totalEmployerCost: number;
}
