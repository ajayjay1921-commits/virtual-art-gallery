const token = localStorage.getItem("token");
const params = new URLSearchParams(window.location.search);
const userId = params.get("id");
const myId = localStorage.getItem("userId");

let isFollowingState = false;

/* Decide profile */
const profileId =
  userId && userId !== "null" ? userId : myId;

function goBack() {
  window.history.back();
}

/* =========================
   LOAD PROFILE
========================= */
async function loadProfile() {
  try {
    let url = profileId === myId
      ? "http://localhost:5000/api/users/me"
      : `http://localhost:5000/api/users/${profileId}`;

    const res = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });

    const data = await res.json();

    const user = data.user || data;
    const artworks = data.artworks || [];

    document.getElementById("username").innerText = user.username;
    document.getElementById("followers").innerText = user.followers.length;
    document.getElementById("following").innerText = user.following.length;

    const followBtn = document.getElementById("followBtn");

    if (profileId === myId) {
      followBtn.style.display = "none";
    } else {
      isFollowingState = user.followers.some(f => {
        const id = f._id ? f._id.toString() : f.toString();
        return id === myId;
      });

      followBtn.innerText = isFollowingState ? "Unfollow" : "Follow";
      followBtn.style.display = "inline-block";
    }

    /* Render artworks */
    const grid = document.getElementById("artGrid");
    grid.innerHTML = "";

    artworks.forEach(art => {
      const div = document.createElement("div");
      div.className = "card";

      div.innerHTML = `
        <img src="http://localhost:5000/uploads/${art.image}"
             style="cursor:pointer"
             onclick='openArtworkDetail(${JSON.stringify(art)})'>

        <h4>${art.title}</h4>

        ${art.forSale ? "<p>🟢 For Sale</p>" : "<p>👁️ View Only</p>"}
        ${art.sold ? `<p><strong>SOLD ₹${art.soldAmount}</strong></p>` : ""}
      `;

      grid.appendChild(div);
    });

  } catch (err) {
    alert("Failed to load profile");
    console.error(err);
  }
}

/* =========================
   FOLLOW / UNFOLLOW
========================= */
async function followUser() {
  try {
    const res = await fetch(
      `http://localhost:5000/api/users/follow/${profileId}`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const data = await res.json();

    if (!res.ok) {
      alert(data.message);
      return;
    }

    isFollowingState = !isFollowingState;
    loadProfile();

  } catch (err) {
    alert("Follow failed");
  }
}

/* =========================
   DELETE ARTWORK
========================= */
async function deleteArtwork(id) {
  if (!confirm("Delete this artwork?")) return;

  try {
    const res = await fetch(
      `http://localhost:5000/api/artworks/${id}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const data = await res.json();

    if (res.ok) {
      alert("Artwork deleted");
      loadProfile();
    } else {
      alert(data.message || "Delete failed");
    }

  } catch (err) {
    alert("Server error");
  }
}

/* =========================
   SALE TOGGLE
========================= */
async function toggleSale(id, currentSale) {
  try {
    const res = await fetch(
      `http://localhost:5000/api/artworks/${id}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          forSale: !currentSale
        })
      }
    );

    const data = await res.json();

    if (res.ok) {
      alert("Sale updated");
      loadProfile();
    } else {
      alert(data.message || "Failed to update sale");
    }

  } catch (err) {
    alert("Server error");
  }
}

/* =========================
   ARTWORK DETAIL
========================= */
function openArtworkDetail(art) {
  const grid = document.getElementById("artGrid");
  const detail = document.getElementById("artDetail");

  grid.style.display = "none";
  detail.style.display = "block";

  let controls = "";

  if (profileId === myId) {
    controls = `
      <button onclick="deleteArtwork('${art._id}')">🗑️ Delete</button>
      <button onclick="toggleSale('${art._id}', ${art.forSale})">
        ${art.forSale ? "👁️ View Only" : "💰 Put for Sale"}
      </button>
    `;
  }

  detail.innerHTML = `
    <button onclick="closeArtworkDetail()">⬅ Back</button>

    <h2>${art.title}</h2>

    <img src="http://localhost:5000/uploads/${art.image}"
         style="max-width:90%; display:block; margin:auto;">

    <p>${art.description || "No description"}</p>

    ${controls}
  `;
}

function closeArtworkDetail() {
  document.getElementById("artDetail").style.display = "none";
  document.getElementById("artGrid").style.display = "grid";
}

/* INIT */
loadProfile();