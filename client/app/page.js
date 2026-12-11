"use client";

import { useSyncExternalStore } from "react";
import dynamic from "next/dynamic";

const AppClient = dynamic(() => import("./AppClient"), {
  ssr: false,
});

const emptySubscribe = () => () => {};

export default function Home() {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!isClient) {
    return null;
  }

  return <AppClient />;
}
