import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// 서버 전용 클라이언트. 비밀 키(SUPABASE_SERVICE_ROLE_KEY)로 RLS를 우회하므로 브라우저에 절대 넘기지 않는다.
// 모든 테이블은 RLS가 켜져 있고 정책이 없어 공개 키로는 아무것도 읽을 수 없다 (SAD ADR-002, 4.5).
let client: SupabaseClient | null = null;

export function sb(): SupabaseClient {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("NEXT_PUBLIC_SUPABASE_URL과 SUPABASE_SERVICE_ROLE_KEY를 .env.local에 넣어 주세요");
  client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

/** 오류면 던지고, 아니면 data를 돌려준다 */
export function must<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data;
}
