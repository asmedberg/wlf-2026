"use client";
import { useState, useEffect } from "react";
import { socket } from "@/lib/socketio/client";

export default function Switches() {
  const [switches, setSwitches] = useState({});

  const toggleSwitch = s => {
    console.log("onClick", s);
    socket.emit("toggle switch", s);
  };

  useEffect(() => {
    function updateSwitches(switches) {
      setSwitches(switches);
    }
    // request switches from server
    socket.emit("get switches");
    // listen for server response for switch request
    socket.on("send switches", switches => updateSwitches(switches));
    // cleanup
    return () => socket.off("send switches", updateSwitches);
  }, []);

  return (
    <div className="my-6 grid grid-cols-2 gap-2">
      {Object.keys(switches).map(s => (
        <button
          key={s}
          id={s}
          disabled={!switches[s].status}
          onClick={() => toggleSwitch(s)}
          className={`p-4 border rounded flex items-center justify-center disabled:border-gray-700 disabled:text-gray-700 ${
            switches[s].state ? "bg-white text-black" : "bg-transparent text-white"
          }`}
        >
          Switch: {s}
        </button>
      ))}
    </div>
  );
}
