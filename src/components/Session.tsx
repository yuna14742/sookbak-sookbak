"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import type { Me } from "@/lib/types";
import Sheet from "./Sheet";

type Need = "browse" | "member";

interface Ctx {
  me: Me | null;
  loaded: boolean;
  /** 구글 키가 설정되어 진짜 구글 로그인을 쓰는지 (아니면 데모 로그인) */
  googleLogin: boolean;
  refresh: () => Promise<void>;
  /** 권한이 모자라면 안내 시트를 열고 false. returnTo는 인증 뒤 돌아갈 주소 */
  guard: (need: Need, returnTo?: string) => boolean;
  toast: (msg: string) => void;
}

const SessionCtx = createContext<Ctx | null>(null);
export const useSession = () => useContext(SessionCtx)!;

const RETURN_KEY = "sb_return";
export const rememberReturn = (to?: string) => sessionStorage.setItem(RETURN_KEY, to ?? location.pathname + location.search);
export const takeReturn = () => {
  const v = sessionStorage.getItem(RETURN_KEY);
  sessionStorage.removeItem(RETURN_KEY);
  return v || "/";
};

export default function SessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [googleLogin, setGoogleLogin] = useState(false);
  const [gate, setGate] = useState<null | "signup" | "reverify">(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const refresh = useCallback(async () => {
    const r = await api<{ me: Me | null; googleLogin?: boolean }>("/users/me").catch(() => ({ me: null, googleLogin: false }));
    setMe(r.me);
    setGoogleLogin(!!r.googleLogin);
    setLoaded(true);
  }, []);
  useEffect(() => {
    refresh();
  }, [refresh]);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToastMsg(null), 5000);
  }, []);

  const guard = useCallback(
    (need: Need, returnTo?: string) => {
      const level = me?.level ?? "GUEST";
      if (level === "MEMBER") return true;
      if (level === "RESTRICTED" && need === "browse") return true;
      rememberReturn(returnTo);
      setGate(level === "GUEST" ? "signup" : "reverify");
      return false;
    },
    [me],
  );

  const close = () => setGate(null);
  return (
    <SessionCtx.Provider value={{ me, loaded, googleLogin, refresh, guard, toast }}>
      {children}
      {gate === "signup" && (
        <Sheet title="숙대생만 글을 볼 수 있어요" onClose={close}>
          <p className="t-body c-body" style={{ margin: "0 0 20px" }}>
            숙명 학교 구글 계정(@sookmyung.ac.kr)으로 로그인하면 바로 인증돼요. 재학생·휴학생 모두 쓸 수 있어요.
          </p>
          <button className="btn btn-primary btn-block" onClick={() => { close(); router.push("/login"); }}>
            숙명 구글 계정으로 시작하기
          </button>
          <div style={{ textAlign: "center" }}>
            <button className="link" onClick={close}>계속 구경할게요</button>
          </div>
        </Sheet>
      )}
      {gate === "reverify" && (
        <Sheet title="재인증하면 다시 글쓰기와 채팅을 할 수 있어요" onClose={close}>
          <p className="t-body c-body" style={{ margin: "0 0 20px" }}>
            숙명 구글 계정으로 한 번 더 로그인하면 돼요. 기존 채팅방은 읽을 수 있어요.
          </p>
          <button className="btn btn-primary btn-block" onClick={() => { close(); router.push("/verify"); }}>
            숙명 구글 계정으로 재인증하기
          </button>
          <div style={{ textAlign: "center" }}>
            <button className="link" onClick={close}>닫기</button>
          </div>
        </Sheet>
      )}
      {toastMsg && (
        <div className="toast" role="status">
          {toastMsg}
        </div>
      )}
    </SessionCtx.Provider>
  );
}
