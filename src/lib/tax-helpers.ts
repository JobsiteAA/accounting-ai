// US Federal tax brackets 2024 (simplified for contractors)
const FEDERAL_TAX_BRACKETS = [
  { min: 0, max: 11600, rate: 0.1 },
  { min: 11600, max: 47150, rate: 0.12 },
  { min: 47150, max: 100525, rate: 0.22 },
  { min: 100525, max: 191950, rate: 0.24 },
  { min: 191950, max: 243725, rate: 0.32 },
  { min: 243725, max: 609350, rate: 0.35 },
  { min: 609350, max: Infinity, rate: 0.37 },
];

const SELF_EMPLOYMENT_RATE = 0.153; // 15.3% SE tax
const SE_DEDUCTION_RATE = 0.5; // Can deduct half of SE tax

export interface TaxCalculation {
  grossIncome: number;
  selfEmploymentTax: number;
  seDeduction: number;
  adjustedGrossIncome: number;
  federalIncomeTax: number;
  effectiveFederalRate: number;
  totalTaxes: number;
  effectiveTotalRate: number;
  netIncome: number;
  quarterlyEstimate: number;
}

export function calculateContractorTax(grossIncome: number): TaxCalculation {
  // Self-employment tax
  const selfEmploymentTax = grossIncome * SELF_EMPLOYMENT_RATE;
  const seDeduction = selfEmploymentTax * SE_DEDUCTION_RATE;

  // Adjusted gross income
  const adjustedGrossIncome = grossIncome - seDeduction;

  // Federal income tax (progressive brackets)
  let federalIncomeTax = 0;
  let remaining = adjustedGrossIncome;
  for (const bracket of FEDERAL_TAX_BRACKETS) {
    if (remaining <= 0) break;
    const taxableInBracket = Math.min(remaining, bracket.max - bracket.min);
    federalIncomeTax += taxableInBracket * bracket.rate;
    remaining -= taxableInBracket;
  }

  const totalTaxes = selfEmploymentTax + federalIncomeTax;
  const effectiveFederalRate = grossIncome > 0 ? federalIncomeTax / grossIncome : 0;
  const effectiveTotalRate = grossIncome > 0 ? totalTaxes / grossIncome : 0;

  return {
    grossIncome,
    selfEmploymentTax: Math.round(selfEmploymentTax * 100) / 100,
    seDeduction: Math.round(seDeduction * 100) / 100,
    adjustedGrossIncome: Math.round(adjustedGrossIncome * 100) / 100,
    federalIncomeTax: Math.round(federalIncomeTax * 100) / 100,
    effectiveFederalRate,
    totalTaxes: Math.round(totalTaxes * 100) / 100,
    effectiveTotalRate,
    netIncome: Math.round((grossIncome - totalTaxes) * 100) / 100,
    quarterlyEstimate: Math.round((totalTaxes / 4) * 100) / 100,
  };
}

export function calculatePayrollTax(
  grossPay: number,
  taxRate = 0.25
): { gross: number; withheld: number; net: number } {
  const withheld = Math.round(grossPay * taxRate * 100) / 100;
  return { gross: grossPay, withheld, net: grossPay - withheld };
}

export function calculateInvoiceTax(subtotal: number, taxRate = 0.08): number {
  return Math.round(subtotal * taxRate * 100) / 100;
}
