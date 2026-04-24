import { useEffect, useRef, type ReactElement } from 'react';
import Phaser from 'phaser';

type MiniGameId = 'budget' | 'interest' | 'debt' | 'expenses' | 'investments';

const createButton = (scene: Phaser.Scene, x: number, y: number, label: string, onClick: () => void) => {
  const button = scene.add.rectangle(x, y, 220, 44, 0x1f2937, 0.95).setStrokeStyle(2, 0xf59e0b).setInteractive({ useHandCursor: true });
  const text = scene.add.text(x, y, label, { fontFamily: 'Trebuchet MS', fontSize: '16px', color: '#f8fafc' }).setOrigin(0.5);
  button.on('pointerdown', onClick);
  return { button, text };
};

class BudgetBalancerScene extends Phaser.Scene {
  private categories = { needs: 50, wants: 30, savings: 20 };

  constructor() {
    super('BudgetBalancerScene');
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#0f172a');
    this.add.text(40, 28, 'Budget Balancer', { fontFamily: 'Georgia', fontSize: '32px', color: '#fbbf24' });
    this.add.text(40, 68, 'Build a balanced 50/30/20 budget.', { fontFamily: 'Trebuchet MS', fontSize: '18px', color: '#cbd5e1' });

    const render = (): void => {
      this.children.list.filter((item) => item.getData?.('dynamic')).forEach((item) => item.destroy());
      this.add.text(60, 120, `Needs: ${this.categories.needs}%`, { fontFamily: 'Trebuchet MS', fontSize: '22px', color: '#f8fafc' }).setData('dynamic', true);
      this.add.text(60, 160, `Wants: ${this.categories.wants}%`, { fontFamily: 'Trebuchet MS', fontSize: '22px', color: '#f8fafc' }).setData('dynamic', true);
      this.add.text(60, 200, `Savings: ${this.categories.savings}%`, { fontFamily: 'Trebuchet MS', fontSize: '22px', color: '#f8fafc' }).setData('dynamic', true);
      this.add.text(60, 250, `Total: ${this.categories.needs + this.categories.wants + this.categories.savings}%`, { fontFamily: 'Trebuchet MS', fontSize: '20px', color: '#f59e0b' }).setData('dynamic', true);
    };

    const tweak = (field: keyof typeof this.categories, amount: number): void => {
      this.categories[field] = Phaser.Math.Clamp(this.categories[field] + amount, 0, 100);
      const total = this.categories.needs + this.categories.wants + this.categories.savings;
      if (total !== 100) {
        const adjustment = 100 - total;
        this.categories.savings = Phaser.Math.Clamp(this.categories.savings + adjustment, 0, 100);
      }
      render();
    };

    createButton(this, 470, 130, 'Needs +', () => tweak('needs', 5));
    createButton(this, 720, 130, 'Needs -', () => tweak('needs', -5));
    createButton(this, 470, 175, 'Wants +', () => tweak('wants', 5));
    createButton(this, 720, 175, 'Wants -', () => tweak('wants', -5));
    createButton(this, 470, 220, 'Savings +', () => tweak('savings', 5));
    createButton(this, 720, 220, 'Savings -', () => tweak('savings', -5));
    createButton(this, 520, 320, 'Submit Budget', () => {
      const score = this.categories.needs === 50 && this.categories.wants === 30 && this.categories.savings === 20 ? 100 : 70;
      this.add.text(420, 390, score === 100 ? 'Perfect budget balance!' : 'Close. Aim for the 50/30/20 rule.', {
        fontFamily: 'Trebuchet MS',
        fontSize: '18px',
        color: score === 100 ? '#86efac' : '#fca5a5'
      });
    });

    render();
  }
}

class InterestCalculatorScene extends Phaser.Scene {
  constructor() {
    super('InterestCalculatorScene');
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#111827');
    this.add.text(40, 28, 'Interest Calculator', { fontFamily: 'Georgia', fontSize: '32px', color: '#a78bfa' });
    const principal = 1000;
    const rate = 0.08;
    const years = 5;
    const total = Math.round(principal * Math.pow(1 + rate, years));
    this.add.text(40, 100, `Principal: $${principal}`, { fontFamily: 'Trebuchet MS', fontSize: '20px', color: '#e5e7eb' });
    this.add.text(40, 140, `Rate: ${Math.round(rate * 100)}%`, { fontFamily: 'Trebuchet MS', fontSize: '20px', color: '#e5e7eb' });
    this.add.text(40, 180, `Years: ${years}`, { fontFamily: 'Trebuchet MS', fontSize: '20px', color: '#e5e7eb' });
    this.add.text(40, 240, `Compound result: $${total}`, { fontFamily: 'Trebuchet MS', fontSize: '24px', color: '#fbbf24' });
    createButton(this, 250, 320, 'Explain growth', () => {
      this.add.text(170, 390, 'Compound growth earns interest on previous interest.', { fontFamily: 'Trebuchet MS', fontSize: '18px', color: '#93c5fd' });
    });
  }
}

class DebtStrategyScene extends Phaser.Scene {
  constructor() {
    super('DebtStrategyScene');
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#1f2937');
    this.add.text(40, 30, 'Debt Payoff Strategy', { fontFamily: 'Georgia', fontSize: '32px', color: '#fb7185' });
    this.add.text(40, 90, 'Choose the faster method for morale and efficiency.', { fontFamily: 'Trebuchet MS', fontSize: '18px', color: '#e5e7eb' });
    createButton(this, 240, 180, 'Snowball', () => this.add.text(60, 280, 'Snowball pays the smallest balance first.', { fontFamily: 'Trebuchet MS', fontSize: '18px', color: '#86efac' }));
    createButton(this, 240, 240, 'Avalanche', () => this.add.text(60, 320, 'Avalanche pays the highest interest rate first.', { fontFamily: 'Trebuchet MS', fontSize: '18px', color: '#86efac' }));
  }
}

class ExpenseSortingScene extends Phaser.Scene {
  constructor() {
    super('ExpenseSortingScene');
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#0b1120');
    this.add.text(40, 30, 'Expense Sorting', { fontFamily: 'Georgia', fontSize: '32px', color: '#38bdf8' });
    this.add.text(40, 90, 'Classify each expense as fixed or variable.', { fontFamily: 'Trebuchet MS', fontSize: '18px', color: '#cbd5e1' });
    createButton(this, 220, 190, 'Groceries -> Variable', () => this.add.text(70, 300, 'Correct. Groceries change month to month.', { fontFamily: 'Trebuchet MS', fontSize: '18px', color: '#86efac' }));
    createButton(this, 220, 250, 'Rent -> Fixed', () => this.add.text(70, 340, 'Correct. Rent is usually fixed.', { fontFamily: 'Trebuchet MS', fontSize: '18px', color: '#86efac' }));
  }
}

class InvestmentSimulatorScene extends Phaser.Scene {
  private value = 1000;

  constructor() {
    super('InvestmentSimulatorScene');
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#052e16');
    this.add.text(40, 30, 'Investment Simulator', { fontFamily: 'Georgia', fontSize: '32px', color: '#4ade80' });
    this.valueText = this.add.text(40, 100, `Portfolio: $${this.value}`, { fontFamily: 'Trebuchet MS', fontSize: '24px', color: '#ecfccb' });
    createButton(this, 210, 200, 'Conservative', () => this.tick(0.04));
    createButton(this, 210, 260, 'Balanced', () => this.tick(0.07));
    createButton(this, 210, 320, 'Aggressive', () => this.tick(0.11));
  }

  private valueText!: Phaser.GameObjects.Text;

  private tick(rate: number): void {
    this.value = Math.round(this.value * (1 + rate));
    this.valueText.setText(`Portfolio: $${this.value}`);
  }
}

const scenes: Record<MiniGameId, Phaser.Types.Scenes.SceneType> = {
  budget: BudgetBalancerScene,
  interest: InterestCalculatorScene,
  debt: DebtStrategyScene,
  expenses: ExpenseSortingScene,
  investments: InvestmentSimulatorScene
};

export const miniGameOptions: Array<{ id: MiniGameId; title: string; subtitle: string }> = [
  { id: 'budget', title: 'Budget Balancer', subtitle: 'Learn the 50/30/20 split' },
  { id: 'interest', title: 'Interest Calculator', subtitle: 'See compounding in action' },
  { id: 'debt', title: 'Debt Payoff Strategy', subtitle: 'Snowball vs avalanche' },
  { id: 'expenses', title: 'Expense Sorting', subtitle: 'Fixed versus variable' },
  { id: 'investments', title: 'Investment Simulator', subtitle: 'Play with market allocation' }
];

export const PhaserCanvas = ({ gameId }: { gameId: MiniGameId }): ReactElement => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!mountRef.current) {
      return;
    }

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: mountRef.current,
      width: 900,
      height: 520,
      backgroundColor: '#0f172a',
      scene: [scenes[gameId]],
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
      }
    });

    return () => {
      game.destroy(true);
    };
  }, [gameId]);

  return <div ref={mountRef} className="overflow-hidden rounded-3xl border border-white/10 bg-slate-950/60 shadow-glow" />;
};
