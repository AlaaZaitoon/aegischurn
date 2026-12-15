import {
  isCreditCustomer,
  type AnyCustomerInput,
  type ModelId,
  type PredictResponse,
  type RiskLevel,
} from '../../types/api';

const RISK_HEX: Record<RiskLevel, string> = {
  low: '#3E9B6C',
  moderate: '#D4943A',
  high: '#D94E41',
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
  ctx.clearRect(0, 0, w, h);

  // Subtle brushed carbon metallic gradient
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#141417');
  grad.addColorStop(0.55, '#0F0F12');
  grad.addColorStop(1, '#19191D');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Fine hairline frame
  ctx.strokeStyle = 'rgba(242, 240, 236, 0.10)';
  ctx.lineWidth = 2;
  roundRectPath(ctx, 22, 22, w - 44, h - 44, 24);
  ctx.stroke();

  // Top left brand wordmark
  ctx.fillStyle = '#C8A46E';
  ctx.font = '700 24px "Space Grotesk", sans-serif';
  ctx.fillText('AEGISCHURN', 56, 76);

  ctx.fillStyle = '#9A9891';
  ctx.font = '500 15px "JetBrains Mono", monospace';
  ctx.fillText(
    isCredit
      ? `CREDIT CARD PORTFOLIO · ${customer.Card_Category.toUpperCase()} TIER`
      : 'RETAIL BANKING ACCOUNT',
    56,
    102,
  );

  // Subtle metallic EMV chip accent aligned over Layer 2 chip module
  roundRectPath(ctx, 68, 224, 152, 114, 16);
  const chipGrad = ctx.createLinearGradient(68, 224, 220, 338);
  chipGrad.addColorStop(0, '#DFC498');
  chipGrad.addColorStop(0.55, '#C8A46E');
  chipGrad.addColorStop(1, '#9E7C4B');
  ctx.fillStyle = chipGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(11, 11, 12, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(118, 224);
  ctx.lineTo(118, 338);
  ctx.moveTo(170, 224);
  ctx.lineTo(170, 338);
  ctx.moveTo(68, 281);
  ctx.lineTo(220, 281);
  ctx.stroke();

  // Risk pill top-right
  const riskLevel: RiskLevel = prediction?.risk_level ?? 'moderate';
  const riskColor = RISK_HEX[riskLevel];
  const probLabel = prediction ? `${prediction.probability.toFixed(1)}% CHURN RISK` : 'READY TO SCORE';
  roundRectPath(ctx, w - 318, 50, 262, 44, 22);
  ctx.fillStyle = 'rgba(11, 11, 12, 0.85)';
  ctx.fill();
  ctx.strokeStyle = riskColor;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = riskColor;
  ctx.beginPath();
  ctx.arc(w - 292, 72, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F2F0EC';
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.fillText(probLabel, w - 274, 78);

  // Primary financial readout
  ctx.fillStyle = '#9A9891';
  ctx.font = '500 15px "JetBrains Mono", monospace';
  ctx.fillText(isCredit ? 'ANNUAL SPEND (12M)' : 'DEPOSIT BALANCE', 278, 250);

  const heroDollar = isCredit ? customer.Total_Trans_Amt : customer.Balance;
  ctx.fillStyle = '#F2F0EC';
  ctx.font = '700 54px "JetBrains Mono", monospace';
  ctx.fillText(`$${Math.round(heroDollar).toLocaleString('en-US')}`, 278, 312);

  // Bottom structured account bar
  const fields: [string, string, number, boolean][] = isCredit
    ? [
        ['CARD TIER', customer.Card_Category.toUpperCase(), 56, false],
        ['AGE / BOOK', `${customer.Customer_Age}Y / ${customer.Months_on_book}M`, 245, false],
        ['UTILIZATION', `${(customer.Avg_Utilization_Ratio * 100).toFixed(1)}%`, 468, false],
        ['SWIPES (12M)', `${customer.Total_Trans_Ct} TX`, 665, false],
        ['INACTIVE', `${customer.Months_Inactive_12_mon}M`, 855, customer.Months_Inactive_12_mon >= 3],
      ]
    : [
        ['COUNTRY', customer.Geography.toUpperCase(), 56, false],
        ['AGE / TENURE', `${customer.Age} YRS / ${customer.Tenure}Y`, 245, false],
        ['CREDIT SCORE', `${customer.CreditScore}`, 468, false],
        ['PRODUCTS', `${customer.NumOfProducts} HELD`, 665, false],
        ['STATUS', customer.IsActiveMember === 1 ? 'ACTIVE' : 'INACTIVE', 835, customer.IsActiveMember === 0],
      ];

  ctx.strokeStyle = 'rgba(242, 240, 236, 0.08)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(56, 466);
  ctx.lineTo(w - 56, 466);
  ctx.stroke();

  for (const [k, v, x, alert] of fields) {
    ctx.fillStyle = '#9A9891';
    ctx.font = '500 13px "JetBrains Mono", monospace';
    ctx.fillText(k, x, 502);

    ctx.fillStyle = alert ? '#D94E41' : '#F2F0EC';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText(v, x, 534);
  }

  // Footer active algorithm + credit badge
  ctx.fillStyle = '#9A9891';
  ctx.font = '500 14px "JetBrains Mono", monospace';
  const cardBadge = isCredit
    ? `CREDIT LIMIT: $${Math.round(customer.Credit_Limit).toLocaleString('en-US')}`
    : customer.HasCrCard === 1
      ? 'CARD LINKED'
      : 'NO CREDIT CARD';
  ctx.fillText(`MODEL: ${MODEL_SHORT_LABELS[activeModelId]}  ·  ${cardBadge}`, 56, 586);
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
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = '#151518';
  ctx.fillRect(0, 0, w, h);

  // Subtle magnetic strip region visual cue at top (leaving middle strip for HoloFoil mesh)
  ctx.fillStyle = '#09090B';
  ctx.fillRect(0, 56, w, 92);

  ctx.fillStyle = '#9A9891';
  ctx.font = '500 14px "JetBrains Mono", monospace';
  ctx.fillText('MODEL CONSENSUS VERIFICATION MATRIX', 56, 212);

  const items = prediction?.model_consensus ?? [];
  const startY = 236;
  items.slice(0, 8).forEach((item, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 56 + col * 468;
    const y = startY + row * 68;

    roundRectPath(ctx, x, y, 444, 54, 10);
    ctx.fillStyle = 'rgba(26, 26, 29, 0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(242, 240, 236, 0.08)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#F2F0EC';
    ctx.font = '600 14px "JetBrains Mono", monospace';
    ctx.fillText(item.name.toUpperCase(), x + 16, y + 32);

    ctx.fillStyle = RISK_HEX[item.risk_level];
    ctx.font = '700 16px "JetBrains Mono", monospace';
    ctx.fillText(`${item.probability.toFixed(1)}%`, x + 362, y + 32);
  });

  ctx.fillStyle = '#9A9891';
  ctx.font = '500 14px "JetBrains Mono", monospace';
  const footerLead = isCredit
    ? `REVOLVING BAL: $${Math.round(customer.Total_Revolving_Bal).toLocaleString('en-US')}`
    : `SALARY EST: $${Math.round(customer.EstimatedSalary).toLocaleString('en-US')}`;
  ctx.fillText(`${footerLead}  ·  HUE · AI FACULTY · IS DEPT · ML`, 56, 584);
}
