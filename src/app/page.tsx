"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CATEGORIES, landmarkLabel } from "@/lib/constants";
import { activeCount, EMPTY, readFilters, writeFilters, type Filters } from "@/lib/filters";
import { api } from "@/lib/client";
import Feed from "@/components/Feed";
import FilterForm from "@/components/FilterForm";
import Sheet from "@/components/Sheet";
import { useSession } from "@/components/Session";
import { ChevronDown, CloseIcon, RefreshIcon, SearchIcon } from "@/components/Icons";
import s from "./page.module.css";

const SORTS = [
  { v: "latest", l: "최신순" },
  { v: "price", l: "낮은 가격순" },
  { v: "fav", l: "찜 많은순" },
];

function Home() {
  const sp = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const { me, guard } = useSession();
  const type = sp.get("type") === "WANT" ? "WANT" : "SALE";
  const cat = sp.get("cat") ?? "";
  const sort = sp.get("sort") ?? "latest";
  const filters = useMemo(() => readFilters(sp), [sp]);
  const [total, setTotal] = useState<number | null>(null);
  const [sheet, setSheet] = useState(false);
  const [draft, setDraft] = useState<Filters>(EMPTY);
  const [draftCount, setDraftCount] = useState<number | null>(null);
  const member = me?.level === "MEMBER" || me?.level === "RESTRICTED";

  const go = (next: URLSearchParams) => router.replace(`${path}?${next}`, { scroll: false });
  const setParam = (k: string, v?: string) => {
    const n = new URLSearchParams(sp);
    if (v) n.set(k, v);
    else n.delete(k);
    go(n);
  };
  const apply = (f: Filters) => go(writeFilters(sp, f));

  // 필터 시트의 "매물 N개 보기" 개수
  useEffect(() => {
    if (!sheet) return;
    const q = writeFilters(new URLSearchParams(sp), draft);
    const t = setTimeout(() => api<{ total: number }>(`/posts?${q}`).then((r) => setDraftCount(r.total)), 250);
    return () => clearTimeout(t);
  }, [sheet, draft, sp]);

  // 데스크톱 왼쪽 패널은 바꾸면 0.3초 뒤 바로 적용
  const [panel, setPanel] = useState<Filters>(filters);
  const panelTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => setPanel(filters), [filters]);
  const changePanel = (f: Filters) => {
    if (!guard("browse")) return;
    setPanel(f);
    clearTimeout(panelTimer.current);
    panelTimer.current = setTimeout(() => apply(f), 300);
  };

  const openSheet = () => {
    if (!guard("browse")) return;
    setDraft(filters);
    setSheet(true);
  };
  const n = activeCount(filters);
  const query = useMemo(() => {
    const q = new URLSearchParams(sp);
    q.set("type", type);
    return q.toString();
  }, [sp, type]);

  const chipLabel = {
    price:
      filters.rent != null ? `월세 ${filters.rent} 이하` : filters.dep != null ? `보증금 ${filters.dep} 이하` : filters.pt.length === 1 ? (filters.pt[0] === "JEONSE" ? "전세" : "월세") : null,
    lm: filters.lm.length ? (filters.lm.length === 1 ? landmarkLabel(filters.lm[0]) : `${landmarkLabel(filters.lm[0])} 외 ${filters.lm.length - 1}`) : null,
    nb: filters.nb.length ? (filters.nb.length === 1 ? filters.nb[0] : `${filters.nb[0]} 외 ${filters.nb.length - 1}`) : null,
    move: filters.moveBy ? `${Number(filters.moveBy.slice(5, 7))}월 ${Number(filters.moveBy.slice(8))}일까지 입주` : null,
  };
  const quickToggle = (key: "women" | "avail") => {
    if (!guard("browse")) return;
    apply({ ...filters, [key]: !filters[key] });
  };
  const chip = (label: string, applied: string | null) => (
    <button className={`chip ${s.filterChip} ${applied ? "applied" : ""}`} onClick={openSheet}>
      {applied ?? label} <ChevronDown />
    </button>
  );

  return (
    <div className="page" style={{ maxWidth: 1080 }}>
      <div className={s.appbar}>
        <div className={s.bar}>
          <div className={s.toggle} role="group" aria-label="판매·구함 전환">
            <button aria-pressed={type === "SALE"} onClick={() => setParam("type")}>판매</button>
            <button aria-pressed={type === "WANT"} onClick={() => setParam("type", "WANT")}>구함</button>
          </div>
          <Link href="/search" className={`icon-btn ${s.search}`} aria-label="검색" onClick={(e) => !guard("browse", "/search") && e.preventDefault()}>
            <SearchIcon />
          </Link>
        </div>
        <nav className={s.tabs} aria-label="분류">
          <Link href={`?${new URLSearchParams([...sp.entries()].filter(([k]) => k !== "cat"))}`} replace scroll={false} aria-current={!cat}>
            전체
          </Link>
          {CATEGORIES.map((c) => {
            const n = new URLSearchParams(sp);
            n.set("cat", c.code);
            return (
              <Link key={c.code} href={`?${n}`} replace scroll={false} aria-current={cat === c.code}>
                {c.label}
              </Link>
            );
          })}
        </nav>
        <div className={s.chipRow}>
          {n > 0 && (
            <button className={s.reset} aria-label="필터 모두 지우기" onClick={() => apply(EMPTY)}>
              <RefreshIcon />
            </button>
          )}
          {type === "SALE" && chip("가격", chipLabel.price)}
          {chip("숙대 기준 위치", chipLabel.lm)}
          {chip("동네", chipLabel.nb)}
          {type === "SALE" && chip("입주 가능일", chipLabel.move)}
          {type === "SALE" && (
            <button className={`chip ${s.filterChip}`} aria-pressed={filters.women} onClick={() => quickToggle("women")}>
              여성전용 {filters.women && <CloseIcon size={14} />}
            </button>
          )}
          <button className={`chip ${s.filterChip}`} aria-pressed={filters.avail} onClick={() => quickToggle("avail")}>
            {type === "SALE" ? "거래가능만" : "구하는 중만"} {filters.avail && <CloseIcon size={14} />}
          </button>
        </div>
      </div>

      <div className={s.layout}>
        <aside className={s.panel} aria-label="필터">
          <div className={s.panelHead}>
            <h2 className="t-lg-b" style={{ margin: 0 }}>필터</h2>
            {n > 0 && <button className="link" onClick={() => apply(EMPTY)}>초기화</button>}
          </div>
          <FilterForm value={panel} onChange={changePanel} type={type} />
        </aside>
        <main>
          <div className={s.sortRow}>
            <span>{total == null ? "" : `${type === "SALE" ? "매물" : "구함 글"} ${total}개`}</span>
            <label>
              <span className="sr-only">정렬</span>
              <select
                className={s.sort}
                value={sort}
                onMouseDown={(e) => !member && (e.preventDefault(), guard("browse"))}
                onChange={(e) => setParam("sort", e.target.value === "latest" ? undefined : e.target.value)}
              >
                {SORTS.map((o) => (
                  <option key={o.v} value={o.v}>{o.l}</option>
                ))}
              </select>
            </label>
          </div>
          {!member && (n > 0 || sort !== "latest") && (
            <p className="notice" style={{ margin: "0 16px 8px" }}>숙대생 인증을 마치면 필터와 정렬이 적용돼요.</p>
          )}
          <Feed
            query={query}
            onTotal={setTotal}
            empty={
              <>
                <span>조건에 맞는 {type === "SALE" ? "매물" : "구함 글"}이 아직 없어요.</span>
                {n > 0 && <button className="btn btn-outline" onClick={() => apply(EMPTY)}>필터 지우기</button>}
              </>
            }
          />
          <div className={s.feedEnd} />
        </main>
      </div>

      {sheet && (
        <Sheet
          title="필터"
          onClose={() => setSheet(false)}
          footer={
            <>
              <button className="btn btn-outline" style={{ height: 52 }} onClick={() => setDraft(EMPTY)}>초기화</button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => { apply(draft); setSheet(false); }}>
                {draftCount == null ? "결과 보기" : `${type === "SALE" ? "매물" : "글"} ${draftCount}개 보기`}
              </button>
            </>
          }
        >
          <FilterForm value={draft} onChange={setDraft} type={type} />
        </Sheet>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Home />
    </Suspense>
  );
}

