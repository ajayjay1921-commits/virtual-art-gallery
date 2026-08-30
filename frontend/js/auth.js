const API_URL = "http://localhost:5000/api";

/* REGISTER */
async function register() {
  const username = document.getElementById("username").value;
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  if (!username || !email || !password) {
    alert("All fields required");
    return;
  }

  const res = await fetch(`${API_URL}/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ username, email, password })
  });

  const data = await res.json();

  if (res.ok) {
    alert("Registration successful. Please login.");
    window.location.href = "index.html";
  } else {
    alert(data.message || "Registration failed");
  }
}

/* LOGIN */
async function login() {
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  const res = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ email, password })
  });

  const data = await res.json();

  if (res.ok && data.token) {
    // ✅ STORE BOTH TOKEN AND USER ID
    localStorage.setItem("token", data.token);
    localStorage.setItem("userId", data.user._id);

    window.location.href = "feed.html";
  } else {
    alert(data.message || "Login failed");
  }
}
