"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { installSheetHistory, useUI } from "@/lib/ui";
import { useStore } from "@/lib/store";
import { ProfileSheet } from "./ProfileSheet";
import { CategorySheet } from "./CategorySheet";
import { LiveRoomSheet } from "./LiveRoomSheet";
import { MatchSheet, ReportSheet, SubscribeSheet, SwipeSheet, WalletSheet } from "./MiscSheets";
import { SearchSheet } from "./SearchSheet";
import { DashPanelSheet } from "./DashPanels";
import { StoryViewer } from "../stories/StoryViewer";
import { FilterSheet, LocationSheet } from "./HomeSheets";
import { AgencySheet, VoteSheet } from "./ExtraSheets";
import { TipSheet } from "../tips/Tips";

export function SheetHost() {
  const stack = useUI((s) => s.stack);
  const open = useUI((s) => s.open);
  const pathname = usePathname();
  const topUpOpen = useStore((s) => s.topUpOpen);
  const setTopUpOpen = useStore((s) => s.setTopUpOpen);

  useEffect(() => installSheetHistory(), []);

  // Seitenwechsel schließt alle Pop-ups (nicht beim ersten Laden – Deep-Links öffnen dort ein Pop-up)
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current !== pathname) useUI.setState({ stack: [] });
    lastPath.current = pathname;
  }, [pathname]);

  // "Zu wenig Tokens" an beliebiger Stelle → Wallet-Pop-up
  useEffect(() => {
    if (!topUpOpen) return;
    setTopUpOpen(false);
    if (useUI.getState().stack.at(-1)?.t !== "wallet") open({ t: "wallet" });
  }, [topUpOpen, setTopUpOpen, open]);

  // Hintergrund nicht scrollen, solange ein Pop-up offen ist
  useEffect(() => {
    document.documentElement.style.overflow = stack.length ? "hidden" : "";
  }, [stack.length]);

  return (
    <>
      {stack.map((s, i) => {
        const k = s.sid;
        switch (s.t) {
          case "profile":
            return <ProfileSheet key={k} id={s.id} tab={s.tab} productId={s.productId} depth={i} />;
          case "category":
            return <CategorySheet key={k} category={s.key} depth={i} />;
          case "live":
            return <LiveRoomSheet key={k} id={s.id} depth={i} />;
          case "match":
            return <MatchSheet key={k} id={s.id} depth={i} />;
          case "subscribe":
            return <SubscribeSheet key={k} id={s.id} depth={i} />;
          case "search":
            return <SearchSheet key={k} depth={i} step={s.step} />;
          case "wallet":
            return <WalletSheet key={k} depth={i} />;
          case "swipe":
            return <SwipeSheet key={k} depth={i} />;
          case "report":
            return <ReportSheet key={k} id={s.id} />;
          case "tip":
            return <TipSheet key={k} profileId={s.profileId} context={s.context} convId={s.convId} preset={s.preset} depth={i} />;
          case "vote":
            return <VoteSheet key={k} depth={i} />;
          case "agency":
            return <AgencySheet key={k} id={s.id} depth={i} />;
          case "location":
            return <LocationSheet key={k} depth={i} />;
          case "filters":
            return <FilterSheet key={k} depth={i} />;
          case "story":
            return <StoryViewer key={k} order={s.order} index={s.index} depth={i} sid={s.sid} />;
          case "dash":
            return <DashPanelSheet key={k} panel={s.panel} depth={i} />;
        }
      })}
    </>
  );
}
