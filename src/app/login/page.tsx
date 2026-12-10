"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/client";
import { takeReturn, useSession } from "@/components/Session";
import { BackIcon, InfoIcon } from "@/components/Icons";
import GoogleButton from "@/components/GoogleButton";
import s from "./auth.module.css";

const ERRORS: Record<string, string> = {
  not_school: "숙명 학교 계정(@sookmyung.ac.kr)으로만 로그인할 수 있어요. 개인 지메일이 아닌 학교 계정을 골라 주세요.",
  cancelled: "구글 로그인을 취소했어요.",
  state: "로그인 시간이 지났어요. 다시 시도해 주세요.",
  google: "구글과 연결하지 못했어요. 잠시 후 다시 시도해 주세요.",
  not_configured: "아직 구글 로그인 키가 설정되지 않았어요. 아래 데모 계정으로 둘러볼 수 있어요.",
};

const DEMO = [
  { id: "u1", name: "청파동집주인", note: "정회원 · 판매 글 3개" },
  { id: "u3", name: "눈송이23", note: "정회원 · 채팅 중인 방 있음" },
  { id: "u4", name: "휴학중눈송이", note: "재인증 기한 지남 (권한 제한)" },
];

function Login() {
  const router = useRouter();
  const sp = useSearchParams();
  const { googleLogin, loaded, refresh } = useSession();
  const [busy, setBusy] = useState(false);
  const error = sp.get("error");

  // 구글 로그인에서 돌아오면 누르려던 화면으로 보낸다
  useEffect(() => {
    if (sp.get("done") !== "1") return;
    refresh().then(() => router.replace(takeReturn()));
  }, [sp, refresh, router]);

  const demo = async (account: string) => {
    setBusy(true);
    const r = await api<{ needsNickname: boolean }>("/auth/demo", { method: "POST", body: { account } });
    await refresh();
    if (r.needsNickname) router.replace("/signup");
    else router.replace(takeReturn());
  };

  return (
    <>
      <div className="subbar mobile-only">
        <button className="icon-btn" aria-label="뒤로" onClick={() => router.back()}><BackIcon /></button>
      </div>
      <main className={s.wrap}>
        <h1 className="t-display" style={{ margin: "24px 0 0" }}>
          숙대생끼리
          <br />
          방 구하고 내놓기
        </h1>
        <p className="t-lg c-body" style={{ margin: 0 }}>
          숙명 학교 구글 계정으로 로그인하면 인증까지 한 번에 끝나요. 재학생·휴학생 모두 쓸 수 있어요.
        </p>
        {error && (
          <p className="err" role="alert" style={{ fontSize: "0.875rem" }}>
            {ERRORS[error] ?? ERRORS.google}
          </p>
        )}
        <div className={s.grow} />
        {loaded && googleLogin && (
          <GoogleButton label="숙명 구글 계정으로 시작하기" />
        )}
        <div className="notice">
          <InfoIcon />
          <span>학교 계정 메일 주소는 다른 사람에게 보이지 않아요. 닉네임만 공개돼요.</span>
        </div>
        {loaded && !googleLogin && (
          <div className={s.demo}>
            <p className="t-body-b" style={{ margin: 0 }}>데모 모드 (구글 키를 넣기 전)</p>
            <button className="btn btn-outline" disabled={busy} onClick={() => demo("new")}>
              새 계정으로 시작 <span className="t-cap c-muted">처음 로그인처럼 닉네임부터</span>
            </button>
            {DEMO.map((d) => (
              <button key={d.id} className="btn btn-outline" disabled={busy} onClick={() => demo(d.id)}>
                {d.name} <span className="t-cap c-muted">{d.note}</span>
              </button>
            ))}
          </div>
        )}
      </main>
    </>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Login />
    </Suspense>
  );
}
