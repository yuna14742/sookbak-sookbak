"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/client";
import { REPORT_REASONS } from "@/lib/constants";
import Sheet from "./Sheet";
import { useSession } from "./Session";

/** 신고 (S13). 글 신고 또는 채팅 상대 신고 */
export default function ReportSheet({ target, onClose, preset }: { target: { postId?: string; roomId?: string }; onClose: () => void; preset?: string }) {
  const { toast } = useSession();
  const [reason, setReason] = useState(preset ?? "");
  const [detail, setDetail] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!reason) return;
    setBusy(true);
    try {
      await api("/reports", { method: "POST", body: { ...target, reason, detail } });
      toast("신고했어요. 운영자가 확인할게요");
      onClose();
    } catch (e) {
      toast(e instanceof ApiError ? e.message : "신고하지 못했어요");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet
      title={target.postId ? "글 신고" : "채팅 상대 신고"}
      onClose={onClose}
      footer={<button className="btn btn-primary btn-block" aria-disabled={!reason} disabled={busy} onClick={submit}>신고하기</button>}
    >
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="t-body c-body" style={{ marginBottom: 8 }}>신고 사유를 골라 주세요. 3건이 쌓이면 글이 바로 숨겨져요.</legend>
        {REPORT_REASONS.map((r) => (
          <label key={r} className="check" style={{ paddingTop: 0, alignItems: "center" }}>
            <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} />
            {r}
          </label>
        ))}
      </fieldset>
      <textarea className="input" style={{ minHeight: 88, marginTop: 8 }} placeholder="자세한 내용 (선택)" maxLength={500} value={detail} onChange={(e) => setDetail(e.target.value)} aria-label="자세한 내용" />
    </Sheet>
  );
}
