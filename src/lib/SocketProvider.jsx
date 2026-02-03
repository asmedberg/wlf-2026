"use client";
import { createContext, useState, useEffect, useContext, useRef } from "react";
import { io } from "socket.io-client";

const SocketContext = createContext({
  getSocket: null,
  objects: {},
  isConnected: false,
  triggerObject: async () => ({ success: false })
});

export const useSocket = () => useContext(SocketContext);

export function SocketProvider({ children }) {
  const socketRef = useRef(null);
  const [objects, setObjects] = useState({});
  const [isConnected, setIsConnected] = useState(false);
  const [isTouchDesignerConnected, setIsTouchDesignerConnected] = useState(false);

  useEffect(() => {
    // Initialize socket connection
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:3000";
    const socketInstance = io(socketUrl, {
      autoConnect: true
    });

    socketRef.current = socketInstance;

    const checkTouchDesigner = () => {
      socketInstance.emit("check-touchdesigner", response => {
        setIsTouchDesignerConnected(response.connected);
      });
    };

    socketInstance.on("connect", () => {
      console.log("Connected to server");
      setIsConnected(true);
      socketInstance.emit("get-objects");
      checkTouchDesigner();
    });

    socketInstance.on("disconnect", () => {
      console.log("Disconnected from server");
      setIsConnected(false);
      setIsTouchDesignerConnected(false);
    });

    socketInstance.on("object-availability", availability => {
      console.log("Object availability updated:", availability);
      setObjects(availability);
      checkTouchDesigner();
    });

    socketInstance.on("object-triggered", data => {
      console.log("Object triggered:", data);
    });

    return () => {
      socketInstance.disconnect();
    };
  }, []);

  const getSocket = () => socketRef.current;

  const triggerObject = async objectId => {
    return new Promise(resolve => {
      if (!socketRef.current) {
        resolve({ success: false, error: "Socket not connected" });
        return;
      }

      socketRef.current.emit("trigger-object", objectId, response => {
        resolve(response);
      });
    });
  };

  return (
    <SocketContext.Provider
      value={{
        getSocket,
        objects,
        isConnected,
        isTouchDesignerConnected,
        triggerObject
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}
