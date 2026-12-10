"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import type { PublicPost } from "@/lib/types";
import PostCard from "@/components/PostCard";
import { useSession } from "@/components/Session";
import { CheckIcon, LockIcon } from "@/components/Icons";

const TABS = [
  { k: "SALE", l: "판매 글" },
  { k: "WANT", l: "구함 글" },
] as const;

export default function My() {
  const router = useRouter();
  const { me, loaded, refresh, toast } = useSession();
  const [posts, setPosts] = useState<PublicPost[] | null>(null);
  const [tab, setTab] = useState<"SALE" | "WANT">("SALE");

  useEffect(() => {
    if (me) api<{ posts: PublicPost[] }>("/users/me/posts").then((r) => setPosts(r.posts));
  }, [me]);

  if (!loaded) return null;
  if (!me)
    return (
      <div className="page">
        <div className="subbar mobile-only" style={{ paddingLeft: 16 }}><h1>마이</h1></div>
        <div className="empty">
          숙명 구글 계정으로 시작하면 글쓰기·찜·채팅을 모두 쓸 수 있어요.
          <Link className="btn btn-primary" href="/login">시작하기</Link>
        </div>
      </div>
    );

  const logout = async () => {
    await api("/auth/logout", { method: "POST" });
    await refresh();
    toast("로그아웃했어요");
    router.replace("/");
  };
  const deadline = me.reverifyBy ? new Date(me.reverifyBy) : null;
  const status =
    me.level === "MEMBER" ? { t: "정회원", d: deadline ? `다음 재인증: ${deadline.getFullYear()}년 ${deadline.getMonth() + 1}월` : "" }
    : { t: "권한 제한", d: "재인증 기한이 지나 글쓰기·새 채팅이 막혔고, 올린 글은 비공개예요." };
  const shown = (posts ?? []).filter((p) => p.type === tab);

  return (
    <div className="page">
      <div className="subbar mobile-only" style={{ paddingLeft: 16 }}><h1>마이</h1></div>
      <div className="pad" style={{ paddingTop: 16, paddingBottom: 16, maxWidth: 640, margin: "0 auto" }}>
        <p className="t-title" style={{ margin: "0 0 12px" }}>{me.nickname || "닉네임 없음"}</p>
        <div style={{ background: "var(--surface-pearl)", borderRadius: 12, padding: 16, display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            {me.level === "MEMBER" ? <CheckIcon style={{ color: "var(--success)" }} /> : <LockIcon style={{ color: "var(--primary-ink)" }} />}
            <span className="t-body-b">{status.t}</span>
            {me.level === "MEMBER" && <span className="tag tag-verified">숙대생 인증</span>}
          </div>
          {me.schoolEmailMasked && <span className="t-body c-body">{me.schoolEmailMasked} (나만 보여요)</span>}
          <span className="t-body c-body">{status.d}</span>
          {me.level !== "MEMBER" && <Link className="btn btn-primary" href="/verify">재인증하기</Link>}
        </div>
      </div>
      <div className="band" />
      <div style={{ maxWidth: 640, margin: "0 auto" }}>
        <div className="pad" style={{ paddingTop: 16 }}>
          <h2 className="t-lg-b" style={{ margin: "0 0 8px" }}>내 글</h2>
          <div className="seg" style={{ maxWidth: 320 }}>
            {TABS.map((t) => <button key={t.k} aria-pressed={tab === t.k} onClick={() => setTab(t.k)}>{t.l}</button>)}
          </div>
        </div>
        {posts == null ? <div className="empty" aria-busy="true">불러오는 중…</div> : shown.length ? shown.map((p) => <PostCard key={p.id} post={p} />) : (
          <div className="empty">아직 올린 {tab === "SALE" ? "판매" : "구함"} 글이 없어요.</div>
        )}
        <div className="band" />
        <nav className="pad" style={{ display: "flex", flexDirection: "column", paddingTop: 8, paddingBottom: 24 }}>
          <Link className="link" href="/favorites" style={{ color: "var(--ink)" }}>찜 목록</Link>
          <Link className="link" href="/chats" style={{ color: "var(--ink)" }}>채팅 목록</Link>
          <button className="link" style={{ color: "var(--ink)" }} onClick={logout}>로그아웃</button>
        </nav>
      </div>
    </div>
  );
}
