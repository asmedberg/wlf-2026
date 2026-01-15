"use client";
import { useState, useEffect } from "react";
import { socket } from "@/lib/socketio/client";

export default function Switches() {
  const [switches, setSwitches] = useState({});

  const toggleSwitch = s => {
    socket.emit("toggle switch", { switch: s, state: !switches[s].state });
  };

  useEffect(() => {
    function updateSwitches(switchMap) {
      setSwitches(switchMap);
    }
    // request switches from server
    socket.emit("get switches");
    // listen for server response for switch request
    socket.on("send switches", switchMap => {
      // convert array of [key, value] pairs to plain object
      const switchesObj = Object.fromEntries(switchMap);
      updateSwitches(switchesObj);
    });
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
          {s}
        </button>
      ))}
    </div>
  );
}
