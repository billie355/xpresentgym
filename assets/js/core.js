
// Core (No Avatars) — wallets, notifications, warnings, profiles
const XP = {
  nowISO: () => new Date().toISOString(),
  lsGet: (k, d=null) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : (d ?? null);} catch(e){ return d ?? null;} },
  lsSet: (k, v) => localStorage.setItem(k, JSON.stringify(v)),
  uuid: () => Math.random().toString(36).slice(2) + Date.now().toString(36),
  audit: (actor, action, entityType, entityId, diff={}) => {
    const logs = XP.lsGet('audit', []);
    logs.push({ id: XP.uuid(), actor, action, entityType, entityId, diff, created_at: XP.nowISO() });
    XP.lsSet('audit', logs);
  },
  seed: () => {
    if (!XP.lsGet('settings')) {
      XP.lsSet('settings', { membershipPrice: 1000, archivingRetentionDays: 90, fingerprint:{qualityThreshold:70,maxRetrySets:2}, notifyDaysBeforeEnd:7, navCollapsed:false });
    }
    if (!XP.lsGet('accounts')) {
      XP.lsSet('accounts', [
        { id:'admin1', role:'Admin', email:'admin@example.com', username:'admin', password:'admin123', phone:'+63', verified:true },
        { id:'staff1', role:'Staff', email:'staff@example.com', username:'staff', password:'staff123', phone:'+63', verified:true },
        { id:'user1', role:'User', email:'member@example.com', username:'member', password:'member123', phone:'+63 900 000 0000', verified:true, member_id:'m1' },
      ]);
    }
    if (!XP.lsGet('members')) {
      XP.lsSet('members', [ { id:'m1', first_name:'Juan', last_name:'Dela Cruz', phone:'+63 900 000 0000', email:'member@example.com', member_code:'XM-0001', address:'Santa Maria, Bulacan', emergency_contact:'+63 910 000 0000', is_archived:false, archived_at:null } ]);
    }
    if (!XP.lsGet('memberships')) {
      const end = new Date(Date.now()+8*24*3600*1000).toISOString().slice(0,10);
      XP.lsSet('memberships', [ { id:'mem1', member_id:'m1', plan_id:'basic', start_date:new Date().toISOString().slice(0,10), end_date:end, status:'Active', auto_end:true, is_archived:false, archived_at:null } ]);
    }
    if (!XP.lsGet('attendance')) XP.lsSet('attendance', []);
    if (!XP.lsGet('corrections')) XP.lsSet('corrections', []);
    if (!XP.lsGet('fingerprints')) XP.lsSet('fingerprints', []);
    if (!XP.lsGet('wallets')) XP.lsSet('wallets', [ { account_id:'user1', balance: 0 } ]);
    if (!XP.lsGet('notifications')) XP.lsSet('notifications', []);
  },

  // Accounts & Profiles
  login: (u,p) => XP.lsGet('accounts', []).find(a=>a.username===u && a.password===p) || null,
  logout: () => { window.location.href = '../index.html'; },
  addAccount: (payload) => { const accs=XP.lsGet('accounts',[]); const id=XP.uuid(); accs.push({ id, ...payload }); XP.lsSet('accounts',accs); XP.audit(payload.role||'User','create_account','UserAccount',id,payload); return id; },
  updateAccountPassword: (id, newPass) => { const accs=XP.lsGet('accounts',[]); const i=accs.findIndex(a=>a.id===id); if(i<0) return false; accs[i].password=newPass; XP.lsSet('accounts',accs); XP.audit(accs[i].username,'change_password','UserAccount',id,{}); return true; },

  addMember: (data) => { const ms=XP.lsGet('members',[]); const id=XP.uuid(); const m={ id, is_archived:false, archived_at:null, ...data }; ms.push(m); XP.lsSet('members',ms); XP.audit('Staff','add_member','Member',id,data); return m; },
  updateMember: (id, patch) => { const ms=XP.lsGet('members',[]); const i=ms.findIndex(m=>m.id===id); if(i<0) return false; ms[i]={...ms[i],...patch}; XP.lsSet('members',ms); XP.audit('Staff','update_member','Member',id,patch); return true; },
  archiveMember: (id) => { const ms=XP.lsGet('members',[]); const i=ms.findIndex(m=>m.id===id); if(i<0) return false; ms[i].is_archived=true; ms[i].archived_at=XP.nowISO(); XP.lsSet('members',ms); XP.audit('Admin','archive_member','Member',id,{}); return true; },
  unarchiveMember: (id) => { const ms=XP.lsGet('members',[]); const i=ms.findIndex(m=>m.id===id); if(i<0) return false; ms[i].is_archived=false; ms[i].archived_at=null; XP.lsSet('members',ms); XP.audit('Admin','unarchive_member','Member',id,{}); return true; },

  // Memberships
  endMembership: (memberId, effectiveISO) => { const mships=XP.lsGet('memberships',[]); const i=mships.findIndex(x=>x.member_id===memberId && x.status!=='Ended'); if(i<0) return false; mships[i].status='Ended'; mships[i].end_date=effectiveISO||XP.nowISO(); XP.lsSet('memberships',mships); XP.audit('Staff','end_membership','Membership',mships[i].id,{effective:mships[i].end_date}); return true; },
  createMembership: (memberId, planId, startISO, endISO) => { const mships=XP.lsGet('memberships',[]); const id=XP.uuid(); mships.push({ id, member_id:memberId, plan_id:planId, start_date:startISO, end_date:endISO, status:'Active', auto_end:true, is_archived:false, archived_at:null }); XP.lsSet('memberships',mships); XP.audit('Admin','create_membership','Membership',id,{planId,startISO,endISO}); return id; },

  // Attendance & Corrections
  checkIn: (memberId, source='fs80h') => { const att=XP.lsGet('attendance',[]); att.push({ id:XP.uuid(), member_id:memberId, time_in:XP.nowISO(), time_out:null, source }); XP.lsSet('attendance',att); XP.audit(memberId,'check_in','Attendance',att[att.length-1].id,{}); return true; },
  checkOut: (memberId) => { const att=XP.lsGet('attendance',[]); const open=att.find(a=>a.member_id===memberId && !a.time_out); if(!open) return false; open.time_out=XP.nowISO(); XP.lsSet('attendance',att); XP.audit(memberId,'check_out','Attendance',open.id,{}); return true; },
  proposeForgotTimeout: (memberId, attId, proposedISO, reason) => { const cor=XP.lsGet('corrections',[]); const id=XP.uuid(); cor.push({ id, attendance_id:attId, member_id:memberId, proposed_time_out:proposedISO, reason, requested_by:memberId, status:'Pending', reviewed_by:null, reviewed_at:null }); XP.lsSet('corrections',cor); XP.audit(memberId,'forgot_timeout_request','AttendanceCorrection',id,{proposedISO,reason}); return id; },
  approveCorrection: (id, reviewerId) => { const cor=XP.lsGet('corrections',[]); const att=XP.lsGet('attendance',[]); const i=cor.findIndex(c=>c.id===id); if(i<0) return false; const c=cor[i]; c.status='Approved'; c.reviewed_by=reviewerId; c.reviewed_at=XP.nowISO(); const aIdx=att.findIndex(a=>a.id===c.attendance_id); if(aIdx>=0) att[aIdx].time_out=c.proposed_time_out; XP.lsSet('attendance',att); XP.lsSet('corrections',cor); XP.audit(reviewerId,'approve_correction','AttendanceCorrection',id,{}); return true; },
  rejectCorrection: (id, reviewerId) => { const cor=XP.lsGet('corrections',[]); const i=cor.findIndex(c=>c.id===id); if(i<0) return false; cor[i].status='Rejected'; cor[i].reviewed_by=reviewerId; cor[i].reviewed_at=XP.nowISO(); XP.lsSet('corrections',cor); XP.audit(reviewerId,'reject_correction','AttendanceCorrection',id,{}); return true; },

  // Fingerprints (simulated)
  enrollFingerprint: (memberId, finger, attempts, qualityAvg, templateData) => { const fps=XP.lsGet('fingerprints',[]); const id=XP.uuid(); fps.push({ id, member_id:memberId, finger, template_data:templateData, version:1, created_at:XP.nowISO(), attempts, qualityAvg }); XP.lsSet('fingerprints',fps); XP.audit('Staff','enroll_fingerprint','FingerprintTemplate',id,{memberId,finger,qualityAvg}); return id; },

  // Wallet
  getWallet: (accountId) => XP.lsGet('wallets',[]).find(w=>w.account_id===accountId) || { account_id:accountId, balance:0 },
  setWallet: (wallet) => { const ws=XP.lsGet('wallets',[]); const i=ws.findIndex(w=>w.account_id===wallet.account_id); if(i<0) ws.push(wallet); else ws[i]=wallet; XP.lsSet('wallets',ws); },
  addFunds: (accountId, amount) => { const w=XP.getWallet(accountId); w.balance = (w.balance||0) + amount; XP.setWallet(w); XP.audit(accountId,'wallet_topup','Wallet',accountId,{amount}); return w.balance; },
  spendFunds: (accountId, amount) => { const w=XP.getWallet(accountId); if((w.balance||0) < amount) return false; w.balance -= amount; XP.setWallet(w); XP.audit(accountId,'wallet_spend','Wallet',accountId,{amount}); return true; },

  // Notifications
  notify: (accountId, title, body, type='info') => { const n=XP.lsGet('notifications',[]); n.push({ id:XP.uuid(), account_id:accountId, title, body, type, created_at:XP.nowISO(), read:false }); XP.lsSet('notifications',n); },
  markReadAll: (accountId) => { const n=XP.lsGet('notifications',[]); n.forEach(x=>{ if(x.account_id===accountId) x.read=true; }); XP.lsSet('notifications',n); },

  // Warning generator: 7 days before end
  checkMembershipWarnings: () => {
    const settings = XP.lsGet('settings');
    const notifyDays = settings.notifyDaysBeforeEnd || 7;
    const accounts = XP.lsGet('accounts', []);
    const memberships = XP.lsGet('memberships', []);
    const today = new Date();
    memberships.forEach(ms => {
      if (ms.status !== 'Active') return;
      const end = new Date(ms.end_date);
      const diffDays = Math.ceil((end - today) / (24*3600*1000));
      if (diffDays === notifyDays) {
        const acc = accounts.find(a=>a.member_id===ms.member_id);
        if (acc) XP.notify(acc.id, 'Membership expiring soon', `Your membership will end on ${ms.end_date}. Renew now.`, 'warning');
      }
    });
  }
};

window.addEventListener('DOMContentLoaded', () => { XP.seed(); XP.checkMembershipWarnings(); });
