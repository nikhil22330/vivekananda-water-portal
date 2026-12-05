import {
  InstitutionSettings,
  ReceiptData,
  WaterApplicationFormData,
} from '../types/application';
import {
  formatAadhaarDisplay,
  formatIsoToDDMMYYYY,
  getDisplayRowsForDocument,
  toMarathiDigits,
} from '../utils/applicationLogic';

interface OfficialDocumentPreviewProps {
  form: WaterApplicationFormData;
  settings: InstitutionSettings;
  receipt: ReceiptData;
  applicationNumberDisplay: string;
  maskAadhaarInPreview?: boolean;
}

export function OfficialDocumentPreview({
  form,
  settings,
  receipt,
  applicationNumberDisplay,
  maskAadhaarInPreview = false,
}: OfficialDocumentPreviewProps) {
  const displayRows = getDisplayRowsForDocument(form.landRecords, 6);
  const fullApplicantName = form.applicantName.trim()
    ? `${form.salutation} ${form.applicantName.trim()}`
    : '';
  const farmerDate = formatIsoToDDMMYYYY(form.applicationDate);
  const dobFormatted = formatIsoToDDMMYYYY(form.dob);
  const aadhaarText = maskAadhaarInPreview
    ? form.aadhaar
    : formatAadhaarDisplay(form.aadhaar);

  return (
    <div
      data-testid="live-pdf-preview"
      className="official-red-doc print-area w-full bg-white border-2 border-[#E02020] rounded-[14px] p-3 sm:p-4 shadow-sm text-[10.5px] sm:text-[11.5px] leading-snug select-text"
    >
      {/* 1. Header Top Row: Uploaded Official Swami Vivekananda Logo + Institution Title */}
      <div className="flex items-center gap-2 sm:gap-3">
        <img
          src="/assets/aistudio/Screenshot_2026_1204_155631_9108920f.png"
          alt="स्वामी विवेकानंद पाणी वापर संस्था अधिकृत बोधचिन्ह"
          referrerPolicy="no-referrer"
          className="w-10 h-10 sm:w-12 sm:h-12 object-cover rounded-full border border-[#E02020]/30 shrink-0"
        />
        <h3 className="flex-1 text-center font-extrabold text-[#E02020] text-[14px] sm:text-[18px] leading-tight tracking-tight">
          स्वामी विवेकानंद पाणी वापर संस्था विहामांडवा/हिरडपुरी.
        </h3>
      </div>

      {/* 2. Fixed Header Row: वितरिका क्र. | र. नं. | दि. : 25/02/2020 (STRICTLY FIXED DATE) */}
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 text-[10px] sm:text-[11.5px] font-bold text-[#E02020]">
        <span className="whitespace-nowrap">वितरिका क्र. {settings.distributionNumber}</span>
        <span className="text-center">{settings.registrationLine}</span>
        <span className="whitespace-nowrap">
          दि. :{' '}
          <span className="underline decoration-[#E02020] decoration-1 underline-offset-2 tabular-nums">
            {settings.fixedPrintedDate}
          </span>
        </span>
      </div>

      {/* 3. Title & Farmer Date Row: हंगाम | [पाणी मागणी अर्ज] | दिनांक : _________ (STRICTLY SEPARATE) */}
      <div className="mt-2 grid grid-cols-12 items-center gap-1.5 text-[10px] sm:text-[11.5px] font-bold text-[#E02020]">
        <div className="col-span-4 leading-tight">
          हंगाम खरीप / रब्बी / उन्हाळी
        </div>
        <div className="col-span-4 flex justify-center">
          <span className="inline-block border-[1.8px] border-[#E02020] rounded-xl px-3 sm:px-5 py-0.5 text-[12px] sm:text-[15px] font-extrabold tracking-wide whitespace-nowrap">
            पाणी मागणी अर्ज
          </span>
        </div>
        <div className="col-span-4 flex items-baseline gap-1 justify-end">
          <span className="shrink-0">दिनांक :</span>
          <span className="flex-1 min-w-[66px] border-b border-[#E02020] text-[#1A1A1A] font-semibold px-1 text-center tabular-nums min-h-[16px]">
            {farmerDate}
          </span>
        </div>
      </div>

      {/* 4. Official Double Red Horizontal Rule */}
      <div className="mt-2 mb-2.5">
        <div className="h-[2.5px] bg-[#E02020] w-full" />
        <div className="h-[1px] bg-[#E02020] w-full mt-[2px]" />
      </div>

      {/* 5. Applicant Information Section (EXACT positions from Reference 1) */}
      <div className="space-y-1.5 text-[10.5px] sm:text-[11.5px] font-bold text-[#E02020]">
        {/* Row 1: अर्जदार & रा */}
        <div className="grid grid-cols-12 gap-2">
          <div className="col-span-7 flex items-baseline gap-1">
            <span className="shrink-0">अर्जदार : श्री./सौ./श्रीमती</span>
            <span className="flex-1 border-b border-[#E02020] text-[#1A1A1A] font-semibold px-1 min-h-[16px] truncate">
              {fullApplicantName}
            </span>
          </div>
          <div className="col-span-5 flex items-baseline gap-1">
            <span className="shrink-0">रा :</span>
            <span className="flex-1 border-b border-[#E02020] text-[#1A1A1A] font-semibold px-1 min-h-[16px] truncate">
              {form.villageAddress}
            </span>
          </div>
        </div>

        {/* Row 2: सभासद क्र. & फोन / मो. */}
        <div className="grid grid-cols-12 gap-2">
          <div className="col-span-6 flex items-baseline gap-1">
            <span className="shrink-0">सभासद क्र. :</span>
            <span className="flex-1 border-b border-[#E02020] text-[#1A1A1A] font-semibold px-1 min-h-[16px] tabular-nums">
              {form.memberNumber}
            </span>
          </div>
          <div className="col-span-6 flex items-baseline gap-1">
            <span className="shrink-0">फोन / मो. :</span>
            <span className="flex-1 border-b border-[#E02020] text-[#1A1A1A] font-semibold px-1 min-h-[16px] tabular-nums">
              {form.mobile}
            </span>
          </div>
        </div>

        {/* Row 3: वितरिका क्र. & आउटलेट नंबर */}
        <div className="grid grid-cols-12 gap-2">
          <div className="col-span-6 flex items-baseline gap-1">
            <span className="shrink-0">वितरिका क्र. :</span>
            <span className="flex-1 border-b border-[#E02020] text-[#1A1A1A] font-semibold px-1 min-h-[16px] tabular-nums">
              {form.distributionNumber}
            </span>
          </div>
          <div className="col-span-6 flex items-baseline gap-1">
            <span className="shrink-0">आउटलेट नंबर :</span>
            <span className="flex-1 border-b border-[#E02020] text-[#1A1A1A] font-semibold px-1 min-h-[16px] tabular-nums">
              {form.outletNumber}
            </span>
          </div>
        </div>

        {/* Row 4: आधार क्र & जन्म दि. (जन्म दि. strictly below आउटलेट नंबर) */}
        <div className="grid grid-cols-12 gap-2">
          <div className="col-span-6 flex items-baseline gap-1">
            <span className="shrink-0">आधार क्र :</span>
            <span className="flex-1 border-b border-[#E02020] text-[#1A1A1A] font-semibold px-1 min-h-[16px] tabular-nums">
              {aadhaarText}
            </span>
          </div>
          <div className="col-span-6 flex items-baseline gap-1">
            <span className="shrink-0">जन्म दि:</span>
            <span className="flex-1 border-b border-[#E02020] text-[#1A1A1A] font-semibold px-1 min-h-[16px] tabular-nums">
              {dobFormatted}
            </span>
          </div>
        </div>
      </div>

      {/* 6. Official Subject & Salutation */}
      <div className="mt-2.5 text-[#E02020] space-y-0.5 text-[10.5px] sm:text-[11.5px]">
        <p className="font-extrabold text-[11.5px] sm:text-[12.5px]">
          विषय : पाणी मिळणे बाबत.
        </p>
        <p className="font-bold">महोदय,</p>
        <p className="font-bold leading-snug">
          मी आपल्या संस्थेचा सभासद{' '}
          <span className={form.memberStatus === 'असून' ? 'underline decoration-2' : 'line-through opacity-55'}>
            असून
          </span>{' '}
          /{' '}
          <span className={form.memberStatus === 'नसून' ? 'underline decoration-2' : 'line-through opacity-55'}>
            नसून
          </span>{' '}
          मला{' '}
          <span className="text-[#1A1A1A] underline decoration-[#E02020] px-0.5">
            {form.season}
          </span>{' '}
          <span className="tabular-nums">{settings.seasonYear}</span> हंगामासाठी खालील प्रमाणे पिकांसाठी पाण्याची आवश्यकता आहे.
        </p>
      </div>

      {/* 7. Official 12-Column Multi-Level Agriculture Table (Exact Reference 1 Structure) */}
      <div className="mt-2.5 overflow-x-auto">
        <table className="official-red-table text-[8.5px] sm:text-[9.5px] text-center">
          <thead>
            <tr className="text-[#E02020] font-bold">
              <th rowSpan={3} className="w-[4.5%]">
                अ.<br />क्र.
              </th>
              <th rowSpan={1} className="w-[11%]">
                पाण्याचा उद्भव
              </th>
              <th rowSpan={3} className="w-[6%]">
                दारे<br />क्रमांक
              </th>
              <th rowSpan={3} className="w-[10%]">
                सर्व्हे/गट क्रमांक व पोट हिस्सा क्रमांक
              </th>
              <th colSpan={2} rowSpan={2} className="w-[12.5%]">
                सर्व्हे/गट क्रमांकाचे/ पोट हिस्स्याचे एकूण क्षेत्र (७/१२ उतारानुसार)
              </th>
              <th colSpan={2} rowSpan={2} className="w-[12.5%]">
                प्रत्यक्ष लाभधारकाचे क्षेत्र
              </th>
              <th colSpan={3} rowSpan={1} className="w-[26%]">
                पिकनिहाय पाणी मागणी
              </th>
              <th rowSpan={3} className="w-[17.5%]">
                शेरा
              </th>
            </tr>
            <tr className="text-[#E02020] font-bold">
              <th rowSpan={2} className="text-[7.5px] sm:text-[8.5px] leading-tight">
                कालवा/वितरिका/ लघु वितरिका क्रमांक
              </th>
              <th rowSpan={2} className="w-[13%]">
                पिकाचे नाव
              </th>
              <th colSpan={2} className="w-[13%]">
                पाणी मागणी क्षेत्र
              </th>
            </tr>
            <tr className="text-[#E02020] font-bold">
              <th>हेक्टर</th>
              <th>आर</th>
              <th>हेक्टर</th>
              <th>आर</th>
              <th>हेक्टर</th>
              <th>आर</th>
            </tr>
          </thead>
          <tbody>
            {displayRows.map((row) => (
              <tr key={row.serialNo} className="h-[21px] sm:h-[23px]">
                <td className="font-bold text-[#E02020] tabular-nums">
                  {toMarathiDigits(row.serialNo)}.
                </td>
                <td className="text-[#1A1A1A] font-medium text-left px-1 break-words">
                  {row.waterSource}
                </td>
                <td className="text-[#1A1A1A] font-medium tabular-nums">
                  {row.gateNumber}
                </td>
                <td className="text-[#1A1A1A] font-medium tabular-nums">
                  {row.surveyGatNumber}
                </td>
                <td className="text-[#1A1A1A] font-medium tabular-nums">
                  {row.totalAreaHectare}
                </td>
                <td className="text-[#1A1A1A] font-medium tabular-nums">
                  {row.totalAreaAre}
                </td>
                <td className="text-[#1A1A1A] font-medium tabular-nums">
                  {row.possessionAreaHectare}
                </td>
                <td className="text-[#1A1A1A] font-medium tabular-nums">
                  {row.possessionAreaAre}
                </td>
                <td className="text-[#1A1A1A] font-medium text-left px-1 break-words">
                  {row.cropName}
                </td>
                <td className="text-[#1A1A1A] font-medium tabular-nums">
                  {row.demandAreaHectare}
                </td>
                <td className="text-[#1A1A1A] font-medium tabular-nums">
                  {row.demandAreaAre}
                </td>
                <td className="text-[#1A1A1A] font-medium text-left px-1 break-words">
                  {row.remarks}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {displayRows.length > 6 && (
          <p className="mt-1 text-[9.5px] text-[#07552B] font-medium text-right">
            नोंद: ६ पेक्षा जास्त नोंदी PDF मध्ये आपोआप पुढील पानावर स्पष्ट अक्षरात छापल्या जातील.
          </p>
        )}
      </div>

      {/* 8. Application Closing & Physical Signature Areas (Strictly blank) */}
      <div className="mt-2.5 text-[#E02020]">
        <p className="font-bold text-[10px] sm:text-[11px]">
          वरील प्रमाणे पिकांसाठी, संस्थेच्या ठरविण्यात येणाऱ्या आवर्तनात पाणी मिळावे ही नम्र विनंती.
        </p>

        {form.applicantRemarks.trim() && (
          <p className="mt-1 text-[10px] sm:text-[11px]">
            <span className="font-bold">शेरा : </span>
            <span className="text-[#1A1A1A] font-medium">{form.applicantRemarks.trim()}</span>
          </p>
        )}

        <div className="mt-7 mb-2 grid grid-cols-12 gap-4 items-end text-center font-bold text-[11px] sm:text-[12px]">
          <div className="col-span-7 px-3">
            <div className="border-b-[1.5px] border-[#E02020] h-4" />
            <div className="mt-0.5">साक्षीदार</div>
          </div>
          <div className="col-span-5 px-2">
            <div className="border-b-[1.5px] border-[#E02020] h-4" />
            <div className="mt-0.5">अर्जदार</div>
          </div>
        </div>
      </div>

      {/* 9. Dashed Tear-Off Divider */}
      <div className="my-2.5 border-t-2 border-dashed border-[#E02020]" />

      {/* 10. Automatic Application Receipt (अर्जाची पोहोच) */}
      <div className="text-[#E02020]">
        <div className="flex justify-center mb-2">
          <span className="inline-block border-[1.6px] border-[#E02020] rounded-xl px-5 py-0.5 text-[12px] sm:text-[14px] font-extrabold">
            अर्जाची पोहोच
          </span>
        </div>

        <div className="space-y-1.5 text-[10.5px] sm:text-[11.5px] font-bold">
          {/* Row 1: अर्ज क्र. - & दिनांक : */}
          <div className="grid grid-cols-12 gap-2">
            <div className="col-span-6 flex items-baseline gap-1">
              <span className="shrink-0">अर्ज क्र. -</span>
              <span className="flex-1 border-b border-[#E02020] text-[#1A1A1A] font-semibold px-1 min-h-[16px] tabular-nums">
                {applicationNumberDisplay}
              </span>
            </div>
            <div className="col-span-6 flex items-baseline gap-1">
              <span className="shrink-0">दिनांक :</span>
              <span className="flex-1 border-b border-[#E02020] text-[#1A1A1A] font-semibold px-1 min-h-[16px] tabular-nums">
                {receipt.applicationDate}
              </span>
            </div>
          </div>

          {/* Row 2: अर्जदाराचे नाव : */}
          <div className="flex items-baseline gap-1">
            <span className="shrink-0">अर्जदाराचे नाव :</span>
            <span className="flex-1 border-b border-[#E02020] text-[#1A1A1A] font-semibold px-1 min-h-[16px]">
              {receipt.applicantName}
            </span>
          </div>

          {/* Row 3: वितरिका क्र. : & हंगाम : */}
          <div className="grid grid-cols-12 gap-2">
            <div className="col-span-6 flex items-baseline gap-1">
              <span className="shrink-0">वितरिका क्र. :</span>
              <span className="flex-1 border-b border-[#E02020] text-[#1A1A1A] font-semibold px-1 min-h-[16px] tabular-nums">
                {receipt.distributionNumber}
              </span>
            </div>
            <div className="col-span-6 flex items-baseline gap-1">
              <span className="shrink-0">हंगाम :</span>
              <span className="flex-1 border-b border-[#E02020] text-[#1A1A1A] font-semibold px-1 min-h-[16px]">
                {receipt.season} {receipt.seasonYear}
              </span>
            </div>
          </div>

          {/* Row 4: मागणी क्षेत्र : & गट नं. : */}
          <div className="grid grid-cols-12 gap-2">
            <div className="col-span-6 flex items-baseline gap-1">
              <span className="shrink-0">मागणी क्षेत्र :</span>
              <span className="flex-1 border-b border-[#E02020] text-[#1A1A1A] font-semibold px-1 min-h-[16px] tabular-nums">
                {receipt.demandArea}
              </span>
            </div>
            <div className="col-span-6 flex items-baseline gap-1">
              <span className="shrink-0">गट नं. :</span>
              <span className="flex-1 border-b border-[#E02020] text-[#1A1A1A] font-semibold px-1 min-h-[16px] tabular-nums">
                {receipt.gatNumbers}
              </span>
            </div>
          </div>

          {/* Row 5: शेरा : (अनुपस्थितीचे कारण / विवरण) — initially blank */}
          <div className="flex items-baseline gap-1">
            <span className="shrink-0">शेरा : (अनुपस्थितीचे कारण / विवरण)</span>
            <span className="flex-1 border-b border-[#E02020] text-[#1A1A1A] font-semibold px-1 min-h-[16px]">
              {receipt.remarks}
            </span>
          </div>
          <div className="border-b border-[#E02020] h-3.5" />
        </div>

        {/* 11. Manager Section Box (Exact Reference 1 text, zero removed instruction) */}
        <div className="mt-3 flex justify-end">
          <div className="border-[1.6px] border-[#E02020] rounded-xl px-4 sm:px-6 py-2 text-center font-extrabold text-[10px] sm:text-[11.5px] leading-snug min-w-[210px] sm:min-w-[250px]">
            <div>व्यवस्थापक</div>
            <div>स्वामी विवेकानंद पाणी वापर संस्था</div>
            <div>विहामांडवा/हिरडपुरी ...</div>
            <div>ता.पैठण जि. छत्रपती संभाजीनगर</div>
          </div>
        </div>
      </div>
    </div>
  );
}
