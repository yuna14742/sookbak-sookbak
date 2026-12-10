"use client";

import { LANDMARKS, NEIGHBORHOODS } from "@/lib/constants";
import type { Filters } from "@/lib/filters";

const toggle = (xs: string[], x: string) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);
const numOrUndef = (v: string) => (v === "" ? undefined : Math.max(0, Number(v)));

/** 필터 바텀시트·데스크톱 왼쪽 패널이 같이 쓰는 필터 내용 (DESIGN.md 필터 바텀시트) */
export default function FilterForm({ value: f, onChange, type }: { value: Filters; onChange: (f: Filters) => void; type: "SALE" | "WANT" }) {
  const sec = { display: "flex", flexDirection: "column" as const, gap: 8, marginBottom: 24 };
  const onlyJeonse = f.pt.length === 1 && f.pt[0] === "JEONSE";
  return (
    <div>
      {type === "SALE" && (
        <>
          <section style={sec}>
            <h3 className="label" style={{ margin: 0 }}>거래 방식</h3>
            <div className="chips">
              {[["MONTHLY", "월세"], ["JEONSE", "전세"]].map(([c, l]) => (
                <button key={c} className="chip" aria-pressed={f.pt.includes(c)} onClick={() => onChange({ ...f, pt: toggle(f.pt, c) })}>
                  {l}
                </button>
              ))}
            </div>
          </section>
          <section style={sec}>
            <h3 className="label" style={{ margin: 0 }}>가격</h3>
            <label className="t-body c-body" htmlFor="f-dep">{onlyJeonse ? "전세금" : "보증금"} 최대</label>
            <div className="unit-input">
              <input id="f-dep" className="input" inputMode="numeric" type="number" min={0} placeholder="제한 없음" value={f.dep ?? ""} onChange={(e) => onChange({ ...f, dep: numOrUndef(e.target.value) })} />
              <span>만원</span>
            </div>
            {!onlyJeonse && (
              <>
                <label className="t-body c-body" htmlFor="f-rent">월세 최대</label>
                <div className="unit-input">
                  <input id="f-rent" className="input" inputMode="numeric" type="number" min={0} placeholder="제한 없음" value={f.rent ?? ""} onChange={(e) => onChange({ ...f, rent: numOrUndef(e.target.value) })} />
                  <span>만원</span>
                </div>
                <label className="check">
                  <input type="checkbox" checked={f.mf} onChange={(e) => onChange({ ...f, mf: e.target.checked })} />
                  관리비 포함해서 비교
                </label>
              </>
            )}
          </section>
        </>
      )}
      <section style={sec}>
        <h3 className="label" style={{ margin: 0 }}>숙대 기준 위치</h3>
        <div className="chips">
          {LANDMARKS.map((l) => (
            <button key={l.code} className="chip" aria-pressed={f.lm.includes(l.code)} onClick={() => onChange({ ...f, lm: toggle(f.lm, l.code) })}>
              {l.label}
            </button>
          ))}
        </div>
      </section>
      <section style={sec}>
        <h3 className="label" style={{ margin: 0 }}>동네</h3>
        <div className="chips">
          {NEIGHBORHOODS.map((n) => (
            <button key={n} className="chip" aria-pressed={f.nb.includes(n)} onClick={() => onChange({ ...f, nb: toggle(f.nb, n) })}>
              {n === "기타" ? "기타 동네" : n}
            </button>
          ))}
        </div>
      </section>
      {type === "SALE" && (
        <section style={sec}>
          <label className="label" htmlFor="f-move">입주 가능일</label>
          <input id="f-move" className="input" type="date" value={f.moveBy ?? ""} onChange={(e) => onChange({ ...f, moveBy: e.target.value || undefined })} />
          <span className="t-cap c-muted">이 날짜까지 들어갈 수 있는 방만 보여요</span>
        </section>
      )}
      <section style={sec}>
        <h3 className="label" style={{ margin: 0 }}>조건</h3>
        <div className="chips">
          {type === "SALE" && (
            <button className="chip" aria-pressed={f.women} onClick={() => onChange({ ...f, women: !f.women })}>여성전용</button>
          )}
          <button className="chip" aria-pressed={f.avail} onClick={() => onChange({ ...f, avail: !f.avail })}>
            {type === "SALE" ? "거래가능만" : "구하는 중만"}
          </button>
        </div>
      </section>
    </div>
  );
}
