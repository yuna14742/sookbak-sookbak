"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/client";
import type { Errors } from "@/lib/validate";
import { useSession } from "@/components/Session";

/** 판매·구함 글쓰기 공통: 수정 모드 불러오기, 임시 저장, 검증 후 첫 빈 항목으로 이동, 올리기 */
export function useWriteForm<S>(opts: {
  kind: "sale" | "want";
  initial: S;
  editId: string | null;
  fromPost: (post: unknown, privateAddress?: string) => S;
  toInput: (s: S) => unknown;
  validate: (s: S) => Errors;
  order: string[];
}) {
  const router = useRouter();
  const { guard, toast, loaded, me } = useSession();
  const [state, setState] = useState<S>(opts.initial);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(!opts.editId);
  const key = `sb_draft_${opts.kind}`;
  const o = useRef(opts);

  useEffect(() => {
    if (!loaded) return;
    if (!guard("member", location.pathname + location.search)) {
      router.replace("/");
      return;
    }
    const { editId, fromPost } = o.current;
    if (editId) {
      api<{ post: unknown; privateAddress?: string }>(`/posts/${editId}`).then((r) => {
        setState(fromPost(r.post, r.privateAddress));
        setReady(true);
      });
    } else {
      const saved = localStorage.getItem(key);
      if (saved) {
        try {
          setState(JSON.parse(saved));
          toast("쓰던 글을 이어서 쓸 수 있게 불러왔어요");
        } catch {}
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, me?.level]);

  // 작성 중 이탈하면 임시 저장 (PRD 7.4)
  useEffect(() => {
    if (opts.editId || !ready) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(key, JSON.stringify(state));
      } catch {
        /* 사진이 커서 저장 공간을 넘으면 건너뛴다 */
      }
    }, 500);
    return () => clearTimeout(t);
  }, [state, key, opts.editId, ready]);

  const set = <K extends keyof S>(k: K, v: S[K]) => {
    setState((s) => ({ ...s, [k]: v }));
    if (errors[k as string]) setErrors((e) => ({ ...e, [k as string]: "" }));
  };

  const currentErrors = opts.validate(state);
  const complete = Object.keys(currentErrors).length === 0;

  const submit = async () => {
    if (!complete) {
      setErrors(currentErrors);
      const first = opts.order.find((f) => currentErrors[f]);
      document.getElementById(`sec-${first}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    setBusy(true);
    try {
      const body = opts.toInput(state);
      const r = opts.editId
        ? await api<{ id: string }>(`/posts/${opts.editId}`, { method: "PATCH", body })
        : await api<{ id: string }>("/posts", { method: "POST", body });
      localStorage.removeItem(key);
      toast(opts.editId ? "글을 고쳤어요" : "글을 올렸어요");
      router.replace(`/posts/${r.id}`);
    } catch (e) {
      if (e instanceof ApiError && e.errors) setErrors(e.errors);
      toast(e instanceof ApiError ? e.message : "올리지 못했어요. 잠시 후 다시 시도해 주세요");
      setBusy(false);
    }
  };

  return { state, set, setState, errors, busy, ready, complete, submit };
}
