"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { moveDealStage } from "@/lib/actions/crm";
import { formatCurrency, formatDate, daysBetween } from "@/lib/constants";

type DealCard = {
  id: string;
  name: string;
  value: number;
  priority: string;
  expectedClose: string | null;
  nextAction: string | null;
  stageEnteredAt: string;
  companyName: string | null;
  ownerName: string | null;
  stageId: string;
};

type StageCol = {
  id: string;
  name: string;
  color: string;
  isWon: boolean;
  isLost: boolean;
  deals: DealCard[];
};

export function PipelineKanban({ stages }: { stages: StageCol[] }) {
  const [dragging, setDragging] = useState<string | null>(null);
  const [cols, setCols] = useState(stages);
  const [, startTransition] = useTransition();

  function onDrop(stageId: string) {
    if (!dragging) return;
    const dealId = dragging;
    setDragging(null);

    setCols((prev) => {
      let moved: DealCard | null = null;
      const stripped = prev.map((col) => {
        const found = col.deals.find((d) => d.id === dealId);
        if (found) moved = found;
        return { ...col, deals: col.deals.filter((d) => d.id !== dealId) };
      });
      if (!moved) return prev;
      return stripped.map((col) =>
        col.id === stageId
          ? {
              ...col,
              deals: [
                ...col.deals,
                { ...moved!, stageId, stageEnteredAt: new Date().toISOString() },
              ],
            }
          : col,
      );
    });

    const fd = new FormData();
    fd.set("id", dealId);
    fd.set("stageId", stageId);
    startTransition(async () => {
      await moveDealStage(fd);
    });
  }

  return (
    <div className="flex gap-3 overflow-x-auto pb-4 scrollbar-thin">
      {cols.map((stage) => {
        const total = stage.deals.reduce((s, d) => s + d.value, 0);
        return (
          <div
            key={stage.id}
            className="w-[280px] shrink-0"
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => onDrop(stage.id)}
          >
            <div className="mb-3 flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: stage.color }}
                />
                <h2 className="text-sm font-semibold text-[#102447]">{stage.name}</h2>
              </div>
              <span className="text-xs text-[#5a7394]">{stage.deals.length}</span>
            </div>
            <div className="mb-2 px-1 text-xs text-[#5a7394]">
              {formatCurrency(total)}
            </div>
            <div className="pipeline-well min-h-[200px] space-y-2 rounded-2xl border border-dashed p-2">
              {stage.deals.map((deal) => {
                const days = daysBetween(new Date(deal.stageEnteredAt));
                const stalled = days >= 14 && !stage.isWon && !stage.isLost;
                const noNext = !deal.nextAction && !stage.isWon && !stage.isLost;
                return (
                  <div
                    key={deal.id}
                    draggable
                    onDragStart={() => setDragging(deal.id)}
                    className={`card card-light cursor-grab p-3 active:cursor-grabbing ${stalled || noNext ? "stalled" : ""}`}
                  >
                    <Link
                      href={`/deals/${deal.id}`}
                      className="text-sm font-semibold text-slate-50 hover:text-sky-600"
                    >
                      {deal.name}
                    </Link>
                    <div className="mt-1 text-sm font-medium text-sky-300">
                      {formatCurrency(deal.value)}
                    </div>
                    <div className="mt-1 truncate text-xs text-slate-400">
                      {deal.companyName ?? "No company"}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1">
                      <span className="badge-muted badge capitalize">{deal.priority}</span>
                      {stalled ? <span className="badge-warning badge">Stalled {days}d</span> : null}
                      {noNext ? <span className="badge-danger badge">No next action</span> : null}
                    </div>
                    <div className="mt-2 space-y-0.5 text-[0.7rem] text-slate-500">
                      <div>Owner: {deal.ownerName ?? "Unassigned"}</div>
                      <div>Close: {formatDate(deal.expectedClose)}</div>
                      <div>Next: {deal.nextAction ?? "—"}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
