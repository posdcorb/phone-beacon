/*!
 * posdcorb 정책·안내 부품 v1.3 (2026.12.18.)
 * 모든 웹앱 공통: 수집하지 않습니다 · 저장하지 않습니다 · 최소한만 씁니다 (PrivacyVeil 원칙)
 *
 * 붙이는 법 (앱마다 한 줄):
 *   <script src="posdcorb-policy.js" data-app="findiag" defer></script>
 * 하단 서명 줄에 <span data-posdcorb-policy></span> 를 두면 그 자리에 링크가 생기고,
 * 없으면 화면 오른쪽 아래에 작은 버튼이 생깁니다.
 *
 * 관리 방법: 이 파일 하나만 고치고, 모든 앱에 같은 파일을 복사합니다.
 * 고칠 때는 VERSION·HISTORY 를 함께 바꿉니다. (저장소 기록이 곧 변경 증빙입니다.)
 */
(function () {
  'use strict';

  /* ── 1. 설정 ── */
  /* 문의 메일: 화면에 주소를 쓰지 않고 '메일로 문의하기' 버튼만 보입니다. 누를 때 주소를 합쳐 메일 앱을 엽니다. */
  var CONTACT = ['posdcorb', 'naver.com'];   // ← [아이디, 도메인] (비우면 "문의처 설정 전"으로 표시)
  var VERSION = '1.3', EFFECTIVE = '2026.12.18.';
  var HISTORY = [
    ['1.3', '2026.12.18.', '문의처를 주소 대신 "메일로 문의하기" 버튼으로 표시'],
    ['1.2', '2026.12.18.', '앱의 성격(기관 비연계 업무 보조 도구) 명시'],
    ['1.1', '2026.12.18.', 'PrivacyVeil 원칙(수집 안 함·저장 안 함·최소한)으로 단순화'],
    ['1.0', '2026.12.18.', '최초 제정']
  ];

  /* ── 2. 공통 원칙 (모든 앱 동일) ── */
  var PRINCIPLES = [
    ['수집하지 않습니다', '이름, 연락처, 주민등록번호 같은 개인정보를 묻지 않고, 회원가입도 받지 않습니다.'],
    ['저장하지 않습니다', '입력한 내용은 서버에 남기지 않습니다. 이 기기의 브라우저에 남는 내용은 이 기기 안에만 있고, 브라우저 데이터를 지우면 사라집니다.'],
    ['최소한만 씁니다', '기능에 꼭 필요한 정보만 쓰고, 추적·광고 도구는 넣지 않습니다.']
  ];
  var RULES = [
    ['이 앱들의 성격', ['담당자가 업무 능률과 정합성을 높이려고 만든 보조 도구입니다.', '기관의 공식 시스템이 아니며 기관 시스템과 연계하지 않습니다.', '공식 기록과 결재는 기관의 공식 절차로 처리합니다.']],
    ['보안', ['모든 앱은 암호화된 연결(HTTPS)로만 제공합니다.', 'API 키 같은 비밀 값은 서버에만 두고, 소스 저장소는 비공개로 둡니다.', '문제가 생기면 그 기능을 바로 멈추고 원인을 고친 뒤 다시 엽니다. 개인정보와 관련된 일이면 법령에 따라 알립니다.']],
    ['AI 윤리', ['생성형 AI를 쓰는 앱은 화면에 "AI 사용"을 표시합니다.', 'AI 결과는 초안입니다. 사람이 확인한 뒤에만 쓰고, 사람에 대한 판단을 AI가 혼자 내리지 않게 합니다.', '개인정보는 AI에 넣지 않습니다. 필요하면 PrivacyVeil로 가린 뒤에 넣습니다.']],
    ['이용자에게 부탁드립니다', ['입력 칸에 다른 사람의 개인정보를 적지 마세요.', '결과는 참고용입니다. 중요한 결정은 공식 자료로 확인하세요.']]
  ];

  /* ── 3. 앱별 안내 ──
   * uses: 이 앱이 쓰는 정보와 그 정보가 머무는 곳 (사실만 적습니다)
   * exception: 원칙과 다르게 기기 밖에 남기는 정보가 있으면 한 줄로 밝힙니다
   * ai: 생성형 AI를 쓰는 부분 (안 쓰면 생략) */
  var APPS = {
    privacyveil: { name: '베일로 가리는 개인정보; PrivacyVeil', uses: '올린 문서는 가리는 작업에만 쓰고 저장하지 않습니다.',
      tip: '자동으로 못 찾은 정보가 있을 수 있으니, 공유 전에 결과를 끝까지 눈으로 확인하세요.' },
    findiag: { name: '2027 사립대학 재정진단 모의계산', uses: '입력한 결산값은 이 기기의 브라우저에만 있고 서버로 보내지 않습니다.',
      tip: '모의계산입니다. 공식 판정은 교육부 발표 자료로 확인하세요.' },
    beacon: { name: '나 여기 있어', uses: '마이크 소리는 이 기기 안에서 박수인지만 판단하고, 녹음하거나 밖으로 보내지 않습니다.',
      tip: '쓰지 않을 때는 멈춤을 눌러 마이크를 끄세요.' },
    givinghub: { name: '이웃 기웃', uses: '고른 동네(시·군·구)는 이 기기의 브라우저에만 기억합니다. 봉사·기부 정보는 1365 공개 자료를 조회합니다.',
      exception: '"의견 보내기"에 적은 내용은 운영자 메일로 전달됩니다.',
      tip: '신청과 기부는 1365 공식 페이지에서 하세요. 의견에는 개인정보를 적지 마세요.' },
    opex: { name: '부서운영비 정산', uses: '실명 대신 사용자 번호로 씁니다.',
      exception: '정산을 위해 사용자 번호·PIN·사용 내역을 서버(Cloudflare D1)에 저장합니다.',
      tip: 'PIN은 다른 사람과 나누지 말고, 내용 칸에 이름·연락처를 적지 마세요.' },
    bdoffice: { name: '전공심화과정 공유오피스',
      exception: '업무 기록을 서버(Cloudflare D1)에 저장합니다.',
      tip: '학생 이름·학번·연락처 같은 개인정보는 올리지 마세요.' },
    dhal: { name: 'Data & Human Atlas Lab 가상연구실', uses: '결재함 보고서(최근 30건)와 최근 첨부의 글자는 이 기기의 브라우저에만 저장합니다. 지시에 주민등록번호·학번·연락처 같은 말이 있으면 보내지 않고 멈춥니다.',
      exception: '지시문과 첨부 내용은 답을 만들기 위해 이용자의 claude.ai AI(Claude)로 보냅니다.',
      ai: '연구원 답변·보고서 초안·영상 스토리보드를 생성형 AI가 만듭니다. 연구원과 연구실은 AI로 만든 가상입니다.',
      tip: '개인정보·학교 내부자료는 넣지 말고, 보고서의 사실·법령·인용은 승인 전에 원문으로 확인하세요.' },
    gyeongjae: { name: '慶齋 경재' },
    apply2027: { name: '지원현황' }
  };

  /* ── 4. 화면 ── */
  var me = document.currentScript, key = (me && me.getAttribute('data-app')) || '', app = APPS[key] || null;
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ul(a) { return '<ul>' + a.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>'; }

  var CSS = ':host{all:initial}*{box-sizing:border-box}' +
    '.w{--o:#556B2F;--bg:#fff;--soft:#F3F5EE;--ink:#1F2A16;--mute:#5B6650;--line:#D9DECF;--warn:#B45309;font:14px/1.6 "IBM Plex Sans KR","Pretendard","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif;color:var(--ink)}' +
    '@media (prefers-color-scheme:dark){.w{--o:#9DB86A;--bg:#161A12;--soft:#1F2519;--ink:#EEF2E6;--mute:#B2BBA4;--line:#334028;--warn:#F5B94A}}' +
    '.fab{position:fixed;right:14px;bottom:14px;z-index:2147483000;display:flex;align-items:center;gap:6px;border:1px solid var(--line);background:var(--bg);color:var(--ink);border-radius:999px;padding:7px 12px;font:inherit;font-size:13px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.14)}' +
    '.inl{all:unset;cursor:pointer;color:var(--o);text-decoration:underline;text-underline-offset:3px;font:inherit}' +
    'button:focus-visible,a:focus-visible{outline:2px solid var(--o);outline-offset:2px}' +
    '.ai{font-size:11px;font-weight:700;color:var(--warn);border:1px solid currentColor;border-radius:999px;padding:0 6px;line-height:18px}' +
    'svg{width:16px;height:16px;flex:none}' +
    'dialog{border:0;padding:0;border-radius:14px;width:min(560px,94vw);max-height:88vh;background:var(--bg);color:var(--ink);box-shadow:0 24px 60px rgba(0,0,0,.35)}dialog::backdrop{background:rgba(15,20,10,.45)}' +
    '.hd{display:flex;gap:12px;align-items:flex-start;padding:18px 20px 12px;border-bottom:1px solid var(--line)}.hd h2{margin:0;font-size:17px}.hd p{margin:2px 0 0;color:var(--mute);font-size:12.5px}' +
    '.x{margin-left:auto;border:1px solid var(--line);background:var(--soft);color:var(--ink);border-radius:8px;min-width:36px;min-height:36px;font-size:18px;cursor:pointer}' +
    '.bd{padding:16px 20px 20px;overflow:auto;max-height:calc(88vh - 80px)}' +
    '.three{display:grid;gap:8px;margin:0 0 6px}.three div{background:var(--soft);border-left:4px solid var(--o);border-radius:6px;padding:9px 12px}.three b{display:block}' +
    'h3{font-size:14.5px;margin:18px 0 4px}ul{margin:4px 0 0;padding-left:20px}li{margin:2px 0}' +
    '.app{border:1px solid var(--line);border-radius:10px;padding:10px 14px}.app p{margin:4px 0}.ex{color:var(--warn)}' +
    '.mail{border:1px solid var(--o);background:var(--soft);color:var(--o);border-radius:8px;padding:5px 12px;font:inherit;cursor:pointer}' +
    '.meta{color:var(--mute);font-size:12.5px}a{color:var(--o)}table{border-collapse:collapse;font-size:12.5px;margin-top:4px}td{border:1px solid var(--line);padding:3px 8px}' +
    '@media (max-width:520px){.fab .l{display:none}.bd{padding:14px}}';
  var SHIELD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z"/><path d="M9 12l2 2 4-4"/></svg>';

  function content() {
    var h = '<div class="three">' + PRINCIPLES.map(function (p) { return '<div><b>' + esc(p[0]) + '</b>' + esc(p[1]) + '</div>'; }).join('') + '</div>';
    if (app && (app.uses || app.exception || app.ai || app.tip)) {
      h += '<h3>이 앱에서는</h3><div class="app">' +
        (app.uses ? '<p>' + esc(app.uses) + '</p>' : '') +
        (app.exception ? '<p class="ex"><b>예외</b> ' + esc(app.exception) + '</p>' : '') +
        (app.ai ? '<p class="ex"><b>AI 사용</b> ' + esc(app.ai) + '</p>' : '') +
        (app.tip ? '<p><b>사용 팁</b> ' + esc(app.tip) + '</p>' : '') + '</div>';
    }
    h += RULES.map(function (r) { return '<h3>' + esc(r[0]) + '</h3>' + ul(r[1]); }).join('');
    h += '<h3>문의</h3><p>' + (CONTACT && CONTACT[0] ? '<button class="mail" type="button">메일로 문의하기</button><br><span class="meta mailnote" role="status"></span>' : '문의처 설정 전') +
      '<br><span class="meta">개인정보 보호법, 인공지능 기본법(2026.1.22. 시행), 소속 기관 규정을 따릅니다.</span></p>' +
      '<table>' + HISTORY.map(function (r) { return '<tr><td>' + r.map(esc).join('</td><td>') + '</td></tr>'; }).join('') + '</table>';
    return h;
  }

  function build() {
    var aiChip = app && app.ai ? '<span class="ai" title="이 앱은 생성형 AI를 씁니다">AI 사용</span>' : '';
    var slot = document.querySelector('[data-posdcorb-policy]');
    var host = document.createElement('div'), root = host.attachShadow({ mode: 'open' });
    root.innerHTML = '<style>' + CSS + '</style><div class="w">' +
      (slot ? '' : '<button class="fab" type="button" aria-haspopup="dialog">' + SHIELD + '<span class="l">개인정보·AI 원칙</span>' + aiChip + '</button>') +
      '<dialog aria-labelledby="t"><div class="hd"><div><h2 id="t">개인정보·보안·AI 원칙</h2><p>' + esc(app ? app.name : 'posdcorb 웹앱') +
      ' · 버전 ' + VERSION + ' · 시행 ' + EFFECTIVE + '</p></div><button class="x" type="button" aria-label="닫기">×</button></div>' +
      '<div class="bd">' + content() + '</div></dialog></div>';
    document.body.appendChild(host);
    var dlg = root.querySelector('dialog');
    function open() { if (!dlg.open) dlg.showModal(); }
    root.querySelector('.x').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    var mail = root.querySelector('.mail');
    if (mail) mail.addEventListener('click', function () {
      var addr = CONTACT[0] + '@' + CONTACT[1], note = root.querySelector('.mailnote');
      var a = document.createElement('a'); a.href = 'mailto:' + addr + '?subject=' + encodeURIComponent('[' + (app ? app.name : 'posdcorb') + '] 문의');
      a.target = '_blank'; a.rel = 'noopener'; root.appendChild(a); try { a.click(); } catch (e) {} a.remove();
      var done = function (ok) { note.textContent = ok ? '메일 주소를 복사했습니다. 메일 앱이 열리지 않으면 받는 사람 칸에 붙여 넣어 보내 주세요.' : '메일 앱이 열리지 않으면 이 창을 연 앱의 다른 화면에서 다시 시도해 주세요.'; };
      try { navigator.clipboard.writeText(addr).then(function () { done(true); }, function () { done(false); }); } catch (e) { done(false); }
    });
    var fab = root.querySelector('.fab'); if (fab) fab.addEventListener('click', open);
    if (slot) {
      var sr = slot.attachShadow({ mode: 'open' });
      sr.innerHTML = '<style>' + CSS + '</style><span class="w"><button class="inl" type="button" aria-haspopup="dialog">개인정보·AI 원칙</button>' + (aiChip ? ' ' + aiChip : '') + '</span>';
      sr.querySelector('button').addEventListener('click', open);
    }
    window.posdcorbPolicy = { open: open, version: VERSION, app: key };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
