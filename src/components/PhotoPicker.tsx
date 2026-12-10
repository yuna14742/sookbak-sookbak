"use client";

import { useState } from "react";
import { resizeImage } from "@/lib/client";
import type { Photo, PhotoKind } from "@/lib/types";
import { CameraIcon, MoreIcon } from "./Icons";
import { useSession } from "./Session";
import s from "./PhotoPicker.module.css";

/** 글쓰기 사진 그리드: 80px, 첫 장이 대표, 사진마다 방/화장실/기타 표시 (DESIGN.md Photography Geometry) */
export default function PhotoPicker({ value, onChange, max = 10, withKind }: { value: Photo[]; onChange: (p: Photo[]) => void; max?: number; withKind: boolean }) {
  const { toast } = useSession();
  const [menu, setMenu] = useState<number | null>(null);
  const add = async (files: FileList | null) => {
    if (!files) return;
    const room = max - value.length;
    if (files.length > room) toast(`사진은 ${max}장까지 올릴 수 있어요`);
    const next = [...value];
    for (const f of Array.from(files).slice(0, room)) {
      try {
        next.push({ url: await resizeImage(f), kind: "ROOM" });
      } catch (e) {
        toast((e as Error).message);
      }
    }
    onChange(next);
  };
  const move = (i: number, to: number) => {
    const next = [...value];
    const [x] = next.splice(i, 1);
    next.splice(to, 0, x);
    onChange(next);
    setMenu(null);
  };
  return (
    <div className={s.grid}>
      {value.length < max && (
        <label className={s.add}>
          <CameraIcon />
          {value.length}/{max}
          <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
        </label>
      )}
      {value.map((p, i) => (
        <div key={i} className={s.wrapItem}>
          <div className={s.item}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt={`사진 ${i + 1}`} />
            {i === 0 && <span className={s.rep}>대표</span>}
            {withKind && (
              <select className={s.kind} aria-label={`사진 ${i + 1} 종류`} value={p.kind} onChange={(e) => onChange(value.map((x, j) => (j === i ? { ...x, kind: e.target.value as PhotoKind } : x)))}>
                <option value="ROOM">방</option>
                <option value="BATH">화장실</option>
                <option value="ETC">기타</option>
              </select>
            )}
            <button type="button" className={s.more} aria-label={`사진 ${i + 1} 메뉴`} onClick={() => setMenu(menu === i ? null : i)}><MoreIcon size={18} /></button>
          </div>
          {menu === i && (
            <div className={s.menu}>
              {i > 0 && <button type="button" onClick={() => move(i, 0)}>대표로 지정</button>}
              {i > 0 && <button type="button" onClick={() => move(i, i - 1)}>앞으로</button>}
              {i < value.length - 1 && <button type="button" onClick={() => move(i, i + 1)}>뒤로</button>}
              <button type="button" className="c-danger" onClick={() => { onChange(value.filter((_, j) => j !== i)); setMenu(null); }}>빼기</button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
