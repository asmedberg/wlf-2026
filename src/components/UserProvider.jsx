"use client";
import { createContext, useState, useEffect } from "react";
import { socket } from "@/lib/socketio/client";

const UserContext = createContext();

const UserProvider = ({ children }) => {
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    // no-op if the socket is already connected
    socket.connect();

    return () => {
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    function onConnect() {
      console.log("Socket ID connected: ", socket.id);
      setConnected(true);
    }

    function onDisconnect() {
      console.log("Socket ID disconnected: ", socket.id);
      setConnected(false);
    }

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
    };
  }, []);

  return <UserContext.Provider value={{ connected }}>{children}</UserContext.Provider>;
};

export default UserProvider;
