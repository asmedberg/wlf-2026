"use client";
import ObjectLobby from "@/components/instant/ObjectLobby";
import ObjectView from "@/components/instant/ObjectView";
import { useSocket } from "@/lib/SocketProvider";

export default function Objects() {
  const { currentObject } = useSocket();

  return <div>{currentObject ? <ObjectView /> : <ObjectLobby />}</div>;
}
