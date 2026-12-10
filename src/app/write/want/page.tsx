"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CATEGORIES, LANDMARKS, NEIGHBORHOODS, type Category } from "@/lib/constants";
import type { Photo, PublicPost, WantFields } from "@/lib/types";
import { validateWant } from "@/lib/validate";
import PhotoPicker from "@/components/PhotoPicker";
import { BackIcon, WarnIcon } from "@/components/Icons";
import { useWriteForm } from "../useWriteForm";
import s from "../write.module.css";

interface S {
  categories: Category[];
  landmarks: string[];
  neighborhoods: string[];
  maxDeposit: string;
  maxMonthly: string;
  moveNow: boolean;
  moveIn: string;
  period: string;
  title: string;
  photos: Photo[];
  body: string;
}
const INITIAL: S = { categories: [], landmarks: [], neighborhoods: [], maxDeposit: "", maxMonthly: "", moveNow: false, moveIn: "", period: "", title: "", photos: [], body: "" };
const ORDER = ["categories", "place", "budget", "moveIn", "title", "photos", "body"];
const toggle = <T extends string>(xs: T[], x: T) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);
const n = (v: string) => (v === "" ? undefined : Number(v));

const toWant = (f: S): WantFields => ({
  categories: f.categories, landmarks: f.landmarks, neighborhoods: f.neighborhoods,
  maxDeposit: n(f.maxDeposit), maxMonthly: n(f.maxMonthly), moveIn: f.moveNow ? "NOW" : f.moveIn, period: f.period || undefined,
});
const toInput = (f: S) => ({ type: "WANT", title: f.title, body: f.body, photos: f.photos, want: toWant(f) });
function fromPost(raw: unknown): S {
  const p = raw as Extract<PublicPost, { type: "WANT" }>;
  const w = p.want;
  return {
    categories: w.categories, landmarks: w.landmarks, neighborhoods: w.neighborhoods, maxDeposit: w.maxDeposit?.toString() ?? "",
    maxMonthly: w.maxMonthly?.toString() ?? "", moveNow: w.moveIn === "NOW", moveIn: w.moveIn === "NOW" ? "" : w.moveIn, period: w.period ?? "",
    title: p.title, photos: p.photos, body: p.body,
  };
}
const Err = ({ e }: { e?: string }) => (e ? <p className="err" role="alert"><WarnIcon /> {e}</p> : null);

function WantWrite() {
  const router = useRouter();
  const editId = useSearchParams().get("edit");
  const { state: f, set, errors: e, busy, ready, complete, submit } = useWriteForm<S>({
    kind: "want", initial: INITIAL, editId, fromPost, toInput, validate: (x) => validateWant(toInput(x)), order: ORDER,
  });
  if (!ready) return <div className="empty" aria-busy="true">불러오는 중…</div>;
  const label = editId ? "저장하기" : "올리기";

  return (
    <>
      <div className="subbar">
        <button className="icon-btn" aria-label="뒤로" onClick={() => router.back()}><BackIcon /></button>
        <h1>{editId ? "구함 글 수정" : "구함 글쓰기"}</h1>
        <button className={s.submitTop} aria-disabled={!complete} disabled={busy} onClick={submit}>{label}</button>
      </div>
      <form className={s.form} onSubmit={(ev) => { ev.preventDefault(); submit(); }} noValidate>
        <section className={s.sec} id="sec-categories">
          <span className="label">원하는 분류 <span className={s.sub}>여러 개 골라도 돼요</span></span>
          <div className="chips">
            {CATEGORIES.map((c) => <button type="button" key={c.code} className="chip" aria-pressed={f.categories.includes(c.code)} onClick={() => set("categories", toggle(f.categories, c.code))}>{c.label}</button>)}
          </div>
          <Err e={e.categories} />
        </section>
        <section className={s.sec} id="sec-place">
          <span className="label">희망 위치</span>
          <span className="t-body c-body">숙대 기준 위치</span>
          <div className="chips">
            {LANDMARKS.map((l) => <button type="button" key={l.code} className="chip" aria-pressed={f.landmarks.includes(l.code)} onClick={() => set("landmarks", toggle(f.landmarks, l.code))}>{l.label}</button>)}
          </div>
          <span className="t-body c-body">동네</span>
          <div className="chips">
            {NEIGHBORHOODS.map((nb) => <button type="button" key={nb} className="chip" aria-pressed={f.neighborhoods.includes(nb)} onClick={() => set("neighborhoods", toggle(f.neighborhoods, nb))}>{nb === "기타" ? "기타 동네" : nb}</button>)}
          </div>
          <Err e={e.place} />
        </section>
        <section className={s.sec} id="sec-budget">
          <span className="label">예산</span>
          <div className={s.row}>
            <div className="field">
              <label className="t-body c-body" htmlFor="dep">보증금 최대</label>
              <div className="unit-input"><input id="dep" className="input" type="number" inputMode="numeric" min={0} value={f.maxDeposit} onChange={(ev) => set("maxDeposit", ev.target.value)} /><span>만원</span></div>
            </div>
            <div className="field">
              <label className="t-body c-body" htmlFor="mon">월 비용 최대</label>
              <div className="unit-input"><input id="mon" className="input" type="number" inputMode="numeric" min={0} value={f.maxMonthly} onChange={(ev) => set("maxMonthly", ev.target.value)} /><span>만원</span></div>
            </div>
          </div>
          <Err e={e.budget} />
        </section>
        <section className={s.sec} id="sec-moveIn">
          <span className="label">입주 희망일</span>
          <label className="check" style={{ paddingTop: 0 }}><input type="checkbox" checked={f.moveNow} onChange={(ev) => set("moveNow", ev.target.checked)} /> 바로 들어가고 싶어요</label>
          {!f.moveNow && <input className="input" type="date" aria-label="입주 희망일" value={f.moveIn} onChange={(ev) => set("moveIn", ev.target.value)} />}
          <Err e={e.moveIn} />
          <label className="t-body c-body" htmlFor="period">희망 기간 (선택)</label>
          <input id="period" className="input" value={f.period} onChange={(ev) => set("period", ev.target.value)} placeholder="예: 2개월, 1년" />
        </section>
        <section className={s.sec} id="sec-title">
          <label className="label" htmlFor="title">제목 <span className={s.sub}>{f.title.length}/40</span></label>
          <input id="title" className="input" maxLength={40} value={f.title} onChange={(ev) => set("title", ev.target.value)} placeholder="예: 3월부터 1년, 1캠 근처 원룸 구해요" />
          <Err e={e.title} />
        </section>
        <section className={s.sec} id="sec-photos">
          <span className="label">사진 <span className={s.sub}>선택, 10장까지</span></span>
          <PhotoPicker value={f.photos} onChange={(v) => set("photos", v)} withKind={false} />
          <Err e={e.photos} />
        </section>
        <section className={s.sec} id="sec-body">
          <label className="label" htmlFor="body">설명 <span className={s.sub}>{f.body.length}/2,000</span></label>
          <textarea id="body" className="input" maxLength={2000} value={f.body} onChange={(ev) => set("body", ev.target.value)} placeholder="원하는 조건을 자유롭게 써 주세요." />
        </section>
        <button className="btn btn-primary btn-block" aria-disabled={!complete} disabled={busy}>{label}</button>
      </form>
    </>
  );
}

export default function Page() {
  return (
    <Suspense>
      <WantWrite />
    </Suspense>
  );
}
