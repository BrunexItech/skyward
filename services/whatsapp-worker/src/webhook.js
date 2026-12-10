"use strict";

/** Pushes events (inbound messages, connection status changes) to the
 * messaging microservice. Internal service-to-service call, authenticated
 * with a shared secret — this worker is never exposed publicly (nginx has
 * no location block for it, and docker-compose publishes no port for it),
 * but the secret is defense in depth in case that ever changes. */

const MESSAGING_URL = process.env.MESSAGING_INTERNAL_URL || "http://messaging:8000";
const SECRET = process.env.INTERNAL_SHARED_SECRET || "";

async function postToMessaging(path, body) {
  const url = `${MESSAGING_URL}${path}`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Internal-Secret": SECRET,
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      console.error(`[webhook] messaging service rejected ${path}: ${res.status} ${await res.text()}`);
    }
  } catch (exc) {
    console.error(`[webhook] failed to reach messaging service at ${url}:`, exc.message);
  }
}

function notifyMessage(workspaceId, message) {
  return postToMessaging("/messaging/whatsapp/webhook/message", {
    workspace_id: workspaceId,
    ...message,
  });
}

function notifyStatus(workspaceId, status, extra) {
  return postToMessaging("/messaging/whatsapp/webhook/status", {
    workspace_id: workspaceId,
    status,
    ...(extra || {}),
  });
}

function notifyHistory(workspaceId, messages) {
  return postToMessaging("/messaging/whatsapp/webhook/history", {
    workspace_id: workspaceId,
    messages,
  });
}

module.exports = { notifyMessage, notifyStatus, notifyHistory };
