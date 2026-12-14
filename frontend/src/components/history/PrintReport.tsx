import { DATASET_UI_META } from '../../config/datasets';
import { useChurnStore } from '../../stores/useChurnStore';
import { isCreditCustomer } from '../../types/api';

export function PrintReport() {
  const activeDatasetId = useChurnStore((s) => s.activeDatasetId);
  const customer = useChurnStore((s) => s.customer);
  const prediction = useChurnStore((s) => s.prediction);

  if (!prediction) return null;

  const isCredit = isCreditCustomer(customer);
  const dsMeta = DATASET_UI_META[activeDatasetId];

  const rows: [string, string, string, string][] = isCredit
    ? [
        ['Card Tier', customer.Card_Category, 'Income Band', customer.Income_Category],
        [
          'Gender / Age',
          `${customer.Gender}, ${customer.Customer_Age} yrs`,
          'Months on Book',
          `${customer.Months_on_book} mo`,
        ],
        [
          'Credit Limit',
          `$${Math.round(customer.Credit_Limit).toLocaleString('en-US')}`,
          'Revolving Bal',
          `$${Math.round(customer.Total_Revolving_Bal).toLocaleString('en-US')}`,
        ],
        [
          'Annual Spend (12m)',
          `$${Math.round(customer.Total_Trans_Amt).toLocaleString('en-US')}`,
          'Annual Swipes',
          `${customer.Total_Trans_Ct} tx (${customer.Months_Inactive_12_mon} mo idle)`,
        ],
      ]
    : [
        ['Country', customer.Geography, 'Credit Score', String(customer.CreditScore)],
        ['Gender / Age', `${customer.Gender}, ${customer.Age} yrs`, 'Tenure', `${customer.Tenure} yrs`],
        [
          'Deposit Balance',
          `$${Math.round(customer.Balance).toLocaleString('en-US')}`,
          'Estimated Salary',
          `$${Math.round(customer.EstimatedSalary).toLocaleString('en-US')}`,
        ],
        [
          'Products Held',
          String(customer.NumOfProducts),
          'Activity / Card',
          `${customer.IsActiveMember === 1 ? 'Active' : 'Inactive'} / ${customer.HasCrCard === 1 ? 'Card' : 'No Card'}`,
        ],
      ];

  return (
    <article className="print-report" aria-label="Printable customer risk report">
      <div style={{ borderBottom: '2px solid #111', paddingBottom: '12px', marginBottom: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <h1 style={{ fontSize: '22px', fontWeight: 700, margin: 0 }}>
            AegisChurn · Customer Exit Risk Report
          </h1>
          <span style={{ fontSize: '12px', fontFamily: 'monospace' }}>
            {new Date().toISOString().slice(0, 10)}
          </span>
        </div>
        <p style={{ fontSize: '12px', margin: '4px 0 0', color: '#444' }}>
          Horus University in Egypt (HUE) · Faculty of Artificial Intelligence · Intelligent Systems (IS) · ML Course · Dataset: {dsMeta.csvFileName} · Model:{' '}
          {prediction.model_name} (cutoff {prediction.threshold_used.toFixed(2)})
        </p>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '12px',
          marginBottom: '18px',
        }}
      >
        <div style={{ border: '1px solid #ccc', padding: '10px' }}>
          <div style={{ fontSize: '11px', color: '#555' }}>PREDICTED CHURN RISK</div>
          <div style={{ fontSize: '22px', fontWeight: 700, marginTop: '4px' }}>
            {prediction.probability.toFixed(1)}% ({prediction.risk_level.toUpperCase()})
          </div>
        </div>
        <div style={{ border: '1px solid #ccc', padding: '10px' }}>
          <div style={{ fontSize: '11px', color: '#555' }}>
            {isCredit ? 'SPEND AT RISK' : 'CAPITAL AT RISK'}
          </div>
          <div style={{ fontSize: '22px', fontWeight: 700, marginTop: '4px' }}>
            ${Math.round(prediction.financial_impact.capital_at_risk_usd).toLocaleString('en-US')}
          </div>
        </div>
        <div style={{ border: '1px solid #ccc', padding: '10px' }}>
          <div style={{ fontSize: '11px', color: '#555' }}>
            {isCredit ? 'CREDIT LIMIT' : 'ACCOUNT BALANCE'}
          </div>
          <div style={{ fontSize: '22px', fontWeight: 700, marginTop: '4px' }}>
            ${Math.round(isCredit ? customer.Credit_Limit : customer.Balance).toLocaleString('en-US')}
          </div>
        </div>
      </div>

      <h2 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '8px' }}>Account Profile</h2>
      <table
        style={{
          width: '100%',
          borderCollapse: 'collapse',
          fontSize: '12px',
          marginBottom: '18px',
        }}
      >
        <tbody>
          {rows.map((row, idx) => (
            <tr key={idx}>
              <td style={{ border: '1px solid #ddd', padding: '6px', fontWeight: 600 }}>{row[0]}</td>
              <td style={{ border: '1px solid #ddd', padding: '6px' }}>{row[1]}</td>
              <td style={{ border: '1px solid #ddd', padding: '6px', fontWeight: 600 }}>{row[2]}</td>
              <td style={{ border: '1px solid #ddd', padding: '6px' }}>{row[3]}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '6px' }}>
        Key Drivers and Retention Plan
      </h2>
      <ul style={{ fontSize: '12px', lineHeight: 1.6, paddingLeft: '18px', marginBottom: '16px' }}>
        {prediction.factor_impacts.slice(0, 4).map((f) => (
          <li key={f.feature}>
            <strong>{f.label}:</strong> {f.impact_pct > 0 ? `+${f.impact_pct.toFixed(1)}%` : `${f.impact_pct.toFixed(1)}%`} impact
          </li>
        ))}
        {prediction.recommendations.map((rec, idx) => (
          <li key={idx}>{rec}</li>
        ))}
      </ul>

      <p style={{ fontSize: '11px', color: '#666', borderTop: '1px solid #ddd', paddingTop: '8px' }}>
        ML Course Project · Intelligent Systems (IS) Department · Faculty of Artificial
        Intelligence, Horus University in Egypt (HUE).
      </p>
    </article>
  );
}
