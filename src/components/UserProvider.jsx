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

    // function onFooEvent(value) {
    //   setFooEvents(previous => [...previous, value]);
    // }

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    // socket.on("foo", onFooEvent);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      // socket.off("foo", onFooEvent);
    };
  }, []);

  return <UserContext.Provider value={{ connected }}>{children}</UserContext.Provider>;
};

export default UserProvider;
