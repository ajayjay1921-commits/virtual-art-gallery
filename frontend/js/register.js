async function register() {
  try {
    const username = document.getElementById("username").value.trim();
    const email = document.getElementById("email").value.toLowerCase();
    const password = document.getElementById("password").value;

    if (!username || !email || !password) {
      alert("All fields required");
      return;
    }

    if (password.length < 6) {
      alert("Password must be at least 6 characters");
      return;
    }

    const res = await fetch("http://localhost:5000/api/auth/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ username, email, password })
    });

    const data = await res.json();

    if (res.ok) {
      alert("Registration successful!");
      window.location.href = "index.html";
    } else {
      alert(data.message || "Registration failed");
    }

  } catch (err) {
    alert("Server error");
  }
}