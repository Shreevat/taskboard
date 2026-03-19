"use client";

import dynamic from "next/dynamic";

const TaskBoard = dynamic(() => import("./TaskBoard"), { ssr: false });

export default function ClientBoard() {
  return <TaskBoard />;
}
