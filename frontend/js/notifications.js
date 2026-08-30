const token = localStorage.getItem("token");
if (!token) window.location.href = "index.html";

function goBack() {
  window.history.back();
}

async function markAllRead() {
  await fetch("http://localhost:5000/api/notifications/mark-read", {
    method: "PUT",
    headers: {
      Authorization: token
    }
  });
}

async function loadNotifications() {
  await markAllRead();

  const res = await fetch("http://localhost:5000/api/notifications", {
    headers: {
      Authorization: token
    }
  });

  const notifications = await res.json();
  const list = document.getElementById("list");

  list.innerHTML = "";

  notifications.forEach(n => {
    const li = document.createElement("li");
    li.innerText = n.message;
    list.appendChild(li);
  });
}

loadNotifications();
