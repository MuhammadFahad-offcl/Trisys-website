"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";

import { BottomNav } from "./BottomNav";
import { HomeView } from "./HomeView";
import { LearnProvider, useLearn } from "./LearnProvider";
import { useTab, type TabId } from "./useTab";

const Loading = () => (
  <p role="status" className="py-24 text-center text-base text-slate-600">
    Loading
  </p>
);

// Home is in the page itself. Everything else loads when it is first opened.
const ToolsView = dynamic(() => import("./ToolsView").then((m) => m.ToolsView), {
  loading: Loading,
});
const ChatView = dynamic(() => import("./ChatView").then((m) => m.ChatView), { loading: Loading });
const LibraryView = dynamic(() => import("./LibraryView").then((m) => m.LibraryView), {
  loading: Loading,
});
const AccountView = dynamic(() => import("./AccountView").then((m) => m.AccountView), {
  loading: Loading,
});
const ToolRunnerSheet = dynamic(() => import("./ToolRunnerSheet").then((m) => m.ToolRunnerSheet));

const views: Record<TabId, React.ComponentType> = {
  home: HomeView,
  tools: ToolsView,
  chat: ChatView,
  library: LibraryView,
  account: AccountView,
};

function Shell() {
  const tab = useTab();
  const { runner } = useLearn();
  const View = views[tab];
  const previousTab = useRef(tab);

  useEffect(() => {
    if (previousTab.current === tab) return;
    previousTab.current = tab;
    // The chat places itself at the latest question.
    if (tab !== "chat") window.scrollTo({ top: 0, behavior: "instant" });
  }, [tab]);

  return (
    <>
      <main id="main" tabIndex={-1} className="px-5 pt-6 pb-24 focus:outline-none">
        <div key={tab} className="learn-view">
          <View />
        </div>
      </main>
      <BottomNav active={tab} />
      {runner ? <ToolRunnerSheet request={runner} /> : null}
    </>
  );
}

export function LearnApp() {
  return (
    <LearnProvider>
      <Shell />
    </LearnProvider>
  );
}
