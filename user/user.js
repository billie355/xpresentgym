
window.addEventListener('DOMContentLoaded', ()=>{
  const sidenav = document.getElementById('sidenav');
  const toggleBtn = document.getElementById('btn_toggle');
  const settings = XP.lsGet('settings') || {};
  if (settings.navCollapsed) sidenav.classList.add('collapsed');
  toggleBtn.addEventListener('click', ()=>{ sidenav.classList.toggle('collapsed'); const s=XP.lsGet('settings')||{}; s.navCollapsed = sidenav.classList.contains('collapsed'); XP.lsSet('settings', s); });

  document.querySelectorAll('.sidenav nav a').forEach(a=>a.addEventListener('click', ()=>{ document.querySelectorAll('.sidenav nav a').forEach(x=>x.classList.remove('active')); a.classList.add('active'); const page=a.getAttribute('data-page'); document.querySelectorAll('.page').forEach(p=>p.style.display='none'); document.getElementById('page_'+page).style.display='block'; }));

  boot();
});

function me(){ return XP.lsGet('accounts', []).find(a=>a.role==='User'); }

function renderMember(){ const acc=me(); const m=XP.lsGet('members', []).find(x=>x.id===acc.member_id) || { first_name:'', last_name:'', email:acc.email, phone:acc.phone, member_code:'', address:'', emergency_contact:'' }; const ms=XP.lsGet('memberships', []).find(x=>x.member_id===acc.member_id) || { status:'Active' }; document.getElementById('member_info').innerHTML=`
  <div class='panel'><h3>Membership</h3><div>Status: ${ms.status}</div><div>Start/End: ${ms.start_date||'-'} / ${ms.end_date||'-'}</div></div>
  <div class='panel'><h3>Profile</h3><div>Name: ${m.first_name} ${m.last_name}</div><div>Email: ${m.email}</div><div>Phone: ${m.phone}</div><div>ID: ${m.member_code||'-'}</div></div>`;
  document.getElementById('membership_label').textContent = `Membership: ${ms.status}`;
}

function renderAttendance(){ const acc=me(); const rows=XP.lsGet('attendance', []).filter(a=>a.member_id===acc.member_id).map(a=>`<tr><td>${a.time_in||'-'}</td><td>${a.time_out||'-'}</td></tr>`).join(''); document.getElementById('user_attendance_table').innerHTML=`<thead><tr><th>Time In</th><th>Time Out</th></tr></thead><tbody>${rows||'<tr><td colspan=2>No logs</td></tr>'}</tbody>`; }

function renderOpenSessions(){ const acc=me(); const open=XP.lsGet('attendance', []).filter(a=>a.member_id===acc.member_id && !a.time_out); document.getElementById('open_sessions').innerHTML = open.map(a=>`<option value='${a.id}'>IN: ${a.time_in}</option>`).join(''); }

function saveUserProfile(){ const acc=me(); const members=XP.lsGet('members', []); const i=members.findIndex(x=>x.id===acc.member_id); if(i<0) return alert('Member not found'); members[i].first_name=document.getElementById('usr_first').value.trim(); members[i].last_name=document.getElementById('usr_last').value.trim(); members[i].email=document.getElementById('usr_email').value.trim(); members[i].phone=document.getElementById('usr_phone').value.trim(); members[i].member_code=document.getElementById('usr_code').value.trim(); members[i].address=document.getElementById('usr_addr').value.trim(); members[i].emergency_contact=document.getElementById('usr_emer').value.trim(); XP.lsSet('members', members); XP.audit(acc.id,'update_profile','Member',acc.member_id,{}); alert('Profile saved'); renderMember(); }
function changeUserPassword(){ const acc=me(); XP.updateAccountPassword(acc.id, document.getElementById('usr_newpass').value); alert('Password changed (demo)'); }

function renderWallet(){ const acc=me(); const w=XP.getWallet(acc.id); document.getElementById('wallet_balance').textContent = `₱${w.balance||0}`; }
function userTopup(){ const acc=me(); const amt=parseFloat(document.getElementById('user_topup').value||'0'); XP.addFunds(acc.id, amt); renderWallet(); }
function userRenew(){ const acc=me(); const price=XP.lsGet('settings').membershipPrice||1000; const ok=XP.spendFunds(acc.id, price); if(!ok){ document.getElementById('user_renew_result').textContent=`Insufficient wallet balance (need ₱${price}).`; return; } const start=new Date().toISOString().slice(0,10); const end=new Date(Date.now()+30*24*3600*1000).toISOString().slice(0,10); XP.createMembership(acc.member_id,'basic',start,end); document.getElementById('user_renew_result').textContent=`Renewed! Next end date: ${end}`; renderMember(); }

function renderNotifications(){ const acc=me(); const list=XP.lsGet('notifications', []).filter(n=>n.account_id===acc.id); document.getElementById('notif_badge').textContent = list.filter(n=>!n.read).length; document.getElementById('notif_list').innerHTML = list.map(n=>`<div class='panel' style='margin-bottom:8px'><strong>${n.title}</strong><div class='small'>${n.body}</div><div class='small'>${n.created_at}</div></div>`).join('') || '<div class="small">No notifications</div>'; }
function markAllRead(){ const acc=me(); XP.markReadAll(acc.id); renderNotifications(); }

function submitForgotTimeout(){ const acc=me(); const id=document.getElementById('open_sessions').value; const proposed=document.getElementById('proposed_out').value.trim(); const reason=document.getElementById('req_reason').value.trim(); if(!id||!proposed||!reason) return alert('Complete the fields'); const corrId=XP.proposeForgotTimeout(acc.member_id, id, proposed, reason); alert('Submitted request id: '+corrId); }

function boot(){ renderMember(); renderAttendance(); renderOpenSessions(); renderWallet(); renderNotifications(); }
