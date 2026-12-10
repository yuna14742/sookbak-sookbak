"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/client";
import { categoryLabel, landmarkLabel, ONE_ROOM_TYPES } from "@/lib/constants";
import {
  budgetText, categoryLine, dateText, floorText, locationText, maintenanceText, man, mealsLabel, monthlyCost, moveInText, priceText, pyeong, timeAgo, wantPlaceText,
} from "@/lib/format";
import type { PublicPost } from "@/lib/types";
import { StatusBadge, useFavorite } from "@/components/PostCard";
import ReportSheet from "@/components/ReportSheet";
import { useSession } from "@/components/Session";
import { BackIcon, ChevronLeft, ChevronRight, HouseIcon, InfoIcon, LockIcon, MoreIcon, Snowflake } from "@/components/Icons";
import s from "./detail.module.css";

// 상세 미니 지도의 대략 위치 (숙대를 가운데 두고 % 좌표). 실제 지도 API 연결 전 임시 그림
const SPOT: Record<string, [number, number]> = {
  GATE_1: [50, 70], BACK_1: [50, 28], LIB_BACK: [62, 30], CAMPUS_2: [30, 45],
  STN_SOOKDAE: [78, 25], STN_HYOCHANG: [20, 70], STN_NAMYEONG: [82, 60], NOT_NEAR: [90, 85],
};
const DAY = 86400_000;

export default function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { me, guard, toast } = useSession();
  const [post, setPost] = useState<PublicPost | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ post: PublicPost }>(`/posts/${id}`)
      .then((r) => setPost(r.post))
      .catch((e) => {
        if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
          guard("browse", `/posts/${id}`);
          setError("숙대생 인증을 마치면 글을 볼 수 있어요");
        } else setError(e instanceof ApiError ? e.message : "글을 불러오지 못했어요");
      });
  }, [id, guard]);

  if (error)
    return (
      <div className="page">
        <div className="subbar mobile-only">
          <button className="icon-btn" aria-label="뒤로" onClick={() => router.back()}><BackIcon /></button>
        </div>
        <div className="empty">{error}</div>
      </div>
    );
  if (!post) return <div className="empty" aria-busy="true">불러오는 중…</div>;
  return <DetailView post={post} setPost={setPost} restricted={me?.level === "RESTRICTED"} toast={toast} guard={guard} />;
}

function DetailView({ post, setPost, restricted, toast, guard }: {
  post: PublicPost; setPost: (p: PublicPost) => void; restricted: boolean; toast: (m: string) => void; guard: (n: "browse" | "member", r?: string) => boolean;
}) {
  const router = useRouter();
  const fav = useFavorite(post);
  const [idx, setIdx] = useState(0);
  const [menu, setMenu] = useState(false);
  const [report, setReport] = useState(false);
  const [busy, setBusy] = useState(false);
  const photos = post.photos;
  const sale = post.type === "SALE" ? post.sale : null;
  const want = post.type === "WANT" ? post.want : null;

  const chat = async () => {
    if (!guard("member", `/posts/${post.id}`)) return;
    setBusy(true);
    try {
      const r = await api<{ id: string }>("/chat-rooms", { method: "POST", body: { postId: post.id } });
      router.push(`/chats/${r.id}`);
    } catch (e) {
      toast(e instanceof ApiError ? e.message : "채팅방을 열지 못했어요");
      setBusy(false);
    }
  };
  const share = async () => {
    setMenu(false);
    const url = location.href;
    if (navigator.share) await navigator.share({ title: post.title, url }).catch(() => {});
    else {
      await navigator.clipboard.writeText(url);
      toast("링크를 복사했어요");
    }
  };
  const setStatus = async (status: string) => {
    setMenu(false);
    await api(`/posts/${post.id}/status`, { method: "PATCH", body: { status } });
    setPost({ ...post, status } as PublicPost);
    toast("상태를 바꿨어요");
  };
  const remove = async () => {
    setMenu(false);
    if (!confirm("이 글을 지울까요? 지운 글은 되돌릴 수 없어요.")) return;
    await api(`/posts/${post.id}`, { method: "DELETE" });
    toast("글을 지웠어요");
    router.replace("/my");
  };

  const priceSummary = sale ? priceText(sale) : want ? budgetText(want) : "";
  const action = post.isMine ? (
    <button className="btn btn-outline" style={{ height: 52, minWidth: 140 }} disabled={!post.chatCount} onClick={() => router.push("/chats")}>
      {post.chatCount ? `채팅 ${post.chatCount}개 보기` : "아직 채팅이 없어요"}
    </button>
  ) : restricted ? (
    <button className="btn btn-locked" style={{ minWidth: 140 }} onClick={() => guard("member")}>
      <LockIcon /> 재인증하고 채팅하기
    </button>
  ) : (
    <button className="btn btn-primary" style={{ minWidth: 140 }} disabled={busy} onClick={chat}>
      {post.type === "WANT" ? "방 제안하기" : "채팅하기"}
    </button>
  );
  const favButton = (
    <button className={s.favBtn} aria-pressed={fav.on} aria-label={fav.on ? "찜 풀기" : "찜하기"} onClick={fav.toggle}>
      <Snowflake filled={fav.on} />
    </button>
  );

  return (
    <>
      <div className="subbar mobile-only" style={{ position: "sticky" }}>
        <button className="icon-btn" aria-label="뒤로" onClick={() => router.back()}><BackIcon /></button>
        <h1>{post.type === "SALE" ? "판매 글" : "구함 글"}</h1>
        <button className="icon-btn" aria-label="메뉴" aria-expanded={menu} onClick={() => setMenu(!menu)}><MoreIcon /></button>
      </div>
      {menu && (
        <div className={s.menu} role="menu" style={{ position: "fixed" }}>
          <button role="menuitem" onClick={share}>공유하기</button>
          {post.isMine ? (
            <>
              <button role="menuitem" onClick={() => router.push(`/write/${post.type === "SALE" ? "sale" : "want"}?edit=${post.id}`)}>수정하기</button>
              {post.type === "SALE"
                ? (["AVAILABLE", "RESERVED", "DONE"] as const).filter((x) => x !== post.status).map((x) => (
                    <button role="menuitem" key={x} onClick={() => setStatus(x)}>{{ AVAILABLE: "거래가능으로 변경", RESERVED: "예약중으로 변경", DONE: "거래완료로 변경" }[x]}</button>
                  ))
                : <button role="menuitem" onClick={() => setStatus(post.status === "SEEKING" ? "FOUND" : "SEEKING")}>{post.status === "SEEKING" ? "구함완료로 변경" : "구하는 중으로 변경"}</button>}
              <button role="menuitem" className="c-danger" onClick={remove}>삭제하기</button>
            </>
          ) : (
            <button role="menuitem" className="c-danger" onClick={() => { setMenu(false); setReport(true); }}>신고하기</button>
          )}
        </div>
      )}

      <div className={s.layout}>
        <article>
          {photos.length > 0 ? (
            <div className={s.carousel} tabIndex={0} aria-roledescription="사진 넘기기" aria-label={`사진 ${idx + 1} / ${photos.length}`}
              onKeyDown={(e) => { if (e.key === "ArrowLeft") setIdx(Math.max(0, idx - 1)); if (e.key === "ArrowRight") setIdx(Math.min(photos.length - 1, idx + 1)); }}
              onTouchStart={(e) => ((e.currentTarget as HTMLElement).dataset.x = String(e.touches[0].clientX))}
              onTouchEnd={(e) => {
                const dx = e.changedTouches[0].clientX - Number((e.currentTarget as HTMLElement).dataset.x);
                if (dx > 40) setIdx(Math.max(0, idx - 1));
                if (dx < -40) setIdx(Math.min(photos.length - 1, idx + 1));
              }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photos[idx].url} alt={`${photos[idx].kind === "BATH" ? "화장실" : photos[idx].kind === "ROOM" ? "방" : "기타"} 사진`} />
              {idx > 0 && <button className={`${s.arrow} ${s.prev}`} aria-label="이전 사진" onClick={() => setIdx(idx - 1)}><ChevronLeft /></button>}
              {idx < photos.length - 1 && <button className={`${s.arrow} ${s.next}`} aria-label="다음 사진" onClick={() => setIdx(idx + 1)}><ChevronRight /></button>}
              <span className={`tag ${s.kind}`}>{photos[idx].kind === "BATH" ? "화장실" : photos[idx].kind === "ROOM" ? "방" : "기타"}</span>
              <span className={s.counter}>{idx + 1} / {photos.length}</span>
            </div>
          ) : post.type === "SALE" ? (
            <div className={s.carousel} style={{ display: "flex", alignItems: "center", justifyContent: "center", color: "var(--placeholder)" }}><HouseIcon size={48} /></div>
          ) : null}

          <div className={s.author}>
            <div className={s.avatar} aria-hidden>{post.author.nickname.slice(0, 1)}</div>
            <div>
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <span className="t-lg-b">{post.author.nickname}</span>
                {post.author.verified && <span className="tag tag-verified">숙대생 인증</span>}
              </div>
              <span className="t-cap c-muted">가입 {Math.max(1, Math.floor((Date.now() - post.author.joinedAt) / (30 * DAY)))}개월 · 글 {post.author.postCount}개</span>
            </div>
          </div>

          <section className={s.section}>
            <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
              <StatusBadge status={post.status} />
              {sale?.womenOnly && <span className="tag tag-women">여성전용</span>}
              {post.priceDroppedAt && Date.now() - post.priceDroppedAt < 3 * DAY && <span className="tag tag-drop">가격 인하</span>}
            </div>
            <h2 className="t-title" style={{ marginTop: 4 }}>{post.title}</h2>
            <p className="t-cap c-muted" style={{ margin: 0 }}>
              {sale ? categoryLine(sale) : want!.categories.map(categoryLabel).join(" · ")} · {timeAgo(post.createdAt)}
            </p>

            {sale && (
              <div className={s.priceBlock}>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span className="t-price-lg">{priceText(sale)}</span>
                  {sale.negotiable && <span className="tag tag-verified">가격 협의 가능</span>}
                </div>
                <dl className={s.rows}>
                  {sale.priceType === "JEONSE" ? (
                    <><dt>전세금</dt><dd>{man(sale.jeonse ?? 0)}만원</dd></>
                  ) : sale.priceType === "STAY_NIGHT" || sale.priceType === "STAY_WEEK" ? (
                    <><dt>숙박비</dt><dd>{sale.priceType === "STAY_NIGHT" ? "1박" : "1주"} {man(sale.stayPrice ?? 0)}만원</dd></>
                  ) : (
                    <>
                      <dt>보증금</dt><dd>{man(sale.deposit ?? 0)}만원</dd>
                      <dt>{sale.category === "BOARDING" ? "하숙비" : sale.priceType === "WEEKLY" ? "주 단위" : "월세"}</dt><dd>{man(sale.rent ?? 0)}만원</dd>
                    </>
                  )}
                  <dt>관리비</dt><dd>{maintenanceText(sale.maintenance)}</dd>
                  {sale.maintenance != null && sale.maintenance > 0 && (<><dt>포함 항목</dt><dd>{sale.maintenanceItems.length ? sale.maintenanceItems.join(", ") : "포함 항목 없음"}</dd></>)}
                  {monthlyCost(sale) != null && (<><dt className={s.cost}>월 예상 비용</dt><dd className={s.cost}>{man(monthlyCost(sale)!)}만원</dd></>)}
                </dl>
              </div>
            )}
            {want && (
              <dl className={s.rows} style={{ marginTop: 16 }}>
                <dt>예산</dt><dd className="t-body-b">{budgetText(want)}</dd>
                <dt>희망 위치</dt><dd>{[...want.neighborhoods, ...want.landmarks.map(landmarkLabel)].join(", ")}</dd>
                <dt>입주 희망일</dt><dd>{moveInText(want)}</dd>
                {want.period && (<><dt>희망 기간</dt><dd>{want.period}</dd></>)}
              </dl>
            )}
          </section>

          {sale && (
            <>
              <div className="band" />
              <section className={s.section}>
                <h3 className="t-lg-b" style={{ margin: 0 }}>기본 정보</h3>
                <dl className={s.rows}>
                  <dt>분류</dt><dd>{categoryLabel(sale.category)}{sale.roomType ? ` · ${ONE_ROOM_TYPES.find((t) => t.code === sale.roomType)?.label}` : ""}{sale.rooms ? ` · 방 ${sale.rooms}개` : ""}</dd>
                  <dt>면적</dt><dd>{sale.area}㎡ ({pyeong(sale.area)}평)</dd>
                  <dt>층</dt><dd>{floorText(sale)} / 전체 {sale.totalFloors}층</dd>
                  {sale.bathrooms ? (<><dt>욕실</dt><dd>{sale.bathrooms}개</dd></>) : null}
                  <dt>입주 가능일</dt><dd>{moveInText({ moveIn: sale.moveIn })}</dd>
                  {sale.contractEnd && (<><dt>계약 만료일</dt><dd>{dateText(sale.contractEnd)}</dd></>)}
                  {sale.periodStart && sale.periodEnd && (<><dt>{sale.category === "SHORT_STAY" ? "숙박 가능 기간" : "임대 가능 기간"}</dt><dd>{dateText(sale.periodStart)} ~ {dateText(sale.periodEnd)}</dd></>)}
                  {sale.category === "BOARDING" && (<><dt>식사</dt><dd>{mealsLabel(sale.meals)}</dd></>)}
                  {sale.roomKind && (<><dt>방 형태</dt><dd>{sale.roomKind}</dd></>)}
                  {sale.category === "SHARE_HOUSE" && sale.recruit != null && (<><dt>모집 인원</dt><dd>{sale.recruit}명 (지금 {sale.residents ?? 0}명 거주)</dd></>)}
                  {sale.ownerConsent && (<><dt>집주인 동의</dt><dd>{{ YES: "받았어요", NO: "받지 않았어요", UNKNOWN: "확인 필요" }[sale.ownerConsent]}</dd></>)}
                </dl>
                {(sale.options.length > 0 || sale.building.length > 0) && (
                  <>
                    <h3 className="t-lg-b" style={{ margin: "24px 0 8px" }}>옵션·건물</h3>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                      {[...sale.options, ...sale.building, ...(sale.womenOnly ? ["여성전용 건물"] : [])].map((o) => <span key={o} className="tag tag-option">{o}</span>)}
                    </div>
                  </>
                )}
              </section>
            </>
          )}

          {post.body && (
            <>
              <div className="band" />
              <section className={s.section}><p className={s.body}>{post.body}</p></section>
            </>
          )}

          {sale && (
            <>
              <div className="band" />
              <section className={s.section}>
                <h3 className="t-lg-b" style={{ margin: 0 }}>위치</h3>
                <div className={s.map} role="img" aria-label={`대략적 위치: ${locationText(sale.neighborhood, sale.landmark)}`}>
                  <span className={s.area} style={{ left: `${SPOT[sale.landmark][0]}%`, top: `${SPOT[sale.landmark][1]}%` }} />
                  <span className={s.campus}>숙대</span>
                </div>
                <p className="t-body-b c-accent" style={{ margin: "8px 0 0" }}>{locationText(sale.neighborhood, sale.landmark)}</p>
                <p className="t-cap c-muted" style={{ margin: 0 }}>정확한 주소는 채팅으로 작성자에게 물어봐 주세요.</p>
              </section>
            </>
          )}
          {want && (
            <section className={s.section} style={{ paddingTop: 0 }}>
              <p className="t-cap c-muted" style={{ margin: 0 }}>{wantPlaceText(want)}</p>
            </section>
          )}

          <section className={s.section} style={{ paddingTop: 0 }}>
            <p className="t-cap c-muted" style={{ margin: "0 0 12px" }}>조회 {post.views} · 찜 {post.favoriteCount} · 채팅 {post.chatCount}</p>
            <div className="notice">
              <InfoIcon />
              <span>숙박숙박은 방을 보고 연결되는 데까지만 도와요. 앱 안에서는 송금할 수 없고, 계약 전에는 절대 송금하지 마세요. 반드시 직접 방문하고 등기부등본을 확인하세요.</span>
            </div>
          </section>
        </article>

        <aside className={s.side} aria-label="가격과 채팅">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span className={sale ? "t-price-lg" : "t-lg-b"}>{priceSummary}</span>
            {favButton}
          </div>
          {sale && <span className="t-body c-body">{maintenanceText(sale.maintenance)}{monthlyCost(sale) != null ? ` · 월 예상 ${man(monthlyCost(sale)!)}만원` : ""}</span>}
          {action}
          <div style={{ display: "flex", gap: 16 }}>
            <button className="link" onClick={share}>공유하기</button>
            {!post.isMine && <button className="link c-danger" onClick={() => setReport(true)}>신고하기</button>}
            {post.isMine && <button className="link" onClick={() => setMenu(true)}>수정·상태 변경</button>}
          </div>
        </aside>
      </div>

      <div className={s.bottom}>
        <div className={s.bottomIn}>
          {favButton}
          <div className={s.sum}>
            <span className="t-lg-b" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{priceSummary}</span>
            {sale && <span className="t-cap c-muted">{maintenanceText(sale.maintenance)}</span>}
          </div>
          {action}
        </div>
      </div>
      {report && <ReportSheet target={{ postId: post.id }} onClose={() => setReport(false)} />}
    </>
  );
}
