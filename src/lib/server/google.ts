// 숙명 구글 계정 로그인 (OAuth 2.0 인가 코드 흐름). 학교 메일이 Google Workspace라
// 구글 로그인 한 번으로 가입과 학교 메일 인증을 함께 끝낸다.
export const SCHOOL_DOMAIN = "sookmyung.ac.kr";

export const googleEnabled = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export function redirectUri(origin: string) {
  return `${process.env.NEXT_PUBLIC_APP_URL || origin}/api/auth/google/callback`;
}

export function authUrl(origin: string, state: string) {
  const p = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: redirectUri(origin),
    response_type: "code",
    scope: "openid email profile",
    state,
    hd: SCHOOL_DOMAIN, // 계정 고르기 화면에서 학교 계정만 보이게 하는 힌트. 서버에서 다시 확인한다
    prompt: "select_account",
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${p}`;
}

export interface GoogleProfile {
  sub: string;
  email: string;
  email_verified: boolean;
  hd?: string;
  name?: string;
}

export async function exchangeCode(origin: string, code: string): Promise<GoogleProfile> {
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: redirectUri(origin),
      grant_type: "authorization_code",
    }),
  });
  if (!tokenRes.ok) throw new Error(`token ${tokenRes.status}`);
  const { access_token } = (await tokenRes.json()) as { access_token: string };
  // 구글 서버에서 직접 받은 사용자 정보만 믿는다 (토큰은 저장하지 않음)
  const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${access_token}` },
  });
  if (!infoRes.ok) throw new Error(`userinfo ${infoRes.status}`);
  return (await infoRes.json()) as GoogleProfile;
}

/** 학교 계정인지: 구글이 확인한 메일 + Workspace 도메인(hd)이 숙명 */
export const isSchoolAccount = (p: GoogleProfile) =>
  p.email_verified && p.hd === SCHOOL_DOMAIN && p.email.toLowerCase().endsWith(`@${SCHOOL_DOMAIN}`);
