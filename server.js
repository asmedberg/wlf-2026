import { createServer } from "http";
import next from "next";
import { Server } from "socket.io";

// const hostname = "localhost";
const port = parseInt(process.env.HOST_PORT || "3000", 10);
const dev = process.env.NODE_ENV !== "production";
const app = next({ dev });
const handler = app.getRequestHandler();

// Submission queue management
const submissions = new Map(); // submissionId -> submission data
const userSubmissions = new Map(); // socketId -> submissionId
let submissionCounter = 0;

// Configuration
const AVERAGE_PROCESSING_TIME_MS = 120000; // 2 minutes per submission (adjust based on your needs)
// IMPORTANT: Update this value based on how long TouchDesigner typically takes to process each submission
// This is used to calculate estimated wait times for users in the queue

// Object state management
const TOTAL_OBJECTS = 10;
const objectState = {};
const objects = new Map();

// Initialize objects
for (let i = 1; i <= TOTAL_OBJECTS; i++) {
  objectState[`object${i}`] = {
    occupied: false,
    userId: null,
    touchDesignerConnected: false
  };
}

app.prepare().then(() => {
  const httpServer = createServer(handler);

  // allowEIO3 is required for TouchDesinger compatibility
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
    if (!position || position === 1) {
      return 0; // No wait if you're first or not in queue
    }

    // Calculate based on people ahead in queue
    const peopleAhead = position - 1;
    const estimatedMs = peopleAhead * AVERAGE_PROCESSING_TIME_MS;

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
        occupied: state.occupied,
        available: !state.occupied && state.touchDesignerConnected
      };
    }
    return availability;
  }

  // Broadcast room availability to all clients
  function broadcastObjectAvailability() {
    io.emit("object-availability", getObjectAvailability());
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

      // Join all objects
      for (let i = 1; i <= TOTAL_OBJECTS; i++) {
        const objectId = `object${i}`;
        socket.join(objectId);
        objectState[objectId].touchDesignerConnected = true;
      }

      // Send confirmation to TouchDesigner
      socket.emit("touchdesigner-registered", {
        objects: Object.keys(objectState)
      });

      broadcastObjectAvailability();
    });

    // Handle regular user requesting room list
    socket.on("get-objects", () => {
      socket.emit("object-availability", getObjectAvailability());
    });

    // Handle user attempting to join an object
    socket.on("join-object", (objectId, callback) => {
      // Validate object exists
      if (!objectState[objectId]) {
        return callback({ success: false, error: "Object does not exist" });
      }

      // Check if user is already in an object
      if (objects.has(socket.id)) {
        return callback({ success: false, error: "You are already in an object" });
      }

      // Check if object is available
      if (objectState[objectId].occupied) {
        return callback({ success: false, error: "Object is occupied" });
      }

      // Check if TouchDesigner is connected to this object
      if (!objectState[objectId].touchDesignerConnected) {
        return callback({ success: false, error: "Object is not ready" });
      }

      // Join the object
      socket.join(objectId);
      objectState[objectId].occupied = true;
      objectState[objectId].userId = socket.id;
      objects.set(socket.id, objectId);

      console.log(`User ${socket.id} joined ${objectId}`);

      // Notify the user
      callback({ success: true, objectId });

      // Notify TouchDesigner about new user in object
      io.to(objectId).emit("user-joined", {
        objectId,
        userId: socket.id
      });

      // Broadcast updated availability
      broadcastObjectAvailability();
    });

    // Handle user leaving a object
    socket.on("leave-object", callback => {
      const objectId = objects.get(socket.id);

      if (!objectId) {
        return callback && callback({ success: false, error: "Not in an object" });
      }

      // Leave the object
      socket.leave(objectId);
      objectState[objectId].occupied = false;
      objectState[objectId].userId = null;
      objects.delete(socket.id);

      console.log(`User ${socket.id} left ${objectId}`);

      // Notify the user
      callback && callback({ success: true });

      // Notify TouchDesigner about user leaving
      io.to(objectId).emit("user-left", {
        objectId,
        userId: socket.id
      });

      // Broadcast updated availability
      broadcastObjectAvailability();
    });

    // Handle messages from user to their object (including TouchDesigner)
    socket.on("user-message", () => {
      const objectId = objects.get(socket.id);

      if (!objectId) {
        return socket.emit("error", { message: "Not in an object" });
      }

      console.log("Message sent from user " + socket.id);

      // Broadcast to everyone in the object except sender
      socket.to(objectId).emit("user-message", {
        objectId,
        userId: socket.id
      });
    });

    // Handle TouchDesigner object initiating and sending message to user
    socket.on("object-message", objectId => {
      // Verify this is TouchDesigner
      if (!socket.data.isTouchDesigner) {
        return socket.emit("error", { message: "Unauthhorized" });
      }

      // Verify object exists
      if (!objectState[objectId]) {
        return socket.emit("error", { message: "Object does not exist" });
      }

      const userId = objectState[objectId].userId;

      // Check if there's a user in the object
      if (!userId || !objectState[objectId].occupied) {
        return socket.emit("error", { message: "No user in object" });
      }

      // Get the user's socket
      const userSocket = io.sockets.sockets.get(userId);

      if (userSocket) {
        console.log(`TouchDesigner ${objectId} started running by ${userId}`);

        // Notify the user they were removed (task completed)
        userSocket.emit("object-running", {
          message: "Running"
        });
      }
    });

    // Handle TouchDesigner completing a task and removing user from object
    socket.on("complete-and-remove-user", objectId => {
      // Verify this is TouchDesigner
      if (!socket.data.isTouchDesigner) {
        return socket.emit("error", { message: "Unauthorized" });
      }

      // Verify object exists
      if (!objectState[objectId]) {
        return socket.emit("error", { message: "Object does not exist" });
      }

      const userId = objectState[objectId].userId;

      // Check if there's a user in the object
      if (!userId || !objectState[objectId].occupied) {
        return socket.emit("error", { message: "No user in object" });
      }

      // Get the user's socket
      const userSocket = io.sockets.sockets.get(userId);

      if (userSocket) {
        // Remove user from object
        userSocket.leave(objectId);
        objectState[objectId].occupied = false;
        objectState[objectId].userId = null;
        objects.delete(userId);

        console.log(`TouchDesigner removed user ${userId} from ${objectId}`);

        // Notify the user they were removed (task completed)
        userSocket.emit("removed-from-object", {
          objectId,
          reason: "task-completed"
        });

        // Notify TouchDesigner of successful removal
        socket.emit("user-removed-success", {
          objectId,
          userId
        });

        // Broadcast updated availability
        broadcastObjectAvailability();
      }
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
        timestamp: Date.now()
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

      // Update submission with name and set to waiting
      submission.name = name;
      submission.status = "waiting";
      submissions.set(submissionId, submission);

      console.log(`Name submitted for ${submissionId}: ${name}`);

      // Send name to TouchDesigner
      const touchDesignerSockets = Array.from(io.sockets.sockets.values()).filter(s => s.data.isTouchDesigner);

      if (touchDesignerSockets.length > 0) {
        touchDesignerSockets.forEach(tdSocket => {
          tdSocket.emit("name-submitted", {
            id: submissionId,
            name: submission.name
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

      const { submissionId, status } = data; // status: 'waiting', 'processing', 'completed'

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

      // If status changed to processing or completed, update queue for waiting users
      if (status === "processing" || status === "completed") {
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
      // delete user from map using user id
      // connectedUserMap.delete(connectedUserId);

      // If TouchDesigner disconnected
      if (socket.data.isTouchDesigner) {
        console.log("TouchDesigner disconnected");

        // Mark all objects as TouchDesigner disconnected
        for (const objectId of Object.keys(objectState)) {
          objectState[objectId].touchDesignerConnected = false;
        }

        broadcastObjectAvailability();
        return;
      }

      // If regular user disconnected, clean up their object
      const objectId = objects.get(socket.id);
      if (objectId) {
        objectState[objectId].occupied = false;
        objectState[objectId].userId = null;
        objects.delete(socket.id);

        // Notify TouchDesigner
        io.to(objectId).emit("user-left", {
          objectId,
          userId: socket.id
        });

        broadcastObjectAvailability();
      }

      const submissionId = userSubmissions.get(socket.id);
      if (submissionId) {
        const submission = submissions.get(submissionId);
        if (submission && submission.status === "pending-name") {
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
      // process.env.NEXT_PUBLIC_SOCKET_URL || `http://localhost:3000:${HOST_PORT}`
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
