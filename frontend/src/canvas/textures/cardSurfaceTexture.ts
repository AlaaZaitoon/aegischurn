import {
  isCreditCustomer,
  type AnyCustomerInput,
  type ModelId,
  type PredictResponse,
  type RiskLevel,
} from '../../types/api';

const RISK_HEX: Record<RiskLevel, string> = {
  low: '#4CD68D',
  moderate: '#F0AE4A',
  high: '#FF6B5C',
};

const MODEL_SHORT_LABELS: Record<ModelId, string> = {
  gradient_boosting: 'GRADIENT BOOSTING',
  random_forest: 'RANDOM FOREST',
  svm: 'SVM (RBF KERNEL)',
  decision_tree: 'DECISION TREE',
  knn: 'K-NEAREST NEIGHBORS',
  logreg: 'LOGISTIC REGRESSION',
  sgd: 'SGD CLASSIFIER',
  ridge: 'RIDGE LINEAR OLS',
};

const MATRIX_COMPACT_LABELS: Record<ModelId, string> = {
  logreg: 'LOGISTIC REG',
  sgd: 'SGD CLASSIFIER',
  ridge: 'RIDGE (OLS)',
  knn: 'K-NEAREST (KNN)',
  decision_tree: 'DECISION TREE',
  svm: 'SVM (RBF KERNEL)',
  random_forest: 'RANDOM FOREST',
  gradient_boosting: 'GRADIENT BOOST',
};

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawFrontSurface(
  canvas: HTMLCanvasElement,
  customer: AnyCustomerInput,
  prediction: PredictResponse | null,
  activeModelId: ModelId,
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const isCredit = isCreditCustomer(customer);

  const w = 1024;
  const h = 640;
  ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.clearRect(0, 0, w, h);

  // Clean dark brushed carbon base with high contrast for typography
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#131317');
  grad.addColorStop(0.55, '#0D0D10');
  grad.addColorStop(1, '#17171C');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle inner metallic hairline frame
  ctx.strokeStyle = 'rgba(242, 240, 236, 0.14)';
  ctx.lineWidth = 2;
  roundRectPath(ctx, 22, 22, w - 44, h - 44, 24);
  ctx.stroke();

  // Top-left brand identity
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#E5CA9B';
  ctx.font = '700 30px "Space Grotesk", sans-serif';
  ctx.fillText('AEGISCHURN', 54, 78);

  ctx.fillStyle = '#C4C0B6';
  ctx.font = '600 17px "JetBrains Mono", monospace';
  ctx.fillText(
    isCredit
      ? `CREDIT PORTFOLIO · ${customer.Card_Category.toUpperCase()} TIER`
      : 'RETAIL BANKING ACCOUNT',
    54,
    108,
  );

  // Top-right Risk Pill (larger, higher contrast)
  const riskLevel: RiskLevel = prediction?.risk_level ?? 'moderate';
  const riskColor = RISK_HEX[riskLevel];
  const probLabel = prediction ? `${prediction.probability.toFixed(1)}% CHURN RISK` : 'READY TO SCORE';
  roundRectPath(ctx, w - 356, 46, 302, 52, 26);
  ctx.fillStyle = '#09090B';
  ctx.fill();
  ctx.strokeStyle = riskColor;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = riskColor;
  ctx.beginPath();
  ctx.arc(w - 328, 72, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 19px "JetBrains Mono", monospace';
  ctx.fillText(probLabel, w - 308, 79);

  // Brushed brass EMV chip accent
  roundRectPath(ctx, 64, 214, 154, 116, 16);
  const chipGrad = ctx.createLinearGradient(64, 214, 218, 330);
  chipGrad.addColorStop(0, '#E8CFA2');
  chipGrad.addColorStop(0.55, '#C8A46E');
  chipGrad.addColorStop(1, '#9E7C4B');
  ctx.fillStyle = chipGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(11, 11, 12, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(115, 214);
  ctx.lineTo(115, 330);
  ctx.moveTo(167, 214);
  ctx.lineTo(167, 330);
  ctx.moveTo(64, 272);
  ctx.lineTo(218, 272);
  ctx.stroke();

  // Primary financial readout
  ctx.fillStyle = '#C9C4BA';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText(isCredit ? 'ANNUAL SPEND (12M)' : 'DEPOSIT BALANCE', 274, 240);

  const heroDollar = isCredit ? customer.Total_Trans_Amt : customer.Balance;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 64px "JetBrains Mono", monospace';
  ctx.fillText(`$${Math.round(heroDollar).toLocaleString('en-US')}`, 274, 310);

  // Bottom 5-field summary row (larger labels & bright high-contrast values)
  const fields: [string, string, number, boolean][] = isCredit
    ? [
        ['CARD TIER', customer.Card_Category.toUpperCase(), 54, false],
        ['AGE / BOOK', `${customer.Customer_Age}Y / ${customer.Months_on_book}M`, 250, false],
        ['UTILIZATION', `${(customer.Avg_Utilization_Ratio * 100).toFixed(1)}%`, 472, false],
        ['SWIPES (12M)', `${customer.Total_Trans_Ct} TX`, 676, false],
        ['INACTIVE', `${customer.Months_Inactive_12_mon}M`, 864, customer.Months_Inactive_12_mon >= 3],
      ]
    : [
        ['COUNTRY', customer.Geography.toUpperCase(), 54, false],
        ['AGE / TENURE', `${customer.Age} YRS / ${customer.Tenure}Y`, 250, false],
        ['CREDIT SCORE', `${customer.CreditScore}`, 472, false],
        ['PRODUCTS', `${customer.NumOfProducts} HELD`, 676, false],
        ['STATUS', customer.IsActiveMember === 1 ? 'ACTIVE' : 'INACTIVE', 844, customer.IsActiveMember === 0],
      ];

  ctx.strokeStyle = 'rgba(242, 240, 236, 0.12)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(54, 444);
  ctx.lineTo(w - 54, 444);
  ctx.stroke();

  for (const [k, v, x, alert] of fields) {
    ctx.fillStyle = '#C4C0B6';
    ctx.font = '600 16px "JetBrains Mono", monospace';
    ctx.fillText(k, x, 488);

    ctx.fillStyle = alert ? '#FF6B5C' : '#FFFFFF';
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillText(v, x, 524);
  }

  // Footer active algorithm + credit badge
  ctx.fillStyle = '#C4C0B6';
  ctx.font = '600 17px "JetBrains Mono", monospace';
  const cardBadge = isCredit
    ? `LIMIT: $${Math.round(customer.Credit_Limit).toLocaleString('en-US')}`
    : customer.HasCrCard === 1
      ? 'CARD LINKED'
      : 'NO CREDIT CARD';
  ctx.fillText(`MODEL: ${MODEL_SHORT_LABELS[activeModelId]}  ·  ${cardBadge}`, 54, 586);
}

export function drawBackSurface(
  canvas: HTMLCanvasElement,
  customer: AnyCustomerInput,
  prediction: PredictResponse | null,
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const isCredit = isCreditCustomer(customer);

  const w = 1024;
  const h = 640;
  ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = '#141418';
  ctx.fillRect(0, 0, w, h);

  // Subtle top holo/magnetic zone backing (leaves clear space for holographic mesh overlay)
  ctx.fillStyle = '#09090B';
  ctx.fillRect(0, 50, w, 90);

  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#E5CA9B';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText('MODEL CONSENSUS MATRIX (8 ALGORITHMS)', 52, 194);

  const items = prediction?.model_consensus ?? [];
  const startY = 216;
  items.slice(0, 8).forEach((item, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 52 + col * 470;
    const y = startY + row * 78;

    roundRectPath(ctx, x, y, 450, 66, 12);
    ctx.fillStyle = '#1C1C22';
    ctx.fill();
    ctx.strokeStyle = 'rgba(223, 196, 152, 0.24)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const shortLabel = MATRIX_COMPACT_LABELS[item.model_id] ?? item.name.toUpperCase();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#F2F0EC';
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillText(shortLabel, x + 20, y + 40);

    ctx.textAlign = 'right';
    ctx.fillStyle = RISK_HEX[item.risk_level];
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText(`${item.probability.toFixed(1)}%`, x + 432, y + 41);
  });

  ctx.textAlign = 'left';
  ctx.fillStyle = '#C9C4BA';
  ctx.font = '600 17px "JetBrains Mono", monospace';
  const footerLead = isCredit
    ? `REVOLVING BAL: $${Math.round(customer.Total_Revolving_Bal).toLocaleString('en-US')}`
    : `SALARY EST: $${Math.round(customer.EstimatedSalary).toLocaleString('en-US')}`;
  ctx.fillText(`${footerLead}  ·  HUE · AI FACULTY · IS DEPT · ML`, 52, 588);
}
