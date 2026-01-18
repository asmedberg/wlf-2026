"use client";
import { useState } from "react";
import { socket } from "@/lib/socketio/client";
import PromptForm from "./PromptForm";
import NameForm from "./NameForm";

export default function Experience() {
  const [promptSent, setPromptSent] = useState(false);
  const [nameSent, setNameSent] = useState(false);

  const handlePromptSubmit = e => {
    e.preventDefault();

    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData.entries());

    socket.emit("ai-prompt", data, res => {
      if (res.status === "ok") {
        setPromptSent(true);
      }
    });
  };

  const handleNameSubmit = value => {
    console.log(value);
    socket.emit("ai-name", value, res => {
      if (res.status === "ok") {
        setNameSent(true);
      }
    });
  };

  return (
    <>
      {!promptSent ? (
        <PromptForm onSubmit={handlePromptSubmit} />
      ) : !nameSent ? (
        <NameForm onSubmit={handleNameSubmit} />
      ) : (
        <p>Thanks!!!</p>
      )}
    </>
  );
}
