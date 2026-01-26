"use client";
import { useRouter } from "next/navigation";
import { useSocket } from "@/lib/SocketProvider";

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
    <div className="p-8">
      {!isConnected && (
        <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded mb-4">
          Connecting to server...
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        {Object.entries(objects).map(([objectId, state]) => (
          <button
            key={objectId}
            onClick={() => state.available && handleTriggerObject(objectId)}
            disabled={!state.available}
            className={`
              p-6 rounded-lg text-center font-semibold transition-all
              ${
                state.available
                  ? "bg-green-500 hover:bg-green-600 text-white cursor-pointer"
                  : "bg-gray-300 text-gray-600 cursor-not-allowed"
              }
            `}
          >
            <div className="text-2xl mb-2">{objectId.replace("object", "Object ")}</div>
            <div className="text-sm">{state.running ? "Running" : state.available ? "Available" : "Unavailable"}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
