"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/client";
import { takeReturn, useSession } from "@/components/Session";
import { WarnIcon } from "@/components/Icons";
import s from "../login/auth.module.css";

export default function Signup() {
  const router = useRouter();
  const { refresh, toast } = useSession();
  const [nickname, setNickname] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api("/auth/signup", { method: "POST", body: { nickname, agreed } });
      await refresh();
      toast("이제 글쓰기와 채팅까지 모두 쓸 수 있어요");
      router.replace(takeReturn());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "잠시 후 다시 시도해 주세요");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className={s.wrap} onSubmit={submit}>
      <h1 className="t-title" style={{ marginTop: 24 }}>닉네임을 정해 주세요</h1>
      <p className="t-body c-body" style={{ margin: 0 }}>다른 눈송이에게는 닉네임만 보여요. 실명·학번은 받지 않아요.</p>
      <div className="field">
        <label className="label" htmlFor="nick">닉네임</label>
        <input id="nick" className="input" value={nickname} maxLength={12} onChange={(e) => setNickname(e.target.value)} placeholder="한글·영문·숫자 2~12자" aria-invalid={!!error} autoFocus />
        {error && <p className="err" role="alert"><WarnIcon /> {error}</p>}
      </div>
      <label className="check">
        <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
        <span>이용약관과 개인정보 처리방침에 동의해요. 숙박숙박은 방을 보고 연결되는 데까지만 돕고, 앱 안 송금은 없어요.</span>
      </label>
      <div className={s.grow} />
      <button className="btn btn-primary btn-block" aria-disabled={!nickname || !agreed} disabled={busy}>
        시작하기
      </button>
    </form>
  );
}
