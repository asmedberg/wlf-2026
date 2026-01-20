"use client";
import { useEffect, useState } from "react";
import { useObjects } from "./ObjectProvider";

export default function ObjectView() {
  const { currentObject, leaveObject, sendToObject } = useObjects();
  const [messages, setMessages] = useState([]);
  const [inputData, setInputData] = useState("");
  const [showCompletionMessage, setShowCompletionMessage] = useState(false);

  const handleLeaveObject = async () => {
    const result = await leaveObject();
    if (result.success) {
      setMessages([]);
    }
  };

  const handleSendMessage = () => {
    if (inputData.trim()) {
      sendToObject({ type: "user-data", content: inputData });
      setInputData("");
    }
  };

  useEffect(() => {
    const handleObjectMessage = event => {
      setMessages(prev => [...prev, event.detail]);
    };

    const handleRemovedFromObject = event => {
      if (event.detail.reason === "task-completed") {
        setShowCompletionMessage(true);
        setTimeout(() => setShowCompletionMessage(false), 5000);
      }
    };

    window.addEventListener("object-message", handleObjectMessage);
    window.addEventListener("removed-from-object", handleRemovedFromObject);

    return () => {
      window.removeEventListener("object-message", handleObjectMessage);
      window.removeEventListener("object-message", handleRemovedFromObject);
    };
  }, []);

  return (
    <div>
      {showCompletionMessage && (
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
          Task completed! Returning to lobby...
        </div>
      )}
      <div className="flex justify-between items-end mb-6">
        <h2 className="text-xl font-bold">{currentObject?.replace("object", "Object ")}</h2>
        <button
          onClick={handleLeaveObject}
          className="bg-red-500 hover:bg-red-600 text-white px-6 py-2 rounded-lg cursor-pointer"
        >
          Leave Object
        </button>
      </div>

      <div className="rounded-lg mb-4 h-96 p-2 bg-gray-900 overflow-y-auto">
        <h2 className="text-xl font-semibold mb-4">Messages from TouchDesigner</h2>
        {messages.length === 0 ? (
          <p className="text-gray-500">No messages yet...</p>
        ) : (
          messages.map((msg, idx) => (
            <div key={idx} className="bg-white p-3 rounded mb-2">
              <pre className="text-sm">{JSON.stringify(msg, null, 2)}</pre>
            </div>
          ))
        )}
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={inputData}
          onChange={e => setInputData(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleSendMessage()}
          placeholder="Send data to TouchDesigner..."
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg"
        />
        <button
          onClick={handleSendMessage}
          className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-lg cursor-pointer"
        >
          Send
        </button>
      </div>
    </div>
  );
}
