"use client";

export default function SessionTimeout() {
  return (
    <div className="flex items-center justify-center">
      <div className="text-center">
        <div className="text-6xl mb-6">⏱️</div>
        <h1 className="text-3xl font-bold mb-4 text-shadow-med">Session Timeout</h1>
        <p className="text-gray-300 mb-6 text-lg">
          Your session has expired due to inactivity.
          <br />
          Please try again.
        </p>
      </div>
    </div>
  );
}
