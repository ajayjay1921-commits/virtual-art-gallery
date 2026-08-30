async function login() {
  const email = document.getElementById("email").value.toLowerCase();
  const password = document.getElementById("password").value;

  const res = await fetch("http://localhost:5000/api/auth/login", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({ email, password })
  });

  const data = await res.json();

  if (res.ok) {
    localStorage.setItem("token", data.token);
    localStorage.setItem("userId", data.user._id);
    window.location.href = "feed.html";
  } else {
    alert(data.message);
  }
}