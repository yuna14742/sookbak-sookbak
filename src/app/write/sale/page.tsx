"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BUILDING, CATEGORIES, LANDMARKS, MAINTENANCE_ITEMS, MEALS, NEIGHBORHOODS, NOT_NEAR, ONE_ROOM_TYPES, OPTIONS, type Category, type Landmark } from "@/lib/constants";
import { priceText, pyeong } from "@/lib/format";
import type { Photo, PriceType, PublicPost, SaleFields } from "@/lib/types";
import { validateSale } from "@/lib/validate";
import PhotoPicker from "@/components/PhotoPicker";
import { BackIcon, WarnIcon } from "@/components/Icons";
import { useWriteForm } from "../useWriteForm";
import s from "../write.module.css";

interface S {
  photos: Photo[];
  category: Category | "";
  roomType: string;
  rooms: string;
  priceType: PriceType;
  deposit: string;
  rent: string;
  jeonse: string;
  stayPrice: string;
  noMaintenance: boolean;
  maintenance: string;
  maintenanceItems: string[];
  negotiable: boolean;
  address: string;
  neighborhood: string;
  landmark: Landmark | "";
  floor: string;
  totalFloors: string;
  area: string;
  bathrooms: string;
  title: string;
  moveNow: boolean;
  moveIn: string;
  contractEnd: string;
  periodStart: string;
  periodEnd: string;
  meals: string;
  roomKind: string;
  recruit: string;
  residents: string;
  options: string[];
  building: string[];
  womenOnly: boolean;
  ownerConsent: "" | "YES" | "NO" | "UNKNOWN";
  body: string;
  agreed: boolean;
}

const INITIAL: S = {
  photos: [], category: "", roomType: "", rooms: "", priceType: "MONTHLY", deposit: "", rent: "", jeonse: "", stayPrice: "",
  noMaintenance: false, maintenance: "", maintenanceItems: [], negotiable: false, address: "", neighborhood: "", landmark: "",
  floor: "", totalFloors: "", area: "", bathrooms: "", title: "", moveNow: false, moveIn: "", contractEnd: "", periodStart: "", periodEnd: "",
  meals: "", roomKind: "", recruit: "", residents: "", options: [], building: [], womenOnly: false, ownerConsent: "", body: "", agreed: false,
};

/** 분류마다 고를 수 있는 가격 방식 (PRD 8.1) */
const PRICE_TYPES: Record<Category, { v: PriceType; l: string }[]> = {
  ONE_ROOM: [{ v: "MONTHLY", l: "월세" }, { v: "JEONSE", l: "전세" }],
  TWO_ROOM: [{ v: "MONTHLY", l: "월세" }, { v: "JEONSE", l: "전세" }],
  OFFICETEL: [{ v: "MONTHLY", l: "월세" }, { v: "JEONSE", l: "전세" }],
  SHARE_HOUSE: [{ v: "MONTHLY", l: "월세" }],
  BOARDING: [{ v: "MONTHLY", l: "하숙비 (월)" }],
  SHORT_LEASE: [{ v: "MONTHLY", l: "월 단위" }, { v: "WEEKLY", l: "주 단위" }],
  SHORT_STAY: [{ v: "STAY_NIGHT", l: "1박" }, { v: "STAY_WEEK", l: "1주" }],
};

const n = (v: string) => (v === "" ? undefined : Number(v));
const toggle = (xs: string[], x: string) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);

function toSale(f: S): SaleFields {
  return {
    category: f.category as Category,
    roomType: f.category === "ONE_ROOM" ? f.roomType || undefined : undefined,
    rooms: f.category === "TWO_ROOM" ? n(f.rooms) : undefined,
    priceType: f.priceType,
    deposit: f.priceType === "MONTHLY" || f.priceType === "WEEKLY" ? (n(f.deposit) ?? (f.category === "BOARDING" ? 0 : undefined)) : n(f.deposit),
    rent: f.priceType === "MONTHLY" || f.priceType === "WEEKLY" ? n(f.rent) : undefined,
    jeonse: f.priceType === "JEONSE" ? n(f.jeonse) : undefined,
    stayPrice: f.priceType === "STAY_NIGHT" || f.priceType === "STAY_WEEK" ? n(f.stayPrice) : undefined,
    maintenance: f.noMaintenance ? null : (n(f.maintenance) as number),
    maintenanceItems: f.noMaintenance ? [] : f.maintenanceItems,
    negotiable: f.negotiable,
    neighborhood: f.neighborhood,
    landmark: f.landmark as Landmark,
    floor: n(f.floor) as number,
    totalFloors: n(f.totalFloors) as number,
    area: n(f.area) as number,
    bathrooms: n(f.bathrooms),
    moveIn: f.moveNow ? "NOW" : f.moveIn,
    contractEnd: f.contractEnd || undefined,
    periodStart: f.category === "SHORT_LEASE" || f.category === "SHORT_STAY" ? f.periodStart : undefined,
    periodEnd: f.category === "SHORT_LEASE" || f.category === "SHORT_STAY" ? f.periodEnd : undefined,
    meals: f.category === "BOARDING" ? f.meals : undefined,
    roomKind: f.category === "BOARDING" || f.category === "SHARE_HOUSE" ? f.roomKind || undefined : undefined,
    recruit: f.category === "SHARE_HOUSE" ? n(f.recruit) : undefined,
    residents: f.category === "SHARE_HOUSE" ? n(f.residents) : undefined,
    options: f.options,
    building: f.building,
    womenOnly: f.womenOnly,
    ownerConsent: f.ownerConsent || undefined,
  };
}
const toInput = (f: S) => ({ type: "SALE", title: f.title, body: f.body, photos: f.photos, sale: toSale(f), privateAddress: f.address, agreed: f.agreed });

function fromPost(raw: unknown, privateAddress?: string): S {
  const p = raw as Extract<PublicPost, { type: "SALE" }>;
  const x = p.sale;
  const str = (v?: number) => (v == null ? "" : String(v));
  return {
    ...INITIAL, photos: p.photos, category: x.category, roomType: x.roomType ?? "", rooms: str(x.rooms), priceType: x.priceType,
    deposit: str(x.deposit), rent: str(x.rent), jeonse: str(x.jeonse), stayPrice: str(x.stayPrice), noMaintenance: x.maintenance == null,
    maintenance: str(x.maintenance ?? undefined), maintenanceItems: x.maintenanceItems, negotiable: x.negotiable, address: privateAddress ?? "",
    neighborhood: x.neighborhood, landmark: x.landmark, floor: str(x.floor), totalFloors: str(x.totalFloors), area: str(x.area), bathrooms: str(x.bathrooms),
    title: p.title, moveNow: x.moveIn === "NOW", moveIn: x.moveIn === "NOW" ? "" : x.moveIn, contractEnd: x.contractEnd ?? "",
    periodStart: x.periodStart ?? "", periodEnd: x.periodEnd ?? "", meals: x.meals ?? "", roomKind: x.roomKind ?? "", recruit: str(x.recruit),
    residents: str(x.residents), options: x.options, building: x.building, womenOnly: x.womenOnly, ownerConsent: x.ownerConsent ?? "", body: p.body, agreed: true,
  };
}

const ORDER = ["photos", "category", "roomType", "meals", "period", "priceType", "deposit", "rent", "jeonse", "stayPrice", "maintenance", "address", "neighborhood", "landmark", "floor", "area", "title", "moveIn", "body", "agreed"];

function Err({ e }: { e?: string }) {
  return e ? <p className="err" role="alert"><WarnIcon /> {e}</p> : null;
}

function Num({ id, value, onChange, unit = "만원", placeholder, invalid }: { id: string; value: string; onChange: (v: string) => void; unit?: string; placeholder?: string; invalid?: boolean }) {
  return (
    <div className="unit-input">
      <input id={id} className="input" type="number" inputMode="numeric" min={0} value={value} placeholder={placeholder} aria-invalid={invalid} onChange={(e) => onChange(e.target.value)} />
      <span>{unit}</span>
    </div>
  );
}

function SaleWrite() {
  const router = useRouter();
  const editId = useSearchParams().get("edit");
  const { state: f, set, setState, errors: e, busy, ready, complete, submit } = useWriteForm<S>({
    kind: "sale", initial: INITIAL, editId, fromPost, toInput,
    validate: (x) => validateSale({ ...toInput(x), sale: toSale(x) } as never),
    order: ORDER,
  });
  if (!ready) return <div className="empty" aria-busy="true">불러오는 중…</div>;

  const cat = f.category as Category;
  const priceTypes = cat ? PRICE_TYPES[cat] : [];
  const preview = cat && Object.keys(validateSale({ ...toInput(f), sale: toSale(f) } as never)).every((k) => !["rent", "deposit", "jeonse", "stayPrice"].includes(k))
    ? priceText(toSale(f)) : null;
  const label = editId ? "저장하기" : "올리기";

  return (
    <>
      <div className="subbar">
        <button className="icon-btn" aria-label="뒤로" onClick={() => router.back()}><BackIcon /></button>
        <h1>{editId ? "판매 글 수정" : "판매 글쓰기"}</h1>
        <button className={s.submitTop} aria-disabled={!complete} disabled={busy} onClick={submit}>{label}</button>
      </div>
      <form className={s.form} onSubmit={(ev) => { ev.preventDefault(); submit(); }} noValidate>
        <section className={s.sec} id="sec-photos">
          <span className="label">사진 <span className={s.sub}>2~10장, 방·화장실 각 1장 이상</span></span>
          <PhotoPicker value={f.photos} onChange={(v) => set("photos", v)} withKind />
          <p className={s.hint}>사진 왼쪽 아래를 눌러 방·화장실·기타를 고르세요. 첫 장이 대표 사진이에요.</p>
          <Err e={e.photos} />
        </section>

        <section className={s.sec} id="sec-category">
          <span className="label">분류</span>
          <div className="chips">
            {CATEGORIES.map((c) => (
              <button type="button" key={c.code} className="chip" aria-pressed={f.category === c.code}
                onClick={() => setState((x) => ({ ...x, category: c.code, priceType: PRICE_TYPES[c.code][0].v }))}>
                {c.label}
              </button>
            ))}
          </div>
          <Err e={e.category} />
        </section>

        {cat === "ONE_ROOM" && (
          <section className={s.sec} id="sec-roomType">
            <span className="label">원룸 구조</span>
            <div className="seg">
              {ONE_ROOM_TYPES.map((t) => <button type="button" key={t.code} aria-pressed={f.roomType === t.code} onClick={() => set("roomType", t.code)}>{t.label}</button>)}
            </div>
            <Err e={e.roomType} />
          </section>
        )}
        {cat === "TWO_ROOM" && (
          <section className={s.sec}>
            <label className="label" htmlFor="rooms">방 수</label>
            <Num id="rooms" unit="개" value={f.rooms} onChange={(v) => set("rooms", v)} placeholder="2" />
          </section>
        )}
        {cat === "BOARDING" && (
          <section className={s.sec} id="sec-meals">
            <span className="label">식사 제공</span>
            <div className="seg">
              {MEALS.map((m) => <button type="button" key={m.code} aria-pressed={f.meals === m.code} onClick={() => set("meals", m.code)}>{m.label}</button>)}
            </div>
            <Err e={e.meals} />
            <span className="label">방 형태</span>
            <div className="seg">
              {["1인실", "2인실"].map((k) => <button type="button" key={k} aria-pressed={f.roomKind === k} onClick={() => set("roomKind", k)}>{k}</button>)}
            </div>
          </section>
        )}
        {cat === "SHARE_HOUSE" && (
          <section className={s.sec}>
            <span className="label">방 형태</span>
            <div className="seg">
              {["1인실", "다인실"].map((k) => <button type="button" key={k} aria-pressed={f.roomKind === k} onClick={() => set("roomKind", k)}>{k}</button>)}
            </div>
            <div className={s.row}>
              <div className="field"><label className="t-body c-body" htmlFor="recruit">모집 인원</label><Num id="recruit" unit="명" value={f.recruit} onChange={(v) => set("recruit", v)} /></div>
              <div className="field"><label className="t-body c-body" htmlFor="residents">지금 사는 인원</label><Num id="residents" unit="명" value={f.residents} onChange={(v) => set("residents", v)} /></div>
            </div>
          </section>
        )}
        {(cat === "SHORT_LEASE" || cat === "SHORT_STAY") && (
          <section className={s.sec} id="sec-period">
            <span className="label">{cat === "SHORT_STAY" ? "숙박 가능 기간" : "임대 가능 기간"}</span>
            <div className={s.row}>
              <input className="input" type="date" aria-label="시작일" value={f.periodStart} onChange={(ev) => set("periodStart", ev.target.value)} aria-invalid={!!e.period} />
              <input className="input" type="date" aria-label="종료일" value={f.periodEnd} onChange={(ev) => set("periodEnd", ev.target.value)} aria-invalid={!!e.period} />
            </div>
            <p className={s.hint}>{cat === "SHORT_STAY" ? "1개월 미만(며칠~몇 주)" : "1개월 이상 6개월 이하"}로 빌려주는 방이에요.</p>
            <Err e={e.period} />
          </section>
        )}

        {cat && (
          <section className={s.sec} id="sec-priceType">
            <span className="label">가격</span>
            {priceTypes.length > 1 && (
              <div className="seg">
                {priceTypes.map((p) => <button type="button" key={p.v} aria-pressed={f.priceType === p.v} onClick={() => set("priceType", p.v)}>{p.l}</button>)}
              </div>
            )}
            {(f.priceType === "MONTHLY" || f.priceType === "WEEKLY") && (
              <div className={s.row}>
                <div className="field" id="sec-deposit">
                  <label className="t-body c-body" htmlFor="deposit">보증금{cat === "BOARDING" ? " (선택)" : ""}</label>
                  <Num id="deposit" value={f.deposit} onChange={(v) => set("deposit", v)} placeholder="0" invalid={!!e.deposit} />
                </div>
                <div className="field" id="sec-rent">
                  <label className="t-body c-body" htmlFor="rent">{cat === "BOARDING" ? "하숙비 (월)" : f.priceType === "WEEKLY" ? "주 단위 금액" : "월세"}</label>
                  <Num id="rent" value={f.rent} onChange={(v) => set("rent", v)} invalid={!!e.rent} />
                </div>
              </div>
            )}
            {f.priceType === "JEONSE" && (
              <div className="field" id="sec-jeonse">
                <label className="t-body c-body" htmlFor="jeonse">전세금</label>
                <Num id="jeonse" value={f.jeonse} onChange={(v) => set("jeonse", v)} placeholder="예: 15000 (1억5000)" invalid={!!e.jeonse} />
              </div>
            )}
            {(f.priceType === "STAY_NIGHT" || f.priceType === "STAY_WEEK") && (
              <div className="field" id="sec-stayPrice">
                <label className="t-body c-body" htmlFor="stay">{f.priceType === "STAY_NIGHT" ? "1박" : "1주"} 숙박비</label>
                <Num id="stay" value={f.stayPrice} onChange={(v) => set("stayPrice", v)} invalid={!!e.stayPrice} />
              </div>
            )}
            {preview && <p className={s.preview}>목록에는 <b>&lsquo;{preview}&rsquo;</b>로 보여요. 단위는 만원이에요.</p>}
            <Err e={e.deposit || e.rent || e.jeonse || e.stayPrice} />
            <label className="check"><input type="checkbox" checked={f.negotiable} onChange={(ev) => set("negotiable", ev.target.checked)} /> 가격 협의 가능</label>
          </section>
        )}

        <section className={s.sec} id="sec-maintenance">
          <span className="label">관리비</span>
          <label className="check" style={{ paddingTop: 0 }}><input type="checkbox" checked={f.noMaintenance} onChange={(ev) => set("noMaintenance", ev.target.checked)} /> 관리비 없음</label>
          {!f.noMaintenance && (
            <>
              <Num id="maintenance" value={f.maintenance} onChange={(v) => set("maintenance", v)} placeholder="예: 5" invalid={!!e.maintenance} />
              <span className="t-body c-body">관리비 포함 항목</span>
              <div className="chips">
                {MAINTENANCE_ITEMS.map((m) => <button type="button" key={m} className="chip" aria-pressed={f.maintenanceItems.includes(m)} onClick={() => set("maintenanceItems", toggle(f.maintenanceItems, m))}>{m}</button>)}
              </div>
              <p className={s.hint}>안 고르면 &lsquo;포함 항목 없음&rsquo;으로 보여요.</p>
            </>
          )}
          <Err e={e.maintenance} />
        </section>

        <section className={s.sec} id="sec-address">
          <label className="label" htmlFor="address">주소</label>
          <input id="address" className="input" value={f.address} onChange={(ev) => set("address", ev.target.value)} placeholder="도로명 주소 (호수는 빼고)" aria-invalid={!!e.address} />
          <p className={s.hint}>주소는 다른 사람에게 보이지 않아요. 목록과 상세에는 동네 이름과 숙대 기준 위치만 보여요.</p>
          <Err e={e.address} />
        </section>
        <section className={s.sec} id="sec-neighborhood">
          <span className="label">동네</span>
          <div className="chips">
            {NEIGHBORHOODS.map((nb) => <button type="button" key={nb} className="chip" aria-pressed={f.neighborhood === nb} onClick={() => set("neighborhood", nb)}>{nb === "기타" ? "기타 동네" : nb}</button>)}
          </div>
          <Err e={e.neighborhood} />
        </section>
        <section className={s.sec} id="sec-landmark">
          <span className="label">숙대 기준 위치</span>
          <div className="chips">
            {[...LANDMARKS, { code: NOT_NEAR, label: "숙대 근처 아님" }].map((l) => (
              <button type="button" key={l.code} className="chip" aria-pressed={f.landmark === l.code} onClick={() => set("landmark", l.code as Landmark)}>{l.label}</button>
            ))}
          </div>
          <Err e={e.landmark} />
        </section>

        <section className={s.sec} id="sec-floor">
          <span className="label">층</span>
          <div className={s.row}>
            <Num id="floor" unit="층" value={f.floor} onChange={(v) => set("floor", v)} placeholder="해당 층" invalid={!!e.floor} />
            <Num id="totalFloors" unit="층" value={f.totalFloors} onChange={(v) => set("totalFloors", v)} placeholder="전체 층" invalid={!!e.floor} />
          </div>
          <Err e={e.floor} />
        </section>
        <section className={s.sec} id="sec-area">
          <label className="label" htmlFor="area">전용면적</label>
          <div className={s.row}>
            <Num id="area" unit="㎡" value={f.area} onChange={(v) => set("area", v)} invalid={!!e.area} />
            <div className="field"><label className="sr-only" htmlFor="baths">욕실 수</label><Num id="baths" unit="욕실" value={f.bathrooms} onChange={(v) => set("bathrooms", v)} placeholder="욕실 수" /></div>
          </div>
          {f.area && <p className={s.hint}>{pyeong(Number(f.area))}평</p>}
          <Err e={e.area} />
        </section>

        <section className={s.sec} id="sec-title">
          <label className="label" htmlFor="title">제목 <span className={s.sub}>{f.title.length}/40</span></label>
          <input id="title" className="input" maxLength={40} value={f.title} onChange={(ev) => set("title", ev.target.value)} placeholder="예: 도서관 후문 3분 분리형 원룸" aria-invalid={!!e.title} />
          <Err e={e.title} />
        </section>

        <section className={s.sec} id="sec-moveIn">
          <span className="label">입주 가능일</span>
          <label className="check" style={{ paddingTop: 0 }}><input type="checkbox" checked={f.moveNow} onChange={(ev) => set("moveNow", ev.target.checked)} /> 즉시 입주</label>
          {!f.moveNow && <input className="input" type="date" aria-label="입주 가능일" value={f.moveIn} onChange={(ev) => set("moveIn", ev.target.value)} aria-invalid={!!e.moveIn} />}
          <Err e={e.moveIn} />
          <label className="t-body c-body" htmlFor="contractEnd">계약 만료일 (선택)</label>
          <input id="contractEnd" className="input" type="date" value={f.contractEnd} onChange={(ev) => set("contractEnd", ev.target.value)} />
          <span className="t-body c-body">집주인 동의 (전대·계약 승계·단기일 때)</span>
          <div className="seg">
            {([["YES", "받았어요"], ["NO", "안 받았어요"], ["UNKNOWN", "확인 필요"]] as const).map(([v, l]) => (
              <button type="button" key={v} aria-pressed={f.ownerConsent === v} onClick={() => set("ownerConsent", f.ownerConsent === v ? "" : v)}>{l}</button>
            ))}
          </div>
        </section>

        <section className={s.sec}>
          <span className="label">옵션</span>
          <div className="chips">
            {OPTIONS.map((o) => <button type="button" key={o} className="chip" aria-pressed={f.options.includes(o)} onClick={() => set("options", toggle(f.options, o))}>{o}</button>)}
          </div>
          <span className="label">건물</span>
          <div className="chips">
            <button type="button" className="chip" aria-pressed={f.womenOnly} onClick={() => set("womenOnly", !f.womenOnly)}>여성전용</button>
            {BUILDING.map((o) => <button type="button" key={o} className="chip" aria-pressed={f.building.includes(o)} onClick={() => set("building", toggle(f.building, o))}>{o}</button>)}
          </div>
        </section>

        <section className={s.sec} id="sec-body">
          <label className="label" htmlFor="body">설명 <span className={s.sub}>{f.body.length}/2,000</span></label>
          <textarea id="body" className="input" maxLength={2000} value={f.body} onChange={(ev) => set("body", ev.target.value)} placeholder="통금, 하우스 규칙, 주변 편의시설처럼 위에 없는 내용을 자유롭게 써 주세요." />
        </section>

        <section className={s.sec} id="sec-agreed">
          <label className="check">
            <input type="checkbox" checked={f.agreed} onChange={(ev) => set("agreed", ev.target.checked)} />
            <span>실제 거래는 앱 밖에서 당사자 간에 이루어지며, 앱 안 송금은 없습니다. 허위 매물은 제재됩니다.</span>
          </label>
          <Err e={e.agreed} />
        </section>

        <button className="btn btn-primary btn-block" aria-disabled={!complete} disabled={busy}>{label}</button>
      </form>
    </>
  );
}

export default function Page() {
  return (
    <Suspense>
      <SaleWrite />
    </Suspense>
  );
}
