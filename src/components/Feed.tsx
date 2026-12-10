"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";
import type { PublicPost } from "@/lib/types";
import PostCard from "./PostCard";

interface Page {
  posts: PublicPost[];
  total: number;
  nextCursor: string | null;
}

/** 목록 + 무한 스크롤. query가 바뀌면 처음부터 다시 불러온다 */
export default function Feed({ query, onTotal, empty }: { query: string; onTotal?: (n: number) => void; empty: React.ReactNode }) {
  const [posts, setPosts] = useState<PublicPost[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const loading = useRef(false);
  const end = useRef<HTMLDivElement>(null);
  const totalCb = useRef(onTotal);
  totalCb.current = onTotal;

  useEffect(() => {
    let alive = true;
    setPosts(null);
    setError(false);
    api<Page>(`/posts?${query}`)
      .then((r) => {
        if (!alive) return;
        setPosts(r.posts);
        setCursor(r.nextCursor);
        totalCb.current?.(r.total);
      })
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [query]);

  useEffect(() => {
    if (!cursor || !end.current) return;
    const io = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting || loading.current) return;
      loading.current = true;
      try {
        const r = await api<Page>(`/posts?${query}&cursor=${cursor}`);
        setPosts((p) => [...(p ?? []), ...r.posts]);
        setCursor(r.nextCursor);
      } finally {
        loading.current = false;
      }
    });
    io.observe(end.current);
    return () => io.disconnect();
  }, [cursor, query]);

  if (error)
    return (
      <div className="empty">
        목록을 불러오지 못했어요.
        <button className="btn btn-outline" onClick={() => location.reload()}>다시 불러오기</button>
      </div>
    );
  if (!posts) return <div className="empty" aria-busy="true">불러오는 중…</div>;
  if (!posts.length) return <div className="empty">{empty}</div>;
  return (
    <div>
      {posts.map((p) => (
        <PostCard key={p.id} post={p} />
      ))}
      <div ref={end} style={{ height: 1 }} />
    </div>
  );
}
