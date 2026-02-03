"use client";
import { useRouter } from "next/navigation";
import { useSocket } from "@/lib/SocketProvider";
import Connecting from "../Connecting";
import Image from "next/image";

export default function ObjectGrid() {
  const router = useRouter();
  const { objects, isConnected, triggerObject } = useSocket();

  const handleTriggerObject = async objectId => {
    const result = await triggerObject(objectId);
    if (!result.success) {
      alert(result.error);
    }
    router.replace("/thank-you");
  };

  return (
    <>
      {!isConnected && <Connecting />}

      <div className="grid grid-cols-2 gap-2 py-4">
        {Object.entries(objects).map(([objectId, state]) => (
          <button
            key={objectId}
            onClick={() => state.available && handleTriggerObject(objectId)}
            disabled={!state.available}
            className={`
              relative p-0 border-2 text-white
              ${
                state.available
                  ? "border-transparent text-center text-xl bg-transparent animate-hue-rotation gradient-border cursor-pointer"
                  : state.running
                    ? "border-transparent bg-transparent gradient-border cursor-not-allowed"
                    : "border-gray-800 bg-linear-to-b from-gray-950/85 to-gray-800/85 cursor-not-allowed"
              }
            `}
          >
            <div className="aspect-square">
              <Image
                src={`/${objectId}.jpg`}
                alt={objectId.replace("object", "Object ")}
                objectFit="cover"
                width="188"
                height="106"
                className={`
                  object-cover w-full h-full saturate-200 opacity-80
                  ${!state.running && !state.available ? "blur-xs brightness-50 grayscale" : ""}
                  `}
              />
              <div className="absolute inset-0 z-10">
                <div className="w-full h-full flex flex-col items-center justify-center text-xl text-white/70 tracking-wider leading-none">
                  {state.available || state.running ? (
                    <>
                      <div>{state.running ? "Running" : "Ready"}</div>
                      {state.running && <div className="absolute inset-0 z-20 animate-conic-spin" />}
                    </>
                  ) : (
                    <div>Offline</div>
                  )}
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>
    </>
  );
}
