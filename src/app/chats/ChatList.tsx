"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";
import { timeAgo } from "@/lib/format";
import { useSession } from "@/components/Session";
import s from "./chats.module.css";

export interface RoomSummary {
  id: string;
  post: { id: string; type: string; title: string; status: string; thumb: string | null; price: string | null; deleted: boolean };
  isSeller: boolean;
  other: { id: string; nickname: string };
  lastMessage: string | null;
  lastAt: number;
  unread: number;
  blocked: boolean;
  blockedByOther: boolean;
}

/** 채팅 목록 (S10). 최근 메시지순, 안 읽은 수 */
export default function ChatList({ activeId }: { activeId?: string }) {
  const { me, loaded, guard } = useSession();
  const [rooms, setRooms] = useState<RoomSummary[] | null>(null);
  const ok = me?.level === "MEMBER" || me?.level === "RESTRICTED";

  useEffect(() => {
    if (!ok) return;
    const load = () => api<{ rooms: RoomSummary[] }>("/chat-rooms").then((r) => setRooms(r.rooms)).catch(() => {});
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [ok, activeId]);

  if (!loaded) return null;
  if (!ok)
    return (
      <div className="empty">
        숙대생 인증을 마치면 글쓴이와 채팅할 수 있어요.
        <button className="btn btn-primary" onClick={() => guard("browse", "/chats")}>시작하기</button>
      </div>
    );
  if (!rooms) return <div className="empty" aria-busy="true">불러오는 중…</div>;
  if (!rooms.length)
    return (
      <div className="empty">
        아직 채팅이 없어요. 마음에 드는 글에서 &lsquo;채팅하기&rsquo;를 눌러 보세요.
        <Link className="btn btn-outline" href="/">목록 보러 가기</Link>
      </div>
    );
  return (
    <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
      {rooms.map((r) => (
        <li key={r.id}>
          <Link href={`/chats/${r.id}`} className={s.row} aria-current={r.id === activeId ? "page" : undefined}>
            <span className={s.avatar} aria-hidden>{r.other.nickname.slice(0, 1)}</span>
            <span className={s.mid}>
              <span className="t-body-b">{r.other.nickname}</span> <span className="t-cap c-muted">{timeAgo(r.lastAt)}</span>
              <span className={s.last}>{r.lastMessage ?? "대화를 시작해 보세요"}</span>
            </span>
            {r.unread > 0 && <span className={s.unread} aria-label={`안 읽은 메시지 ${r.unread}개`}>{r.unread}</span>}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {r.post.thumb ? <img className={s.thumb} src={r.post.thumb} alt="" /> : <span className={s.thumb} />}
          </Link>
        </li>
      ))}
    </ul>
  );
}
