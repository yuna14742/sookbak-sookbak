"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";
import { CATEGORIES } from "@/lib/constants";
import type { PublicPost } from "@/lib/types";
import PostCard from "@/components/PostCard";
import { useSession } from "@/components/Session";

export default function Favorites() {
  const { me, loaded, guard } = useSession();
  const [posts, setPosts] = useState<PublicPost[] | null>(null);
  const [cat, setCat] = useState("");
  const ok = me?.level === "MEMBER" || me?.level === "RESTRICTED";

  useEffect(() => {
    if (ok) api<{ posts: PublicPost[] }>("/favorites").then((r) => setPosts(r.posts));
  }, [ok]);

  const shown = (posts ?? []).filter((p) => !cat || (p.type === "SALE" ? p.sale.category === cat : p.want.categories.includes(cat as never)));
  return (
    <div className="page">
      <div className="subbar mobile-only" style={{ paddingLeft: 16 }}><h1>찜</h1></div>
      {!loaded ? null : !ok ? (
        <div className="empty">
          숙대생 인증을 마치면 마음에 드는 글을 찜해 둘 수 있어요.
          <button className="btn btn-primary" onClick={() => guard("browse", "/favorites")}>시작하기</button>
        </div>
      ) : (
        <>
          <div className="chips pad" style={{ padding: "8px 16px", flexWrap: "nowrap", overflowX: "auto" }}>
            <button className="chip" aria-pressed={!cat} onClick={() => setCat("")}>전체</button>
            {CATEGORIES.map((c) => <button key={c.code} className="chip" aria-pressed={cat === c.code} onClick={() => setCat(c.code)}>{c.label}</button>)}
          </div>
          {posts == null ? <div className="empty" aria-busy="true">불러오는 중…</div> : shown.length ? shown.map((p) => <PostCard key={p.id} post={p} />) : (
            <div className="empty">
              아직 찜한 글이 없어요. 목록에서 눈송이를 눌러 찜해 보세요.
              <Link className="btn btn-outline" href="/">목록 보러 가기</Link>
            </div>
          )}
        </>
      )}
    </div>
  );
}
