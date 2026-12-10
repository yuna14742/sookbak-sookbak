"use client";

import { use, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError, resizeImage } from "@/lib/client";
import { hasAccountNumber } from "@/lib/chatSafety";
import { clockText } from "@/lib/format";
import type { ChatMessage } from "@/lib/types";
import { StatusBadge } from "@/components/PostCard";
import ReportSheet from "@/components/ReportSheet";
import { useSession } from "@/components/Session";
import { BackIcon, CameraIcon, InfoIcon, LockIcon, MoreIcon, SendIcon, WarnIcon } from "@/components/Icons";
import ChatList, { type RoomSummary } from "../ChatList";
import ls from "../chats.module.css";
import s from "./room.module.css";

const ACCOUNT_MSG = "계좌번호는 보낼 수 없어요. 숙박숙박은 송금을 중개하지 않고, 계약 전에는 절대 송금하면 안 돼요";

export default function ChatRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <div className={`${ls.split} ${ls.roomOnly}`}>
      <div className={ls.listCol}>
        <div className="subbar" style={{ paddingLeft: 16 }}><h1>채팅</h1></div>
        <ChatList activeId={id} />
      </div>
      <div className={ls.roomCol}>
        <Room id={id} />
      </div>
    </div>
  );
}

function Room({ id }: { id: string }) {
  const router = useRouter();
  const { me, guard, toast, refresh } = useSession();
  const [room, setRoom] = useState<RoomSummary | null>(null);
  const [msgs, setMsgs] = useState<ChatMessage[]>([]);
  const [otherReadAt, setOtherReadAt] = useState(0);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [report, setReport] = useState<string | null | undefined>(undefined);
  const [sending, setSending] = useState(false);
  const last = useRef(0);
  const bottom = useRef<HTMLDivElement>(null);
  const composing = useRef(false);
  const restricted = me?.level === "RESTRICTED";

  useEffect(() => {
    api<{ room: RoomSummary }>(`/chat-rooms/${id}`).then((r) => setRoom(r.room)).catch(() => setError("채팅방을 찾을 수 없어요"));
  }, [id]);

  // 새 메시지: 2초마다 확인. 실제 연결 시 Supabase Realtime 구독으로 바꾼다 (SAD ADR-004)
  const poll = useCallback(async () => {
    const r = await api<{ messages: ChatMessage[]; otherReadAt: number }>(`/chat-rooms/${id}/messages?after=${last.current}`).catch(() => null);
    if (!r) return;
    setOtherReadAt(r.otherReadAt);
    if (r.messages.length) {
      last.current = r.messages[r.messages.length - 1].createdAt;
      setMsgs((m) => [...m, ...r.messages.filter((x) => !m.some((y) => y.id === x.id))]);
      await api(`/chat-rooms/${id}/read`, { method: "PATCH" });
      refresh();
    }
  }, [id, refresh]);
  useEffect(() => {
    last.current = 0;
    setMsgs([]);
    poll();
    const t = setInterval(poll, 2000);
    return () => clearInterval(t);
  }, [poll]);
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [msgs.length]);

  const send = async (photos?: string[]) => {
    const t = text.trim();
    if (!t && !photos?.length) return;
    if (t && hasAccountNumber(t)) return setError(ACCOUNT_MSG);
    setSending(true);
    setError(null);
    try {
      const r = await api<{ message: ChatMessage }>(`/chat-rooms/${id}/messages`, { method: "POST", body: { text: photos ? undefined : t, photos } });
      setMsgs((m) => [...m, r.message]);
      last.current = r.message.createdAt;
      if (!photos) setText("");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "보내지 못했어요. 다시 보내 주세요");
    } finally {
      setSending(false);
    }
  };
  const sendPhotos = async (files: FileList | null) => {
    if (!files?.length) return;
    if (files.length > 10) toast("사진은 한 번에 10장까지 보낼 수 있어요");
    const urls = await Promise.all(Array.from(files).slice(0, 10).map((f) => resizeImage(f, 1024).catch(() => null)));
    send(urls.filter(Boolean) as string[]);
  };

  const reserve = async () => {
    if (!room) return;
    await api(`/posts/${room.post.id}/status`, { method: "PATCH", body: { status: "RESERVED" } });
    setRoom({ ...room, post: { ...room.post, status: "RESERVED" } });
    toast("예약중으로 바꿨어요");
  };
  const block = async () => {
    if (!room) return;
    setMenu(false);
    const on = !room.blocked;
    if (on && !confirm(`${room.other.nickname}님을 차단할까요? 서로 메시지를 보낼 수 없고 글도 안 보여요.`)) return;
    await api(`/blocks/${room.other.id}`, { method: on ? "POST" : "DELETE" });
    setRoom({ ...room, blocked: on });
    toast(on ? "차단했어요" : "차단을 풀었어요");
  };

  if (error && !room) return <div className="empty">{error}</div>;
  if (!room) return <div className="empty" aria-busy="true">불러오는 중…</div>;
  const blocked = room.blocked || room.blockedByOther;
  const lastMine = [...msgs].reverse().find((m) => m.senderId === me?.id);

  return (
    <>
      <div className="subbar" style={{ position: "relative" }}>
        <button className="icon-btn" aria-label="채팅 목록으로" onClick={() => router.push("/chats")}><BackIcon /></button>
        <h1>{room.other.nickname}</h1>
        <button className="icon-btn" aria-label="메뉴" aria-expanded={menu} onClick={() => setMenu(!menu)}><MoreIcon /></button>
        {menu && (
          <div role="menu" style={{ position: "absolute", right: 8, top: 52, background: "var(--canvas)", border: "1px solid var(--hairline)", borderRadius: 8, boxShadow: "rgba(0,0,0,.12) 0 4px 12px", zIndex: 40, display: "flex", flexDirection: "column", minWidth: 140 }}>
            <button role="menuitem" style={{ minHeight: 44, padding: "0 16px", textAlign: "left" }} onClick={() => { setMenu(false); setReport(null); }}>신고하기</button>
            <button role="menuitem" className="c-danger" style={{ minHeight: 44, padding: "0 16px", textAlign: "left" }} onClick={block}>{room.blocked ? "차단 풀기" : "차단하기"}</button>
          </div>
        )}
      </div>
      <div className={s.header}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {room.post.thumb ? <img src={room.post.thumb} alt="" /> : <span className={s.ph} />}
        <button className={s.hmid} style={{ textAlign: "left" }} onClick={() => router.push(`/posts/${room.post.id}`)}>
          <span style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <StatusBadge status={room.post.status} />
            <span className="t-body-b">{room.post.price ?? "구함 글"}</span>
          </span>
          <span className={`t-body c-body ${s.ellipsis}`}>{room.post.title}</span>
        </button>
        {room.isSeller && room.post.type === "SALE" && room.post.status === "AVAILABLE" && (
          <button className="btn btn-outline btn-sm" onClick={reserve}>예약중으로 변경</button>
        )}
      </div>

      <div className={s.msgs} aria-live="polite">
        <div className="notice" style={{ alignSelf: "stretch" }}>
          <InfoIcon />
          <span>전화번호는 주고받아도 괜찮아요. 하지만 앱 안 송금은 없고, 계약 전에는 절대 송금하지 마세요.</span>
        </div>
        {msgs.map((m) => {
          const mine = m.senderId === me?.id;
          return (
            <div key={m.id} style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: mine ? "flex-end" : "flex-start" }}>
              <div className={mine ? s.mine : s.theirs}>
                {m.photos?.length ? (
                  <div className={s.photos}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {m.photos.map((p, i) => <img key={i} src={p} alt={`보낸 사진 ${i + 1}`} />)}
                  </div>
                ) : (
                  <div className={s.bubble}>{m.text}</div>
                )}
                <span className={s.time}>
                  {mine && m.id === lastMine?.id && otherReadAt >= m.createdAt && <span>읽음</span>}
                  {clockText(m.createdAt)}
                </span>
              </div>
              {!mine && m.transferWarning && (
                <div className={s.warn} role="note">
                  <WarnIcon />
                  <span>계약 전에는 절대 송금하지 마세요</span>
                  <button onClick={() => setReport("송금 요구")}>송금 요구 신고</button>
                </div>
              )}
            </div>
          );
        })}
        <div ref={bottom} />
      </div>

      <div className={s.input}>
        {error && <p className="err" role="alert"><WarnIcon /> {error}</p>}
        {blocked ? (
          <p className="t-body c-muted" style={{ margin: "8px 4px", textAlign: "center" }}>
            {room.blocked ? "차단한 상대예요. 메시지를 보낼 수 없어요." : "상대가 대화를 받지 않아요."}
          </p>
        ) : restricted ? (
          <div style={{ display: "flex", alignItems: "center", gap: 12, justifyContent: "space-between" }}>
            <span className="t-body c-body">재인증하면 다시 채팅할 수 있어요</span>
            <button className="btn btn-locked" style={{ height: 44 }} onClick={() => guard("member")}><LockIcon /> 재인증하기</button>
          </div>
        ) : (
          <div className={s.inputRow}>
            <label className="icon-btn" style={{ cursor: "pointer" }} aria-label="사진 보내기">
              <CameraIcon />
              <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { sendPhotos(e.target.files); e.target.value = ""; }} />
            </label>
            <textarea
              aria-label="메시지"
              placeholder="메시지 보내기"
              rows={1}
              value={text}
              onChange={(e) => { setText(e.target.value); if (error) setError(null); }}
              onCompositionStart={() => (composing.current = true)}
              onCompositionEnd={() => (composing.current = false)}
              onKeyDown={(e) => {
                // 데스크톱: Enter 보내기, Shift+Enter 줄바꿈. 휴대폰: Enter 줄바꿈. 한글 조합 중에는 보내지 않음
                const desktop = window.matchMedia("(pointer: fine)").matches;
                if (e.key === "Enter" && !e.shiftKey && desktop && !composing.current && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  send();
                }
              }}
            />
            <button className={s.send} aria-label="보내기" disabled={!text.trim() || sending} onClick={() => send()}><SendIcon size={20} /></button>
          </div>
        )}
      </div>
      {report !== undefined && <ReportSheet target={{ roomId: id }} preset={report ?? undefined} onClose={() => setReport(undefined)} />}
    </>
  );
}
