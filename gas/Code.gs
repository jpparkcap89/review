/**
 * 한 해 돌아보기 — 백엔드 (Google Apps Script + Google Sheets)
 *
 * 설치
 * 1) 구글 시트를 만들고 Apps Script 프로젝트를 엽니다. (시트에 붙은 스크립트가 아니면 SHEET_ID에 시트 ID를 넣습니다)
 * 2) 이 파일 내용을 Code.gs에 붙여 넣고 저장합니다.
 * 3) 시트(teachers / rooms / messages)는 첫 요청 때 저절로 만들어집니다.
 *    관리자 비밀번호는 admin.html 을 처음 열 때 정합니다.
 * 4) [배포] > [새 배포] > 유형 '웹 앱' / 실행: 나 / 액세스: 모든 사용자 → 배포
 * 5) 나온 웹 앱 URL(…/exec)을 프론트엔드 config.js 의 GAS_URL 에 넣습니다.
 * 코드를 고친 뒤에는 [배포 관리] > 연필 > 버전 '새 버전'으로 다시 배포해야 반영됩니다.
 */

const SHEETS = {
  teachers: ['id', 'name', 'salt', 'hash', 'created'],
  rooms: ['code', 'title', 'owner', 'open', 'settings', 'created', 'grade', 'parent'],
  messages: ['id', 'code', 'text', 'name', 'status', 'created', 'from', 'to'],
  requests: ['id', 'name', 'grade', 'note', 'status', 'created'],
  backgrounds: ['id', 'name', 'preset', 'ink', 'thumb', 'created'],
  bgdata: ['id', 'part', 'data']
};
const SHEET_ID = ''; // 시트에 붙은 스크립트면 비워 둡니다. 따로 만든 스크립트면 '한 해 돌아보기' 시트 ID를 넣어요
const MAX_TEXT = 80, MAX_NAME = 20, TOKEN_SEC = 21600; // 토큰 6시간

function setup() {
  const ss = book();
  Object.keys(SHEETS).forEach(n => {
    let sh = ss.getSheetByName(n);
    if (!sh) sh = ss.insertSheet(n);
    sh.getRange(1, 1, 1, SHEETS[n].length).setValues([SHEETS[n]]); // 새 칸(from/to)이 생겨도 머리글을 맞춰 둡니다
    sh.setFrozenRows(1);
    SHEETS[n].forEach((k, i) => { if (TEXT_KEYS.indexOf(k) >= 0) sh.getRange(1, i + 1, sh.getMaxRows(), 1).setNumberFormat('@'); });
  });
  PropertiesService.getScriptProperties().setProperty('SETUP_V', '6');
}
function ensure() {
  if (PropertiesService.getScriptProperties().getProperty('SETUP_V') !== '6') withLock(setup);
}

function doGet() {
  return out({ ok: true, app: 'year-review' });
}

function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents || '{}'); } catch (err) { return out({ ok: false, error: '잘못된 요청입니다.' }); }
  try { ensure(); } catch (err) { return out({ ok: false, error: '시트를 준비하지 못했어요: ' + err.message }); }
  const fn = API[req.action];
  if (!fn) return out({ ok: false, error: '알 수 없는 요청입니다.' });
  try {
    return out(Object.assign({ ok: true }, fn(req) || {}));
  } catch (err) {
    return out({ ok: false, error: String(err.message || err) });
  }
}

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- 시트 도우미 ---------- */
function book() { return SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActiveSpreadsheet(); }
function sheet(n) { return book().getSheetByName(n); }
function rows(n) {
  const sh = sheet(n), v = sh.getDataRange().getValues(), h = v.shift();
  return v.map((r, i) => { const o = { _row: i + 2 }; h.forEach((k, j) => o[k] = TEXT_KEYS.indexOf(k) >= 0 ? String(r[j]) : r[j]); return o; });
}
const TEXT_KEYS = ['id', 'code', 'title', 'owner', 'text', 'name', 'status', 'salt', 'hash', 'settings', 'from', 'to', 'preset', 'ink', 'thumb', 'data'];
// 시트가 '6-1'을 날짜로, '0123'을 숫자로 바꾸지 않도록 글자 칸은 서식을 '일반 텍스트(@)'로 정한 뒤 씁니다
function append(n, o) {
  const sh = sheet(n), keys = SHEETS[n], row = sh.getLastRow() + 1;
  const rg = sh.getRange(row, 1, 1, keys.length);
  rg.setNumberFormats([keys.map(k => TEXT_KEYS.indexOf(k) >= 0 ? '@' : 'General')]);
  rg.setValues([keys.map(k => o[k] === undefined ? '' : (TEXT_KEYS.indexOf(k) >= 0 ? String(o[k]) : o[k]))]);
}
function setCell(n, row, key, val) {
  const c = sheet(n).getRange(row, SHEETS[n].indexOf(key) + 1);
  if (TEXT_KEYS.indexOf(key) >= 0) { c.setNumberFormat('@'); c.setValue(String(val)); } else c.setValue(val);
}
function clean(s, max) { return String(s || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max); }
/* ---------- 비속어·욕설 거르기 ----------
   띄어쓰기·특수문자·숫자를 끼워 넣어도 잡히도록 글자만 남긴 뒤 찾습니다. (시바견·새끼손가락 같은 말은 빼 둡니다) */
const BAD = ['시발','씨발','씨빨','시빨','씨바','씨팔','시팔','십알','쉬발','쓰발','ㅅㅂ','ㅆㅂ','ㅅ1ㅂ','병신','븅신','빙신','ㅂㅅ','지랄','ㅈㄹ','개새끼','개새기','개색','개세끼','ㄱㅅㄲ','새끼야','새끼들','좆','ㅈ같','존나','졸라','ㅈㄴ','미친놈','미친년','미친새','미친것','미친X','닥쳐','닥치라','꺼져','엿먹','느금','니애미','니미','느그애미','애미없','애비없','썅','씹','개같','개년','염병','쌍놈','쌍년','등신','찐따','틀딱','한남충','김치녀','장애인새','섹스','야동','보지','자지','fuck','fuk','shit','bitch','asshole','damn','sex','porn','dick','pussy'];
const BAD_OK = ['시바견','시바이누','새끼손가락','새끼발가락','씹다','씹어','씹고','씹는','보지마','보지않','보지도','자지마','자지않','자지도','자지말'];
function isBad(t) {
  let n = String(t || '').toLowerCase().replace(/[^가-힣ㄱ-ㅎㅏ-ㅣa-z]/g, '');
  BAD_OK.forEach(w => { n = n.split(w).join(''); });
  return BAD.some(w => n.indexOf(w) >= 0);
}
function guestAuto() { return PropertiesService.getScriptProperties().getProperty('GUEST_AUTO') !== '0'; }

function withLock(f) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return f(); } finally { lock.releaseLock(); }
}

/* ---------- 인증 ---------- */
function hash(pw, salt) {
  let h = salt + pw;
  for (let i = 0; i < 300; i++) h = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h + salt, Utilities.Charset.UTF_8));
  return h;
}
function issue(id) {
  const t = Utilities.getUuid().replace(/-/g, '');
  CacheService.getScriptCache().put('t_' + t, id, TOKEN_SEC);
  return t;
}
function who(req) {
  const id = req.token && CacheService.getScriptCache().get('t_' + req.token);
  if (!id || id === '#admin') throw new Error('로그인이 필요합니다. 다시 로그인해 주세요.');
  return id;
}
function admin(req) {
  if (!req.token || CacheService.getScriptCache().get('t_' + req.token) !== '#admin') throw new Error('로그인이 필요합니다. 관리자 비밀번호로 다시 로그인해 주세요.');
}
function failGuard(key) {
  const c = CacheService.getScriptCache(), n = Number(c.get('f_' + key) || 0);
  if (n >= 10) throw new Error('비밀번호를 여러 번 틀렸어요. 10분 뒤에 다시 해 주세요.');
  return () => c.put('f_' + key, String(n + 1), 600);
}
function removeRooms(codes) {
  const set = new Set(codes);
  rows('messages').filter(m => set.has(m.code)).map(m => m._row).sort((a, b) => b - a).forEach(r => sheet('messages').deleteRow(r));
  rows('rooms').filter(r => set.has(r.code)).map(r => r._row).sort((a, b) => b - a).forEach(r => sheet('rooms').deleteRow(r));
}
// 선생님은 자기 반, 관리자는 학부모·교직원 축하 공간을 관리합니다
function myRoom(req) {
  const id = req.token && CacheService.getScriptCache().get('t_' + req.token);
  if (!id) throw new Error('로그인이 필요합니다. 다시 로그인해 주세요.');
  const r = rows('rooms').find(x => x.code === String(req.code || '').replace(/\D/g, ''));
  if (!r || r.owner !== id) throw new Error('이 반에 대한 권한이 없습니다.');
  return r;
}
// '축하·감사 메시지' 공간 (학부모·다른 선생님·지역 분들): 관리자 소유, 처음엔 닫혀 있고 관리자가 링크를 엽니다
function guestCode(create) {
  const p = PropertiesService.getScriptProperties();
  let c = p.getProperty('GUEST_CODE');
  if (!(c && rows('rooms').some(r => r.code === c)) && create) {
    c = newCode();
    append('rooms', { code: c, title: '축하·감사 메시지', owner: '#admin', open: false, settings: '{}', created: new Date() });
    p.setProperty('GUEST_CODE', c);
  }
  return c || '';
}
function kindOf(code) {
  return code && code === PropertiesService.getScriptProperties().getProperty('GUEST_CODE') ? 'guest' : 'class';
}
function newCode() {
  const used = new Set(rows('rooms').map(r => r.code));
  if (used.size > 8000) throw new Error('학급 코드를 더 만들 수 없어요. 쓰지 않는 반을 지워 주세요.');
  let c;
  do { c = String(1000 + Math.floor(Math.random() * 9000)); } while (used.has(c));
  return c;
}
function roomOut(r) {
  let s = {}; try { s = JSON.parse(r.settings || '{}'); } catch (e) {}
  return { code: r.code, title: r.title, open: r.open === true || r.open === 'TRUE', settings: s, kind: kindOf(r.code), grade: gradeOf(r), parent: r.parent === true || r.parent === 'TRUE' };
}
/* 학년: 저장된 값이 없으면 반 이름 앞 숫자(예: 3-1 → 3)로 짐작해요 */
function gradeOf(r) { const g = Number(r.grade); if (g >= 1 && g <= 6) return g; const m = String(r.title || '').match(/^\s*([1-6])/); return m ? Number(m[1]) : 0; }
function cleanGrade(g) { g = Number(g); return g >= 1 && g <= 6 ? Math.floor(g) : ''; }
const TOPICS = ['moment', 'friend', 'teacher', 'future', 'parent'];
function msgOut(m) { return { id: m.id, code: m.code, text: m.text, name: m.name, status: m.status, created: m.created, from: m.from || 'student', to: TOPICS.includes(m.to) ? m.to : 'moment' }; }

/* ---------- API ---------- */
const API = {
  // 로그인 화면의 선생님 목록 (이름만 공개)
  // 선생님 이름 목록은 밖으로 보여 주지 않아요 (로그인은 이름을 직접 적어요)
  teachers() { return { teachers: [], count: rows('teachers').length }; },
  login(req) {
    const nm = clean(req.name, 20).replace(/\s+/g, ''), key = 'n_' + nm;
    const fail = failGuard(key);
    const t = rows('teachers').find(x => String(x.name).replace(/\s+/g, '') === nm);
    if (!t || hash(String(req.pw || ''), t.salt) !== t.hash) { fail(); throw new Error('이름이나 비밀번호가 맞지 않습니다.'); }
    return { token: issue(t.id), id: t.id, name: t.name };
  },
  // 선생님 계정 신청: 관리자가 확인하고 비밀번호를 정해 계정을 만들어 줘요
  requestAccount(req) {
    const name = clean(req.name, 20), note = clean(req.note, 60), grade = cleanGrade(req.grade);
    if (name.replace(/\s+/g, '').length < 2) throw new Error('이름을 두 글자 이상 적어 주세요.');
    return withLock(() => {
      const key = name.replace(/\s+/g, '');
      if (rows('teachers').some(t => String(t.name).replace(/\s+/g, '') === key)) throw new Error('이미 같은 이름의 계정이 있어요. 비밀번호를 모르면 관리자에게 초기화를 부탁하세요.');
      const pend = rows('requests').filter(r => r.status === 'pending');
      if (pend.some(r => String(r.name).replace(/\s+/g, '') === key)) throw new Error('이미 신청했어요. 관리자가 확인할 때까지 기다려 주세요.');
      if (pend.length >= 100) throw new Error('신청이 너무 많이 밀려 있어요. 관리자에게 직접 알려 주세요.');
      append('requests', { id: 'r' + Utilities.getUuid().slice(0, 8), name, grade, note, status: 'pending', created: new Date() });
      return {};
    });
  },
  logout(req) { if (req.token) CacheService.getScriptCache().remove('t_' + req.token); },
  changePw(req) {
    const id = who(req), t = rows('teachers').find(x => x.id === id);
    if (hash(String(req.pw || ''), t.salt) !== t.hash) throw new Error('지금 비밀번호가 맞지 않습니다.');
    if (String(req.newPw || '').length < 4) throw new Error('새 비밀번호는 4자 이상이어야 합니다.');
    setCell('teachers', t._row, 'hash', hash(String(req.newPw), t.salt));
  },

  rooms(req) {
    const id = who(req), all = rows('messages');
    return {
      rooms: rows('rooms').filter(r => r.owner === id).map(r => {
        const ms = all.filter(m => m.code === r.code);
        return Object.assign(roomOut(r), { pending: ms.filter(m => m.status === 'pending').length, approved: ms.filter(m => m.status === 'approved').length });
      })
    };
  },
  createRoom(req) {
    const id = who(req), title = clean(req.title, 40) || '우리 반';
    return withLock(() => {
      const code = newCode(), grade = cleanGrade(req.grade);
      append('rooms', { code, title, owner: id, open: true, settings: '{}', created: new Date(), grade });
      return { room: { code, title, open: true, settings: {}, pending: 0, approved: 0, grade: grade || gradeOf({ title }) } };
    });
  },
  updateRoom(req) {
    const r = myRoom(req);
    if (req.title !== undefined) setCell('rooms', r._row, 'title', clean(req.title, 40) || r.title);
    if (req.grade !== undefined) setCell('rooms', r._row, 'grade', cleanGrade(req.grade));
    if (req.parent !== undefined) setCell('rooms', r._row, 'parent', !!req.parent);
    if (req.open !== undefined) setCell('rooms', r._row, 'open', !!req.open);
    if (req.settings !== undefined) setCell('rooms', r._row, 'settings', JSON.stringify(req.settings).slice(0, 20000));
  },
  deleteRoom(req) {
    const r = myRoom(req);
    withLock(() => removeRooms([r.code]));
  },

  // 모든 화면이 읽는 공개 설정: 관리자가 지운(숨긴) 배경 목록
  config() {
    let h = []; try { h = JSON.parse(PropertiesService.getScriptProperties().getProperty('HIDDEN_SCENES') || '[]'); } catch (e) {}
    const bgs = rows('backgrounds').map(b => ({ id: b.id, name: b.name, preset: b.preset, ink: b.ink, thumb: b.thumb }));
    return { hiddenScenes: h, customScenes: bgs };
  },
  // 올린 배경 원본 (시트 칸에 나눠 저장한 이미지를 이어 붙여 돌려줍니다)
  bgImage(req) {
    const id = String(req.id || '');
    const parts = rows('bgdata').filter(r => r.id === id).sort((a, b) => Number(a.part) - Number(b.part));
    if (!parts.length) throw new Error('배경을 찾을 수 없어요.');
    return { id: id, data: parts.map(p => p.data).join('') };
  },
  // 학생용 (로그인 없음)
  roomInfo(req) {
    const r = rows('rooms').find(x => x.code === String(req.code || '').replace(/\D/g, ''));
    if (!r) throw new Error('학급 번호를 찾을 수 없어요. 선생님께 다시 확인해 주세요.');
    const o = roomOut(r), room = { code: o.code, title: o.title, open: o.open, kind: o.kind, parent: o.parent };
    return { room: room };
  },
  // 축하·감사 메시지 입장 링크(write?g): 관리자가 열어 둔 경우에만 들어갈 수 있어요
  guestState() {
    const c = guestCode(false), r = c && rows('rooms').find(x => x.code === c);
    if (!r || !roomOut(r).open) return { open: false };
    return { open: true, room: { code: c, title: r.title, open: true, kind: 'guest', auto: guestAuto() } };
  },
  // 현장 QR 화면용: 상영 중인 축하·감사 메시지 (공개)
  guestWall() {
    const c = guestCode(false);
    if (!c) return { messages: [] };
    return { messages: rows('messages').filter(m => m.code === c && m.status === 'approved').map(m => ({ id: m.id, text: m.text, name: m.name, from: 'guest', to: m.to || 'cheer' })) };
  },
  submit(req) {
    const code = String(req.code || '').replace(/\D/g, '');
    const text = clean(req.text, MAX_TEXT), name = clean(req.name, MAX_NAME);
    if (text.length < 2) throw new Error('문구를 두 글자 이상 적어 주세요.');
    if (isBad(text) || isBad(name)) throw new Error('바르고 고운 말로 다시 써 주세요 🙂');
    const r = rows('rooms').find(x => x.code === code);
    if (!r) throw new Error('반 코드를 찾을 수 없어요.');
    const ro = roomOut(r);
    // 학부모 메시지는 담임 선생님이 '학부모 메시지 받기'를 켠 반에만 쓸 수 있어요
    if (req.to === 'parent') { if (!ro.parent) throw new Error('이 반은 지금 학부모 메시지를 받지 않고 있어요.'); }
    else if (!ro.open) throw new Error('지금은 글을 받지 않고 있어요.');
    const cache = CacheService.getScriptCache(), k = 'rate_' + code, n = Number(cache.get(k) || 0);
    if (n > 60) throw new Error('잠시 뒤에 다시 보내 주세요.');
    cache.put(k, String(n + 1), 60);
    const to = TOPICS.includes(req.to) ? req.to : 'moment', status = 'pending';
    withLock(() => append('messages', { id: 'm' + Utilities.getUuid().slice(0, 8), code, text, name, status: status, created: new Date(), from: 'student', to: to }));
    return { status: status };
  },

  // 교사용
  messages(req) {
    const r = myRoom(req);
    return { room: roomOut(r), messages: rows('messages').filter(m => m.code === r.code).map(msgOut) };
  },
  addMessage(req) {
    const r = myRoom(req), text = clean(req.text, MAX_TEXT), name = clean(req.name, MAX_NAME);
    if (!text) throw new Error('문구를 적어 주세요.');
    if (isBad(text) || isBad(name)) throw new Error('바르고 고운 말로 다시 써 주세요 🙂');
    const m = { id: 'm' + Utilities.getUuid().slice(0, 8), code: r.code, text, name, status: 'approved', created: new Date() };
    withLock(() => append('messages', m));
    return { message: msgOut(m) };
  },
  setStatus(req) {
    const r = myRoom(req), ids = new Set(req.ids || []), st = req.status;
    if (['pending', 'approved', 'rejected'].indexOf(st) < 0) throw new Error('잘못된 상태입니다.');
    withLock(() => rows('messages').forEach(m => { if (m.code === r.code && ids.has(m.id)) setCell('messages', m._row, 'status', st); }));
  },
  editMessage(req) {
    const r = myRoom(req);
    const m = rows('messages').find(x => x.code === r.code && x.id === req.id);
    if (!m) throw new Error('문구를 찾을 수 없습니다.');
    if (req.text !== undefined) setCell('messages', m._row, 'text', clean(req.text, MAX_TEXT));
    if (req.name !== undefined) setCell('messages', m._row, 'name', clean(req.name, MAX_NAME));
  },
  deleteMessages(req) {
    const r = myRoom(req), ids = new Set(req.ids || []);
    withLock(() => rows('messages').filter(m => m.code === r.code && ids.has(m.id)).map(m => m._row).sort((a, b) => b - a)
      .forEach(row => sheet('messages').deleteRow(row)));
  },

  // 관리자
  adminState() {
    return { hasAdmin: !!PropertiesService.getScriptProperties().getProperty('ADMIN_HASH') };
  },
  // 처음 한 번만: 관리자 비밀번호 정하기
  adminSetup(req) {
    const pw = String(req.pw || '');
    if (pw.length < 6) throw new Error('관리자 비밀번호는 6자 이상이어야 합니다.');
    return withLock(() => {
      const p = PropertiesService.getScriptProperties();
      if (p.getProperty('ADMIN_HASH')) throw new Error('관리자 비밀번호가 이미 정해져 있어요. 로그인해 주세요.');
      const salt = Utilities.getUuid();
      p.setProperties({ ADMIN_SALT: salt, ADMIN_HASH: hash(pw, salt) });
      const t = Utilities.getUuid().replace(/-/g, '');
      CacheService.getScriptCache().put('t_' + t, '#admin', TOKEN_SEC);
      return { token: t };
    });
  },
  adminLogin(req) {
    const p = PropertiesService.getScriptProperties(), fail = failGuard('#admin');
    if (!p.getProperty('ADMIN_HASH')) throw new Error('관리자 비밀번호를 먼저 정해 주세요.');
    if (hash(String(req.pw || ''), p.getProperty('ADMIN_SALT')) !== p.getProperty('ADMIN_HASH')) { fail(); throw new Error('관리자 비밀번호가 맞지 않습니다.'); }
    const t = Utilities.getUuid().replace(/-/g, '');
    CacheService.getScriptCache().put('t_' + t, '#admin', TOKEN_SEC);
    return { token: t };
  },
  adminList(req) {
    admin(req);
    const rs = rows('rooms'), ms = rows('messages');
    return {
      teachers: rows('teachers').map(t => {
        const mine = rs.filter(r => r.owner === t.id).map(r => r.code);
        return { id: t.id, name: t.name, rooms: mine.length, messages: ms.filter(m => mine.indexOf(m.code) >= 0).length };
      })
    };
  },
  adminRequests(req) {
    admin(req);
    return { requests: rows('requests').filter(r => r.status === 'pending').map(r => ({ id: r.id, name: r.name, grade: Number(r.grade) || 0, note: r.note, created: r.created })) };
  },
  adminApprove(req) {
    admin(req);
    const r = rows('requests').find(x => x.id === req.id && x.status === 'pending');
    if (!r) throw new Error('신청을 찾을 수 없어요. 새로고침해 주세요.');
    const out = API.adminAddTeacher({ token: req.token, name: req.name || r.name, pw: req.pw });
    setCell('requests', r._row, 'status', 'approved');
    return out;
  },
  adminReject(req) {
    admin(req);
    const r = rows('requests').find(x => x.id === req.id && x.status === 'pending');
    if (r) setCell('requests', r._row, 'status', 'rejected');
    return {};
  },
  adminAddTeacher(req) {
    admin(req);
    const name = clean(req.name, 20), pw = String(req.pw || '');
    if (!name) throw new Error('선생님 이름을 적어 주세요.');
    if (pw.length < 4) throw new Error('처음 비밀번호는 4자 이상이어야 합니다.');
    return withLock(() => {
      if (rows('teachers').some(t => t.name === name)) throw new Error('같은 이름이 이미 있어요. 반 이름 등을 붙여 구분해 주세요.');
      const id = 't' + Utilities.getUuid().slice(0, 8), salt = Utilities.getUuid();
      append('teachers', { id, name, salt, hash: hash(pw, salt), created: new Date() });
      return { teacher: { id, name, rooms: 0, messages: 0 } };
    });
  },
  adminRename(req) {
    admin(req);
    const t = rows('teachers').find(x => x.id === req.id), name = clean(req.name, 20);
    if (!t || !name) throw new Error('이름을 확인해 주세요.');
    setCell('teachers', t._row, 'name', name);
  },
  adminResetPw(req) {
    admin(req);
    const t = rows('teachers').find(x => x.id === req.id);
    if (!t) throw new Error('선생님을 찾을 수 없습니다.');
    if (String(req.pw || '').length < 4) throw new Error('새 비밀번호는 4자 이상이어야 합니다.');
    setCell('teachers', t._row, 'hash', hash(String(req.pw), t.salt));
    CacheService.getScriptCache().remove('f_' + t.id);
  },
  adminDeleteTeacher(req) {
    admin(req);
    withLock(() => {
      const t = rows('teachers').find(x => x.id === req.id);
      if (!t) throw new Error('선생님을 찾을 수 없습니다.');
      removeRooms(rows('rooms').filter(r => r.owner === t.id).map(r => r.code));
      sheet('teachers').deleteRow(t._row);
    });
  },
  // 학년별·전체 상영: 모든 학급의 '상영' 문구
  adminShow(req) {
    admin(req);
    const ts = {}; rows('teachers').forEach(t => ts[t.id] = t.name);
    const all = rows('messages'), ms = all.filter(m => m.status === 'approved');
    const rooms = rows('rooms').filter(r => kindOf(r.code) !== 'guest').map(r => ({ code: r.code, title: r.title, grade: gradeOf(r), teacher: ts[r.owner] || '', kind: 'class', open: roomOut(r).open, count: ms.filter(m => m.code === r.code).length, pending: all.filter(m => m.code === r.code && m.status === 'pending').length }));
    const pp = PropertiesService.getScriptProperties(), js = k => { try { return JSON.parse(pp.getProperty(k) || '{}'); } catch (e) { return {}; } };
    const g = cleanGrade(req.grade);
    return { rooms, settings: js(g ? 'SHOW_SETTINGS_G' + g : 'SHOW_SETTINGS'), messages: ms.filter(m => kindOf(m.code) !== 'guest').map(msgOut) };
  },
  adminSaveShow(req) {
    admin(req);
    // 전체 메시지 상영과 축하·감사 메시지 상영은 설정을 따로 저장합니다
    // 전체 상영과 학년별 상영은 설정을 따로 저장합니다
    const g = cleanGrade(req.grade);
    PropertiesService.getScriptProperties().setProperty(g ? 'SHOW_SETTINGS_G' + g : 'SHOW_SETTINGS', JSON.stringify(req.settings || {}).slice(0, 8000));
  },
  // 배경 관리: 숨길(지울) 배경 id 목록을 저장합니다
  adminSetScenes(req) {
    admin(req);
    const h = (req.hidden || []).map(x => String(x).replace(/[^a-z0-9]/gi, '').slice(0, 20)).filter(Boolean).slice(0, 100);
    PropertiesService.getScriptProperties().setProperty('HIDDEN_SCENES', JSON.stringify(h));
    const bgs = rows('backgrounds').map(b => ({ id: b.id, name: b.name, preset: b.preset, ink: b.ink, thumb: b.thumb }));
    return { hiddenScenes: h, customScenes: bgs };
  },
  // 올린 배경 원본 (시트 칸에 나눠 저장한 이미지를 이어 붙여 돌려줍니다)
  bgImage(req) {
    const id = String(req.id || '');
    const parts = rows('bgdata').filter(r => r.id === id).sort((a, b) => Number(a.part) - Number(b.part));
    if (!parts.length) throw new Error('배경을 찾을 수 없어요.');
    return { id: id, data: parts.map(p => p.data).join('') };
  },
  // 배경 올리기: 브라우저에서 줄인 이미지(data URL)를 시트에 4만 5천 글자씩 나눠 저장합니다
  adminUploadBg(req) {
    admin(req);
    const data = String(req.data || ''), thumb = String(req.thumb || '');
    if (!/^data:image\/(webp|jpeg|png);base64,/.test(data) || !/^data:image\//.test(thumb)) throw new Error('이미지를 읽지 못했어요.');
    if (data.length > 1600000) throw new Error('이미지가 너무 커요. 더 작은 사진을 골라 주세요.');
    if (thumb.length > 45000) throw new Error('미리보기 이미지가 너무 커요.');
    const name = clean(req.name, 20) || '새 배경';
    const preset = ['top', 'center', 'full'].indexOf(req.preset) >= 0 ? req.preset : 'top';
    const ink = req.ink === 'light' ? 'light' : 'dark';
    return withLock(() => {
      if (rows('backgrounds').length >= 30) throw new Error('올린 배경은 30개까지예요. 쓰지 않는 배경을 지워 주세요.');
      const id = 'u' + Utilities.getUuid().replace(/-/g, '').slice(0, 10);
      const sh = sheet('bgdata'), N = 45000, out = [];
      for (let i = 0, p = 0; i < data.length; i += N, p++) out.push([id, p, data.slice(i, i + N)]);
      const start = sh.getLastRow() + 1, rg = sh.getRange(start, 1, out.length, 3);
      rg.setNumberFormats(out.map(() => ['@', 'General', '@'])); rg.setValues(out);
      append('backgrounds', { id: id, name: name, preset: preset, ink: ink, thumb: thumb, created: new Date() });
      return { scene: { id: id, name: name, preset: preset, ink: ink, thumb: thumb } };
    });
  },
  adminDeleteBg(req) {
    admin(req);
    const id = String(req.id || '');
    withLock(() => {
      rows('bgdata').filter(r => r.id === id).map(r => r._row).sort((a, b) => b - a).forEach(r => sheet('bgdata').deleteRow(r));
      rows('backgrounds').filter(r => r.id === id).map(r => r._row).sort((a, b) => b - a).forEach(r => sheet('backgrounds').deleteRow(r));
    });
  },
  adminSetGuestAuto(req) {
    admin(req);
    PropertiesService.getScriptProperties().setProperty('GUEST_AUTO', req.on ? '1' : '0');
    return { guestAuto: !!req.on };
  },
  adminChangePw(req) {
    admin(req);
    if (String(req.newPw || '').length < 6) throw new Error('새 관리자 비밀번호는 6자 이상이어야 합니다.');
    const salt = Utilities.getUuid();
    PropertiesService.getScriptProperties().setProperties({ ADMIN_SALT: salt, ADMIN_HASH: hash(String(req.newPw), salt) });
  }
};
