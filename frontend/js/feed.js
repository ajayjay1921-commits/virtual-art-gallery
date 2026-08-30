const token = localStorage.getItem("token");
if (!token) window.location.href = "index.html";

let socket;
if (typeof io !== "undefined") {
  socket = io("http://localhost:5000");

  const userId = localStorage.getItem("userId");
  if (userId) {
    socket.emit("join", userId);
  }
}

/* =========================
   LOGOUT
========================= */
function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("userId");
  window.location.href = "index.html";
}

/* =========================
   UPLOAD
========================= */
async function uploadArtwork() {
  try {
    const title = document.getElementById("title").value;
    const description = document.getElementById("description").value;
    const minBid = document.getElementById("minBid").value || 0;
    const image = document.getElementById("image").files[0];
    const forSale = document.getElementById("forSale").checked;
    const startTime = document.getElementById("uploadStartTime").value;
    const endTime = document.getElementById("uploadEndTime").value;
    const duration = document.getElementById("uploadDuration").value || 2;

    if (!image) return alert("Select an image");
    if (!title) return alert("Title required");

    if (forSale && (!startTime || !endTime)) {
      return alert("Select start and end time");
    }

    if (forSale && new Date(startTime) >= new Date(endTime)) {
      return alert("End time must be after start time");
    }

    const formData = new FormData();
    formData.append("title", title);
    formData.append("description", description);
    formData.append("minBid", minBid);
    formData.append("image", image);
    formData.append("forSale", forSale);
    formData.append("auctionStartTime", startTime);
    formData.append("auctionEndTime", endTime);
    formData.append("auctionDuration", duration);

    const res = await fetch("http://localhost:5000/api/artworks", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`
      },
      body: formData
    });

    const data = await res.json();

    if (res.ok) {
      alert("Artwork uploaded");
      loadArtworks();
    } else {
      alert(data.message || "Upload failed");
    }

  } catch (err) {
    console.error(err);
    alert("Server error");
  }
}

/* =========================
   LOAD ARTWORKS
========================= */
async function loadArtworks() {
  try {
    const res = await fetch("http://localhost:5000/api/artworks");
    const artworks = await res.json();

    const grid = document.getElementById("artGrid");
    grid.innerHTML = "";

    const myId = localStorage.getItem("userId");

    for (const art of artworks) {
      const div = document.createElement("div");
      div.className = "card";

      let bidSection = "";
      const now = new Date();

      if (art.forSale && !art.sold) {
        const start = new Date(art.auctionStartTime);
        const end = new Date(art.auctionEndTime);

        const minimumNextBid =
          art.highestBid > 0
            ? art.highestBid + 1
            : art.minBid;

        if (now < start) {
          bidSection = `
            <p>Auction⏳ Starts at ${start.toLocaleString()}</p>
          `;
        } else if (now > end) {
          bidSection = `<p>⛔ Auction ended</p>`;
        } else {
          if (art.artist._id === myId) {
            bidSection = `
              <p><strong>Highest Bid:</strong> ₹${art.highestBid}</p>
              <p><strong>Minimum Next Bid:</strong> ₹${minimumNextBid}</p>
              <button onclick="viewBids('${art._id}')">Accept Bid</button>
            `;
          } else {
            bidSection = `
              <p><strong>Highest Bid:</strong> ₹${art.highestBid}</p>
              <p><strong>Base Price:</strong> ₹${art.minBid}</p>
              <p><strong>Minimum Next Bid:</strong> ₹${minimumNextBid}</p>
              <input type="number" id="bid-${art._id}" placeholder="Your bid">
              <button onclick="placeBid('${art._id}')">Place Bid</button>
            `;
          }
        }
      }

      if (art.sold) {
        bidSection = `
          <p><strong>✅ SOLD</strong></p>
          <p>Amount: ₹${art.soldAmount}</p>
          <p>Buyer: ${art.soldTo?.username || "User"}</p>
        `;
      }

      div.innerHTML = `
        <img src="http://localhost:5000/uploads/${art.image}" onerror="this.src='default.png'">
        <p id="timer-${art._id}" style="color:red;"></p>

        <h4>${art.title}</h4>

        <p>
          By <a href="profile.html?id=${art.artist._id}">
            ${art.artist.username}
          </a>
        </p>

        <button onclick="likeArtwork('${art._id}')">
          ❤️ ${art.likes.length}
        </button>

        ${bidSection}
      `;

      grid.appendChild(div);

      if (
  art.forSale &&
  !art.sold &&
  art.auctionStartTime &&
  art.auctionEndTime
) {
  startTimer(
    art._id,
    art.auctionStartTime,
    art.auctionEndTime
  );
}
    }

  } catch (err) {
    alert("Failed to load artworks");
  }
}

/* =========================
   TIMER
========================= */
function startTimer(id, startTime, endTime) {
  const el = document.getElementById("timer-" + id);

  const interval = setInterval(() => {
    const now = new Date();
    const start = new Date(startTime);
    const end = new Date(endTime);

    if (now < start) {
      const diff = start - now;
      const m = Math.floor(diff / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      el.innerText = `Auction⏳ Starts in ${m}m ${s}s`;
    } else if (now > end) {
      el.innerText = "⛔ Auction Ended";
      clearInterval(interval);
    } else {
      const diff = end - now;
      const m = Math.floor(diff / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      el.innerText = `Auction🔥 Ends in ${m}m ${s}s`;
    }
  }, 1000);
}

/* =========================
   LIKE
========================= */
async function likeArtwork(id) {
  const res = await fetch(
    `http://localhost:5000/api/artworks/like/${id}`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`
      }
    }
  );

  if (res.ok) loadArtworks();
}

/* =========================
   PLACE BID
========================= */
async function placeBid(artworkId) {
  const amount = Number(
    document.getElementById(`bid-${artworkId}`).value
  );

  if (!amount) return alert("Enter valid amount");

  const res = await fetch(
    `http://localhost:5000/api/bids/${artworkId}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ amount })
    }
  );

  const data = await res.json();

  if (res.ok) {
    alert("Bid placed");
    loadArtworks();
  } else {
    alert(data.message);
  }
}

/* =========================
   VIEW BIDS
========================= */
async function viewBids(artworkId) {
  const res = await fetch(`http://localhost:5000/api/bids/${artworkId}`);
  const bids = await res.json();

  if (!bids.length) return alert("No bids yet");

  let text = "BIDS:\n\n";
  bids.forEach(bid => {
    text += `${bid.bidder.username} : ₹${bid.amount}\n`;
  });

  const highestBid = bids[0];

  if (confirm(text + "\nAccept highest bid?")) {
    acceptBid(highestBid._id);
  }
}

/* =========================
   ACCEPT BID
========================= */
async function acceptBid(bidId) {
  const res = await fetch(
    `http://localhost:5000/api/bids/accept/${bidId}`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`
      }
    }
  );

  const data = await res.json();

  if (res.ok) {
    alert("Artwork sold");
    loadArtworks();
  } else {
    alert(data.message);
  }
}

/* =========================
   NAVIGATION
========================= */
function goToMyProfile() {
  const myId = localStorage.getItem("userId");
  window.location.href = `profile.html?id=${myId}`;
}
function goToNotifications() {
  window.location.href = "notifications.html";
}
function goToDraw() {
  window.location.href = "draw.html";
}

/* =========================
   NOTIFICATIONS
========================= */
async function loadNotificationCount() {
  const res = await fetch(
    "http://localhost:5000/api/notifications/unread-count",
    {
      headers: {
        Authorization: `Bearer ${token}`
      }
    }
  );

  const data = await res.json();
  document.getElementById("notifCount").innerText =
    data.count > 0 ? `(${data.count}) 🔴` : "";
}

/* =========================
   UI HELPERS
========================= */
function toggleUpload() {
  const section = document.getElementById("uploadSection");
  section.style.display =
    section.style.display === "none" ? "block" : "none";
}

function showPopup(message) {
  const popup = document.createElement("div");
  popup.innerText = message;
  popup.style = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: black;
    color: white;
    padding: 10px;
    border-radius: 5px;
    z-index: 1000;
  `;
  document.body.appendChild(popup);
  setTimeout(() => popup.remove(), 4000);
}

/* =========================
   SOCKET EVENTS
========================= */
if (socket) {
  socket.on("notification", (data) => {
    showPopup(data.message);
  });

  socket.on("refreshFeed", () => {
    loadArtworks();
  });
}

/* INIT */
loadArtworks();
loadNotificationCount();