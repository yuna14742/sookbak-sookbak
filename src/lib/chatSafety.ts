// 채팅 송금 방지 (PRD 7.7, SAD ADR-007). 화면과 서버가 같은 규칙으로 두 번 검사한다.
// 운영에서는 app_settings의 패턴으로 옮겨 오탐·미탐을 조정한다.

const BANKS = /(국민|신한|우리|하나|농협|기업|카카오\s*뱅크|카뱅|토스\s*뱅크|케이뱅크|새마을|우체국|SC제일|수협|신협|은행)/;
const PHONE = /^01[016789]\d{7,8}$/;

/** 계좌번호로 보이는 숫자가 있는지. 전화번호(010-…)는 허용한다 */
export function hasAccountNumber(text: string): boolean {
  const groups = text.match(/\d[\d\s-]{7,}\d/g) ?? [];
  for (const g of groups) {
    const digits = g.replace(/\D/g, "");
    if (PHONE.test(digits)) continue;
    if (digits.length >= 10 && digits.length <= 16 && /-/.test(g)) return true;
    if (digits.length >= 10 && digits.length <= 16 && BANKS.test(text)) return true;
  }
  return false;
}

/** 송금을 요구하는 말인지 ("입금", "계약금 먼저" 등) */
export function asksTransfer(text: string): boolean {
  return /(입금|송금|이체|계좌|선입금|계약금\s*먼저|가계약금|보내\s*주(세요|시면))/.test(text);
}
