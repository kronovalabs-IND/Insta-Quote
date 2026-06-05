export interface MaterialItem {
  name: string;
  unit: string;
  unitCost: number;
}

export interface LaborRate {
  serviceName: string;
  ratePerHour: number;
}

export interface SetupFee {
  machineName: string;
  fee: number;
}

export interface PricingMatrix {
  materials: MaterialItem[];
  laborRates: LaborRate[];
  setupFees: SetupFee[];
}

export interface SmeConfig {
  id: string;
  company_name: string;
  baseline_markup_percentage: number;
  hourly_labor_rate: number;
  pricing_matrix: PricingMatrix;
}

export type QuoteStatus = 'processing' | 'ready_for_review' | 'sent';

export interface QuoteRequest {
  id: string;
  sme_id: string;
  client_name: string;
  client_email: string;
  status: QuoteStatus;
  file_name: string;
  file_type: string;
  created_at: string;
  raw_analysis_summary?: string;
  total_cost?: number;
  total_price?: number;
}

export interface QuoteLineItem {
  id: string;
  quote_request_id: string;
  item_name: string;
  quantity: number;
  cost_per_unit: number;
  price_per_unit: number;
  source_derivation_notes: string;
}

// System-wide default pricing matrix for trade services
export const DEFAULT_PRICING_MATRIX: PricingMatrix = {
  materials: [
    { name: "Structural Carbon Steel (A36)", unit: "lbs", unitCost: 1.25 },
    { name: "Stainless Steel Plate (304)", unit: "sq_ft", unitCost: 15.50 },
    { name: "6061-T6 Aluminum billet", unit: "lbs", unitCost: 4.80 },
    { name: "1.5\" Schedule 40 Steel Tubing", unit: "ft", unitCost: 3.50 },
    { name: "Industrial Powder Coat (Matte Black)", unit: "sq_ft", unitCost: 2.20 },
    { name: "Premium Commercial Card Stock 12pt", unit: "sheets", unitCost: 0.18 },
    { name: "Eco-solvent Cyan/Magenta/Yellow Ink", unit: "ml", unitCost: 0.45 },
  ],
  laborRates: [
    { serviceName: "TIG Welding / Assembly", ratePerHour: 85.00 },
    { serviceName: "Precision CNC Machine Operator", ratePerHour: 95.00 },
    { serviceName: "Standard Drafting & Design Call", ratePerHour: 110.00 },
    { serviceName: "High-Volume Print Supervision", ratePerHour: 65.00 },
  ],
  setupFees: [
    { machineName: "5-Axis CNC Milling Station Setup", fee: 150.00 },
    { machineName: "High-Power Laser Cutter Calibration", fee: 90.00 },
    { machineName: "Commercial Offset Printing Press Setup", fee: 200.00 },
  ]
};

// Structural response pattern expected from the Gemini API model
export interface GeminiEstimationResponse {
  client_name?: string;
  client_email?: string;
  analysis_summary: string;
  line_items: Array<{
    item_name: string;
    quantity: number;
    cost_per_unit: number;
    source_derivation_notes: string;
  }>;
}
