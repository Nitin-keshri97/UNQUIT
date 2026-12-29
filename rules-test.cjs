// Requires the local Firestore emulator with firestore.rules loaded on port 39461.
const { initializeApp } = require("firebase/app");
const {
  connectFirestoreEmulator,
  getFirestore,
  doc,
  writeBatch,
  setDoc,
  getDoc,
  updateDoc,
  terminate,
  deleteField,
} = require("firebase/firestore");
const assert = require("node:assert/strict");
const code = require("crypto").randomBytes(6).toString("hex").toUpperCase();
const clients = Array.from({ length: 7 }, (_, i) => {
  const uid = "tester" + i + code;
  const db = getFirestore(initializeApp({ projectId: "demo-unquit" }, uid));
  connectFirestoreEmulator(
    db,
    "127.0.0.1",
    39461,
    i === 6 ? {} : { mockUserToken: { sub: uid } },
  );
  const team = doc(db, "squads", code),
    self = doc(db, "users", uid);
  return {
    db,
    uid,
    team,
    self,
    join(create = false) {
      const b = writeBatch(db),
        member = { name: "Test", reaction: "" };
      if (create) b.set(team, { members: { [uid]: member } });
      else b.update(team, { ["members." + uid]: member });
      b.set(self, { code });
      return b.commit();
    },
  };
});
const denied = (p) => assert.rejects(p, (e) => e.code === "permission-denied");
async function run() {
  const [a, b, c, d, e, f, guest] = clients;
  const own = doc(a.self, "private", "journey"),
    foreign = doc(b.db, "users", a.uid, "private", "journey");
  const payload = {
    owner: a.uid,
    version: 1,
    payload: JSON.stringify({ history: [], memory: { turns: [] } }),
  };
  await setDoc(own, payload);
  assert.deepEqual((await getDoc(own)).data(), payload);
  await denied(getDoc(foreign));
  await denied(setDoc(foreign, payload));
  await denied(setDoc(own, { ...payload, xp: 100 }));
  await denied(setDoc(own, { ...payload, owner: b.uid }));
  await denied(getDoc(doc(guest.db, "users", a.uid, "private", "journey")));
  console.log(
    "Owner-only private workout, memory and conversation snapshot checks passed",
  );
  await a.join(true);
  await denied(getDoc(b.team));
  await denied(getDoc(guest.team));
  await b.join();
  await updateDoc(b.team, {
    ["members." + b.uid + ".reaction"]: "Keep going!",
  });
  assert.equal(
    (await getDoc(a.team)).data().members[b.uid].reaction,
    "Keep going!",
  );
  await denied(updateDoc(a.team, { xp: 10000 }));
  await denied(
    updateDoc(a.team, { ["members." + b.uid + ".reaction"]: "Proud of us!" }),
  );
  await denied(
    updateDoc(a.team, { ["members." + a.uid + ".reaction"]: "free text" }),
  );
  const date = new Date().toISOString().slice(0, 10);
  const event = doc(a.team, "events", a.uid + "_" + date);
  const reward = () =>
    writeBatch(a.db)
      .set(doc(a.self, "rewards", date), { code })
      .set(event, { uid: a.uid, date })
      .commit();
  await denied(setDoc(event, { uid: a.uid, date }));
  await reward();
  await denied(reward());
  await denied(getDoc(doc(c.team, "events", event.id)));
  assert.equal(
    (await getDoc(doc(b.team, "events", event.id))).data().date,
    date,
  );
  for (const user of [c, d, e]) await user.join();
  await denied(f.join());
  await writeBatch(b.db)
    .update(b.team, { ["members." + b.uid]: deleteField() })
    .delete(b.self)
    .commit();
  await denied(getDoc(b.team));
  console.log(
    "Emulator membership, reactions, privacy, capacity, event lock, XP and leave checks passed",
  );
}
run()
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(() => Promise.all(clients.map((c) => terminate(c.db))));
