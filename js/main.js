function getUsers() {
  return JSON.parse(localStorage.getItem("users")) || [];
}

function showError(id, message) {
  let element = document.getElementById(id);
  element.textContent = message;
  element.classList.remove("d-none");
}

// Signup
document.getElementById("signupBtn").addEventListener("click", function () { 
 const firstName = document.getElementById("firstName").value.trim();
 const lastName  = document.getElementById("lastName").value.trim();
 const email     = document.getElementById("emailInput").value.trim().toLowerCase();
 const password  = document.getElementById("password1").value;
 const birth     = document.getElementById("signupBirth").value;

  if (!firstName || !lastName || !email || !password || !birth) {
    showError("signupError", "Please fill in all fields.");
    return;
  }
  if (!email.includes("@") || !email.includes(".")) {
    showError("signupError", "Please enter a valid email.");
    return;
  }
  if (password.length < 6) {
    showError("signupError", "Password must be at least 6 characters.");
    return;
  }

  const users = getUsers();
  const exists = users.some(user => user.email === email);  if (exists) {
  showError("signupError", "This email is already registered. Please log in.");
  return;
  }

users.push({ firstName, lastName, email, password, birth });
localStorage.setItem("users", JSON.stringify(users));

  localStorage.setItem("currentUser", JSON.stringify({
   firstName, lastName, email
  }));

  window.location.href = "home.html";
});

// Login
document.getElementById("loginBtn").addEventListener("click", function () {
  const email    = document.getElementById("loginEmail").value.trim().toLowerCase();
  const password = document.getElementById("loginPassword").value;

  if (!email || !password) {
    showError("loginError", "Please enter your email and password.");
    return;
  }

const user = getUsers().find(u => u.email === email && u.password === password);

  if (!user) {
    showError("loginError", "Wrong email or password.");
    return;
  }

  localStorage.setItem("currentUser", JSON.stringify({
    firstName: user.firstName, lastName: user.lastName, email: user.email
  }));

  window.location.href = "home.html";
});