"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Feed from "@/components/Feed";
import { useSession } from "@/components/Session";
import { BackIcon, CloseIcon } from "@/components/Icons";

const KEY = "sb_recent_q";

function Search() {
  const router = useRouter();
  const sp = useSearchParams();
  const { loaded, guard } = useSession();
  const q = sp.get("q") ?? "";
  const type = sp.get("type") === "WANT" ? "WANT" : "SALE";
  const [text, setText] = useState(q);
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => setRecent(JSON.parse(localStorage.getItem(KEY) ?? "[]")), []);
  useEffect(() => setText(q), [q]);
  useEffect(() => {
    if (loaded) guard("browse", "/search");
  }, [loaded, guard]);

  const go = (v: string, t = type) => {
    const k = v.trim();
    if (k) {
      const next = [k, ...recent.filter((r) => r !== k)].slice(0, 10);
      setRecent(next);
      localStorage.setItem(KEY, JSON.stringify(next));
    }
    router.replace(`/search?q=${encodeURIComponent(k)}${t === "WANT" ? "&type=WANT" : ""}`);
  };
  const removeRecent = (r: string) => {
    const next = recent.filter((x) => x !== r);
    setRecent(next);
    localStorage.setItem(KEY, JSON.stringify(next));
  };

  return (
    <div className="page">
      <form className="subbar" role="search" onSubmit={(e) => { e.preventDefault(); go(text); }}>
        <button type="button" className="icon-btn" aria-label="뒤로" onClick={() => router.back()}><BackIcon /></button>
        <input className="input" style={{ height: 40 }} autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="동네, 역 이름, 글 제목으로 찾기" aria-label="검색어" enterKeyHint="search" />
        <button className="link" style={{ padding: "0 12px" }}>검색</button>
      </form>
      {!q ? (
        <div className="pad" style={{ paddingTop: 16 }}>
          <h2 className="t-body-b" style={{ margin: "0 0 8px" }}>최근 검색어</h2>
          {recent.length ? (
            <div className="chips">
              {recent.map((r) => (
                <span key={r} className="chip" style={{ paddingRight: 4 }}>
                  <button onClick={() => go(r)}>{r}</button>
                  <button aria-label={`${r} 지우기`} className="icon-btn" style={{ width: 28, height: 28 }} onClick={() => removeRecent(r)}><CloseIcon size={14} /></button>
                </span>
              ))}
            </div>
          ) : <p className="t-body c-muted">예: 청파동, 숙대입구역, 하숙</p>}
        </div>
      ) : (
        <>
          <div className="pad" style={{ paddingTop: 8 }}>
            <div className="seg" style={{ maxWidth: 240 }}>
              <button aria-pressed={type === "SALE"} onClick={() => go(q, "SALE")}>판매</button>
              <button aria-pressed={type === "WANT"} onClick={() => go(q, "WANT")}>구함</button>
            </div>
          </div>
          <Feed query={`type=${type}&q=${encodeURIComponent(q)}`} empty={<span>&lsquo;{q}&rsquo;로 찾은 글이 없어요. 다른 동네나 역 이름으로 찾아보세요.</span>} />
        </>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Search />
    </Suspense>
  );
}
