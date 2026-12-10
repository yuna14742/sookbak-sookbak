"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { rememberReturn, takeReturn, useSession } from "@/components/Session";
import GoogleButton from "@/components/GoogleButton";
import { BackIcon } from "@/components/Icons";
import s from "../login/auth.module.css";

/** 학기 재인증 (S2): 숙명 구글 계정으로 다시 로그인 (DEC-017) */
export default function Verify() {
  const router = useRouter();
  const { googleLogin, refresh, toast } = useSession();
  const [busy, setBusy] = useState(false);

  const demoReverify = async () => {
    setBusy(true);
    await api("/auth/demo", { method: "POST", body: { account: "reverify" } });
    await refresh();
    toast("재인증했어요. 다시 글쓰기와 채팅을 할 수 있어요");
    router.replace(takeReturn());
  };

  return (
    <>
      <div className="subbar mobile-only">
        <button className="icon-btn" aria-label="뒤로" onClick={() => router.back()}><BackIcon /></button>
        <h1>학기 재인증</h1>
      </div>
      <main className={s.wrap}>
        <h2 className="t-title">숙명 구글 계정으로 한 번 더 로그인해 주세요</h2>
        <p className="t-body c-body" style={{ margin: 0 }}>
          학기마다(3월, 9월) 학교 계정이 살아 있는지 확인해요. 로그인만 하면 바로 끝나요.
        </p>
        <div className={s.grow} />
        {googleLogin ? (
          <div onClickCapture={() => sessionStorage.getItem("sb_return") || rememberReturn("/my")}>
            <GoogleButton label="숙명 구글 계정으로 재인증하기" />
          </div>
        ) : (
          <button className="btn btn-primary btn-block" disabled={busy} onClick={demoReverify}>
            재인증하기 (데모)
          </button>
        )}
      </main>
    </>
  );
}
