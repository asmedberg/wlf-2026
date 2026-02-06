import { createServer } from "http";
import next from "next";
import { Server } from "socket.io";
import { appendFileSync } from "fs";
import { join } from "path";

const port = parseInt(process.env.HOST_PORT || "3000", 10);
const dev = process.env.NODE_ENV !== "production";
const app = next({ dev });
const handler = app.getRequestHandler();

// Submission queue management
const submissions = new Map(); // submissionId -> submission data
const userSubmissions = new Map(); // socketId -> submissionId
let submissionCounter = 0;

// Configuration
const AVERAGE_PLAYING_TIME_MS = 30000; // 30 seconds per submission (adjust based on your needs)
// IMPORTANT: Update this value based on how long TouchDesigner typically takes to process each submission
// This is used to calculate estimated wait times for users in the queue

// Object state management
const TOTAL_OBJECTS = 10;
const objectState = {};

// Initialize objects
for (let i = 1; i <= TOTAL_OBJECTS; i++) {
  objectState[`object${i}`] = {
    running: false,
    touchDesignerConnected: false
  };
}

// Analytics logging
const ANALYTICS_FILE = join(process.cwd(), "analytics", "analytics.json");

function logAnalyticsEvent(eventType, data) {
  const event = {
    timestamp: new Date().toISOString(),
    type: eventType,
    ...data
  };

  try {
    // Append as JSON Lines format (one JSON object per line)
    appendFileSync(ANALYTICS_FILE, JSON.stringify(event) + "\n");
  } catch (error) {
    console.error("Failed to write analytics:", error);
  }
}

app.prepare().then(() => {
  const httpServer = createServer(handler);

  // allowEIO3 is required for TouchDesigner compatibility
  const io = new Server(httpServer, {
    allowEIO3: true,
    cors: {
      origin: process.env.NEXT_PUBLIC_SOCKET_URL || `http://localhost:${port}`,
      methods: ["GET", "POST"]
    }
  });

  // Helper function to generate unique submission ID
  function generateSubmissionId() {
    submissionCounter++;
    return `SUB_${Date.now()}_${submissionCounter}`;
  }

  // Helper function to get queue position
  function getQueuePosition(submissionId) {
    const waitingSubmissions = Array.from(submissions.values())
      .filter(sub => sub.status === "waiting")
      .sort((a, b) => a.timestamp - b.timestamp);

    const position = waitingSubmissions.findIndex(sub => sub.id === submissionId);
    return position >= 0 ? position + 1 : null;
  }

  // Helper function to calculate estimated wait time
  function getEstimatedWaitTime(submissionId) {
    const position = getQueuePosition(submissionId);
    if (!position) {
      return 0; // Not in queue
    }

    // Position 1 = next in line = wait for current player (31s)
    // Position 2 = 2 people ahead = 62s, etc.
    const peopleAhead = position;
    const estimatedMs = peopleAhead * AVERAGE_PLAYING_TIME_MS;

    return Math.ceil(estimatedMs / 1000); // Return in seconds
  }

  // Helper function to broadcast queue updates to all waiting users
  function broadcastQueueUpdates() {
    for (const [submissionId, submission] of submissions.entries()) {
      if (submission.socketId && submission.status === "waiting") {
        const userSocket = io.sockets.sockets.get(submission.socketId);
        if (userSocket) {
          userSocket.emit("queue-update", {
            submissionId,
            position: getQueuePosition(submissionId),
            status: submission.status,
            estimatedWaitTime: getEstimatedWaitTime(submissionId),
            totalWaiting: Array.from(submissions.values()).filter(s => s.status === "waiting").length
          });
        }
      }
    }
  }

  // Helper function to get current object availability
  function getObjectAvailability() {
    const availability = {};
    for (const [objectId, state] of Object.entries(objectState)) {
      availability[objectId] = {
        running: state.running,
        available: !state.running && state.touchDesignerConnected
      };
    }
    return availability;
  }

  // Broadcast object availability to all clients
  function broadcastObjectAvailability() {
    io.emit("object-availability", getObjectAvailability());
  }

  // Check if TouchDesigner is connected
  function isTouchDesignerConnected() {
    const tdSockets = Array.from(io.sockets.sockets.values()).filter(s => s.data.isTouchDesigner);
    return tdSockets.length > 0;
  }

  io.on("connection", socket => {
    console.log("a user connected", socket.id);

    /*******************************
     * Object Section
     *******************************/
    // Handle TouchDesigner connection
    socket.on("register-touchdesigner", () => {
      console.log("TouchDesigner registered:", socket.id);
      socket.data.isTouchDesigner = true;

      // Mark all objects as TouchDesigner connected
      for (let i = 1; i <= TOTAL_OBJECTS; i++) {
        const objectId = `object${i}`;
        objectState[objectId].touchDesignerConnected = true;
      }

      // Send confirmation to TouchDesigner
      socket.emit("touchdesigner-registered", {
        objects: Object.keys(objectState)
      });

      broadcastObjectAvailability();
    });

    // Handle regular user requesting object list
    socket.on("get-objects", () => {
      socket.emit("object-availability", getObjectAvailability());
    });

    // Handle checking if TouchDesigner is connected
    socket.on("check-touchdesigner", callback => {
      callback({ connected: isTouchDesignerConnected() });
    });

    // Handle user clicking an object button
    socket.on("trigger-object", (objectId, callback) => {
      // Validate object exists
      if (!objectState[objectId]) {
        return callback({ success: false, error: "Object does not exist" });
      }

      // Check if object is already running
      if (objectState[objectId].running) {
        return callback({ success: false, error: "Object is already running" });
      }

      // Check if TouchDesigner is connected
      if (!objectState[objectId].touchDesignerConnected) {
        return callback({ success: false, error: "TouchDesigner not connected" });
      }

      // Set object to running
      objectState[objectId].running = true;

      console.log(`User ${socket.id} triggered ${objectId}`);

      // Log analytics event
      logAnalyticsEvent("object_triggered", {
        objectId,
        userId: socket.id
      });

      // Notify the user
      callback({ success: true, objectId });

      // Notify TouchDesigner to start the object
      io.emit("object-triggered", {
        objectId,
        userId: socket.id
      });

      // Broadcast updated availability
      broadcastObjectAvailability();
    });

    // Handle TouchDesigner signaling object has stopped
    socket.on("object-stopped", objectId => {
      // Verify this is TouchDesigner
      if (!socket.data.isTouchDesigner) {
        return socket.emit("error", { message: "Unauthorized" });
      }

      // Validate object exists
      if (!objectState[objectId]) {
        return socket.emit("error", { message: "Object does not exist" });
      }

      // Set object to not running
      objectState[objectId].running = false;

      console.log(`TouchDesigner stopped ${objectId}`);

      // Notify TouchDesigner of successful update
      socket.emit("object-stopped-confirmed", { objectId });

      // Broadcast updated availability
      broadcastObjectAvailability();
    });

    /*******************************
     * AI Section
     *******************************/

    // Handle initial form submission (questions)
    socket.on("submit-questions", (answers, callback) => {
      const submissionId = generateSubmissionId();

      // Create submission entry
      const submission = {
        id: submissionId,
        socketId: socket.id,
        answers,
        name: null,
        status: "pending-name", // waiting for name submission
        timestamp: Date.now(),
        nameTimeout: null // Track timeout
      };

      submissions.set(submissionId, submission);
      userSubmissions.set(socket.id, submissionId);

      console.log(`Questions submitted: ${submissionId}`);

      // Send answers to TouchDesigner immediately
      const touchDesignerSockets = Array.from(io.sockets.sockets.values()).filter(s => s.data.isTouchDesigner);

      if (touchDesignerSockets.length > 0) {
        touchDesignerSockets.forEach(tdSocket => {
          tdSocket.emit("answers-submitted", {
            id: submissionId,
            answers: submission.answers,
            timestamp: submission.timestamp
          });
        });
      }

      // Set 30-second timeout for name submission
      const timeout = setTimeout(() => {
        const sub = submissions.get(submissionId);
        if (sub && sub.status === "pending-name") {
          console.log(`Name timeout for submission: ${submissionId}`);

          // Notify the user
          const userSocket = io.sockets.sockets.get(sub.socketId);
          if (userSocket) {
            userSocket.emit("name-timeout", { submissionId });
          }

          // Remove submission
          submissions.delete(submissionId);
          userSubmissions.delete(sub.socketId);
        }
      }, 30000); // 30 seconds

      submission.nameTimeout = timeout;

      callback({ success: true, submissionId });
    });

    // Handle name submission
    socket.on("submit-name", (data, callback) => {
      const { submissionId, name } = data;

      // Validate submission exists
      const submission = submissions.get(submissionId);
      if (!submission) {
        return callback({ success: false, error: "Submission not found" });
      }

      // Validate it's the same user
      if (submission.socketId !== socket.id) {
        return callback({ success: false, error: "Unauthorized" });
      }

      // Clear the timeout since name was submitted in time
      if (submission.nameTimeout) {
        clearTimeout(submission.nameTimeout);
        submission.nameTimeout = null;
      }

      // Update submission with name and set to waiting
      submission.name = name;
      submission.status = "waiting";
      submission.timestamp = Date.now();
      submissions.set(submissionId, submission);

      console.log(`Name submitted for ${submissionId}: ${name}`);

      // Log analytics event
      logAnalyticsEvent("ai_experience_completed", {
        submissionId,
        userId: socket.id,
        name
      });

      // Send name to TouchDesigner
      const touchDesignerSockets = Array.from(io.sockets.sockets.values()).filter(s => s.data.isTouchDesigner);

      if (touchDesignerSockets.length > 0) {
        touchDesignerSockets.forEach(tdSocket => {
          tdSocket.emit("name-submitted", {
            id: submissionId,
            name: submission.name,
            timestamp: submission.timestamp
          });
        });
      }

      const position = getQueuePosition(submissionId);

      callback({
        success: true,
        submissionId,
        position,
        estimatedWaitTime: getEstimatedWaitTime(submissionId),
        status: "waiting"
      });

      // Broadcast queue updates to all waiting users
      broadcastQueueUpdates();
    });

    // Handle TouchDesigner updating submission status
    socket.on("update-submission-status", data => {
      // Verify this is TouchDesigner
      if (!socket.data.isTouchDesigner) {
        return socket.emit("error", { message: "Unauthorized" });
      }

      const { submissionId, status } = data; // status: 'waiting', 'displaying', 'completed'

      const submission = submissions.get(submissionId);
      if (!submission) {
        return socket.emit("error", { message: "Submission not found" });
      }

      console.log(`Updating ${submissionId} status: ${submission.status} -> ${status}`);

      submission.status = status;
      submissions.set(submissionId, submission);

      // Notify the user
      const userSocket = io.sockets.sockets.get(submission.socketId);
      if (userSocket) {
        const position = status === "waiting" ? getQueuePosition(submissionId) : null;
        const estimatedWaitTime = status === "waiting" ? getEstimatedWaitTime(submissionId) : null;

        userSocket.emit("status-update", {
          submissionId,
          status,
          position,
          estimatedWaitTime
        });
      }

      // If status changed to displaying or completed, update queue for waiting users
      if (status === "displaying" || status === "completed") {
        broadcastQueueUpdates();
      }

      // Confirm to TouchDesigner
      socket.emit("status-update-confirmed", { submissionId, status });
    });

    // Handle TouchDesigner requesting all submissions
    socket.on("get-all-submissions", () => {
      if (!socket.data.isTouchDesigner) {
        return socket.emit("error", { message: "Unauthorized" });
      }

      const allSubmissions = Array.from(submissions.values())
        .filter(sub => sub.status !== "pending-name")
        .map(sub => ({
          id: sub.id,
          name: sub.name,
          answers: sub.answers,
          status: sub.status,
          timestamp: sub.timestamp
        }));

      socket.emit("all-submissions", allSubmissions);
    });

    // Handle user requesting their queue status
    socket.on("get-queue-status", (submissionId, callback) => {
      const submission = submissions.get(submissionId);

      if (!submission) {
        return callback({ success: false, error: "Submission not found" });
      }

      const position = submission.status === "waiting" ? getQueuePosition(submissionId) : null;
      const estimatedWaitTime = submission.status === "waiting" ? getEstimatedWaitTime(submissionId) : null;

      callback({
        success: true,
        submissionId,
        status: submission.status,
        position,
        estimatedWaitTime,
        name: submission.name
      });
    });

    socket.on("disconnect", reason => {
      console.log("a user disconnected", socket.id, reason);

      // If TouchDesigner disconnected
      if (socket.data.isTouchDesigner) {
        console.log("TouchDesigner disconnected");

        // Mark all objects as TouchDesigner disconnected
        for (const objectId of Object.keys(objectState)) {
          objectState[objectId].touchDesignerConnected = false;
          objectState[objectId].running = false;
        }

        // Clear all submissions
        console.log(`Clearing ${submissions.size} submissions due to TouchDesigner disconnect`);

        // Notify all users with active submissions
        for (const [submissionId, submission] of submissions.entries()) {
          if (submission.socketId) {
            const userSocket = io.sockets.sockets.get(submission.socketId);
            if (userSocket) {
              userSocket.emit("submission-cleared", {
                submissionId,
                reason: "TouchDesigner disconnected"
              });
            }
          }

          // Clear any pending timeouts
          if (submission.nameTimeout) {
            clearTimeout(submission.nameTimeout);
          }
        }

        // Clear the submission maps
        submissions.clear();
        userSubmissions.clear();

        broadcastObjectAvailability();
        return;
      }

      const submissionId = userSubmissions.get(socket.id);
      if (submissionId) {
        const submission = submissions.get(submissionId);
        if (submission && submission.status === "pending-name") {
          // Clear timeout for incomplete submissions
          if (submission.nameTimeout) {
            clearTimeout(submission.nameTimeout);
          }

          // Remove incomplete submissions
          submissions.delete(submissionId);
          userSubmissions.delete(socket.id);
          console.log(`Removed incomplete submission: ${submissionId}`);
        }
      }
    });
  });

  httpServer
    .once("error", err => {
      console.error(err);
      process.exit(1);
    })
    .listen(port, () => {
      console.log(`> Ready on ${process.env.NEXT_PUBLIC_SOCKET_URL || `http://localhost:${port}`}`);
    });

  console.log(
    `> Server listening at ${process.env.NEXT_PUBLIC_SOCKET_URL || `http://localhost:${port}`} as ${dev ? "development" : process.env.NODE_ENV}`
  );
});

// // Optional: Clean up old completed submissions periodically
// setInterval(() => {
//   const oneHourAgo = Date.now() - (60 * 60 * 1000);
//   for (const [submissionId, submission] of submissions.entries()) {
//     if (submission.status === 'completed' && submission.timestamp < oneHourAgo) {
//       submissions.delete(submissionId);
//       console.log(`Cleaned up old submission: ${submissionId}`);
//     }
//   }
// }, 5 * 60 * 1000); // Run every 5 minutes
