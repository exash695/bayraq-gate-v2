import { printHTML } from './exportUtils';
import {
  AcademyInstructorAuditReport,
  getChannelLabel,
} from '../types/academy';

function escapeHtml(raw: unknown): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatArabicDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('ar-IQ', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export interface SettlementPrintParams {
  instructorName: string;
  subject: string;
  grade: string;
  instructorCode?: string;
  audit: AcademyInstructorAuditReport;
  cardPriceIqd: number;
  sharePercent: number;
  manualEstimatedShareIqd?: number;
}

export function printAcademySettlementReport(params: SettlementPrintParams): void {
  const {
    instructorName,
    subject,
    grade,
    instructorCode,
    audit,
    cardPriceIqd,
    sharePercent,
    manualEstimatedShareIqd,
  } = params;

  const s = audit.summary;
  const paidRedeemedCount = Math.max(0, s.totalRedeemed - s.grantRedeemed);
  const grossIqd = paidRedeemedCount * cardPriceIqd;
  const autoNetIqd = Math.round((grossIqd * sharePercent) / 100);
  const finalNetIqd =
    manualEstimatedShareIqd !== undefined ? manualEstimatedShareIqd : autoNetIqd;

  const batchesRowsHtml =
    audit.batches.length === 0
      ? `<tr><td colspan="8" style="text-align:center;color:#64748b;padding:14px;">لا توجد دفعات أكواد مسجلة بعد</td></tr>`
      : audit.batches
          .map(
            b => `
          <tr>
            <td style="font-family:monospace;direction:ltr;">${escapeHtml(b.batchId)}</td>
            <td>${escapeHtml(getChannelLabel(b.channel))}</td>
            <td>${escapeHtml(b.bookstore)}</td>
            <td>${escapeHtml(b.scopeTitle)}</td>
            <td style="text-align:center;font-weight:700;">${b.totalCount}</td>
            <td style="text-align:center;font-weight:700;color:#059669;">${b.redeemedCount}</td>
            <td style="text-align:center;color:#0284c7;">${b.availableCount}</td>
            <td style="text-align:center;color:#dc2626;">${b.revokedCount}</td>
          </tr>`
          )
          .join('');

  const studentsRowsHtml =
    audit.students.length === 0
      ? `<tr><td colspan="6" style="text-align:center;color:#64748b;padding:14px;">لا توجد اشتراكات مفعّلة بعد</td></tr>`
      : audit.students
          .slice(0, 150)
          .map(
            (st, idx) => `
          <tr>
            <td style="text-align:center;">${idx + 1}</td>
            <td style="font-weight:700;">${escapeHtml(st.studentName)}</td>
            <td>${escapeHtml(st.scopeTitle)}</td>
            <td>${escapeHtml(st.bookstore)} (${escapeHtml(getChannelLabel(st.channel))})</td>
            <td style="font-family:monospace;direction:ltr;">${escapeHtml(st.maskedCode)}</td>
            <td style="font-size:11px;">${escapeHtml(formatArabicDate(st.redeemedAt))}</td>
          </tr>`
          )
          .join('');

  const html = `
    <html dir="rtl" lang="ar">
      <head>
        <meta charset="utf-8" />
        <title>كشف الشفافية والتسوية المالية — ${escapeHtml(instructorName)}</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;900&display=swap');
          * { box-sizing: border-box; }
          body { font-family: 'Cairo', sans-serif; color: #0f172a; background: #fff; padding: 24px; margin: 0; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #0f172a; padding-bottom: 14px; margin-bottom: 18px; }
          .brand { font-size: 20px; font-weight: 900; color: #0f172a; margin: 0; }
          .sub { font-size: 12px; color: #475569; margin: 3px 0 0; }
          .meta { text-align: left; font-size: 11px; color: #334155; }
          .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 16px; }
          .kpi { border: 1px solid #cbd5e1; border-radius: 10px; padding: 10px; text-align: center; background: #f8fafc; }
          .kpi-label { font-size: 11px; color: #475569; display: block; }
          .kpi-val { font-size: 18px; font-weight: 900; margin-top: 2px; font-family: monospace; }
          .finance-box { border: 2px solid #059669; background: #ecfdf5; border-radius: 12px; padding: 14px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: center; }
          h2 { font-size: 14px; font-weight: 900; margin: 18px 0 8px; border-right: 4px solid #0d9488; padding-right: 8px; }
          table { width: 100%; border-collapse: collapse; font-size: 11.5px; margin-bottom: 16px; }
          th, td { border: 1px solid #cbd5e1; padding: 7px 8px; text-align: right; }
          th { background: #0f172a; color: #fff; font-weight: 700; }
          tr:nth-child(even) { background: #f8fafc; }
          .footer-sign { margin-top: 28px; display: flex; justify-content: space-between; font-size: 12px; color: #334155; border-top: 1px dashed #94a3b8; padding-top: 14px; }
          @media print { body { padding: 8px; } }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h1 class="brand">أكاديمية بيرق الرقمية — كشف الشفافية والتسوية المالية</h1>
            <p class="sub">
              الأستاذ المحاضر: <strong>${escapeHtml(instructorName)}</strong> · المادة: ${escapeHtml(subject)} · الصف: ${escapeHtml(grade)}
              ${instructorCode ? ` · الكود: <span style="font-family:monospace;">${escapeHtml(instructorCode)}</span>` : ''}
            </p>
          </div>
          <div class="meta">
            <div>تاريخ الإصدار: ${escapeHtml(formatArabicDate(new Date().toISOString()))}</div>
            <div>السجل الموحّد غير القابل للتعديل</div>
          </div>
        </div>

        <div class="kpi-grid">
          <div class="kpi">
            <span class="kpi-label">إجمالي الكروت المولّدة</span>
            <div class="kpi-val">${s.totalGenerated}</div>
          </div>
          <div class="kpi">
            <span class="kpi-label">المفعّلة فعلياً (مكتبات + أونلاين)</span>
            <div class="kpi-val" style="color:#059669;">${s.totalRedeemed}</div>
          </div>
          <div class="kpi">
            <span class="kpi-label">مبيعات الأونلاين (واتساب)</span>
            <div class="kpi-val" style="color:#0284c7;">${s.onlineRedeemed} / ${s.onlineGenerated}</div>
          </div>
          <div class="kpi">
            <span class="kpi-label">المتاحة / المُلغاة بشفافية</span>
            <div class="kpi-val" style="color:#d97706;">${s.totalAvailable} / ${s.totalRevoked}</div>
          </div>
        </div>

        <div class="finance-box">
          <div>
            <div style="font-size:12px;color:#065f46;font-weight:700;">
              ${
                manualEstimatedShareIqd !== undefined
                  ? 'صافي حصة الأستاذ المعتمدة من الإدارة'
                  : `صافي مستحقات الأستاذ (${sharePercent}% من ${paidRedeemedCount} كرت مدفوع × ${cardPriceIqd.toLocaleString('en-US')} د.ع)`
              }
            </div>
            <div style="font-size:11px;color:#047857;margin-top:3px;">
              توزيع المفعّل: مكتبات (${s.bookstoreRedeemed}) · أونلاين واتساب (${s.onlineRedeemed}) · منح مجانية (${s.grantRedeemed})
              ${s.allPassRedeemed > 0 ? ` · باقة شاملة (${s.allPassRedeemed})` : ''}
            </div>
          </div>
          <div style="font-size:22px;font-weight:900;color:#065f46;font-family:monospace;">
            ${finalNetIqd.toLocaleString('en-US')} د.ع
          </div>
        </div>

        <h2>1. سجل الدفعات المولّدة باسم الأستاذ</h2>
        <table>
          <thead>
            <tr>
              <th>رقم الدفعة</th>
              <th>قناة التوزيع</th>
              <th>المصدر / المكتبة</th>
              <th>النطاق (دورة / فصل / محاضرة)</th>
              <th style="text-align:center;">المولّد</th>
              <th style="text-align:center;">المفعّل</th>
              <th style="text-align:center;">المتاح</th>
              <th style="text-align:center;">المُلغى</th>
            </tr>
          </thead>
          <tbody>
            ${batchesRowsHtml}
          </tbody>
        </table>

        <h2>2. كشف الطلاب المفعّلين (مطابقة تقنية مباشرة)</h2>
        <table>
          <thead>
            <tr>
              <th style="text-align:center;">#</th>
              <th>اسم الطالب</th>
              <th>النطاق المفتوح</th>
              <th>المصدر / القناة</th>
              <th>الكود (مقنّع)</th>
              <th>تاريخ التفعيل</th>
            </tr>
          </thead>
          <tbody>
            ${studentsRowsHtml}
          </tbody>
        </table>

        <div class="footer-sign">
          <div>توقيع إدارة أكاديمية بيرق الرقمية: ___________________</div>
          <div>مصادقة الأستاذ المحاضر (${escapeHtml(instructorName)}): ___________________</div>
        </div>
      </body>
    </html>
  `;

  printHTML(html);
}
