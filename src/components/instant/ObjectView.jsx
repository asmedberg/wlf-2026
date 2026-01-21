"use client";
import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useSocket } from "@/lib/SocketProvider";

export default function ObjectView() {
  const router = useRouter();
  const { currentObject, leaveObject, sendToObject } = useSocket();
  const [messages, setMessages] = useState(["Ready to start!"]);
  const [showCompletionMessage, setShowCompletionMessage] = useState(false);
  const startBtnRef = useRef(null);
  const leaveBtnRef = useRef(null);

  const handleLeaveObject = async () => {
    const result = await leaveObject();
    if (result.success) {
      router.push("/thank-you");
    }
  };

  const handleSendMessage = () => {
    const start = startBtnRef.current;
    const leave = leaveBtnRef.current;

    sendToObject();
    if (start) {
      start.disabled = true;
    }
    if (leave) {
      leave.disabled = true;
    }
  };

  useEffect(() => {
    const handleObjectRunning = event => {
      setMessages(prev => [...prev, event.detail.message]);
    };

    const handleRemovedFromObject = event => {
      if (event.detail.reason === "task-completed") {
        setShowCompletionMessage(true);
        setTimeout(() => router.push("/thank-you"), 2000);
      }
    };

    window.addEventListener("object-running", handleObjectRunning);
    window.addEventListener("removed-from-object", handleRemovedFromObject);

    return () => {
      window.removeEventListener("object-running", handleObjectRunning);
      window.removeEventListener("removed-from-object", handleRemovedFromObject);
    };
  }, [router]);

  return (
    <div>
      {showCompletionMessage && (
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
          Task completed! Returning to lobby...
        </div>
      )}

      <h2 className="text-xl font-bold">{currentObject?.replace("object", "Object ")}</h2>

      <div className="rounded-lg mb-4 h-48 p-2 bg-gray-900 overflow-y-auto">
        <h2 className="text-lg font-semibold mb-4">Messages from TouchDesigner</h2>
        {messages.length === 0 ? (
          <p className="text-gray-500">No messages yet...</p>
        ) : (
          messages.map((msg, idx) => (
            <div key={idx} className="text-white my-2">
              <pre className="text-sm">{msg}</pre>
            </div>
          ))
        )}
      </div>

      <div className="flex items-center gap-4">
        <button
          ref={startBtnRef}
          onClick={handleSendMessage}
          className="basis-1/2 bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-lg cursor-pointer disabled:bg-gray-500 disabled:cursor-not-allowed"
        >
          Start
        </button>
        <button
          ref={leaveBtnRef}
          onClick={handleLeaveObject}
          className="basis-1/2 bg-red-500 hover:bg-red-600 text-white px-6 py-2 rounded-lg cursor-pointer disabled:bg-gray-500 disabled:cursor-not-allowed"
        >
          Leave
        </button>
      </div>
    </div>
  );
}
