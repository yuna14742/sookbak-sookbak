"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { budgetText, categoryLine, floorText, locationText, maintenanceText, moveInText, priceText, timeAgo, wantPlaceText } from "@/lib/format";
import type { PublicPost } from "@/lib/types";
import { HouseIcon, Snowflake } from "./Icons";
import { useSession } from "./Session";
import s from "./PostCard.module.css";

export function StatusBadge({ status }: { status: string }) {
  if (status === "RESERVED") return <span className="tag badge-reserved">예약중</span>;
  if (status === "DONE") return <span className="tag badge-done">거래완료</span>;
  if (status === "SEEKING") return <span className="tag badge-seeking">구하는 중</span>;
  if (status === "FOUND") return <span className="tag badge-done">구함완료</span>;
  return null;
}

export function useFavorite(post: PublicPost) {
  const { guard, toast } = useSession();
  const [on, setOn] = useState(post.favorited);
  const toggle = async () => {
    if (!guard("browse", `/posts/${post.id}`)) return;
    const next = !on;
    setOn(next);
    try {
      await api(`/posts/${post.id}/favorite`, { method: next ? "PUT" : "DELETE" });
      toast(next ? "찜했어요" : "찜을 풀었어요");
    } catch {
      setOn(!next);
      toast("찜하지 못했어요. 다시 눌러 주세요");
    }
  };
  return { on, toggle };
}

const DAY = 86400_000;

export default function PostCard({ post }: { post: PublicPost }) {
  const router = useRouter();
  const { guard } = useSession();
  const fav = useFavorite(post);
  const open = () => guard("browse", `/posts/${post.id}`) && router.push(`/posts/${post.id}`);
  const done = post.status === "DONE" || post.status === "FOUND";
  const favBtn = (plain: boolean) => (
    <button
      className={`${s.fav} ${plain ? s.favPlain : ""}`}
      aria-pressed={fav.on}
      aria-label={fav.on ? "찜 풀기" : "찜하기"}
      onClick={(e) => {
        e.stopPropagation();
        fav.toggle();
      }}
    >
      <Snowflake filled={fav.on} />
    </button>
  );
  const meta = `${timeAgo(post.createdAt)} · 채팅 ${post.chatCount} · 찜 ${post.favoriteCount + (fav.on && !post.favorited ? 1 : !fav.on && post.favorited ? -1 : 0)}`;

  if (post.type === "WANT") {
    const w = post.want;
    return (
      <div className={`${s.card} ${done ? s.done : ""}`} role="link" tabIndex={0} onClick={open} onKeyDown={(e) => e.key === "Enter" && open()}>
        <div className={s.info}>
          <div className={s.priceRow}>
            <StatusBadge status={post.status} />
            <span className={s.wantTitle}>{post.title}</span>
          </div>
          <span className={s.line}>{wantPlaceText(w)}</span>
          <span className={s.budget}>{budgetText(w)}</span>
          <span className={`${s.line} ${s.muted}`}>
            {moveInText(w)}
            {w.period ? ` · ${w.period}` : ""}
          </span>
          <span className={s.meta}>{meta}</span>
        </div>
        {post.photos[0] ? (
          <div className={`${s.thumb} ${s.small}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={post.photos[0].url} alt="" loading="lazy" />
            {favBtn(false)}
          </div>
        ) : (
          favBtn(true)
        )}
      </div>
    );
  }

  const sale = post.sale;
  const tags: React.ReactNode[] = [];
  if (post.author.verified) tags.push(<span key="v" className="tag tag-verified">숙대생 인증</span>);
  if (sale.womenOnly) tags.push(<span key="w" className="tag tag-women">여성전용</span>);
  if (post.priceDroppedAt && Date.now() - post.priceDroppedAt < 3 * DAY) tags.push(<span key="d" className="tag tag-drop">가격 인하</span>);

  return (
    <div className={`${s.card} ${done ? s.done : ""}`} role="link" tabIndex={0} onClick={open} onKeyDown={(e) => e.key === "Enter" && open()} aria-label={`${priceText(sale)}, ${post.title}`}>
      <div className={s.thumb}>
        {post.photos[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.photos[0].url} alt="" loading="lazy" />
        ) : (
          <HouseIcon />
        )}
        {favBtn(false)}
      </div>
      <div className={s.info}>
        <div className={s.priceRow}>
          <StatusBadge status={post.status} />
          <span className="t-price">{priceText(sale)}</span>
        </div>
        <span className={s.line}>{categoryLine(sale)}</span>
        <span className={s.line}>
          {floorText(sale)} · {sale.area}㎡ · {maintenanceText(sale.maintenance)}
        </span>
        <span className={`${s.line} ${s.loc}`}>{locationText(sale.neighborhood, sale.landmark)}</span>
        <span className={`${s.line} ${s.muted}`}>{moveInText(sale)}</span>
        {tags.length > 0 && <div className={s.tags}>{tags.slice(0, 3)}</div>}
        <span className={s.meta}>{meta}</span>
      </div>
    </div>
  );
}
