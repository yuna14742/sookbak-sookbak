import ChatList from "./ChatList";
import s from "./chats.module.css";

export default function Chats() {
  return (
    <div className={s.split}>
      <div className={s.listCol}>
        <div className="subbar" style={{ paddingLeft: 16 }}><h1>채팅</h1></div>
        <div style={{ paddingBottom: 72 }}><ChatList /></div>
      </div>
      <div className={s.roomCol}>
        <div className="empty" style={{ margin: "auto" }}>왼쪽에서 채팅방을 골라 주세요.</div>
      </div>
    </div>
  );
}
