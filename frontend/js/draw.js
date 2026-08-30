const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

let drawing = false;
let currentColor = "#000000";
let brushSize = 5;

/* =========================
   DRAWING
========================= */
canvas.addEventListener("mousedown", () => {
  drawing = true;
});

canvas.addEventListener("mouseup", () => {
  drawing = false;
});

canvas.addEventListener("mouseout", () => {
  drawing = false;
});

canvas.addEventListener("mousemove", draw);

function draw(e) {
  if (!drawing) return;

  ctx.fillStyle = currentColor;
  ctx.beginPath();
  ctx.arc(e.offsetX, e.offsetY, brushSize, 0, Math.PI * 2);
  ctx.fill();
}

/* =========================
   CONTROLS
========================= */
document.getElementById("colorPicker").addEventListener("change", e => {
  currentColor = e.target.value;
});

document.getElementById("brushSize").addEventListener("change", e => {
  brushSize = Number(e.target.value);
});

function setEraser() {
  currentColor = "#FFFFFF";
}

function clearCanvas() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
}

/* =========================
   SAVE & UPLOAD
========================= */
async function saveArtwork() {
  try {
    const token = localStorage.getItem("token");

    if (!token) {
      alert("Login required");
      return;
    }

    const title = document.getElementById("title").value;
    const description = document.getElementById("description").value;
    const forSale = document.getElementById("forSale").checked;

    // ✅ NEW BASE PRICE
    const minBid = document.getElementById("minBid").value || 0;

    const startTime = document.getElementById("startTime").value;
    const endTime = document.getElementById("endTime").value;

    if (!title) {
      alert("Title required");
      return;
    }

    /* =========================
       VALIDATE AUCTION
    ========================= */
    if (forSale && (!startTime || !endTime)) {
      alert("Select start and end time");
      return;
    }

    if (forSale && new Date(startTime) >= new Date(endTime)) {
      alert("End time must be after start time");
      return;
    }

    /* =========================
       PREVENT BLANK ART
    ========================= */
    if (isCanvasBlank(canvas)) {
      alert("Please draw something before uploading");
      return;
    }

    canvas.toBlob(async blob => {
      const formData = new FormData();

      formData.append("title", title);
      formData.append("description", description);
      formData.append("forSale", forSale);

      // ✅ NEW BASE PRICE
      formData.append("minBid", minBid);

      // ✅ AUCTION
      formData.append("auctionStartTime", startTime);
      formData.append("auctionEndTime", endTime);

      formData.append("image", blob, "drawing.png");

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
        window.location.href = "feed.html";
      } else {
        alert(data.message || "Upload failed");
      }
    });

  } catch (err) {
    alert("Server error");
    console.error(err);
  }
}

/* =========================
   CHECK BLANK CANVAS
========================= */
function isCanvasBlank(canvas) {
  const blank = document.createElement("canvas");
  blank.width = canvas.width;
  blank.height = canvas.height;

  return canvas.toDataURL() === blank.toDataURL();
}

/* =========================
   NAVIGATION
========================= */
function goBack() {
  window.location.href = "feed.html";
}