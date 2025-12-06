
function handleLogin(role){
  const u = document.getElementById('login_username').value.trim();
  const p = document.getElementById('login_password').value.trim();
  const user = XP.login(u,p);
  if (!user) return alert('Invalid credentials');
  if (role && user.role !== role) return alert('Insufficient access');
  if (user.role==='Admin') window.location.href = './admin/index.html';
  else if (user.role==='Staff') window.location.href = './staff/index.html';
  else window.location.href = './user/index.html';
}
