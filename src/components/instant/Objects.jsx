"use client";
import ObjectLobby from "@/components/instant/ObjectLobby";
import ObjectView from "@/components/instant/ObjectView";
import { useObjects } from "./ObjectProvider";

export default function Objects() {
  const { currentObject } = useObjects();

  return <div>{currentObject ? <ObjectView /> : <ObjectLobby />}</div>;
}
