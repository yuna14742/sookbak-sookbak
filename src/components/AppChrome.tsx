"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { ChatIcon, HomeIcon, LockIcon, PlusIcon, SearchIcon, Snowflake, UserIcon } from "./Icons";
import { useSession } from "./Session";
import Sheet from "./Sheet";
import s from "./AppChrome.module.css";

const TABS = [
  { href: "/", label: "홈", Icon: HomeIcon },
  { href: "/favorites", label: "찜", Icon: Snowflake },
  { href: "/chats", label: "채팅", Icon: ChatIcon },
  { href: "/my", label: "마이", Icon: UserIcon },
];

export function useWrite() {
  const { guard } = useSession();
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const start = () => guard("member") && setOpen(true);
  const sheet = open ? (
    <Sheet title="어떤 글을 쓸까요?" onClose={() => setOpen(false)}>
      <div className={s.choose}>
        <button onClick={() => { setOpen(false); router.push("/write/sale"); }}>
          <span className="t-lg-b">판매 글</span>
          <span className="t-body c-body">내 방을 내놓거나 양도해요</span>
        </button>
        <button onClick={() => { setOpen(false); router.push("/write/want"); }}>
          <span className="t-lg-b">구함 글</span>
          <span className="t-body c-body">원하는 조건의 방을 구한다고 알려요</span>
        </button>
      </div>
    </Sheet>
  ) : null;
  return { start, sheet };
}

export default function AppChrome() {
  const path = usePathname();
  const router = useRouter();
  const { me } = useSession();
  const { start, sheet } = useWrite();
  const unread = me?.unreadChats ?? 0;
  const isTab = TABS.some((t) => t.href === path);
  const locked = me?.level === "RESTRICTED";
  const current = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <>
      <header className={s.header}>
        <div className={s.headerIn}>
          <Link href="/" className={s.logo}>숙박숙박</Link>
          <form
            className={s.search}
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              const q = new FormData(e.currentTarget).get("q") as string;
              router.push(`/search?q=${encodeURIComponent(q)}`);
            }}
          >
            <SearchIcon size={18} />
            <input className="input" name="q" placeholder="동네, 역 이름, 글 제목으로 찾기" aria-label="검색어" />
          </form>
          <nav className={s.nav}>
            {TABS.map((t) => (
              <Link key={t.href} href={t.href} aria-current={current(t.href) ? "page" : undefined}>
                {t.label}
                {t.href === "/chats" && unread > 0 && <span className={s.unread}>{unread}</span>}
              </Link>
            ))}
            <button className="btn btn-primary" style={{ height: 40 }} onClick={start}>
              {locked ? <LockIcon /> : <PlusIcon size={18} />} 글쓰기
            </button>
          </nav>
        </div>
      </header>
      {isTab && (
        <nav className={s.tabbar} aria-label="주요 메뉴">
          {TABS.map(({ href, label, Icon }) => {
            const on = current(href);
            return (
              <Link key={href} href={href} className={s.tab} aria-current={on ? "page" : undefined}>
                <Icon filled={on} />
                {label}
                {href === "/chats" && unread > 0 && <span className={s.unread} aria-label={`안 읽은 메시지 ${unread}개`}>{unread}</span>}
              </Link>
            );
          })}
        </nav>
      )}
      {path === "/" && (
        <button className={s.fab} data-locked={locked} onClick={start}>
          {locked ? <LockIcon /> : <PlusIcon size={20} />} 글쓰기
        </button>
      )}
      {sheet}
    </>
  );
}
