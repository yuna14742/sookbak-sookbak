const DAY = 86400_000;

/** 학기마다(3월, 9월) 재인증. 인증 시점에서 다음 3월 말 또는 9월 말을 마감으로 둔다 (PRD 7.1) */
export function nextReverifyDeadline(from: number): number {
  const d = new Date(from + 30 * DAY);
  const y = d.getFullYear();
  const candidates = [new Date(y, 2, 31, 23, 59), new Date(y, 8, 30, 23, 59), new Date(y + 1, 2, 31, 23, 59)];
  return candidates.find((c) => c.getTime() > d.getTime())!.getTime();
}
