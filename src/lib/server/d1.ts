import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

// D1(DB)과 R2(사진)는 Worker 바인딩으로만 접근한다. 키가 브라우저로 갈 일이 없다 (SAD ADR-002, 4.5).
// npm run dev에서는 next.config.ts의 initOpenNextCloudflareForDev가 로컬 에뮬레이터(.wrangler/)를 붙여 준다.
export const env = () => getCloudflareContext().env;
export const db = () => env().DB;
export const photos = () => env().PHOTOS;
