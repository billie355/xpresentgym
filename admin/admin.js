
window.addEventListener('DOMContentLoaded', () => {
  const sidenav = document.getElementById('sidenav');
  const toggleBtn = document.getElementById('btn_toggle');
  const settings = XP.lsGet('settings') || {};
  if (settings.navCollapsed) sidenav.classList.add('collapsed');
  toggleBtn.addEventListener('click', () => {
    sidenav.classList.toggle('collapsed');
    const s = XP.lsGet('settings') || {}; s.navCollapsed = sidenav.classList.contains('collapsed'); XP.lsSet('settings', s);
  });

  document.querySelectorAll('.sidenav nav a').forEach(a => {
    a.addEventListener('click', () => {
      document.querySelectorAll('.sidenav nav a').forEach(x => x.classList.remove('active'));
      a.classList.add('active');
      const page = a.getAttribute('data-page');
      document.querySelectorAll('.page').forEach(p => p.style.display = 'none');
      document.getElementById('page_' + page).style.display = 'block';
    });
  });

  boot();
});

let attemptsStore = {};
let editingMemberId = null;

function stats(){
  const members = XP.lsGet('members', []);
  const active = members.filter(m=>!m.is_archived).length;
  const archived = members.filter(m=>m.is_archived).length;
  const attendance = XP.lsGet('attendance', []).length;
  document.getElementById('stat_active').textContent = active;
  document.getElementById('stat_archived').textContent = archived;
  document.getElementById('stat_att').textContent = attendance;
  const logs = XP.lsGet('audit', []).slice(-50).reverse();
  document.getElementById('activity_log').textContent = JSON.stringify(logs, null, 2);
}

function renderAttendance(){
  const rows = XP.lsGet('attendance', []).map(a=>`<tr><td>${a.member_id}</td><td>${a.time_in||'-'}</td><td>${a.time_out||'-'}</td><td>${a.source||'-'}</td></tr>`).join('');
  document.getElementById('attendance_table').innerHTML = `
    <thead><tr><th>Member</th><th>Time In</th><th>Time Out</th><th>Source</th></tr></thead>
    <tbody>${rows||'<tr><td colspan=4>No attendance</td></tr>'}</tbody>
  `;
}

function renderMembers(){
  const showArchived = document.getElementById('show_archived').checked;
  const members = XP.lsGet('members', []).filter(m=> showArchived ? true : !m.is_archived );
  const memberships = XP.lsGet('memberships', []);
  const rows = members.map(m=>{
    const ms = memberships.find(x=>x.member_id===m.id);
    const status = ms ? `${ms.status} (end: ${ms.end_date||'-'})` : 'None';
    return `<tr>
      <td>${m.first_name} ${m.last_name}<div class='small'>${m.email||''}</div></td>
      <td>${m.phone||''}</td>
      <td>${m.member_code||''}</td>
      <td>${status}</td>
      <td>${m.is_archived ? '<span class=badge>Archived</span>' : ''}</td>
      <td style='display:flex; gap:6px'>
        <button onclick="openMemberModal('${m.id}')">Edit</button>
        ${m.is_archived ? `<button class='success' onclick="unarchiveMember('${m.id}')">Unarchive</button>` : `<button class='warning' onclick="endAndArchive('${m.id}')">End/Archive</button>`}
      </td>
    </tr>`;
  }).join('');
  document.getElementById('members_table').innerHTML = `
    <thead><tr><th>Name</th><th>Phone</th><th>Member ID</th><th>Membership</th><th>Status</th><th>Actions</th></tr></thead>
    <tbody>${rows||'<tr><td colspan=6>No members</td></tr>'}</tbody>
  `;
}

document.addEventListener('change', (e)=>{ if (e.target && e.target.id === 'show_archived') renderMembers(); });

function openMemberModal(id){
  editingMemberId = id || null; attemptsStore = {};
  document.getElementById('member_modal_title').textContent = id ? 'Edit Member' : 'Add Member';
  const m = id ? XP.lsGet('members', []).find(x=>x.id===id) : { first_name:'', last_name:'', phone:'', email:'', member_code:'', address:'', emergency_contact:'' };
  document.getElementById('mem_first').value = m.first_name||'';
  document.getElementById('mem_last').value = m.last_name||'';
  document.getElementById('mem_phone').value = m.phone||'';
  document.getElementById('mem_email').value = m.email||'';
  document.getElementById('mem_code').value = m.member_code||'';
  document.getElementById('mem_addr').value = m.address||'';
  document.getElementById('mem_emer').value = m.emergency_contact||'';
  const steps = ['mid','left','right','up','down'].map(d=>`<div class='enrollment-step'><strong>${d.toUpperCase()}</strong><div class='small quality'>Awaiting…</div><button onclick="captureAttempt('${d}', this)">Capture</button></div>`).join('');
  document.getElementById('enroll_steps').innerHTML = steps;
  document.getElementById('modal_member').classList.add('show');
}

function closeMemberModal(){ document.getElementById('modal_member').classList.remove('show'); }

function captureAttempt(direction, btn){ const a = { id:Date.now(), direction, quality_score: Math.floor(55 + Math.random()*45), device_id: 'FS80H-LOCAL', captured_at: new Date().toISOString() }; btn.parentElement.querySelector('.quality').textContent = `Quality: ${a.quality_score}`; btn.disabled = true; attemptsStore[direction] = a; }

function saveMemberAndEnroll(){
  const first = document.getElementById('mem_first').value.trim();
  const last = document.getElementById('mem_last').value.trim();
  const phone = document.getElementById('mem_phone').value.trim();
  const email = document.getElementById('mem_email').value.trim();
  const code = document.getElementById('mem_code').value.trim();
  const address = document.getElementById('mem_addr').value.trim();
  const emer = document.getElementById('mem_emer').value.trim();
  const finger = document.getElementById('finger_select').value;
  if (!first || !last) { alert('Fill member name'); return; }
  let m;
  if (!editingMemberId) m = XP.addMember({ first_name:first, last_name:last, phone, email, member_code:code, address, emergency_contact:emer });
  else { XP.updateMember(editingMemberId, { first_name:first, last_name:last, phone, email, member_code:code, address, emergency_contact:emer }); m = XP.lsGet('members', []).find(x=>x.id===editingMemberId); }
  const dirs = ['mid','left','right','up','down'];
  const attempts = dirs.map(d=>attemptsStore[d]).filter(Boolean);
  if (attempts.length!==dirs.length) { alert('Capture all 5 directions'); return; }
  const avg = Math.round(attempts.reduce((s,a)=>s+a.quality_score,0)/attempts.length);
  const tmpl = btoa(JSON.stringify({ memberId:m.id, finger, qmap: attempts.map(a=>a.quality_score) }));
  XP.enrollFingerprint(m.id, finger, attempts, avg, tmpl);
  alert('Member saved & fingerprint enrolled. Avg quality: '+avg);
  closeMemberModal(); renderMembers(); stats();
}

function endAndArchive(memberId){ XP.endMembership(memberId); XP.archiveMember(memberId); renderMembers(); }
function unarchiveMember(memberId){ XP.unarchiveMember(memberId); const start = new Date().toISOString().slice(0,10); const end = new Date(Date.now()+60*24*3600*1000).toISOString().slice(0,10); XP.createMembership(memberId, 'basic', start, end); renderMembers(); }

function simulateCheckInAdmin(){ const ms = XP.lsGet('members', []).filter(m=>!m.is_archived); if (!ms.length) return alert('No active members'); XP.checkIn(ms[Math.floor(Math.random()*ms.length)].id); renderAttendance(); stats(); }
function simulateCheckOutAdmin(){ const ms = XP.lsGet('members', []).filter(m=>!m.is_archived); if (!ms.length) return alert('No active members'); const ok = XP.checkOut(ms[Math.floor(Math.random()*ms.length)].id); if (!ok) return alert('No open session'); renderAttendance(); stats(); }

function renderWalletSelectors(){ const activeMembers = XP.lsGet('members', []).filter(m=>!m.is_archived); const opts = activeMembers.map(m=>`<option value='${m.id}'>${m.first_name} ${m.last_name}</option>`).join(''); document.getElementById('wallet_member').innerHTML = opts; document.getElementById('renew_member').innerHTML = opts; }
function topupWallet(){ const memberId = document.getElementById('wallet_member').value; const amount = parseFloat(document.getElementById('wallet_amount').value||'0'); const acc = XP.lsGet('accounts', []).find(a=>a.member_id===memberId); if (!acc) return alert('No account for member'); const newBal = XP.addFunds(acc.id, amount); document.getElementById('wallet_info').textContent = `New balance: ₱${newBal}`; }
function renewWithWallet(){ const memberId = document.getElementById('renew_member').value; const acc = XP.lsGet('accounts', []).find(a=>a.member_id===memberId); const price = XP.lsGet('settings').membershipPrice || 1000; if (!acc) return alert('No account for member'); const ok = XP.spendFunds(acc.id, price); if (!ok) { document.getElementById('renew_result').textContent = `Insufficient wallet balance (need ₱${price}).`; return; } const start = new Date().toISOString().slice(0,10); const end = new Date(Date.now()+30*24*3600*1000).toISOString().slice(0,10); XP.createMembership(memberId, 'basic', start, end); document.getElementById('renew_result').textContent = `Renewed! Next end date: ${end}`; }

function renderNotifications(){ const admin = XP.lsGet('accounts', []).find(a=>a.role==='Admin'); const list = XP.lsGet('notifications', []).filter(n=>n.account_id===admin.id); document.getElementById('notif_badge').textContent = list.filter(n=>!n.read).length; document.getElementById('notif_list').innerHTML = list.map(n=>`<div class='panel' style='margin-bottom:8px'><strong>${n.title}</strong><div class='small'>${n.body}</div><div class='small'>${n.created_at}</div></div>`).join('') || '<div class="small">No notifications</div>'; }
function markAllRead(){ const admin = XP.lsGet('accounts', []).find(a=>a.role==='Admin'); XP.markReadAll(admin.id); renderNotifications(); }

function initSettings(){ const s=XP.lsGet('settings'); document.getElementById('fp_quality').value=s.fingerprint.qualityThreshold; document.getElementById('fp_retry').value=s.fingerprint.maxRetrySets; document.getElementById('notify_days').value=s.notifyDaysBeforeEnd; document.getElementById('mem_price').value=s.membershipPrice; }
function saveFingerprintSettings(){ const s=XP.lsGet('settings'); s.fingerprint.qualityThreshold=parseInt(document.getElementById('fp_quality').value||'70'); s.fingerprint.maxRetrySets=parseInt(document.getElementById('fp_retry').value||'2'); XP.lsSet('settings',s); alert('Fingerprint settings saved'); }
function saveMembershipSettings(){ const s=XP.lsGet('settings'); s.notifyDaysBeforeEnd=parseInt(document.getElementById('notify_days').value||'7'); s.membershipPrice=parseFloat(document.getElementById('mem_price').value||'1000'); XP.lsSet('settings',s); alert('Membership settings saved'); }

function openStaffModal(){ document.getElementById('modal_staff').classList.add('show'); }
function closeStaffModal(){ document.getElementById('modal_staff').classList.remove('show'); }
function saveStaff(){ const name=document.getElementById('staff_name').value.trim(); const email=document.getElementById('staff_email').value.trim(); const phone=document.getElementById('staff_phone').value.trim(); const user=document.getElementById('staff_user').value.trim(); const role=document.getElementById('staff_role').value; if(!name||!email||!user) return alert('Fill required fields'); XP.addAccount({ username:user, email, role, password:'password123', phone, verified:true }); alert('Account created (default password: password123)'); closeStaffModal(); renderStaffList(); }
function renderStaffList(){ const staff = XP.lsGet('accounts', []).filter(a=>a.role!=='User'); const rows = staff.map(s=>`<div style='margin-bottom:6px'>${s.username} — ${s.role} — ${s.email} — ${s.phone||''}</div>`).join(''); document.getElementById('staff_list').innerHTML = `<div class='panel'>${rows||'<div class=small>No staff accounts</div>'}</div>`; }

function saveAdminProfile(){ alert('Profile saved (demo)'); }
function changeAdminPassword(){ XP.updateAccountPassword('admin1', document.getElementById('prof_newpass').value); alert('Password changed (demo)'); }

function boot(){ stats(); renderAttendance(); renderMembers(); renderWalletSelectors(); renderNotifications(); initSettings(); renderStaffList(); }
