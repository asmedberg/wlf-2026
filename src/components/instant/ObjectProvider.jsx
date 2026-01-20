"use client";
import { createContext, useState, useEffect, useContext, useRef } from "react";
import { io } from "socket.io-client";

const ObjectContext = createContext({
  socket: null,
  objects: {},
  currentObject: null,
  isConnected: false,
  joinObject: async () => ({ success: false }),
  leaveObject: async () => ({ success: false }),
  sendToObject: () => {}
});

export const useObjects = () => useContext(ObjectContext);

export function ObjectProvider({ children }) {
  // const [socket, setSocket] = useState(null);
  const socketRef = useRef(null);
  const [objects, setObjects] = useState({});
  const [currentObject, setCurrentObject] = useState(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Initialize socket connection
    const socketInstance = io("http://localhost:3000", {
      autoConnect: true
    });

    // setSocket(socketInstance);
    socketRef.current = socketInstance;

    socketInstance.on("connect", () => {
      console.log("Connected to server");
      setIsConnected(true);
      socketInstance.emit("get-objects");
    });

    socketInstance.on("disconnect", () => {
      console.log("Disconnected from server");
      setIsConnected(false);
    });

    socketInstance.on("object-availability", availability => {
      console.log("Object availability updated:", availability);
      setObjects(availability);
    });

    socketInstance.on("user-joined", data => {
      console.log("User joined object:", data);
    });

    socketInstance.on("user-left", data => {
      console.log("User left object:", data);
    });

    socketInstance.on("object-message", message => {
      console.log("Message from object:", message);
      // Dispatch custom event for components to listen to
      window.dispatchEvent(new CustomEvent("object-message", { detail: message }));
    });

    socketInstance.on("removed-from-object", data => {
      console.log("Removed from object:", data);
      setCurrentObject(null);
      // Dispatch custom event for UI notification
      window.dispatchEvent(new CustomEvent("removed-from-object", { detail: data }));
    });

    return () => {
      socketInstance.disconnect();
    };
  }, []);

  const joinObject = async objectId => {
    return new Promise(resolve => {
      if (!socketRef.current) {
        resolve({ success: false, error: "Socket not connected" });
        return;
      }

      socketRef.current.emit("join-object", objectId, response => {
        if (response.success) {
          setCurrentObject(objectId);
        }
        resolve(response);
      });
    });
  };

  const leaveObject = async () => {
    return new Promise(resolve => {
      if (!socketRef.current) {
        resolve({ success: false, error: "Socket not connected" });
        return;
      }

      socketRef.current.emit("leave-object", response => {
        if (response.success) {
          setCurrentObject(null);
        }
        resolve(response);
      });
    });
  };

  const sendToObject = data => {
    if (!socketRef.current || !currentObject) {
      console.error("Cannot send message: not in an object");
      return;
    }
    socketRef.current.emit("object-message", data);
  };

  const getSocket = () => socketRef.current;

  return (
    <ObjectContext.Provider
      value={{
        getSocket,
        objects,
        currentObject,
        isConnected,
        joinObject,
        leaveObject,
        sendToObject
      }}
    >
      {children}
    </ObjectContext.Provider>
  );
}
