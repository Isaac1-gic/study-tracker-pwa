/* -------------------------------------------------------------------------- */
/* FIREBASE REALTIME DATABASE                                                 */
/* -------------------------------------------------------------------------- */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-analytics.js";
import {
    getDatabase,
    ref,
    get,
    set,
    update,
    remove,
    push,
    onValue,
    onChildAdded,
    onChildChanged,
    onChildRemoved,
    off
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBlVqtQ_DrUi45D6VeqUiGgirRqg5QrllE",
  authDomain: "ailab-476402.firebaseapp.com",
  databaseURL: "https://ailab-476402-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "ailab-476402",
  storageBucket: "ailab-476402.firebasestorage.app",
  messagingSenderId: "1017848641533",
  appId: "1:1017848641533:web:badf17af52339fdbc3cb94",
  measurementId: "G-GH51MRG3PT"
};

const firebaseApp = initializeApp(firebaseConfig);
const analytics = getAnalytics(firebaseApp);
const database = getDatabase(firebaseApp);

/**
 * One place for all Firebase Realtime Database operations.
 * Use paths such as "users/USER_ID/profile" or "groupChats".
 */
class RealtimeDatabaseService {
    constructor(databaseInstance) {
        this.database = databaseInstance;
        this.listeners = new Map();
    }

    createRef(path) {
        return ref(this.database, path);
    }

    async read(path) {
        const snapshot = await get(this.createRef(path));
        return snapshot.exists() ? snapshot.val() : null;
    }

    async write(path, value) {
        return set(this.createRef(path), value);
    }

    async update(path, changes) {
        return update(this.createRef(path), changes);
    }

    async delete(path) {
        return remove(this.createRef(path));
    }

    async push(path, value) {
        const newItemRef = push(this.createRef(path));
        await set(newItemRef, value);
        return newItemRef.key;
    }

    /**
     * Listen for: "value", "child_added", "child_changed", or "child_removed".
     * A listener with the same ID is replaced, preventing duplicate subscriptions.
     */
    listen(path, eventName, callback, listenerId = `${path}:${eventName}`) {
        const eventHandlers = {
            value: onValue,
            child_added: onChildAdded,
            child_changed: onChildChanged,
            child_removed: onChildRemoved
        };
        const subscribe = eventHandlers[eventName];

        if (!subscribe) {
            throw new Error(`Unsupported Realtime Database event: ${eventName}`);
        }

        this.stopListening(listenerId);

        const unsubscribe = subscribe(
            this.createRef(path),
            snapshot => callback(snapshot.val(), snapshot.key, snapshot)
        );

        this.listeners.set(listenerId, unsubscribe);
        return () => this.stopListening(listenerId);
    }

    stopListening(listenerId) {
        const unsubscribe = this.listeners.get(listenerId);
        if (!unsubscribe) return;

        unsubscribe();
        this.listeners.delete(listenerId);
    }

    stopAllListeners() {
        for (const listenerId of [...this.listeners.keys()]) {
            this.stopListening(listenerId);
        }
    }
}

/** Handles the app's group-chat path without exposing Firebase SDK calls. */
class GroupChatService {
    constructor(databaseService, path = "groupChats") {
        this.database = databaseService;
        this.path = path;
        this.unsubscribe = null;
    }

    start(onMessage) {
        this.stop();
        this.unsubscribe = this.database.listen(
            this.path,
            "child_added",
            message => onMessage(message),
            "group-chat-feed"
        );
    }

    stop() {
        if (!this.unsubscribe) return;
        this.unsubscribe();
        this.unsubscribe = null;
    }

    send(message) {
        return this.database.push(this.path, message);
    }
}

const realtimeDB = new RealtimeDatabaseService(database);
const groupChat = new GroupChatService(realtimeDB);

// Preferred entry point for new database features.
window.realtimeDB = realtimeDB;
window.groupChat = groupChat;
// Backwards-compatible aliases for any older script that still uses the raw SDK.
window.database = database;
window.ref = ref;
window.push = push;
window.onChildAdded = onChildAdded;
window.off = off;
