import { useEffect, useMemo, useReducer, useState, type ReactElement } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';

type Screen = 'home' | 'game1' | 'game2' | 'game3' | 'game4';

type Difficulty = 'Beginner' | 'Intermediate';

type BudgetCategory = {
  key: string;
  name: string;
  essential: boolean;
  recommendedPct: number;
  maxPct: number;
  tooltip: string;
};

type Stock = {
  ticker: string;
  name: string;
  sector: string;
  price: number;
};

type Holding = {
  ticker: string;
  shares: number;
  avgCost: number;
};

type Debt = {
  key: string;
  name: string;
  balance: number;
  annualRate: number;
  minPayment: number;
};

type LifeChoice = {
  label: string;
  resultText: string;
  lesson: string;
  deltaWorth: number;
  deltaHappiness: number;
  deltaSecurity: number;
  investmentBoost?: number;
};

type Chapter = {
  age: number;
  title: string;
  prompt: string;
  expertTip: string;
  choices: [LifeChoice, LifeChoice, LifeChoice];
};

type SuiteState = {
  screen: Screen;
  budgetBlitz: {
    income: number;
    lifeEvent: { text: string; extraCost: number } | null;
    allocations: Record<string, number>;
    submitted: boolean;
  };
  stockSafari: {
    month: number;
    cash: number;
    stocks: Stock[];
    holdings: Holding[];
    history: Array<{ month: number; value: number }>;
    lastEvent: string;
    didYouKnow: string;
    ended: boolean;
    transactions: Array<{ ticker: string; action: 'buy' | 'sell'; pnl: number }>;
  };
  debtDestroyer: {
    strategy: 'avalanche' | 'snowball' | 'custom' | null;
    month: number;
    debts: Debt[];
    interestPaid: number;
    clearedThisRound: string[];
    history: Array<{ month: number; totalBalance: number }>;
    finished: boolean;
    customExtraAllocation: Record<string, number>;
  };
  lifeChoices: {
    started: boolean;
    profile: { name: string; job: 'Engineer' | 'Designer' | 'Analyst'; salary: number } | null;
    chapterIndex: number;
    netWorth: number;
    happiness: number;
    security: number;
    investedAmount: number;
    choiceLog: Array<{ chapterTitle: string; choiceLabel: string; deltaWorth: number }>;
    revealExpertTip: boolean;
    completed: boolean;
  };
};

type Action =
  | { type: 'GO_HOME' }
  | { type: 'GO_GAME'; screen: Exclude<Screen, 'home'> }
  | { type: 'BUDGET_SET'; key: string; value: number }
  | { type: 'BUDGET_SUBMIT' }
  | { type: 'BUDGET_TRY_AGAIN' }
  | { type: 'BUDGET_NEXT_MONTH' }
  | { type: 'STOCK_BUY'; ticker: string; qty: number }
  | { type: 'STOCK_SELL'; ticker: string; qty: number }
  | { type: 'STOCK_NEXT_MONTH' }
  | { type: 'DEBT_SET_STRATEGY'; strategy: 'avalanche' | 'snowball' | 'custom' }
  | { type: 'DEBT_SET_CUSTOM'; key: string; value: number }
  | { type: 'DEBT_RUN_MONTH' }
  | { type: 'LIFE_START'; name: string; job: 'Engineer' | 'Designer' | 'Analyst' }
  | { type: 'LIFE_CHOOSE'; choice: LifeChoice }
  | { type: 'LIFE_TOGGLE_TIP' };

const emerald = '#10b981';
const red = '#ef4444';

const budgetCategories: BudgetCategory[] = [
  { key: 'rent', name: 'Rent/Housing', essential: true, recommendedPct: 30, maxPct: 45, tooltip: 'Keep housing around 25-35% of income.' },
  { key: 'groceries', name: 'Groceries', essential: true, recommendedPct: 10, maxPct: 20, tooltip: 'Meal planning can reduce grocery overspend.' },
  { key: 'transport', name: 'Transportation', essential: true, recommendedPct: 8, maxPct: 18, tooltip: 'Include fuel, public transit, and maintenance.' },
  { key: 'entertainment', name: 'Entertainment', essential: false, recommendedPct: 7, maxPct: 20, tooltip: 'Great area to trim if savings are low.' },
  { key: 'savings', name: 'Savings', essential: true, recommendedPct: 20, maxPct: 40, tooltip: 'Aim for at least 20% savings.' },
  { key: 'insurance', name: 'Insurance', essential: true, recommendedPct: 5, maxPct: 12, tooltip: 'Insurance protects against catastrophic loss.' },
  { key: 'utilities', name: 'Utilities', essential: true, recommendedPct: 6, maxPct: 12, tooltip: 'Track bill spikes and optimize energy usage.' },
  { key: 'emergency', name: 'Emergency Fund', essential: true, recommendedPct: 8, maxPct: 25, tooltip: 'Target 3-6 months expenses over time.' },
  { key: 'dining', name: 'Dining Out', essential: false, recommendedPct: 4, maxPct: 15, tooltip: 'Small cuts here improve monthly cash flow.' },
  { key: 'clothing', name: 'Clothing', essential: false, recommendedPct: 2, maxPct: 12, tooltip: 'Budget seasonal needs ahead of time.' }
];

const lifeEvents = [
  { text: 'Car broke down - unexpected repair bill.', extraCost: 5000 },
  { text: 'Medical checkup and medicines this month.', extraCost: 3500 },
  { text: 'Family function travel expense popped up.', extraCost: 4200 },
  { text: 'Laptop repair needed for work.', extraCost: 6000 }
];

const investingTips = [
  'Diversification reduces single-stock risk.',
  'High returns often come with high volatility.',
  'Review portfolio allocation regularly.',
  'Market cycles are normal, avoid panic selling.',
  'Long-term investing rewards consistency.'
];

const sectorEvents = [
  { text: 'Tech sector boom! SunTech demand surges.', sector: 'Tech', bump: [8, 30] as [number, number] },
  { text: 'Monsoon failure hurts agriculture output.', sector: 'Agriculture', bump: [-25, -6] as [number, number] },
  { text: 'Interest rates drop and banks rally.', sector: 'Finance', bump: [4, 22] as [number, number] },
  { text: 'Fuel costs rise, logistics margins shrink.', sector: 'Logistics', bump: [-18, -4] as [number, number] },
  { text: 'Healthcare subsidy announced by government.', sector: 'Healthcare', bump: [5, 24] as [number, number] },
  { text: 'Energy prices remain stable this quarter.', sector: 'Energy', bump: [-6, 12] as [number, number] }
];

const initialStocks: Stock[] = [
  { ticker: 'SNTC', name: 'SunTech Corp', sector: 'Tech', price: 240 },
  { ticker: 'GRFM', name: 'GreenFarm Ltd', sector: 'Agriculture', price: 130 },
  { ticker: 'MGBK', name: 'MegaBank Financial', sector: 'Finance', price: 180 },
  { ticker: 'SWMV', name: 'SwiftMove Logistics', sector: 'Logistics', price: 160 },
  { ticker: 'HLTH', name: 'HealthPlus Inc', sector: 'Healthcare', price: 210 },
  { ticker: 'PWGD', name: 'PowerGrid Energy', sector: 'Energy', price: 150 }
];

const initialDebts: Debt[] = [
  { key: 'credit', name: 'Credit Card Debt', balance: 80000, annualRate: 36, minPayment: 4000 },
  { key: 'personal', name: 'Personal Loan', balance: 200000, annualRate: 14, minPayment: 7000 },
  { key: 'car', name: 'Car Loan', balance: 350000, annualRate: 10, minPayment: 9000 },
  { key: 'student', name: 'Student Loan', balance: 150000, annualRate: 8, minPayment: 5000 }
];

const jobs = {
  Engineer: 62000,
  Designer: 52000,
  Analyst: 58000
} as const;

const chapters: Chapter[] = [
  {
    age: 22,
    title: 'First Paycheck',
    prompt: 'You just got your first salary of Rs 40,000. What do you do?',
    expertTip: 'Advisors suggest paying yourself first with automatic savings/investing before lifestyle spend.',
    choices: [
      { label: 'Spend it all celebrating', resultText: 'Fun memories, but no cushion built.', lesson: 'Impulse spending delays financial stability.', deltaWorth: -5000, deltaHappiness: 10, deltaSecurity: -8 },
      { label: 'Save 30%, spend the rest', resultText: 'You create a healthy habit early.', lesson: 'Consistency beats intensity in personal finance.', deltaWorth: 12000, deltaHappiness: 5, deltaSecurity: 10 },
      { label: 'Invest Rs 10,000 in index fund', resultText: 'Your money starts compounding quietly.', lesson: 'Early investing benefits from time in market.', deltaWorth: 10000, deltaHappiness: 3, deltaSecurity: 12, investmentBoost: 10000 }
    ]
  },
  {
    age: 24,
    title: 'Housing Decision',
    prompt: 'Your lease is up. Where do you live?',
    expertTip: 'Housing costs above 35% of income can choke savings and flexibility.',
    choices: [
      { label: 'Rent a fancy apartment', resultText: 'Great lifestyle but thin monthly surplus.', lesson: 'Lifestyle creep can quietly erode wealth.', deltaWorth: -20000, deltaHappiness: 8, deltaSecurity: -12 },
      { label: 'Rent modest apartment', resultText: 'Balanced choice with room to save.', lesson: 'Moderation often wins long-term.', deltaWorth: 5000, deltaHappiness: 4, deltaSecurity: 8 },
      { label: 'Live with family temporarily', resultText: 'Savings accelerate strongly.', lesson: 'Short-term sacrifice can create long-term optionality.', deltaWorth: 15000, deltaHappiness: -2, deltaSecurity: 14 }
    ]
  },
  {
    age: 26,
    title: 'Marriage Planning',
    prompt: 'Wedding planning begins. What budget style do you choose?',
    expertTip: 'Cap one-time celebration spend; avoid long-term debt for short-term events.',
    choices: [
      { label: 'Lavish wedding on credit', resultText: 'Memorable event, heavy debt follows.', lesson: 'Debt-funded lifestyle events carry long tail costs.', deltaWorth: -80000, deltaHappiness: 12, deltaSecurity: -18 },
      { label: 'Moderate wedding with savings', resultText: 'You celebrate and stay financially stable.', lesson: 'Align spending with values and capacity.', deltaWorth: -25000, deltaHappiness: 7, deltaSecurity: 4 },
      { label: 'Simple ceremony + invest difference', resultText: 'You gain future flexibility.', lesson: 'Opportunity cost matters in every big decision.', deltaWorth: 20000, deltaHappiness: 4, deltaSecurity: 12, investmentBoost: 20000 }
    ]
  },
  {
    age: 28,
    title: 'Buy a Car?',
    prompt: 'Daily commute is tiring. What do you do?',
    expertTip: 'Total cost of ownership matters more than EMI alone.',
    choices: [
      { label: 'New premium car loan', resultText: 'Comfort improves, finances tighten.', lesson: 'Depreciating assets should fit cash flow.', deltaWorth: -60000, deltaHappiness: 9, deltaSecurity: -10 },
      { label: 'Reliable used car', resultText: 'You improve convenience with manageable cost.', lesson: 'Value buys outperform status buys.', deltaWorth: -20000, deltaHappiness: 6, deltaSecurity: 4 },
      { label: 'Public transit + save/invest', resultText: 'You maximize surplus for bigger goals.', lesson: 'Delayed upgrades can accelerate wealth.', deltaWorth: 15000, deltaHappiness: -1, deltaSecurity: 10, investmentBoost: 12000 }
    ]
  },
  {
    age: 30,
    title: 'Insurance Crossroads',
    prompt: 'You review protection for health and life risk.',
    expertTip: 'Insurance is risk transfer, not an investment shortcut.',
    choices: [
      { label: 'Skip insurance to save money', resultText: 'Short-term cash improves but risk is exposed.', lesson: 'Uninsured shocks can erase years of savings.', deltaWorth: 8000, deltaHappiness: 2, deltaSecurity: -20 },
      { label: 'Basic health + term insurance', resultText: 'You create a solid protection floor.', lesson: 'Cover major risks before chasing returns.', deltaWorth: -6000, deltaHappiness: 3, deltaSecurity: 16 },
      { label: 'Comprehensive plan + emergency top-up', resultText: 'Strong safety net and reduced stress.', lesson: 'Protection improves decision quality under uncertainty.', deltaWorth: -12000, deltaHappiness: 4, deltaSecurity: 20 }
    ]
  },
  {
    age: 33,
    title: 'Family Expansion',
    prompt: 'You plan for a child. How do you respond financially?',
    expertTip: 'Add child-related line items early: health, education, and contingency.',
    choices: [
      { label: 'No plan, adjust later', resultText: 'Costs feel overwhelming month to month.', lesson: 'Predictable expenses need proactive planning.', deltaWorth: -30000, deltaHappiness: 6, deltaSecurity: -12 },
      { label: 'Structured budget and sinking funds', resultText: 'Cash flow remains controlled.', lesson: 'Sinking funds smooth financial stress.', deltaWorth: -10000, deltaHappiness: 5, deltaSecurity: 10 },
      { label: 'Start education fund + term increase', resultText: 'You protect long-term goals early.', lesson: 'Early preparation lowers future pressure.', deltaWorth: -5000, deltaHappiness: 4, deltaSecurity: 14, investmentBoost: 15000 }
    ]
  },
  {
    age: 36,
    title: 'Side Hustle Opportunity',
    prompt: 'A side business idea emerges. What do you do?',
    expertTip: 'Validate demand before large upfront investments.',
    choices: [
      { label: 'Quit job and go all in immediately', resultText: 'Revenue volatility increases stress.', lesson: 'Risk stacking can be dangerous without runway.', deltaWorth: -40000, deltaHappiness: 3, deltaSecurity: -16 },
      { label: 'Pilot part-time with strict budget', resultText: 'You test safely and learn fast.', lesson: 'Small experiments beat big assumptions.', deltaWorth: 18000, deltaHappiness: 7, deltaSecurity: 8 },
      { label: 'Decline opportunity entirely', resultText: 'Stability preserved, upside missed.', lesson: 'Avoiding all risk can limit growth.', deltaWorth: 2000, deltaHappiness: 0, deltaSecurity: 2 }
    ]
  },
  {
    age: 39,
    title: 'Market Crash Response',
    prompt: 'Markets fall 25%. How do you react?',
    expertTip: 'Panic selling locks losses; disciplined rebalancing usually wins.',
    choices: [
      { label: 'Sell everything in panic', resultText: 'You avoid further volatility but lock losses.', lesson: 'Behavior often hurts more than markets.', deltaWorth: -50000, deltaHappiness: -4, deltaSecurity: -18 },
      { label: 'Hold and continue SIP', resultText: 'You stay calm through cycle noise.', lesson: 'Long-term strategy beats emotional timing.', deltaWorth: 20000, deltaHappiness: 3, deltaSecurity: 14, investmentBoost: 10000 },
      { label: 'Buy more quality assets', resultText: 'You capitalize on lower valuations.', lesson: 'Prepared cash enables opportunity in downturns.', deltaWorth: 30000, deltaHappiness: 2, deltaSecurity: 16, investmentBoost: 15000 }
    ]
  },
  {
    age: 42,
    title: 'Retirement Planning',
    prompt: 'Retirement is no longer far away. What is your approach?',
    expertTip: 'Increase retirement contributions as income grows and debt drops.',
    choices: [
      { label: 'Rely on future salary hikes', resultText: 'No structured progress is made.', lesson: 'Hope is not a retirement strategy.', deltaWorth: 0, deltaHappiness: 1, deltaSecurity: -12 },
      { label: 'Increase retirement SIP by 10%', resultText: 'Compounding tailwind improves final outcome.', lesson: 'Contribution rate matters most late game.', deltaWorth: 15000, deltaHappiness: 2, deltaSecurity: 12, investmentBoost: 10000 },
      { label: 'Max out retirement + rebalance', resultText: 'Portfolio resilience improves.', lesson: 'Asset allocation and consistency drive outcomes.', deltaWorth: 25000, deltaHappiness: 2, deltaSecurity: 16, investmentBoost: 12000 }
    ]
  },
  {
    age: 45,
    title: 'Health Emergency',
    prompt: 'A major health event occurs in the family. How prepared are you?',
    expertTip: 'Emergency funds and insurance are the first defense for financial shocks.',
    choices: [
      { label: 'Use credit cards and loans', resultText: 'Immediate needs covered, but debt burden spikes.', lesson: 'Lack of protection converts shock into long debt cycle.', deltaWorth: -90000, deltaHappiness: -8, deltaSecurity: -24 },
      { label: 'Use emergency fund + insurance claim', resultText: 'You absorb the shock with manageable impact.', lesson: 'Preparedness preserves dignity and options.', deltaWorth: -20000, deltaHappiness: -2, deltaSecurity: 10 },
      { label: 'Well-covered insurance + contingency assets', resultText: 'You recover faster with less financial stress.', lesson: 'Financial resilience is built before crisis.', deltaWorth: -5000, deltaHappiness: -1, deltaSecurity: 16 }
    ]
  }
];

const tipsOfTheDay = [
  'Pay yourself first: automate savings every payday.',
  'Build an emergency fund before chasing high-risk returns.',
  'Track spending weekly to prevent monthly surprises.',
  'Use insurance to protect against large financial shocks.',
  'Diversify investments to reduce concentration risk.',
  'Debt avalanche reduces total interest paid over time.',
  'Lifestyle inflation quietly destroys long-term wealth.',
  'Small recurring expenses matter more than one-time splurges.',
  'Review goals quarterly and adjust contribution rates.',
  'Financial consistency beats financial intensity.'
];

const gameCards: Array<{
  screen: Exclude<Screen, 'home'>;
  icon: string;
  title: string;
  difficulty: Difficulty;
  description: string;
}> = [
  {
    screen: 'game1',
    icon: '💸',
    title: 'Budget Blitz',
    difficulty: 'Beginner',
    description: 'Allocate monthly income with smart tradeoffs, score your budget health, and react to life events.'
  },
  {
    screen: 'game2',
    icon: '📈',
    title: 'Stock Market Safari',
    difficulty: 'Intermediate',
    description: 'Manage a virtual portfolio across 12 months of market events, decisions, and volatility.'
  },
  {
    screen: 'game3',
    icon: '🧨',
    title: 'Debt Destroyer',
    difficulty: 'Intermediate',
    description: 'Choose avalanche, snowball, or custom strategy to eliminate debt and minimize interest.'
  },
  {
    screen: 'game4',
    icon: '🧭',
    title: 'Life Choices: Financial Adventure',
    difficulty: 'Beginner',
    description: 'Navigate 10 life chapters and watch how decisions shape net worth, happiness, and security.'
  }
];

const randomBetween = (min: number, max: number): number => min + Math.random() * (max - min);

const pick = <T,>(items: T[]): T => items[Math.floor(Math.random() * items.length)];

const initialState = (): SuiteState => ({
  screen: 'home',
  budgetBlitz: {
    income: 50000,
    lifeEvent: null,
    allocations: Object.fromEntries(budgetCategories.map((category) => [category.key, 0])),
    submitted: false
  },
  stockSafari: {
    month: 1,
    cash: 100000,
    stocks: initialStocks,
    holdings: [],
    history: [{ month: 0, value: 100000 }],
    lastEvent: 'Market opens steady. Begin with a diversified mindset.',
    didYouKnow: investingTips[0],
    ended: false,
    transactions: []
  },
  debtDestroyer: {
    strategy: null,
    month: 0,
    debts: initialDebts,
    interestPaid: 0,
    clearedThisRound: [],
    history: [{ month: 0, totalBalance: initialDebts.reduce((sum, debt) => sum + debt.balance, 0) }],
    finished: false,
    customExtraAllocation: Object.fromEntries(initialDebts.map((debt) => [debt.key, 1]))
  },
  lifeChoices: {
    started: false,
    profile: null,
    chapterIndex: 0,
    netWorth: 0,
    happiness: 50,
    security: 50,
    investedAmount: 0,
    choiceLog: [],
    revealExpertTip: false,
    completed: false
  }
});

const calculatePortfolioValue = (cash: number, holdings: Holding[], stocks: Stock[]): number => {
  const stockMap = new Map(stocks.map((stock) => [stock.ticker, stock.price]));
  const holdingsValue = holdings.reduce((sum, holding) => sum + (stockMap.get(holding.ticker) ?? 0) * holding.shares, 0);
  return Math.round(cash + holdingsValue);
};

const sortedByStrategy = (debts: Debt[], strategy: 'avalanche' | 'snowball'): Debt[] => {
  if (strategy === 'avalanche') {
    return [...debts].sort((left, right) => right.annualRate - left.annualRate);
  }
  return [...debts].sort((left, right) => left.balance - right.balance);
};

const applyDebtMonth = (
  currentDebts: Debt[],
  strategy: 'avalanche' | 'snowball' | 'custom',
  customExtra: Record<string, number>,
  monthlyBudget: number
): {
  debts: Debt[];
  interestPaid: number;
  cleared: string[];
} => {
  const debts = currentDebts.map((debt) => ({ ...debt }));

  let interestPaid = 0;
  debts.forEach((debt) => {
    const interest = debt.balance * (debt.annualRate / 100 / 12);
    debt.balance += interest;
    interestPaid += interest;
  });

  let budgetLeft = monthlyBudget;
  debts.forEach((debt) => {
    const payment = Math.min(debt.minPayment, debt.balance, budgetLeft);
    debt.balance -= payment;
    budgetLeft -= payment;
  });

  if (budgetLeft > 0) {
    if (strategy === 'custom') {
      const positiveKeys = debts.filter((debt) => debt.balance > 0).map((debt) => debt.key);
      const totalWeight = positiveKeys.reduce((sum, key) => sum + Math.max(0, customExtra[key] ?? 0), 0) || positiveKeys.length;
      positiveKeys.forEach((key, index) => {
        const debt = debts.find((item) => item.key === key);
        if (!debt || budgetLeft <= 0) {
          return;
        }
        const weight = Math.max(0, customExtra[key] ?? 0) || (totalWeight === 0 ? 1 : 0);
        const chunk = index === positiveKeys.length - 1 ? budgetLeft : (budgetLeft * weight) / totalWeight;
        const payment = Math.min(chunk, debt.balance);
        debt.balance -= payment;
      });
      budgetLeft = 0;
    } else {
      const ordering = sortedByStrategy(debts.filter((debt) => debt.balance > 0), strategy);
      for (const debt of ordering) {
        if (budgetLeft <= 0) {
          break;
        }
        const payment = Math.min(debt.balance, budgetLeft);
        debt.balance -= payment;
        budgetLeft -= payment;
      }
    }
  }

  const cleared = debts.filter((debt) => debt.balance <= 1).map((debt) => debt.key);
  debts.forEach((debt) => {
    debt.balance = Math.max(0, Math.round(debt.balance));
  });

  return {
    debts,
    interestPaid: Math.round(interestPaid),
    cleared
  };
};

const simulateDebtPayoffMonths = (strategy: 'avalanche' | 'snowball' | 'custom', extraMonthly: number): { months: number; interest: number } => {
  let debts = initialDebts.map((debt) => ({ ...debt }));
  let months = 0;
  let interest = 0;

  while (debts.some((debt) => debt.balance > 0) && months < 240) {
    const result = applyDebtMonth(
      debts,
      strategy,
      Object.fromEntries(initialDebts.map((debt) => [debt.key, 1])),
      25000 + extraMonthly
    );
    debts = result.debts;
    interest += result.interestPaid;
    months += 1;
  }

  return { months, interest };
};

const gradeFromScore = (score: number): 'A' | 'B' | 'C' | 'D' => {
  if (score >= 80) {
    return 'A';
  }
  if (score >= 60) {
    return 'B';
  }
  if (score >= 40) {
    return 'C';
  }
  return 'D';
};

const reducer = (state: SuiteState, action: Action): SuiteState => {
  switch (action.type) {
    case 'GO_HOME':
      return initialState();
    case 'GO_GAME':
      return {
        ...state,
        screen: action.screen
      };
    case 'BUDGET_SET': {
      return {
        ...state,
        budgetBlitz: {
          ...state.budgetBlitz,
          allocations: {
            ...state.budgetBlitz.allocations,
            [action.key]: action.value
          }
        }
      };
    }
    case 'BUDGET_SUBMIT':
      return {
        ...state,
        budgetBlitz: {
          ...state.budgetBlitz,
          submitted: true
        }
      };
    case 'BUDGET_TRY_AGAIN':
      return {
        ...state,
        budgetBlitz: {
          ...state.budgetBlitz,
          allocations: Object.fromEntries(budgetCategories.map((category) => [category.key, 0])),
          submitted: false
        }
      };
    case 'BUDGET_NEXT_MONTH': {
      const incomeDelta = Math.round(state.budgetBlitz.income * randomBetween(-0.1, 0.1));
      return {
        ...state,
        budgetBlitz: {
          income: Math.max(20000, state.budgetBlitz.income + incomeDelta),
          lifeEvent: pick(lifeEvents),
          allocations: Object.fromEntries(budgetCategories.map((category) => [category.key, 0])),
          submitted: false
        }
      };
    }
    case 'STOCK_BUY': {
      const stock = state.stockSafari.stocks.find((item) => item.ticker === action.ticker);
      if (!stock || action.qty <= 0) {
        return state;
      }
      const cost = stock.price * action.qty;
      if (cost > state.stockSafari.cash) {
        return state;
      }

      const existing = state.stockSafari.holdings.find((holding) => holding.ticker === action.ticker);
      const updatedHoldings = existing
        ? state.stockSafari.holdings.map((holding) =>
            holding.ticker === action.ticker
              ? {
                  ...holding,
                  avgCost: (holding.avgCost * holding.shares + cost) / (holding.shares + action.qty),
                  shares: holding.shares + action.qty
                }
              : holding
          )
        : [...state.stockSafari.holdings, { ticker: action.ticker, shares: action.qty, avgCost: stock.price }];

      return {
        ...state,
        stockSafari: {
          ...state.stockSafari,
          cash: state.stockSafari.cash - cost,
          holdings: updatedHoldings,
          transactions: [...state.stockSafari.transactions, { ticker: action.ticker, action: 'buy', pnl: 0 }]
        }
      };
    }
    case 'STOCK_SELL': {
      const stock = state.stockSafari.stocks.find((item) => item.ticker === action.ticker);
      const holding = state.stockSafari.holdings.find((item) => item.ticker === action.ticker);
      if (!stock || !holding || action.qty <= 0 || holding.shares < action.qty) {
        return state;
      }

      const revenue = stock.price * action.qty;
      const pnl = Math.round((stock.price - holding.avgCost) * action.qty);
      const updatedHoldings = state.stockSafari.holdings
        .map((item) => (item.ticker === action.ticker ? { ...item, shares: item.shares - action.qty } : item))
        .filter((item) => item.shares > 0);

      return {
        ...state,
        stockSafari: {
          ...state.stockSafari,
          cash: state.stockSafari.cash + revenue,
          holdings: updatedHoldings,
          transactions: [...state.stockSafari.transactions, { ticker: action.ticker, action: 'sell', pnl }]
        }
      };
    }
    case 'STOCK_NEXT_MONTH': {
      if (state.stockSafari.ended) {
        return state;
      }
      const event = pick(sectorEvents);
      const updatedStocks = state.stockSafari.stocks.map((stock) => {
        const baseChange = randomBetween(-0.25, 0.3);
        const sectorChange = stock.sector === event.sector ? randomBetween(event.bump[0] / 100, event.bump[1] / 100) : baseChange / 2;
        const nextPrice = Math.max(40, Math.round(stock.price * (1 + sectorChange)));
        return { ...stock, price: nextPrice };
      });

      const month = state.stockSafari.month + 1;
      const portfolioValue = calculatePortfolioValue(state.stockSafari.cash, state.stockSafari.holdings, updatedStocks);

      return {
        ...state,
        stockSafari: {
          ...state.stockSafari,
          month,
          stocks: updatedStocks,
          history: [...state.stockSafari.history, { month, value: portfolioValue }],
          lastEvent: event.text,
          didYouKnow: pick(investingTips),
          ended: month >= 12
        }
      };
    }
    case 'DEBT_SET_STRATEGY':
      return {
        ...state,
        debtDestroyer: {
          ...state.debtDestroyer,
          strategy: action.strategy
        }
      };
    case 'DEBT_SET_CUSTOM':
      return {
        ...state,
        debtDestroyer: {
          ...state.debtDestroyer,
          customExtraAllocation: {
            ...state.debtDestroyer.customExtraAllocation,
            [action.key]: action.value
          }
        }
      };
    case 'DEBT_RUN_MONTH': {
      if (!state.debtDestroyer.strategy || state.debtDestroyer.finished) {
        return state;
      }

      const result = applyDebtMonth(
        state.debtDestroyer.debts,
        state.debtDestroyer.strategy,
        state.debtDestroyer.customExtraAllocation,
        25000
      );
      const month = state.debtDestroyer.month + 1;
      const totalBalance = result.debts.reduce((sum, debt) => sum + debt.balance, 0);

      return {
        ...state,
        debtDestroyer: {
          ...state.debtDestroyer,
          month,
          debts: result.debts,
          interestPaid: state.debtDestroyer.interestPaid + result.interestPaid,
          clearedThisRound: result.cleared,
          history: [...state.debtDestroyer.history, { month, totalBalance }],
          finished: totalBalance <= 0
        }
      };
    }
    case 'LIFE_START':
      return {
        ...state,
        lifeChoices: {
          ...state.lifeChoices,
          started: true,
          profile: {
            name: action.name,
            job: action.job,
            salary: jobs[action.job]
          }
        }
      };
    case 'LIFE_CHOOSE': {
      const chapter = chapters[state.lifeChoices.chapterIndex];
      const worthFromInvestments = Math.round(state.lifeChoices.investedAmount * 0.08);
      const netWorth = state.lifeChoices.netWorth + action.choice.deltaWorth + worthFromInvestments;
      const investment = state.lifeChoices.investedAmount + (action.choice.investmentBoost ?? 0);
      const chapterIndex = state.lifeChoices.chapterIndex + 1;

      return {
        ...state,
        lifeChoices: {
          ...state.lifeChoices,
          chapterIndex,
          netWorth,
          happiness: Math.max(0, Math.min(100, state.lifeChoices.happiness + action.choice.deltaHappiness)),
          security: Math.max(0, Math.min(100, state.lifeChoices.security + action.choice.deltaSecurity)),
          investedAmount: investment,
          revealExpertTip: false,
          completed: chapterIndex >= chapters.length,
          choiceLog: [
            ...state.lifeChoices.choiceLog,
            {
              chapterTitle: chapter.title,
              choiceLabel: action.choice.label,
              deltaWorth: action.choice.deltaWorth
            }
          ]
        }
      };
    }
    case 'LIFE_TOGGLE_TIP':
      return {
        ...state,
        lifeChoices: {
          ...state.lifeChoices,
          revealExpertTip: !state.lifeChoices.revealExpertTip
        }
      };
    default:
      return state;
  }
};

const BackButton = ({ onClick }: { onClick: () => void }): ReactElement => (
  <button
    type="button"
    onClick={onClick}
    className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
  >
    ← Back to Dashboard
  </button>
);

const DifficultyBadge = ({ difficulty }: { difficulty: Difficulty }): ReactElement => (
  <span
    className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] ${
      difficulty === 'Beginner' ? 'border-emerald-300/30 bg-emerald-400/15 text-emerald-200' : 'border-amber-300/30 bg-amber-400/15 text-amber-200'
    }`}
  >
    {difficulty}
  </span>
);

const CelebrationBurst = ({ active }: { active: boolean }): ReactElement | null => {
  if (!active) {
    return null;
  }

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 24 }).map((_, index) => (
        <span
          key={index}
          className={`absolute h-2 w-2 rounded-full ${index % 2 === 0 ? 'bg-emerald-300 animate-bounce' : 'bg-amber-300 animate-ping'}`}
          style={{
            left: `${(index * 17) % 100}%`,
            top: `${(index * 13) % 100}%`,
            animationDelay: `${(index % 6) * 80}ms`
          }}
        />
      ))}
    </div>
  );
};

const BudgetBlitz = ({ state, dispatch }: { state: SuiteState['budgetBlitz']; dispatch: React.Dispatch<Action> }): ReactElement => {
  const eventCost = state.lifeEvent?.extraCost ?? 0;
  const effectiveIncome = state.income - eventCost;
  const totalAllocated = Object.values(state.allocations).reduce((sum, value) => sum + value, 0);
  const remaining = effectiveIncome - totalAllocated;

  const pieData = budgetCategories.map((category) => ({
    name: category.name,
    value: state.allocations[category.key] ?? 0,
    essential: category.essential
  }));

  const savingsRate = ((state.allocations.savings ?? 0) / Math.max(1, state.income)) * 100;
  const essentialSpend = pieData.filter((item) => item.essential).reduce((sum, item) => sum + item.value, 0);
  const discretionarySpend = totalAllocated - essentialSpend;

  const score =
    (savingsRate >= 20 ? 30 : 0) +
    ((state.allocations.emergency ?? 0) > 0 ? 20 : 0) +
    (remaining >= 0 ? 30 : 0) +
    ((state.allocations.insurance ?? 0) > 0 ? 20 : 0);

  const feedback = [
    savingsRate < 20 ? 'Boost your savings allocation to at least 20% for stronger financial resilience.' : null,
    (state.allocations.emergency ?? 0) <= 0 ? 'Add emergency fund allocation to prepare for shocks.' : null,
    remaining < 0 ? 'You overspent. Trim discretionary categories first to stay under budget.' : null,
    (state.allocations.insurance ?? 0) <= 0 ? 'Insurance coverage reduces catastrophic financial risk.' : null
  ].filter(Boolean) as string[];

  return (
    <section className="space-y-6">
      <div className="rounded-3xl border border-white/10 bg-slate-800/50 p-5">
        <h2 className="font-serif text-3xl text-white">Budget Blitz</h2>
        <p className="mt-2 text-sm text-slate-300">Allocate your monthly income without overspending and build financial health habits.</p>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-3 text-sm text-slate-200">Monthly Income: Rs {state.income.toLocaleString()}</div>
          <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-3 text-sm text-amber-200">Life Event Cost: Rs {eventCost.toLocaleString()}</div>
          <div
            className={`rounded-2xl border p-3 text-sm font-semibold ${
              remaining >= 0 ? 'border-emerald-300/30 bg-emerald-500/10 text-emerald-200' : 'border-red-300/30 bg-red-500/10 text-red-200'
            }`}
          >
            Remaining Budget: Rs {remaining.toLocaleString()}
          </div>
        </div>
        {state.lifeEvent ? <div className="mt-3 rounded-2xl border border-amber-300/20 bg-amber-400/10 p-3 text-sm text-amber-100">{state.lifeEvent.text}</div> : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {budgetCategories.map((category) => {
          const max = Math.round(state.income * category.maxPct * 0.01);
          const value = state.allocations[category.key] ?? 0;
          return (
            <div key={category.key} className="rounded-2xl border border-white/10 bg-slate-800/40 p-4">
              <div className="flex items-center justify-between text-sm text-slate-200">
                <span title={`${category.tooltip} Recommended ~${category.recommendedPct}%`}>{category.name}</span>
                <span className="text-emerald-200">Rs {value.toLocaleString()}</span>
              </div>
              <input
                type="range"
                min={0}
                max={max}
                value={value}
                onChange={(event) => dispatch({ type: 'BUDGET_SET', key: category.key, value: Number(event.target.value) })}
                className="mt-3 w-full accent-emerald-400"
              />
              <div className="mt-2 text-xs text-slate-400">Recommended: {category.recommendedPct}% | Cap: {category.maxPct}%</div>
            </div>
          );
        })}
      </div>

      {!state.submitted ? (
        <button
          type="button"
          onClick={() => dispatch({ type: 'BUDGET_SUBMIT' })}
          className="rounded-2xl bg-emerald-500 px-5 py-3 font-semibold text-slate-950 transition hover:brightness-110"
        >
          Submit Budget
        </button>
      ) : (
        <div className="space-y-5 rounded-3xl border border-white/10 bg-slate-800/50 p-5">
          <div className="grid gap-3 md:grid-cols-4">
            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-3 text-sm text-slate-200">Score: {score}/100</div>
            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-3 text-sm text-slate-200">Grade: {gradeFromScore(score)}</div>
            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-3 text-sm text-slate-200">Savings Rate: {savingsRate.toFixed(1)}%</div>
            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-3 text-sm text-slate-200">Essential/Discretionary: {essentialSpend.toLocaleString()} / {discretionarySpend.toLocaleString()}</div>
          </div>

          <div className="h-72 w-full rounded-2xl border border-white/10 bg-slate-900/60 p-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" outerRadius={100}>
                  {pieData.map((entry, index) => (
                    <Cell key={entry.name} fill={entry.essential ? emerald : index % 2 === 0 ? '#22d3ee' : '#f59e0b'} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 text-sm text-slate-200">
            <div className="font-semibold text-white">Feedback</div>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {feedback.length > 0 ? feedback.map((item) => <li key={item}>{item}</li>) : <li>Excellent budget discipline this month. Keep refining category efficiency.</li>}
            </ul>
          </div>

          <div className="rounded-2xl border border-emerald-300/20 bg-emerald-500/10 p-4 text-sm text-emerald-100">
            50/30/20 Rule: Around 50% needs, 30% wants, and 20% savings/investing. Adapt based on your cost structure but keep savings non-negotiable.
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => dispatch({ type: 'BUDGET_TRY_AGAIN' })}
              className="rounded-2xl border border-white/15 bg-white/5 px-4 py-2 text-sm text-slate-200"
            >
              Try Again
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: 'BUDGET_NEXT_MONTH' })}
              className="rounded-2xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950"
            >
              Next Month
            </button>
          </div>
        </div>
      )}
    </section>
  );
};

const StockSafari = ({ state, dispatch }: { state: SuiteState['stockSafari']; dispatch: React.Dispatch<Action> }): ReactElement => {
  const [tradeQty, setTradeQty] = useState<Record<string, number>>({});

  const portfolioValue = calculatePortfolioValue(state.cash, state.holdings, state.stocks);
  const roi = ((portfolioValue - 100000) / 100000) * 100;

  const stockMap = new Map(state.stocks.map((stock) => [stock.ticker, stock]));
  const holdingsDetailed = state.holdings.map((holding) => {
    const current = stockMap.get(holding.ticker)!;
    const value = current.price * holding.shares;
    const pnl = value - holding.avgCost * holding.shares;
    const pnlPct = ((current.price - holding.avgCost) / holding.avgCost) * 100;
    return { ...holding, currentPrice: current.price, value, pnl, pnlPct, name: current.name };
  });

  const bestHeld = [...holdingsDetailed].sort((left, right) => right.pnl - left.pnl)[0];
  const worstTrade = [...state.transactions].sort((left, right) => left.pnl - right.pnl).find((item) => item.action === 'sell' && item.pnl < 0);

  const rank = roi >= 40 ? 'Market Guru' : roi >= 20 ? 'Investor' : roi >= 5 ? 'Trader' : 'Rookie';

  return (
    <section className="space-y-6">
      <div className="rounded-3xl border border-white/10 bg-slate-800/50 p-5">
        <h2 className="font-serif text-3xl text-white">Stock Market Safari</h2>
        <p className="mt-2 text-sm text-slate-300">Grow your virtual portfolio over 12 market months using disciplined buy/sell decisions.</p>
        <div className="mt-4 grid gap-3 md:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-3 text-sm text-slate-200">Month: {Math.min(state.month, 12)}/12</div>
          <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-3 text-sm text-slate-200">Cash: Rs {Math.round(state.cash).toLocaleString()}</div>
          <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-3 text-sm text-slate-200">Portfolio: Rs {portfolioValue.toLocaleString()}</div>
          <div className={`rounded-2xl border p-3 text-sm font-semibold ${roi >= 0 ? 'border-emerald-300/30 bg-emerald-500/10 text-emerald-200' : 'border-red-300/30 bg-red-500/10 text-red-200'}`}>ROI: {roi.toFixed(2)}%</div>
        </div>
        <div className="mt-3 rounded-2xl border border-cyan-300/20 bg-cyan-500/10 p-3 text-sm text-cyan-100">Event: {state.lastEvent}</div>
        <div className="mt-2 rounded-2xl border border-amber-300/20 bg-amber-500/10 p-3 text-sm text-amber-100">Did You Know? {state.didYouKnow}</div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-4">
          {state.stocks.map((stock) => {
            const qty = tradeQty[stock.ticker] ?? 0;
            const holding = holdingsDetailed.find((item) => item.ticker === stock.ticker);
            return (
              <article key={stock.ticker} className="rounded-2xl border border-white/10 bg-slate-800/40 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-white">{stock.name} ({stock.ticker})</div>
                    <div className="text-xs text-slate-400">{stock.sector}</div>
                  </div>
                  <div className="text-sm text-emerald-200">Rs {stock.price.toLocaleString()}</div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    value={qty}
                    onChange={(event) => setTradeQty((current) => ({ ...current, [stock.ticker]: Math.max(0, Number(event.target.value) || 0) }))}
                    className="w-28 rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-white"
                  />
                  <button
                    type="button"
                    onClick={() => dispatch({ type: 'STOCK_BUY', ticker: stock.ticker, qty })}
                    className="rounded-xl bg-emerald-500 px-3 py-2 text-xs font-semibold text-slate-950"
                  >
                    Buy
                  </button>
                  <button
                    type="button"
                    onClick={() => dispatch({ type: 'STOCK_SELL', ticker: stock.ticker, qty })}
                    className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white"
                  >
                    Sell
                  </button>
                  <span className="text-xs text-slate-400">Owned: {holding?.shares ?? 0}</span>
                </div>
              </article>
            );
          })}
        </div>

        <div className="space-y-4 rounded-2xl border border-white/10 bg-slate-800/40 p-4">
          <div className="text-lg font-semibold text-white">Portfolio Panel</div>
          <div className="space-y-2">
            {holdingsDetailed.length === 0 ? (
              <div className="text-sm text-slate-400">No holdings yet. Buy shares to build your portfolio.</div>
            ) : (
              holdingsDetailed.map((holding) => (
                <div key={holding.ticker} className="rounded-xl border border-white/10 bg-slate-900/60 p-3 text-sm">
                  <div className="font-semibold text-white">{holding.name}</div>
                  <div className="text-slate-300">Shares: {holding.shares} | Value: Rs {holding.value.toLocaleString()}</div>
                  <div className={holding.pnl >= 0 ? 'text-emerald-200' : 'text-red-200'}>
                    P/L: Rs {Math.round(holding.pnl).toLocaleString()} ({holding.pnlPct.toFixed(2)}%)
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="h-56 w-full rounded-xl border border-white/10 bg-slate-900/60 p-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={state.history}>
                <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
                <XAxis dataKey="month" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip />
                <Line type="monotone" dataKey="value" stroke={emerald} strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {!state.ended ? (
            <button
              type="button"
              onClick={() => dispatch({ type: 'STOCK_NEXT_MONTH' })}
              className="w-full rounded-xl bg-emerald-500 px-4 py-2 font-semibold text-slate-950"
            >
              Advance Month
            </button>
          ) : (
            <div className="space-y-2 rounded-xl border border-emerald-300/25 bg-emerald-500/10 p-3 text-sm text-emerald-100">
              <div className="font-semibold">Final Results</div>
              <div>Final Portfolio: Rs {portfolioValue.toLocaleString()} vs Rs 100,000 start</div>
              <div>ROI: {roi.toFixed(2)}% | Rank: {rank}</div>
              <div>Best Performing Holding: {bestHeld ? `${bestHeld.ticker} (${Math.round(bestHeld.pnl).toLocaleString()} Rs)` : 'N/A'}</div>
              <div>Worst Decision: {worstTrade ? `${worstTrade.ticker} sell (${worstTrade.pnl.toLocaleString()} Rs)` : 'No losing sell trades logged'}</div>
              <div className="mt-2 text-xs text-slate-200">Key Principles: diversification, cycle awareness, disciplined holding periods, and avoiding emotional reactions.</div>
            </div>
          )}

          <div className="rounded-xl border border-white/10 bg-slate-900/60 p-3 text-xs text-slate-300">
            Terms: Portfolio = total assets, ROI = return on investment, Bull Market = rising trend, Bear Market = falling trend, Dividends = periodic payouts.
          </div>
        </div>
      </div>
    </section>
  );
};

const DebtDestroyer = ({ state, dispatch }: { state: SuiteState['debtDestroyer']; dispatch: React.Dispatch<Action> }): ReactElement => {
  const totalBalance = state.debts.reduce((sum, debt) => sum + debt.balance, 0);
  const comparison = useMemo(
    () => ({
      avalanche: simulateDebtPayoffMonths('avalanche', 0),
      snowball: simulateDebtPayoffMonths('snowball', 0),
      custom: simulateDebtPayoffMonths('custom', 0),
      extra: simulateDebtPayoffMonths(state.strategy ?? 'avalanche', 5000)
    }),
    [state.strategy]
  );

  const chartData = state.debts.map((debt) => ({ name: debt.name.replace(' Debt', ''), balance: debt.balance }));

  return (
    <section className="space-y-6">
      <div className="relative rounded-3xl border border-white/10 bg-slate-800/50 p-5">
        <CelebrationBurst active={state.clearedThisRound.length > 0} />
        <h2 className="font-serif text-3xl text-white">Debt Destroyer</h2>
        <p className="mt-2 text-sm text-slate-300">Use repayment strategy to clear all balances while minimizing total interest.</p>

        <div className="mt-4 grid gap-3 md:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-3 text-sm text-slate-200">Monthly Budget: Rs 25,000</div>
          <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-3 text-sm text-slate-200">Months: {state.month}</div>
          <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-3 text-sm text-slate-200">Remaining: Rs {totalBalance.toLocaleString()}</div>
          <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-3 text-sm text-amber-200">Interest Paid: Rs {state.interestPaid.toLocaleString()}</div>
        </div>
      </div>

      {state.strategy === null ? (
        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              key: 'avalanche' as const,
              title: 'Avalanche Method',
              desc: 'Pay highest interest debt first for mathematically lowest interest cost.'
            },
            {
              key: 'snowball' as const,
              title: 'Snowball Method',
              desc: 'Pay smallest balance first for fast psychological wins and momentum.'
            },
            {
              key: 'custom' as const,
              title: 'Custom Method',
              desc: 'Manually direct extra payments based on your preference.'
            }
          ].map((strategy) => (
            <button
              key={strategy.key}
              type="button"
              onClick={() => dispatch({ type: 'DEBT_SET_STRATEGY', strategy: strategy.key })}
              className="rounded-2xl border border-white/10 bg-slate-800/40 p-4 text-left transition hover:bg-slate-700/50"
            >
              <div className="font-semibold text-white">{strategy.title}</div>
              <div className="mt-2 text-sm text-slate-300">{strategy.desc}</div>
            </button>
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-3">
              {state.debts.map((debt) => (
                <article key={debt.key} className={`relative rounded-2xl border p-4 ${debt.balance <= 0 ? 'border-emerald-300/30 bg-emerald-500/10' : 'border-white/10 bg-slate-800/40'}`}>
                  <CelebrationBurst active={state.clearedThisRound.includes(debt.key)} />
                  <div className="font-semibold text-white">{debt.name}</div>
                  <div className="mt-1 text-sm text-slate-300">Balance: Rs {Math.round(debt.balance).toLocaleString()}</div>
                  <div className="text-xs text-slate-400">Interest: {debt.annualRate}% APR | Minimum: Rs {debt.minPayment.toLocaleString()}</div>
                  {state.strategy === 'custom' && debt.balance > 0 ? (
                    <div className="mt-2 flex items-center gap-2 text-xs text-slate-300">
                      <span>Custom weight</span>
                      <input
                        type="number"
                        min={0}
                        value={state.customExtraAllocation[debt.key] ?? 1}
                        onChange={(event) => dispatch({ type: 'DEBT_SET_CUSTOM', key: debt.key, value: Math.max(0, Number(event.target.value) || 0) })}
                        className="w-20 rounded-lg border border-white/10 bg-slate-900/70 px-2 py-1"
                      />
                    </div>
                  ) : null}
                  {debt.balance <= 0 ? <div className="mt-2 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-200">Cleared</div> : null}
                </article>
              ))}
            </div>

            <div className="space-y-3">
              <div className="h-64 rounded-2xl border border-white/10 bg-slate-900/60 p-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
                    <XAxis dataKey="name" stroke="#94a3b8" tick={{ fontSize: 10 }} />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip />
                    <Bar dataKey="balance" fill={emerald} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-3 text-sm text-slate-200">
                Mid-game tip: Minimum payments mostly service interest early. Extra targeted principal payments shorten payoff dramatically.
              </div>
            </div>
          </div>

          {!state.finished ? (
            <button
              type="button"
              onClick={() => dispatch({ type: 'DEBT_RUN_MONTH' })}
              className="rounded-2xl bg-emerald-500 px-5 py-3 font-semibold text-slate-950"
            >
              Simulate Next Month
            </button>
          ) : (
            <div className="space-y-3 rounded-3xl border border-emerald-300/25 bg-emerald-500/10 p-4 text-sm text-emerald-100">
              <div className="text-lg font-semibold">Debt-Free Summary</div>
              <div>Months Taken: {state.month}</div>
              <div>Total Interest Paid: Rs {state.interestPaid.toLocaleString()}</div>
              <div>Comparison - Avalanche: {comparison.avalanche.months} months, Snowball: {comparison.snowball.months} months, Custom baseline: {comparison.custom.months} months</div>
              <div>What if you paid Rs 5,000 extra/month: {comparison.extra.months} months, interest Rs {comparison.extra.interest.toLocaleString()}</div>
              <div className="text-xs text-slate-200">Real-world tip: once debt-free, redirect repayments into investments automatically.</div>
            </div>
          )}
        </>
      )}
    </section>
  );
};

const LifeChoicesAdventure = ({ state, dispatch }: { state: SuiteState['lifeChoices']; dispatch: React.Dispatch<Action> }): ReactElement => {
  const [name, setName] = useState('');
  const [job, setJob] = useState<'Engineer' | 'Designer' | 'Analyst'>('Engineer');

  const currentChapter = chapters[state.chapterIndex];

  const bestPathWorth = chapters.reduce((sum, chapter) => sum + Math.max(...chapter.choices.map((choice) => choice.deltaWorth)), 0);

  const portrait =
    state.netWorth >= bestPathWorth * 0.75 && state.security >= 70
      ? 'Strategic Wealth Builder'
      : state.netWorth >= bestPathWorth * 0.45
      ? 'Balanced Financial Navigator'
      : 'Resilient Rebuilder';

  return (
    <section className="space-y-6">
      <div className="rounded-3xl border border-white/10 bg-slate-800/50 p-5">
        <h2 className="font-serif text-3xl text-white">Life Choices: The Financial Adventure</h2>
        <p className="mt-2 text-sm text-slate-300">Navigate 10 major decisions from age 22 to 45 and build your financial identity.</p>
      </div>

      {!state.started ? (
        <div className="rounded-3xl border border-white/10 bg-slate-800/40 p-5">
          <div className="text-lg font-semibold text-white">Create Profile</div>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Your name"
              className="rounded-2xl border border-white/10 bg-slate-900/70 px-4 py-3 text-white"
            />
            <select
              value={job}
              onChange={(event) => setJob(event.target.value as 'Engineer' | 'Designer' | 'Analyst')}
              className="rounded-2xl border border-white/10 bg-slate-900/70 px-4 py-3 text-white"
            >
              <option value="Engineer">Engineer (Rs {jobs.Engineer.toLocaleString()})</option>
              <option value="Designer">Designer (Rs {jobs.Designer.toLocaleString()})</option>
              <option value="Analyst">Analyst (Rs {jobs.Analyst.toLocaleString()})</option>
            </select>
          </div>
          <button
            type="button"
            onClick={() => dispatch({ type: 'LIFE_START', name: name.trim() || 'Player', job })}
            className="mt-4 rounded-2xl bg-emerald-500 px-5 py-3 font-semibold text-slate-950"
          >
            Start Adventure
          </button>
        </div>
      ) : !state.completed && currentChapter ? (
        <div className="space-y-4 rounded-3xl border border-white/10 bg-slate-800/40 p-5">
          <div className="grid gap-3 md:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-3 text-sm text-slate-200">Net Worth: Rs {state.netWorth.toLocaleString()}</div>
            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-3 text-sm text-slate-200">Happiness: {state.happiness}</div>
            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-3 text-sm text-slate-200">Security: {state.security}</div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4">
            <div className="text-xs uppercase tracking-[0.2em] text-cyan-300">Age {currentChapter.age}</div>
            <h3 className="mt-1 text-xl font-semibold text-white">{currentChapter.title}</h3>
            <p className="mt-2 text-sm text-slate-300">{currentChapter.prompt}</p>
          </div>

          <div className="grid gap-3">
            {currentChapter.choices.map((choice) => (
              <button
                key={choice.label}
                type="button"
                onClick={() => dispatch({ type: 'LIFE_CHOOSE', choice })}
                className={`rounded-2xl border px-4 py-4 text-left transition ${choice.deltaWorth >= 0 ? 'border-emerald-300/20 bg-emerald-500/10 hover:border-emerald-300/35' : 'border-red-300/20 bg-red-500/10 hover:border-red-300/35'}`}
              >
                <div className="font-semibold text-white">{choice.label}</div>
                <div className="mt-1 text-xs text-slate-200">{choice.resultText}</div>
                <div className="mt-2 text-xs text-slate-300">Lesson: {choice.lesson}</div>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => dispatch({ type: 'LIFE_TOGGLE_TIP' })}
            className="rounded-xl border border-amber-300/25 bg-amber-500/10 px-4 py-2 text-sm text-amber-100"
          >
            Expert Tip
          </button>
          {state.revealExpertTip ? <div className="rounded-2xl border border-amber-300/20 bg-amber-500/10 p-3 text-sm text-amber-100">{currentChapter.expertTip}</div> : null}

          <div className="rounded-2xl border border-cyan-300/20 bg-cyan-500/10 p-3 text-sm text-cyan-100">
            Compound interest visual: Invested corpus Rs {state.investedAmount.toLocaleString()} could grow to about Rs {Math.round(state.investedAmount * 1.08).toLocaleString()} next cycle at 8%.
          </div>
        </div>
      ) : (
        <div className="space-y-4 rounded-3xl border border-white/10 bg-slate-800/40 p-5">
          <div className="text-2xl font-semibold text-white">Age 45 Outcome</div>
          <div className="grid gap-3 md:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-3 text-sm text-slate-200">Final Net Worth: Rs {state.netWorth.toLocaleString()}</div>
            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-3 text-sm text-slate-200">Happiness: {state.happiness}</div>
            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-3 text-sm text-slate-200">Security Score: {state.security}</div>
          </div>
          <div className="rounded-2xl border border-emerald-300/20 bg-emerald-500/10 p-3 text-sm text-emerald-100">Financial Portrait: {portrait}</div>
          <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-3 text-sm text-slate-200">Best path net-worth benchmark: Rs {bestPathWorth.toLocaleString()} | Your gap: Rs {(bestPathWorth - state.netWorth).toLocaleString()}</div>
          <div className="rounded-2xl border border-amber-300/20 bg-amber-500/10 p-3 text-sm text-amber-100">
            Tips: strengthen emergency buffer, insure major risks, increase retirement contributions, and avoid debt-funded lifestyle decisions.
          </div>
        </div>
      )}
    </section>
  );
};

const Dashboard = ({ dispatch }: { dispatch: React.Dispatch<Action> }): ReactElement => {
  const [tipIndex, setTipIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setTipIndex((current) => (current + 1) % tipsOfTheDay.length);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  return (
    <section className="space-y-6">
      <div className="rounded-3xl border border-white/10 bg-slate-800/50 p-5">
        <div className="text-xs uppercase tracking-[0.3em] text-emerald-300">Financial Literacy Games Suite</div>
        <h1 className="mt-2 font-serif text-4xl text-white">Play. Decide. Learn.</h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-300">Four standalone educational simulations designed to strengthen budgeting, investing, debt strategy, and life-stage financial decision-making.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {gameCards.map((card) => (
          <article key={card.screen} className="rounded-3xl border border-white/10 bg-slate-800/40 p-5 transition hover:-translate-y-0.5 hover:bg-slate-700/50">
            <div className="flex items-start justify-between gap-3">
              <div className="text-4xl" aria-hidden>
                {card.icon}
              </div>
              <DifficultyBadge difficulty={card.difficulty} />
            </div>
            <h2 className="mt-4 text-2xl font-semibold text-white">{card.title}</h2>
            <p className="mt-2 text-sm text-slate-300">{card.description}</p>
            <button
              type="button"
              onClick={() => dispatch({ type: 'GO_GAME', screen: card.screen })}
              className="mt-4 rounded-2xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:brightness-110"
            >
              Play
            </button>
          </article>
        ))}
      </div>

      <footer className="rounded-3xl border border-amber-300/20 bg-amber-500/10 p-4 text-sm text-amber-100 transition-opacity duration-500">
        <span className="font-semibold">Financial Tip of the Day:</span> {tipsOfTheDay[tipIndex]}
      </footer>
    </section>
  );
};

const MiniGamesPage = (): ReactElement => {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);

  return (
    <div className="space-y-5 transition-all duration-300">
      {state.screen === 'home' ? <Dashboard dispatch={dispatch} /> : null}

      {state.screen !== 'home' ? (
        <div className="flex items-center justify-between">
          <BackButton onClick={() => dispatch({ type: 'GO_HOME' })} />
          <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs uppercase tracking-[0.2em] text-slate-300">Interactive Learning Mode</span>
        </div>
      ) : null}

      {state.screen === 'game1' ? <BudgetBlitz state={state.budgetBlitz} dispatch={dispatch} /> : null}
      {state.screen === 'game2' ? <StockSafari state={state.stockSafari} dispatch={dispatch} /> : null}
      {state.screen === 'game3' ? <DebtDestroyer state={state.debtDestroyer} dispatch={dispatch} /> : null}
      {state.screen === 'game4' ? <LifeChoicesAdventure state={state.lifeChoices} dispatch={dispatch} /> : null}
    </div>
  );
};

export default MiniGamesPage;
