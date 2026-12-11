import { useState } from 'react';
import { CheckCircle2, Info, Menu, Trash2, Wallet } from 'lucide-react';
import type { UsageLedgerEntry, WalletSettings } from '../types/chat';
import { formatEgp, validateVodafoneCashNumber } from '../utils/zikoLogic';

interface VodafoneWalletPanelProps {
  settings: WalletSettings;
  onSaveSettings: (next: WalletSettings) => void;
  ledger: UsageLedgerEntry[];
  onClearLedger: () => void;
  totalConversations: number;
  onOpenSidebar: () => void;
}

export function VodafoneWalletPanel({
  settings,
  onSaveSettings,
  ledger,
  onClearLedger,
  totalConversations,
  onOpenSidebar,
}: VodafoneWalletPanelProps) {
  const [phoneInput, setPhoneInput] = useState(settings.vodafoneNumber);
  const [ownerName, setOwnerName] = useState(settings.ownerName);
  const [ratePerSession, setRatePerSession] = useState(String(settings.ratePerSessionEgp));
  const [monetizationModel, setMonetizationModel] = useState<WalletSettings['monetizationModel']>(
    settings.monetizationModel,
  );
  const [validationError, setValidationError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const totalCreditsEgp = ledger.reduce((sum, entry) => sum + entry.estimatedCreditEgp, 0);
  const totalSearchQueries = ledger.filter((entry) => entry.usedSearch).length;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateVodafoneCashNumber(phoneInput);
    if (!check.valid) {
      setValidationError(check.error || 'رقم غير صالح.');
      setSavedNotice(false);
      return;
    }

    const parsedRate = Number(ratePerSession);
    if (!Number.isFinite(parsedRate) || parsedRate < 0 || parsedRate > 1000) {
      setValidationError('يرجى إدخال قيمة صحيحة للتسعير التقديري (من 0 إلى 1000 ج.م).');
      setSavedNotice(false);
      return;
    }

    setValidationError(null);
    setPhoneInput(check.normalized);
    onSaveSettings({
      vodafoneNumber: check.normalized,
      ownerName: ownerName.trim() || 'مالك البرنامج',
      ratePerSessionEgp: Math.round(parsedRate * 100) / 100,
      monetizationModel,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2600);
  };

  return (
    <div className="flex min-w-0 flex-1 flex-col bg-white dark:bg-[#131314]">
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#eceff3] px-4 dark:border-[#242628]">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenSidebar}
            className="shrink-0 rounded-lg p-2 text-[#444746] transition-colors hover:bg-[#f0f4f9] dark:text-[#c4c7c5] dark:hover:bg-[#1e1f20]"
            aria-label="تبديل القائمة الجانبية"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex min-w-0 items-center gap-2">
            <Wallet className="h-5 w-5 shrink-0 text-[#1a73e8] dark:text-[#8ab4f8]" />
            <h1 className="truncate text-[16px] font-bold text-[#1f1f1f] sm:text-[17px] dark:text-[#e3e3e3]">
              فودافون كاش والأرباح
            </h1>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
        <div className="mx-auto max-w-4xl space-y-8">
          <section
            aria-label="توضيح تقني مهم"
            className="flex items-start gap-3 rounded-2xl border border-[#d3e3fd] bg-[#f4f8fe] p-4 text-sm leading-6 text-[#1f1f1f] dark:border-[#2d3b55] dark:bg-[#1a2230] dark:text-[#e3e3e3]"
          >
            <Info className="mt-1 h-5 w-5 shrink-0 text-[#1a73e8] dark:text-[#8ab4f8]" />
            <div className="space-y-1">
              <p className="font-semibold">توضيح مهم حول تحويل الإنترنت إلى أرباح فودافون كاش</p>
              <p className="text-[#444746] dark:text-[#c4c7c5]">
                تقنياً، لا يمكن لأي موقع أو تطبيق ويب سحب باقة الإنترنت الخاصة بالمستخدمين وتحويلها
                تلقائياً إلى أموال في محفظة فودافون كاش. لتحقيق ربح حقيقي على رقم فودافون كاش عند
                نشر البرنامج، يجب ربط بوابة دفع مصرية رسمية (مثل Paymob أو Kashier أو Fawry)
                لتحصيل اشتراكات أو باقات رسائل مدفوعة، أو عرض إعلانات مثل Google AdSense. هذه
                اللوحة تسجل استخدام الجلسات محلياً وتحفظ رقم محفظتك استعداداً للربط الفعلي.
              </p>
            </div>
          </section>

          <section aria-label="ملخص الاستخدام" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#e0e3e7] bg-[#f8fafd] p-4 dark:border-[#2d2f31] dark:bg-[#1e1f20]">
              <p className="text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6]">
                إجمالي المحادثات
              </p>
              <p className="mt-2 text-2xl font-bold text-[#1f1f1f] tabular-nums dark:text-white">
                {totalConversations}
              </p>
            </div>

            <div className="rounded-2xl border border-[#e0e3e7] bg-[#f8fafd] p-4 dark:border-[#2d2f31] dark:bg-[#1e1f20]">
              <p className="text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6]">
                استفسارات مدعومة ببحث الويب
              </p>
              <p className="mt-2 text-2xl font-bold text-[#1f1f1f] tabular-nums dark:text-white">
                {totalSearchQueries}
              </p>
            </div>

            <div className="rounded-2xl border border-[#e0e3e7] bg-[#f8fafd] p-4 dark:border-[#2d2f31] dark:bg-[#1e1f20]">
              <p className="text-xs font-medium text-[#5f6368] dark:text-[#9aa0a6]">
                التسعير التقديري المسجل (محلي)
              </p>
              <p className="mt-2 text-2xl font-bold text-[#1a73e8] tabular-nums dark:text-[#8ab4f8]">
                {formatEgp(totalCreditsEgp)}
              </p>
            </div>
          </section>

          <section className="rounded-2xl border border-[#e0e3e7] bg-white p-5 dark:border-[#2d2f31] dark:bg-[#1e1f20]">
            <h2 className="mb-4 text-base font-bold text-[#1f1f1f] dark:text-white">
              بيانات محفظة فودافون كاش ونموذج التسعير
            </h2>

            <form onSubmit={handleSave} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="vf-number"
                  className="block text-xs font-semibold text-[#444746] dark:text-[#c4c7c5]"
                >
                  رقم محفظة فودافون كاش (يبدأ بـ 010)
                </label>
                <input
                  id="vf-number"
                  type="tel"
                  dir="ltr"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="01012345678"
                  className="w-full rounded-xl border border-[#d0d5dd] bg-white px-3.5 py-2.5 text-sm text-[#1f1f1f] tabular-nums focus:border-[#1a73e8] focus:outline-none dark:border-[#3c4043] dark:bg-[#131314] dark:text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="vf-owner"
                  className="block text-xs font-semibold text-[#444746] dark:text-[#c4c7c5]"
                >
                  اسم صاحب المحفظة
                </label>
                <input
                  id="vf-owner"
                  type="text"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="زيكو"
                  className="w-full rounded-xl border border-[#d0d5dd] bg-white px-3.5 py-2.5 text-sm text-[#1f1f1f] focus:border-[#1a73e8] focus:outline-none dark:border-[#3c4043] dark:bg-[#131314] dark:text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="vf-rate"
                  className="block text-xs font-semibold text-[#444746] dark:text-[#c4c7c5]"
                >
                  قيمة الجلسة التقديرية (بالجنيه المصري)
                </label>
                <input
                  id="vf-rate"
                  type="number"
                  step="0.25"
                  min="0"
                  max="1000"
                  dir="ltr"
                  value={ratePerSession}
                  onChange={(e) => setRatePerSession(e.target.value)}
                  className="w-full rounded-xl border border-[#d0d5dd] bg-white px-3.5 py-2.5 text-sm text-[#1f1f1f] tabular-nums focus:border-[#1a73e8] focus:outline-none dark:border-[#3c4043] dark:bg-[#131314] dark:text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="vf-model"
                  className="block text-xs font-semibold text-[#444746] dark:text-[#c4c7c5]"
                >
                  طريقة التحصيل المخطط ربطها
                </label>
                <select
                  id="vf-model"
                  value={monetizationModel}
                  onChange={(e) =>
                    setMonetizationModel(e.target.value as WalletSettings['monetizationModel'])
                  }
                  className="w-full rounded-xl border border-[#d0d5dd] bg-white px-3.5 py-2.5 text-sm text-[#1f1f1f] focus:border-[#1a73e8] focus:outline-none dark:border-[#3c4043] dark:bg-[#131314] dark:text-white"
                >
                  <option value="subscription">باقات اشتراك شهرية (Paymob / Kashier)</option>
                  <option value="pay-per-session">الدفع لكل جلسة عبر بوابة فودافون كاش</option>
                  <option value="ads">عرض إعلانات للمستخدمين (AdSense)</option>
                </select>
              </div>

              {validationError && (
                <p role="alert" className="sm:col-span-2 text-xs font-semibold text-red-600 dark:text-red-400">
                  {validationError}
                </p>
              )}

              {savedNotice && (
                <p className="sm:col-span-2 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>تم حفظ إعدادات المحفظة على هذا الجهاز.</span>
                </p>
              )}

              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  className="rounded-xl bg-[#1a73e8] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1557b0] dark:bg-[#8ab4f8] dark:text-[#041e49] dark:hover:bg-[#aecbfa]"
                >
                  حفظ إعدادات المحفظة
                </button>
              </div>
            </form>
          </section>

          <section className="rounded-2xl border border-[#e0e3e7] bg-white dark:border-[#2d2f31] dark:bg-[#1e1f20]">
            <div className="flex items-center justify-between border-b border-[#e0e3e7] px-5 py-4 dark:border-[#2d2f31]">
              <h2 className="text-base font-bold text-[#1f1f1f] dark:text-white">
                سجل الجلسات والاستخدام المحلي
              </h2>
              {ledger.length > 0 && (
                <button
                  type="button"
                  onClick={onClearLedger}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>تصفير السجل</span>
                </button>
              )}
            </div>

            {ledger.length === 0 ? (
              <div className="px-5 py-10 text-center text-sm text-[#5f6368] dark:text-[#9aa0a6]">
                لم يتم تسجيل أي رسائل بعد. ابدأ محادثة في Gmini 2 ليظهر سجل الاستخدام هنا.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-sm">
                  <thead>
                    <tr className="border-b border-[#e0e3e7] text-xs font-semibold text-[#5f6368] dark:border-[#2d2f31] dark:text-[#9aa0a6]">
                      <th className="px-5 py-3">المحادثة</th>
                      <th className="px-4 py-3">بحث الويب</th>
                      <th className="px-4 py-3">التوكنز التقديرية</th>
                      <th className="px-5 py-3 text-left">القيمة التقديرية</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eceff3] dark:divide-[#282a2c]">
                    {ledger.slice(0, 25).map((entry) => (
                      <tr
                        key={entry.id}
                        className="transition-colors hover:bg-[#f8fafd] dark:hover:bg-[#252729]"
                      >
                        <td className="max-w-[240px] truncate px-5 py-3 font-medium text-[#1f1f1f] dark:text-[#e3e3e3]">
                          {entry.conversationTitle}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#5f6368] dark:text-[#9aa0a6]">
                          {entry.usedSearch ? 'مفعل' : 'بدون بحث'}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#5f6368] tabular-nums dark:text-[#9aa0a6]">
                          {entry.estimatedTokens}
                        </td>
                        <td className="px-5 py-3 text-left font-semibold text-[#1f1f1f] tabular-nums dark:text-white">
                          {formatEgp(entry.estimatedCreditEgp)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
