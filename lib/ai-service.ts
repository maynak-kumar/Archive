import { Category, CATEGORIES } from './utils-app';

export interface ReceiptData {
  merchantName: string;
  amount: number;
  date: string;
  gst?: number;
  lineItems?: string[];
  confidence: number;
}

export interface AICategorizationResult {
  category: Category;
  confidence: number;
  reasoning: string;
}

export interface PolicyViolation {
  policyId: string;
  policyName: string;
  violation: string;
  severity: 'warning' | 'critical';
}

export interface AIApprovalSuggestion {
  action: 'approve' | 'reject' | 'escalate';
  reasoning: string;
  confidence: number;
}

const MERCHANT_CATEGORY_MAP: Record<string, Category> = {
  'swiggy': 'Meals',
  'zomato': 'Meals',
  'uber eats': 'Meals',
  'dominos': 'Meals',
  'mcdonalds': 'Meals',
  'kfc': 'Meals',
  'uber': 'Travel',
  'ola': 'Travel',
  'makemytrip': 'Travel',
  'cleartrip': 'Travel',
  'ixigo': 'Travel',
  'marriott': 'Accommodation',
  'treebo': 'Accommodation',
  'oyo': 'Accommodation',
  'airbnb': 'Accommodation',
  'aws': 'Software',
  'github': 'Software',
  'figma': 'Software',
  'slack': 'Software',
  'zoom': 'Software',
  'google workspace': 'Software',
  'microsoft 365': 'Software',
  'amazon': 'Office Supplies',
  'flipkart': 'Office Supplies',
  'google ads': 'Marketing',
  'facebook ads': 'Marketing',
  'linkedin ads': 'Marketing',
  'bses': 'Utilities',
  'tata power': 'Utilities'
};

function categorizeByMerchant(merchantName: string): Category {
  const lowerMerchant = merchantName.toLowerCase();
  for (const [keyword, category] of Object.entries(MERCHANT_CATEGORY_MAP)) {
    if (lowerMerchant.includes(keyword)) {
      return category;
    }
  }
  return 'Other';
}

function categorizeByAmount(amount: number, merchantName: string): Category {
  if (amount > 5000 && !merchantName.toLowerCase().includes('travel')) {
    return 'Other';
  }
  return categorizeByMerchant(merchantName);
}

function getTimeOfDaySignal(date: Date): string {
  const hour = date.getHours();
  if (hour >= 6 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 23) return 'evening';
  return 'night';
}

export async function processReceiptWithAI(_imageBase64?: string): Promise<ReceiptData | null> {
  await new Promise(resolve => setTimeout(resolve, 1500));
  
  const mockReceipts = [
    { merchantName: 'Swiggy', amount: 425, date: new Date().toISOString().split('T')[0], gst: 38.25 },
    { merchantName: 'Uber', amount: 856, date: new Date().toISOString().split('T')[0], gst: 77.04 },
    { merchantName: 'Amazon', amount: 2499, date: new Date().toISOString().split('T')[0], gst: 224.91 },
    { merchantName: 'MakeMyTrip', amount: 12499, date: new Date().toISOString().split('T')[0], gst: 1874.85 }
  ];
  
  const receipt = mockReceipts[Math.floor(Math.random() * mockReceipts.length)];
  
  return {
    ...receipt,
    confidence: 0.85 + Math.random() * 0.14,
    lineItems: ['Item 1', 'Item 2', 'Tax']
  };
}

export async function categorizeTransaction(
  merchantName: string,
  amount: number,
  transactionDate: string
): Promise<AICategorizationResult> {
  await new Promise(resolve => setTimeout(resolve, 500));
  
  const date = new Date(transactionDate);
  const timeOfDay = getTimeOfDaySignal(date);
  const dayOfWeek = date.getDay();
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
  
  let category = categorizeByAmount(amount, merchantName);
  
  if (timeOfDay === 'night' && (category === 'Meals' || category === 'Travel')) {
    category = 'Other';
  }
  
  if (isWeekend && category === 'Meals') {
    category = 'Other';
  }
  
  const confidence = 0.7 + Math.random() * 0.25;
  
  const reasoning = `Categorized as ${category} based on merchant name "${merchantName}" and amount ₹${amount}`;
  
  return { category, confidence, reasoning };
}

export async function checkPolicyViolations(
  merchantName: string,
  amount: number,
  category: Category,
  transactionDate: string,
  policies: Array<{ id: string; name: string; type: string; threshold?: number | null; category?: string | null; time_restriction?: string | null; merchant_blacklist?: string | null }>
): Promise<PolicyViolation[]> {
  await new Promise(resolve => setTimeout(resolve, 300));
  
  const violations: PolicyViolation[] = [];
  const date = new Date(transactionDate);
  const hour = date.getHours();
  const dayOfWeek = date.getDay();
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
  
  for (const policy of policies) {
    switch (policy.type) {
      case 'amount_threshold':
        if (amount > (policy.threshold || 10000)) {
          violations.push({
            policyId: policy.id,
            policyName: policy.name,
            violation: `Exceeds single transaction limit of ₹${policy.threshold} by ₹${amount - (policy.threshold || 10000)}`,
            severity: 'critical'
          });
        }
        break;
      case 'category_limit':
        if (category === policy.category && amount > (policy.threshold || 500)) {
          violations.push({
            policyId: policy.id,
            policyName: policy.name,
            violation: `${category} transaction exceeds ₹${policy.threshold} per transaction limit`,
            severity: 'warning'
          });
        }
        break;
      case 'time_restriction':
        const [startHour, endHour] = (policy.time_restriction || '23:00-06:00').split('-').map(t => parseInt(t));
        const isRestricted = startHour > endHour 
          ? (hour >= startHour || hour < endHour)
          : (hour >= startHour && hour < endHour);
        if (isRestricted) {
          violations.push({
            policyId: policy.id,
            policyName: policy.name,
            violation: `Transaction at ${hour}:00 falls within restricted hours (${policy.time_restriction})`,
            severity: 'warning'
          });
        }
        break;
      case 'merchant_blacklist':
        const blacklist = (policy.merchant_blacklist || '').toLowerCase();
        if (blacklist.split(',').some(word => merchantName.toLowerCase().includes(word.trim()))) {
          violations.push({
            policyId: policy.id,
            policyName: policy.name,
            violation: `Merchant "${merchantName}" is on the prohibited vendors list`,
            severity: 'critical'
          });
        }
        break;
      case 'weekend_flag':
        if (isWeekend && category !== 'Travel') {
          violations.push({
            policyId: policy.id,
            policyName: policy.name,
            violation: `Non-travel expense on weekend requires additional approval`,
            severity: 'warning'
          });
        }
        break;
    }
  }
  
  return violations;
}

export async function getAIApprovalSuggestion(
  transaction: { merchantName: string; amount: number; category: string; flaggedReason?: string },
  policyViolations: PolicyViolation[]
): Promise<AIApprovalSuggestion> {
  await new Promise(resolve => setTimeout(resolve, 800));
  
  if (policyViolations.some(v => v.severity === 'critical')) {
    return {
      action: 'escalate',
      reasoning: `Transaction has ${policyViolations.length} critical policy violation(s). Requires CFO review.`,
      confidence: 0.92
    };
  }
  
  if (policyViolations.length > 0) {
    return {
      action: 'reject',
      reasoning: `Transaction violates ${policyViolations.length} policy rule(s): ${policyViolations.map(v => v.violation).join('; ')}`,
      confidence: 0.85
    };
  }
  
  if (transaction.amount > 50000) {
    return {
      action: 'escalate',
      reasoning: 'High-value transaction (>₹50,000) requires senior management approval',
      confidence: 0.78
    };
  }
  
  return {
    action: 'approve',
    reasoning: `Transaction appears legitimate: ${transaction.category} expense of ₹${transaction.amount} at ${transaction.merchantName}`,
    confidence: 0.88
  };
}
