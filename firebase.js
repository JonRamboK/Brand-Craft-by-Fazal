// Paste your config: Firebase console > Project settings > Your apps > Web
const firebaseConfig = { apiKey: "PASTE_API_KEY", authDomain: "PASTE.firebaseapp.com", projectId: "PASTE_PROJECT_ID", appId: "PASTE_APP_ID" };

const $ = id => document.getElementById(id);
const V = "https://www.gstatic.com/firebasejs/10.12.2/";
let fs, db;
const ready = (async () => {
  if (firebaseConfig.apiKey.startsWith("PASTE")) return false;
  const { initializeApp } = await import(V + "firebase-app.js");
  fs = await import(V + "firebase-firestore.js");
  db = fs.getFirestore(initializeApp(firebaseConfig));
  return true;
})().catch(() => false);
const add = (col, data) => fs.addDoc(fs.collection(db, col), { ...data, createdAt: fs.serverTimestamp() });

// Save each quote request (WhatsApp opens from index.html)
$("quote")?.addEventListener("submit", async () => {
  const lead = { name: $("qName").value.trim().slice(0, 80), service: $("qService").value,
    phone: $("qPhone").value.trim().slice(0, 20), budget: $("qBudget").value.trim().slice(0, 40),
    details: $("qMsg").value.trim().slice(0, 2000) };
  if (await ready) add("leads", lead).catch(console.error);
});

$("rform").addEventListener("submit", async e => {
  e.preventDefault();
  if (!(await ready)) return ($("rMsg").textContent = "Ratings are not connected yet.");
  try {
    const ref = fs.doc(fs.collection(db, "reviews")), batch = fs.writeBatch(db);
    batch.set(ref, { name: $("rName").value.trim(), stars: +$("rStars").value, text: $("rText").value.trim(), approved: false, createdAt: fs.serverTimestamp() });
    // Email goes in a separate private collection, with the same ID as the review
    batch.set(fs.doc(db, "reviewEmails", ref.id), { email: $("rEmail").value.trim(), createdAt: fs.serverTimestamp() });
    await batch.commit();
    e.target.reset();
    $("rMsg").textContent = "Thank you. Your rating will show after approval.";
  } catch { $("rMsg").textContent = "Could not send. Please try again."; }
});

if (await ready) {
  const snap = await fs.getDocs(fs.query(fs.collection(db, "reviews"), fs.where("approved", "==", true)));
  let total = 0;
  snap.forEach(d => {
    const r = d.data(), q = document.createElement("blockquote"), b = document.createElement("b"), p = document.createElement("p"), c = document.createElement("cite");
    total += r.stars;
    b.textContent = "★".repeat(r.stars); p.textContent = r.text; c.textContent = r.name;
    q.append(b, p, c); $("revs").append(q);
  });
  if (snap.size) $("avg").textContent = `${(total / snap.size).toFixed(1)} out of 5, from ${snap.size} rating(s)`;
}
