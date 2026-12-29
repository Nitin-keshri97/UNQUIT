import { initializeApp } from "firebase/app";
import { getAuth, signInAnonymously } from "firebase/auth";
import {
  collection,
  setDoc,
  deleteDoc,
  doc,
  getFirestore,
  onSnapshot,
  writeBatch,
  deleteField,
  runTransaction,
  updateDoc,
} from "firebase/firestore";
import type { Squad, Encouragement } from "./social";
const env = import.meta.env;
const app = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID,
});
const db = getFirestore(app),
  auth = getAuth(app);
export async function connect(
  change: (s: Squad | null) => void,
  error: (reason: unknown) => void,
) {
  await auth.authStateReady();
  const uid = (auth.currentUser ?? (await signInAnonymously(auth)).user).uid;
  const self = doc(db, "users", uid);
  let stop = () => {};
  const unsubscribe = onSnapshot(
    self,
    { includeMetadataChanges: true },
    (s) => {
      if (s.metadata.hasPendingWrites || s.metadata.fromCache) return;
      stop();
      const code = s.data()?.code;
      if (!code) {
        change(null);
        return;
      }
      const team = doc(db, "squads", code);
      let members: Squad["members"] = {},
        events: RewardEvent[] = [];
      function render() {
        if (members[uid]) change({ uid, code, members, events });
      }
      const failed = (reason: unknown) => {
        change(null);
        error(reason);
      };
      const a = onSnapshot(
        team,
        (t) => {
          members = t.data()?.members ?? {};
          render();
        },
        failed,
      );
      const b = onSnapshot(
        collection(team, "events"),
        (e) => {
          events = e.docs.map((d) => d.data() as RewardEvent);
          render();
        },
        failed,
      );
      stop = () => {
        a();
        b();
      };
    },
    (reason) => {
      change(null);
      error(reason);
    },
  );
  return {
    uid,
    async privateCopy(payload: string | null) {
      if (auth.currentUser?.uid !== uid) throw Error("Identity changed");
      const ref = doc(db, "users", uid, "private", "journey");
      if (payload === null) return deleteDoc(ref);
      return setDoc(ref, { owner: uid, version: 1, payload });
    },
    close: () => {
      unsubscribe();
      stop();
    },
    async join(name: string, invite?: string) {
      const code =
        invite ||
        crypto.randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase();
      const batch = writeBatch(db),
        team = doc(db, "squads", code),
        member = { name, reaction: "" };
      if (invite) batch.update(team, { ["members." + uid]: member });
      else batch.set(team, { members: { [uid]: member } });
      batch.set(self, { code });
      await batch.commit();
      sessionStorage.removeItem("invite");
    },
    async leave(code: string) {
      const b = writeBatch(db);
      b.update(doc(db, "squads", code), { ["members." + uid]: deleteField() });
      b.delete(self);
      await b.commit();
    },
    async react(code: string, reaction: Encouragement) {
      await updateDoc(doc(db, "squads", code), {
        ["members." + uid + ".reaction"]: reaction,
      });
    },
    async reward(code: string, date: string) {
      const lock = doc(db, "users", uid, "rewards", date);
      await runTransaction(db, async (t) => {
        if ((await t.get(lock)).exists()) return;
        t.set(lock, { code });
        t.set(doc(db, "squads", code, "events", uid + "_" + date), {
          uid,
          date,
        });
      });
    },
  };
}
export type RewardEvent = { uid: string; date: string };
