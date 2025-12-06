
window.addEventListener('DOMContentLoaded', ()=>{
  const sidenav = document.getElementById('sidenav');
  const toggleBtn = document.getElementById('btn_toggle');
  const settings = XP.lsGet('settings') || {};
  if (settings.navCollapsed) sidenav.classList.add('collapsed');
  toggleBtn.addEventListener('click', ()=>{ sidenav.classList.toggle('collapsed'); const s=XP.lsGet('settings')||{}; s.navCollapsed = sidenav.classList.contains('collapsed'); XP.lsSet('settings', s); });

  document.querySelectorAll('.sidenav nav a').forEach(a=>a.addEventListener('click', ()=>{ document.querySelectorAll('.sidenav nav a').forEach(x=>x.classList.remove('active')); a.classList.add('active'); const page=a.getAttribute('data-page'); document.querySelectorAll('.page').forEach(p=>p.style.display='none'); document.getElementById('page_'+page).style.display='block'; }));

  boot();
});

function renderAttendance(){ const rows=XP.lsGet('attendance',[]).map(a=>`<tr><td>${a.member_id}</td><td>${a.time_in||'-'}</td><td>${a.time_out||'-'}</td></tr>`).join(''); document.getElementById('staff_attendance_table').innerHTML=`<thead><tr><th>Member</th><th>Time In</th><th>Time Out</th></tr></thead><tbody>${rows||'<tr><td colspan=3>No attendance</td></tr>'}</tbody>`; }
function simulateCheckIn(){ const ms=XP.lsGet('members',[]).filter(m=>!m.is_archived); if(!ms.length) return alert('No active members'); XP.checkIn(ms[Math.floor(Math.random()*ms.length)].id); renderAttendance(); }
function simulateCheckOut(){ const ms=XP.lsGet('members',[]).filter(m=>!m.is_archived); if(!ms.length) return alert('No active members'); const ok=XP.checkOut(ms[Math.floor(Math.random()*ms.length)].id); if(!ok) return alert('No open session'); renderAttendance(); }

function renderMembers(){ const rows=XP.lsGet('members',[]).filter(m=>!m.is_archived).map(m=>`<tr><td>${m.first_name} ${m.last_name}</td><td>${m.phone}</td><td>${m.email}</td><td>${m.member_code||''}</td></tr>`).join(''); document.getElementById('staff_members_table').innerHTML=`<thead><tr><th>Name</th><th>Phone</th><th>Email</th><th>ID</th></tr></thead><tbody>${rows||'<tr><td colspan=4>No members</td></tr>'}</tbody>`; }

function renderCorrections(){ const rows=XP.lsGet('corrections',[]).map(c=>`<tr><td>${c.member_id}</td><td>${c.proposed_time_out}</td><td>${c.reason}</td><td>${c.status}</td><td>${c.status==='Pending'?`<button class='success' onclick=\"approve('${c.id}')\">Approve</button><button class='danger' onclick=\"reject('${c.id}')\">Reject</button>`:''}</td></tr>`).join(''); document.getElementById('corrections_table').innerHTML=`<thead><tr><th>Member</th><th>Proposed Time-Out</th><th>Reason</th><th>Status</th><th>Action</th></tr></thead><tbody>${rows||'<tr><td colspan=5>No corrections</td></tr>'}</tbody>`; }
function approve(id){ XP.approveCorrection(id,'staff1'); renderCorrections(); }
function reject(id){ XP.rejectCorrection(id,'staff1'); renderCorrections(); }

function saveStaffProfile(){ alert('Saved (demo)'); }
function changeStaffPassword(){ XP.updateAccountPassword('staff1', document.getElementById('staff_newpass').value); alert('Password changed (demo)'); }

function boot(){ renderAttendance(); renderMembers(); renderCorrections(); }
