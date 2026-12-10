"use client";

import { useEffect, useState } from "react";
import { GoogleG } from "./Icons";

/** 숙명 구글 계정 로그인 버튼. 구글은 카카오톡 등 인앱 브라우저의 로그인을 막으므로 그때는 외부 브라우저로 연다 */
export default function GoogleButton({ label }: { label: string }) {
  const [inApp, setInApp] = useState<"kakao" | "other" | null>(null);
  useEffect(() => {
    const ua = navigator.userAgent;
    if (/KAKAOTALK/i.test(ua)) setInApp("kakao");
    else if (/(Instagram|FBAN|FBAV|Line\/|NAVER\(inapp|everytimeApp)/i.test(ua)) setInApp("other");
  }, []);

  if (inApp === "kakao")
    return (
      <>
        <a className="btn btn-primary btn-block" href={`kakaotalk://web/openExternal?url=${encodeURIComponent(location.href)}`}>
          다른 브라우저로 열기
        </a>
        <p className="t-cap c-body" style={{ margin: 0 }}>카카오톡 안에서는 구글 로그인이 막혀 있어요. 크롬이나 사파리로 열어서 로그인해 주세요.</p>
      </>
    );
  if (inApp === "other")
    return (
      <p className="notice" style={{ margin: 0 }}>
        이 앱 안의 브라우저에서는 구글 로그인이 막혀 있어요. 오른쪽 위 메뉴에서 &lsquo;다른 브라우저로 열기&rsquo;를 눌러 주세요.
      </p>
    );
  return (
    <a className="btn btn-google btn-block" href="/api/auth/google" style={{ fontSize: "1rem" }}>
      <GoogleG /> {label}
    </a>
  );
}
