const firebaseConfig = {
  apiKey: "AIzaSyDoMO1UsTuTdmN6uDwAlr1ljsBDZ9j-nWE",
  authDomain: "the-giving-tree-e31f8.firebaseapp.com",
  databaseURL: "https://the-giving-tree-e31f8-default-rtdb.firebaseio.com",
  projectId: "the-giving-tree-e31f8",
  storageBucket: "the-giving-tree-e31f8.firebasestorage.app",
  messagingSenderId: "127226633495",
  appId: "1:127226633495:web:e1c4a1dcf34e0477af2b52",
  measurementId: "G-8GQECPX6TF"
};

firebase.initializeApp(firebaseConfig);
const notebook = firebase.database().ref("gifts");

const FIRE = { x: 72, y: 66 };
const WIPE_TEST_GIFTS = false;

const GIFT_IMAGES = {
  "Green-Present.png": "gift1.png",
  "Red-Present.png": "gift2.png",
  "Blue-Present.png": "gift3.png",
  "gift1.png": "gift1.png",
  "gift2.png": "gift2.png",
  "gift3.png": "gift3.png"
};

const scene = document.getElementById("scene");
const giftCount = document.getElementById("giftCount");
const hangButton = document.getElementById("hangButton");
const writeBox = document.getElementById("writeBox");
const form = document.getElementById("form");
const formCancel = document.getElementById("formCancel");
const nameInput = document.getElementById("nameInput");
const messageInput = document.getElementById("messageInput");

const readBox = document.getElementById("readBox");
const readGift = document.getElementById("readGift");
const readMessage = document.getElementById("readMessage");
const readName = document.getElementById("readName");
const closeButton = document.getElementById("closeButton");

const todayKey = new Date().toISOString().slice(0, 10);
const claimedKey = "cabin_claimed_day";

if (WIPE_TEST_GIFTS) {
  Object.keys(localStorage).forEach((k) => {
    if (k.startsWith("cabin_gifts_") || k.startsWith("cabin_day_")) {
      localStorage.removeItem(k);
    }
  });
  localStorage.removeItem("gifts");
  localStorage.removeItem(claimedKey);
}

let gifts = [];

function alreadyLeftToday() {
  return localStorage.getItem(claimedKey) === todayKey;
}

function getBrightness(x, y) {
  const dist = Math.hypot(x - FIRE.x, y - FIRE.y);
  const glow = Math.max(0, 1 - dist / 55);
  return 0.65 + glow * 0.65;
}

function randomSpot() {
  const x = 28 + Math.random() * 46;
  const y = 76 + Math.random() * 14;
  return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
}

function syncButton() {
  hangButton.disabled = alreadyLeftToday();
}

function normalizePicture(value) {
  if (GIFT_IMAGES[value]) return GIFT_IMAGES[value];
  if (typeof value === "string" && /^gift[0-9]+\.png$/.test(value)) return value;
  return "gift2.png";
}

function render() {
  scene.querySelectorAll(".gift").forEach((el) => el.remove());
  syncButton();

  if (giftCount) {
    giftCount.textContent = gifts.length === 1 ? "1 gift" : gifts.length + " gifts";
  }

  for (let i = 0; i < gifts.length; i++) {
    const g = gifts[i];
    const picture = normalizePicture(g.picture || g.src);
    const brightness = getBrightness(g.x, g.y);

    const img = document.createElement("img");
    img.src = picture;
    img.alt = "gift";
    img.className = "gift";
    img.style.left = g.x + "%";
    img.style.top = g.y + "%";
    img.style.filter = "brightness(" + brightness.toFixed(2) + ")";
    img.style.zIndex = String(20 - i);

    if (g.x >= 50) {
      img.style.transform = "translate(-50%, -50%) scaleX(-1)";
    }

    img.onclick = function () {
      readGift.src = picture;
      readMessage.textContent = g.message;
      readName.textContent = "from " + g.name;
      readBox.showModal();
    };

    scene.appendChild(img);
  }
}

notebook.on("value", (snapshot) => {
  const raw = snapshot.val();
  if (!raw) {
    gifts = [];
    render();
    return;
  }

  gifts = Object.entries(raw)
    .reverse()
    .map(([id, value]) => ({ id, ...value }));

  render();
});

hangButton.onclick = function () {
  if (alreadyLeftToday()) return;
  form.reset();
  writeBox.showModal();
};

formCancel.onclick = function () {
  writeBox.close();
};

form.onsubmit = async function (e) {
  e.preventDefault();
  if (alreadyLeftToday()) return;

  const picked = document.querySelector('input[name="gift"]:checked');
  const spot = randomSpot();

  const newGift = {
    name: nameInput.value.trim().slice(0, 30),
    message: messageInput.value.trim().slice(0, 200),
    picture: normalizePicture(picked ? picked.value : "Red-Present.png"),
    x: spot.x,
    y: spot.y
  };

  try {
    await notebook.push(newGift);
    localStorage.setItem(claimedKey, todayKey);
    writeBox.close();
    syncButton();
  } catch (err) {
    console.error("Failed to save gift to Firebase:", err);
  }
};

closeButton.onclick = function () {
  readBox.close();
};

const snowCanvas = document.getElementById("snowCanvas");
const snowCtx = snowCanvas ? snowCanvas.getContext("2d") : null;
let flakes = [];

function resizeSnow() {
  if (!snowCanvas) return;
  snowCanvas.width = window.innerWidth;
  snowCanvas.height = window.innerHeight;
  const count = Math.min(340, Math.floor((window.innerWidth * window.innerHeight) / 4800));
  flakes = Array.from({ length: count }, () => ({
    x: Math.random() * snowCanvas.width,
    y: Math.random() * snowCanvas.height,
    size: 2 + Math.floor(Math.random() * 3),
    speedY: 0.7 + Math.random() * 1.4,
    drift: (Math.random() - 0.5) * 0.5
  }));
}

function tickSnow() {
  if (!snowCanvas || !snowCtx) return;
  snowCtx.clearRect(0, 0, snowCanvas.width, snowCanvas.height);
  snowCtx.fillStyle = "rgba(255, 255, 255, 0.9)";

  for (const f of flakes) {
    f.y += f.speedY;
    f.x += f.drift;
    if (f.y > snowCanvas.height) {
      f.y = -f.size;
      f.x = Math.random() * snowCanvas.width;
    }
    if (f.x < 0) f.x = snowCanvas.width;
    if (f.x > snowCanvas.width) f.x = 0;
    snowCtx.fillRect(Math.round(f.x), Math.round(f.y), f.size, f.size);
  }
  requestAnimationFrame(tickSnow);
}

resizeSnow();
window.addEventListener("resize", resizeSnow);
tickSnow();

render();