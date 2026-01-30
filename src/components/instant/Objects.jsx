"use client";
import { useRouter } from "next/navigation";
import { useSocket } from "@/lib/SocketProvider";
import Connecting from "../Connecting";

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

      <div className="grid grid-cols-2 gap-4 py-4">
        {Object.entries(objects).map(([objectId, state]) => (
          <button
            key={objectId}
            onClick={() => state.available && handleTriggerObject(objectId)}
            disabled={!state.available}
            className={`
              aspect-video flex flex-col items-center justify-center border-2 bg-black/85 text-white leading-none
              ${
                state.available
                  ? "border-transparent text-center text-xl gradient-border cursor-pointer"
                  : state.running
                    ? "animate-conic-spin border-transparent gradient-border cursor-not-allowed"
                    : "border-gray-800 bg-linear-to-b from-gray-950/85 to-gray-800/85 cursor-not-allowed"
              }
            `}
          >
            {state.available || state.running ? (
              <>
                <div className="text-2xl">{objectId.replace("object", "Object ")}</div>
                <div className="text-md">{state.running ? "Running" : "Ready"}</div>
              </>
            ) : (
              <div>Offline</div>
            )}
          </button>
        ))}
      </div>
    </>
  );
}
