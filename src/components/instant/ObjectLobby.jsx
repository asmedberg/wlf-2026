"use client";
import { useSocket } from "@/lib/SocketProvider";

export default function ObjectLobby() {
  const { objects, isConnected, joinObject } = useSocket();

  const handleJoinObject = async objectId => {
    const result = await joinObject(objectId);
    if (!result.success) {
      alert(result.error);
    }
  };

  return (
    <div>
      <h2 className="text-xl font-bold mb-4 text-center">Available Objects</h2>

      {!isConnected && (
        <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded mb-4">
          Connecting to server...
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        {Object.entries(objects).map(([objectId, state]) => (
          <button
            key={objectId}
            onClick={() => state.available && handleJoinObject(objectId)}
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
            <div className="text-sm">{state.available ? "Available" : "Occupied"}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
