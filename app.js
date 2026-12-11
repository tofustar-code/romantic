import React, { useEffect, useMemo, useState } from 'https://esm.sh/react@18.3.1?dev';
import { createRoot } from 'https://esm.sh/react-dom@18.3.1/client?dev';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const CONFIG = {
  brandName: '낭만1번지',
  slogan: '함께 정하고, 함께 떠나고, 함께 기록하는 우리들의 여행 스케치',
  supabaseUrl: 'https://susfxvtsampovqaqdaeh.supabase.co',
  supabasePublishableKey: 'sb_publishable_SdKJ4L_jxXVNXxqdz9hZuA_ak7Phb_S',
  galleryUrl: 'https://padlet.com/tofustart/romantic',
  thinkerbellUrl: 'https://sites.google.com/view/tofu1/홈',
  chatgptUrl: 'https://chatgpt.com/',
  storageKey: 'romantic_simple_store_v6',
  sessionKey: 'romantic_simple_session_v6',
  startBunjiNumber: 3
};

function makeUuid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

let supabase = null;
try {
  supabase = createClient(CONFIG.supabaseUrl, CONFIG.supabasePublishableKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
} catch {
  supabase = null;
}

// 예시 데이터 없이 빈 초기 상태 생성 (관리자 계정 1개만 기본 운영용으로 유지)
function createEmptyState() {
  return {
    members: [
      { id: 'admin-default', nickname: '낭만대장', pin: '1234', role: 'admin' }
    ],
    bunjiCounter: CONFIG.startBunjiNumber,
    projects: [],
    destCandidates: [],
    schedCandidates: [],
    stage1Votes: [],
    places: [],
    placeVotes: [],
    posts: []
  };
}

function loadData() {
  const empty = createEmptyState();
  try {
    const raw = localStorage.getItem(CONFIG.storageKey);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    return {
      ...empty,
      ...parsed,
      members: Array.isArray(parsed.members) ? parsed.members : empty.members,
      bunjiCounter: Math.max(CONFIG.startBunjiNumber, Number(parsed.bunjiCounter) || CONFIG.startBunjiNumber),
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      destCandidates: Array.isArray(parsed.destCandidates) ? parsed.destCandidates : [],
      schedCandidates: Array.isArray(parsed.schedCandidates) ? parsed.schedCandidates : [],
      stage1Votes: Array.isArray(parsed.stage1Votes) ? parsed.stage1Votes : [],
      places: Array.isArray(parsed.places) ? parsed.places : [],
      placeVotes: Array.isArray(parsed.placeVotes) ? parsed.placeVotes : [],
      posts: Array.isArray(parsed.posts) ? parsed.posts : []
    };
  } catch {
    return empty;
  }
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { errorMsg: '' };
  }
  static getDerivedStateFromError(error) {
    return { errorMsg: error && error.message ? error.message : '화면 렌더링 중 오류가 발생했습니다.' };
  }
  render() {
    if (this.state.errorMsg) {
      return React.createElement(
        'div',
        { className: 'wrap', style: { padding: '2rem 1rem' } },
        React.createElement(
          'div',
          { className: 'card' },
          React.createElement('h2', null, '화면 표시 안내'),
          React.createElement('p', { className: 'muted' }, this.state.errorMsg),
          React.createElement(
            'button',
            {
              className: 'btn-primary',
              onClick: () => {
                try { localStorage.removeItem(CONFIG.storageKey); } catch {}
                window.location.reload();
              }
            },
            '초기화 후 새로고침'
          )
        )
      );
    }
    return this.props.children;
  }
}

function App() {
  const [db, setDb] = useState(loadData);
  const [tab, setTab] = useState('notice');
  const [projId, setProjId] = useState('');
  const [toast, setToast] = useState('');

  const [session, setSession] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(CONFIG.sessionKey) || 'null');
    } catch {
      return null;
    }
  });
  const [nickInput, setNickInput] = useState('');
  const [pinInput, setPinInput] = useState('');

  // 낭만계획방 입력 상태
  const [destTitle, setDestTitle] = useState('');
  const [schedTitle, setSchedTitle] = useState('');
  const [placeName, setPlaceName] = useState('');
  const [placeCat, setPlaceCat] = useState('맛집');
  const [placeReason, setPlaceReason] = useState('');
  const [finalDestInput, setFinalDestInput] = useState('');
  const [finalSchedInput, setFinalSchedInput] = useState('');
  const [finalNoticeInput, setFinalNoticeInput] = useState('');

  // 낭만수다방 & 관리자 글 수정 상태
  const [postText, setPostText] = useState('');
  const [editingPostId, setEditingPostId] = useState('');
  const [editingPostText, setEditingPostText] = useState('');

  // 낭만제작방 상태
  const [ratio, setRatio] = useState('3:4');

  // 관리자 프로젝트 및 참여자 ID 관리 상태
  const [newProjTitle, setNewProjTitle] = useState('');
  const [newProjPeriod, setNewProjPeriod] = useState('');
  const [editingProjId, setEditingProjId] = useState('');
  const [editingProjTitle, setEditingProjTitle] = useState('');
  const [editingProjPeriod, setEditingProjPeriod] = useState('');
  const [editingProjNotice, setEditingProjNotice] = useState('');

  const [newMemberNick, setNewMemberNick] = useState('');
  const [newMemberPin, setNewMemberPin] = useState('');
  const [newMemberRole, setNewMemberRole] = useState('member');

  useEffect(() => {
    try {
      localStorage.setItem(CONFIG.storageKey, JSON.stringify(db));
    } catch {}
  }, [db]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    (async () => {
      try {
        const { data, error } = await supabase
          .from('romantic_projects')
          .select('*')
          .order('created_at', { ascending: true });
        if (!active || error || !Array.isArray(data)) return;
        setDb((prev) => {
          const mapped = data.map((row) => ({
            id: row.id,
            bunjiNumber: row.bunji_number,
            bunjiLabel: row.bunji_number ? `낭만${row.bunji_number}번지` : null,
            title: row.title,
            destination: row.confirmed_destination || row.destination || '',
            period: row.period || '',
            schedule: row.confirmed_schedule || '',
            notice: row.confirmed_notice || '',
            step: row.step || 1,
            status: row.status || '1단계 · 여행지·일정'
          }));
          const maxB = Math.max(
            CONFIG.startBunjiNumber,
            prev.bunjiCounter || CONFIG.startBunjiNumber,
            ...mapped.map((m) => (m.bunjiNumber ? m.bunjiNumber + 1 : CONFIG.startBunjiNumber))
          );
          return {
            ...prev,
            bunjiCounter: maxB,
            projects: mapped
          };
        });
      } catch {}
    })();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (db.projects.length === 0) {
      setProjId('');
      return;
    }
    if (!projId || !db.projects.some((p) => p.id === projId)) {
      setProjId(db.projects[0].id);
    }
  }, [db.projects, projId]);

  const currentProject = useMemo(
    () => db.projects.find((p) => p.id === projId) || db.projects[0] || null,
    [db.projects, projId]
  );

  useEffect(() => {
    if (!currentProject) return;
    setFinalDestInput(currentProject.destination || '');
    setFinalSchedInput(currentProject.schedule || '');
    setFinalNoticeInput(currentProject.notice || '');
  }, [currentProject?.id, currentProject?.destination, currentProject?.schedule, currentProject?.notice]);

  const confirmedList = useMemo(
    () => db.projects.filter((p) => p.status === '최종 확정' && p.bunjiNumber),
    [db.projects]
  );

  const isAdmin = Boolean(session && session.role === 'admin');

  function login(e) {
    e.preventDefault();
    const found = db.members.find(
      (m) => m.nickname.toLowerCase() === nickInput.trim().toLowerCase() && m.pin === pinInput.trim()
    );
    if (!found) return setToast('닉네임 또는 PIN을 확인해 주세요.');
    const next = { id: found.id, nickname: found.nickname, role: found.role };
    try { sessionStorage.setItem(CONFIG.sessionKey, JSON.stringify(next)); } catch {}
    setSession(next);
    setPinInput('');
    setToast(`${found.nickname}님으로 로그인되었습니다.`);
  }

  function logout() {
    try { sessionStorage.removeItem(CONFIG.sessionKey); } catch {}
    setSession(null);
    setToast('로그아웃되었습니다.');
  }

  function getNextBunjiNumber(state) {
    const existingNums = state.projects
      .map((p) => Number(p.bunjiNumber) || 0)
      .filter((n) => n >= CONFIG.startBunjiNumber);
    const maxUsed = existingNums.length > 0 ? Math.max(...existingNums) : CONFIG.startBunjiNumber - 1;
    return Math.max(CONFIG.startBunjiNumber, Number(state.bunjiCounter) || CONFIG.startBunjiNumber, maxUsed + 1);
  }

  // 낭만계획방 스텝별 관리자 확정
  function confirmStep1() {
    if (!isAdmin) return setToast('관리자만 단계를 확정할 수 있습니다.');
    if (!currentProject) return;

    const projDests = db.destCandidates.filter((d) => d.projectId === currentProject.id);
    const projScheds = db.schedCandidates.filter((s) => s.projectId === currentProject.id);

    const topDest = projDests
      .map((c) => ({
        title: c.title,
        votes: db.stage1Votes.filter((v) => v.projectId === currentProject.id && v.type === 'dest' && v.candId === c.id).length
      }))
      .sort((a, b) => b.votes - a.votes)[0];

    const topSched = projScheds
      .map((c) => ({
        title: c.title,
        votes: db.stage1Votes.filter((v) => v.projectId === currentProject.id && v.type === 'sched' && v.candId === c.id).length
      }))
      .sort((a, b) => b.votes - a.votes)[0];

    const chosenDest = (finalDestInput.trim() || topDest?.title || currentProject.destination || '').trim();
    const chosenSched = (finalSchedInput.trim() || topSched?.title || currentProject.schedule || '').trim();

    setDb((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === currentProject.id
          ? {
              ...p,
              destination: chosenDest,
              schedule: chosenSched,
              step: Math.max(Number(p.step) || 1, 2),
              status: p.status === '최종 확정' ? '최종 확정' : '2단계 · 추천 장소 등록'
            }
          : p
      )
    }));
    setToast('1단계가 확정되어 2단계(추천 장소 등록)로 넘어갔습니다.');
  }

  function confirmStep2() {
    if (!isAdmin) return setToast('관리자만 단계를 확정할 수 있습니다.');
    if (!currentProject) return;

    setDb((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === currentProject.id
          ? {
              ...p,
              step: Math.max(Number(p.step) || 2, 3),
              status: p.status === '최종 확정' ? '최종 확정' : '3단계 · 추천 장소 투표'
            }
          : p
      )
    }));
    setToast('2단계가 확정되어 3단계(추천 장소 투표)로 넘어갔습니다.');
  }

  async function confirmStep3AndFinalize() {
    if (!isAdmin) return setToast('관리자만 최종 확정을 할 수 있습니다.');
    if (!currentProject) return;

    const assignedNum = currentProject.bunjiNumber || getNextBunjiNumber(db);
    const label = `낭만${assignedNum}번지`;
    const chosenDest = (finalDestInput.trim() || currentProject.destination || '').trim();
    const chosenSched = (finalSchedInput.trim() || currentProject.schedule || '').trim();
    const chosenNotice = (finalNoticeInput.trim() || currentProject.notice || '').trim();

    setDb((prev) => ({
      ...prev,
      bunjiCounter: Math.max(Number(prev.bunjiCounter) || CONFIG.startBunjiNumber, assignedNum + 1),
      projects: prev.projects.map((p) =>
        p.id === currentProject.id
          ? {
              ...p,
              bunjiNumber: assignedNum,
              bunjiLabel: label,
              destination: chosenDest,
              schedule: chosenSched,
              notice: chosenNotice,
              step: 4,
              status: '최종 확정'
            }
          : p
      )
    }));

    if (supabase) {
      try {
        await supabase
          .from('romantic_projects')
          .update({
            bunji_number: assignedNum,
            status: '최종 확정',
            confirmed_destination: chosenDest,
            confirmed_schedule: chosenSched,
            confirmed_notice: chosenNotice,
            confirmed_by: session.nickname
          })
          .eq('id', currentProject.id);
      } catch {}
    }

    setTab('notice');
    setToast(`${label}으로 최종 확정되어 공지사항에 게시되었습니다.`);
  }

  function voteStage1(type, candId) {
    if (!session) return setToast('먼저 로그인해 주세요.');
    if (!currentProject) return;
    setDb((prev) => {
      const filtered = prev.stage1Votes.filter(
        (v) => !(v.projectId === currentProject.id && v.by === session.nickname && v.type === type)
      );
      return {
        ...prev,
        stage1Votes: [...filtered, { projectId: currentProject.id, by: session.nickname, type, candId }]
      };
    });
    setToast('투표가 반영되었습니다.');
  }

  function addPlace(e) {
    e.preventDefault();
    if (!session) return setToast('먼저 로그인해 주세요.');
    if (!currentProject || !placeName.trim()) return;
    setDb((prev) => ({
      ...prev,
      places: [
        ...prev.places,
        {
          id: makeUuid(),
          projectId: currentProject.id,
          name: placeName.trim(),
          category: placeCat,
          reason: placeReason.trim(),
          by: session.nickname
        }
      ]
    }));
    setPlaceName('');
    setPlaceReason('');
    setToast('추천 장소가 등록되었습니다.');
  }

  function togglePlaceVote(placeId) {
    if (!session) return setToast('먼저 로그인해 주세요.');
    if (!currentProject) return;
    setDb((prev) => {
      const exists = prev.placeVotes.some(
        (v) => v.projectId === currentProject.id && v.placeId === placeId && v.by === session.nickname
      );
      return {
        ...prev,
        placeVotes: exists
          ? prev.placeVotes.filter(
              (v) => !(v.projectId === currentProject.id && v.placeId === placeId && v.by === session.nickname)
            )
          : [...prev.placeVotes, { projectId: currentProject.id, placeId, by: session.nickname }]
      };
    });
  }

  function addPost(e) {
    e.preventDefault();
    if (!session) return setToast('먼저 로그인해 주세요.');
    if (!currentProject || !postText.trim()) return;
    setDb((prev) => ({
      ...prev,
      posts: [
        {
          id: makeUuid(),
          projectId: currentProject.id,
          by: session.nickname,
          text: postText.trim(),
          likes: [],
          createdAt: new Date().toISOString()
        },
        ...prev.posts
      ]
    }));
    setPostText('');
    setToast('글이 등록되었습니다.');
  }

  function startEditPost(post) {
    setEditingPostId(post.id);
    setEditingPostText(post.text);
  }

  function saveEditPost(postId) {
    if (!isAdmin) return setToast('관리자만 글을 수정할 수 있습니다.');
    if (!editingPostText.trim()) return;
    setDb((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId ? { ...p, text: editingPostText.trim(), updatedAt: new Date().toISOString() } : p
      )
    }));
    setEditingPostId('');
    setEditingPostText('');
    setToast('등록된 글이 수정되었습니다.');
  }

  function deletePost(postId) {
    if (!isAdmin) return setToast('관리자만 글을 삭제할 수 있습니다.');
    setDb((prev) => ({
      ...prev,
      posts: prev.posts.filter((p) => p.id !== postId)
    }));
    if (editingPostId === postId) {
      setEditingPostId('');
      setEditingPostText('');
    }
    setToast('등록된 글이 삭제되었습니다.');
  }

  function toggleLike(postId) {
    if (!session) return setToast('먼저 로그인해 주세요.');
    setDb((prev) => ({
      ...prev,
      posts: prev.posts.map((p) => {
        if (p.id !== postId) return p;
        const has = p.likes.includes(session.nickname);
        return { ...p, likes: has ? p.likes.filter((n) => n !== session.nickname) : [...p.likes, session.nickname] };
      })
    }));
  }

  async function createProject(e) {
    e.preventDefault();
    if (!isAdmin) return setToast('관리자만 프로젝트를 만들 수 있습니다.');
    if (!newProjTitle.trim()) return;
    const id = makeUuid();
    const title = newProjTitle.trim();
    const period = newProjPeriod.trim();

    const created = {
      id,
      bunjiNumber: null,
      bunjiLabel: null,
      title,
      destination: '',
      period,
      schedule: '',
      notice: '',
      step: 1,
      status: '1단계 · 여행지·일정'
    };

    setDb((prev) => ({
      ...prev,
      projects: [created, ...prev.projects]
    }));

    if (supabase) {
      try {
        await supabase.from('romantic_projects').insert({
          id,
          bunji_number: null,
          title,
          destination: '',
          period,
          summary: '',
          cover_image: '',
          status: '준비 중',
          allow_place_vote_change: true,
          confirmed_destination: '',
          confirmed_schedule: '',
          confirmed_notice: ''
        });
      } catch {}
    }

    setProjId(id);
    setNewProjTitle('');
    setNewProjPeriod('');
    setTab('plan');
    setToast('새 프로젝트가 생성되었습니다.');
  }

  function startEditProject(p) {
    setEditingProjId(p.id);
    setEditingProjTitle(p.title || '');
    setEditingProjPeriod(p.period || '');
    setEditingProjNotice(p.notice || '');
  }

  async function saveEditProject(projectId) {
    if (!isAdmin) return setToast('관리자만 수정할 수 있습니다.');
    const t = editingProjTitle.trim();
    const per = editingProjPeriod.trim();
    const not = editingProjNotice.trim();
    if (!t) return;

    setDb((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId ? { ...p, title: t, period: per, notice: not } : p
      )
    }));

    if (supabase) {
      try {
        await supabase
          .from('romantic_projects')
          .update({ title: t, period: per, confirmed_notice: not })
          .eq('id', projectId);
      } catch {}
    }

    setEditingProjId('');
    setToast('공지/프로젝트 내용이 수정되었습니다.');
  }

  async function deleteProject(projectId) {
    if (!isAdmin) return setToast('관리자만 삭제할 수 있습니다.');
    setDb((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== projectId),
      destCandidates: prev.destCandidates.filter((d) => d.projectId !== projectId),
      schedCandidates: prev.schedCandidates.filter((s) => s.projectId !== projectId),
      stage1Votes: prev.stage1Votes.filter((v) => v.projectId !== projectId),
      places: prev.places.filter((pl) => pl.projectId !== projectId),
      placeVotes: prev.placeVotes.filter((pv) => pv.projectId !== projectId),
      posts: prev.posts.filter((po) => po.projectId !== projectId)
    }));

    if (supabase) {
      try {
        await supabase.from('romantic_projects').delete().eq('id', projectId);
      } catch {}
    }

    if (editingProjId === projectId) setEditingProjId('');
    setToast('프로젝트 및 관련 글이 삭제되었습니다.');
  }

  function addMember(e) {
    e.preventDefault();
    if (!isAdmin) return setToast('관리자만 참여자 ID를 추가할 수 있습니다.');
    const nick = newMemberNick.trim();
    const pin = newMemberPin.trim();
    if (!nick || pin.length < 4) return setToast('참여자 ID(닉네임)와 4자리 이상 PIN을 입력해 주세요.');
    const exists = db.members.some((m) => m.nickname.toLowerCase() === nick.toLowerCase());
    if (exists) return setToast('이미 등록된 참여자 ID입니다.');

    setDb((prev) => ({
      ...prev,
      members: [
        ...prev.members,
        { id: makeUuid(), nickname: nick, pin, role: newMemberRole }
      ]
    }));
    setNewMemberNick('');
    setNewMemberPin('');
    setNewMemberRole('member');
    setToast(`${nick} 참여자 ID가 등록되었습니다.`);
  }

  function deleteMember(memberId, nickname) {
    if (!isAdmin) return setToast('관리자만 참여자 ID를 삭제할 수 있습니다.');
    if (session && session.nickname === nickname) {
      return setToast('현재 로그인 중인 관리자 계정은 삭제할 수 없습니다.');
    }
    setDb((prev) => ({
      ...prev,
      members: prev.members.filter((m) => m.id !== memberId)
    }));
    setToast(`${nickname} 참여자 ID가 삭제되었습니다.`);
  }

  const currentStep = Number(currentProject?.step) || 1;

  const posterPrompt = useMemo(() => {
    const target = currentProject?.status === '최종 확정' ? currentProject : confirmedList[0];
    if (!target) return '';
    const places = db.places.filter((p) => p.projectId === target.id).map((p) => p.name).join(', ');
    return `[낭만1번지 여행 포스터 · 비율 ${ratio}]
번지: ${target.bunjiLabel || ''}
제목: ${target.title}
여행지: ${target.destination}
기간/일정: ${target.period} (${target.schedule})
추천 장소: ${places || ''}
스타일: 따뜻한 크림·베이지·테라코타·세이지 감성의 여행 다이어리 포스터, 지도와 동선 스케치 포함`;
  }, [currentProject, confirmedList, db.places, ratio]);

  return (
    <div>
      <header>
        <div className="wrap">
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: '0.8rem' }}>
            <div>
              <h1>{CONFIG.brandName} 여행스케치</h1>
              <p className="slogan">{CONFIG.slogan}</p>
            </div>
            {session ? (
              <div className="row">
                <span className="badge badge-sage">{session.nickname} ({isAdmin ? '관리자' : '참여자'})</span>
                <button className="btn-secondary" onClick={logout}>로그아웃</button>
              </div>
            ) : (
              <form className="row" onSubmit={login}>
                <input placeholder="닉네임" value={nickInput} onChange={(e) => setNickInput(e.target.value)} style={{ width: 145, marginBottom: 0 }} />
                <input type="password" placeholder="PIN" value={pinInput} onChange={(e) => setPinInput(e.target.value)} style={{ width: 115, marginBottom: 0 }} />
                <button className="btn-primary" type="submit">로그인</button>
              </form>
            )}
          </div>

          <div className="row">
            {[
              ['notice', '공지사항'],
              ['plan', '낭만계획방'],
              ['chat', '낭만수다방'],
              ['studio', '낭만제작방']
            ].map(([id, label]) => (
              <button key={id} className={`nav-btn ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)}>
                {label}
              </button>
            ))}
            {isAdmin && (
              <button className={`nav-btn ${tab === 'admin' ? 'active' : ''}`} onClick={() => setTab('admin')}>
                관리자 모드
              </button>
            )}
            <a className="nav-btn" href={CONFIG.galleryUrl} target="_blank" rel="noopener noreferrer">낭만갤러리 ↗</a>
          </div>
        </div>
      </header>

      <main className="wrap">
        {toast && (
          <div className="toast">
            <span>{toast}</span>
            <button className="btn-secondary" onClick={() => setToast('')}>닫기</button>
          </div>
        )}

        {tab !== 'notice' && tab !== 'admin' && db.projects.length > 0 && currentProject && (
          <div className="card row" style={{ justifyContent: 'space-between' }}>
            <div>
              <span className="muted">현재 프로젝트: </span>
              <strong>{currentProject.title}</strong>
              {currentProject.bunjiLabel && <span className="badge badge-bunji" style={{ marginLeft: 6 }}>{currentProject.bunjiLabel}</span>}
              <span className="badge badge-sage" style={{ marginLeft: 6 }}>{currentProject.status}</span>
            </div>
            <select value={currentProject.id} onChange={(e) => setProjId(e.target.value)} style={{ width: 250, marginBottom: 0 }}>
              {db.projects.map((p) => (
                <option key={p.id} value={p.id}>{p.bunjiLabel ? `[${p.bunjiLabel}] ` : ''}{p.title}</option>
              ))}
            </select>
          </div>
        )}

        {/* 공지사항 (낭만3번지부터 순차 넘버링) */}
        {tab === 'notice' && (
          <div className="card">
            <h2>공지사항</h2>
            <p className="muted">최종 확정 공지는 낭만3번지부터 순차적으로 번호가 부여됩니다.</p>
            {confirmedList.length === 0 ? (
              <p className="muted">등록된 확정 공지사항이 없습니다.</p>
            ) : (
              confirmedList.map((p) => (
                <div key={p.id} className="card" style={{ background: '#fffcf7' }}>
                  <span className="badge badge-bunji">{p.bunjiLabel}</span>
                  <h3 style={{ marginTop: 6 }}>{p.title}</h3>
                  {p.destination && <p><strong>여행지:</strong> {p.destination}</p>}
                  {p.period && <p><strong>기간:</strong> {p.period}</p>}
                  {p.schedule && <p><strong>일정:</strong> {p.schedule}</p>}
                  {p.notice && <p><strong>안내:</strong> {p.notice}</p>}
                  {isAdmin && (
                    <div className="row" style={{ marginTop: '0.6rem' }}>
                      <button className="btn-secondary" onClick={() => { startEditProject(p); setTab('admin'); }}>수정</button>
                      <button className="btn-danger" onClick={() => deleteProject(p.id)}>삭제</button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* 낭만계획방: 스텝별 관리자 확정 시 다음 단계 진행 */}
        {tab === 'plan' && (
          !currentProject ? (
            <div className="card">
              <h2>낭만계획방</h2>
              <p className="muted">진행 중인 프로젝트가 없습니다. 관리자 모드에서 새 프로젝트를 생성해 주세요.</p>
            </div>
          ) : (
            <>
              <div className="card">
                <h2>낭만계획방 — {currentProject.title}</h2>
                <div className="row" style={{ marginTop: '0.5rem' }}>
                  {[
                    [1, '1단계 · 여행지/일정'],
                    [2, '2단계 · 장소 등록'],
                    [3, '3단계 · 장소 투표'],
                    [4, '4단계 · 최종 확정']
                  ].map(([stNum, stLabel]) => (
                    <span
                      key={stNum}
                      className={`badge ${currentStep >= stNum ? 'badge-bunji' : 'badge-sage'}`}
                    >
                      {stLabel}
                    </span>
                  ))}
                </div>
              </div>

              {currentStep === 1 && (
                <div className="card">
                  <h3>1단계 · 여행지 및 일정 후보 투표</h3>
                  <div className="grid-2" style={{ marginTop: '0.8rem' }}>
                    <div>
                      <h4>여행지 후보</h4>
                      {db.destCandidates.filter((d) => d.projectId === currentProject.id).map((c) => {
                        const cnt = db.stage1Votes.filter((v) => v.projectId === currentProject.id && v.type === 'dest' && v.candId === c.id).length;
                        return (
                          <div key={c.id} className="card" style={{ padding: '0.8rem' }}>
                            <strong>{c.title}</strong> <span className="badge badge-sage">{cnt}표</span>
                            <div style={{ marginTop: 6 }}>
                              <button className="btn-secondary" onClick={() => voteStage1('dest', c.id)}>투표</button>
                            </div>
                          </div>
                        );
                      })}
                      <form onSubmit={(e) => {
                        e.preventDefault();
                        if (!session) return setToast('먼저 로그인해 주세요.');
                        if (!destTitle.trim()) return;
                        setDb((prev) => ({
                          ...prev,
                          destCandidates: [...prev.destCandidates, { id: makeUuid(), projectId: currentProject.id, title: destTitle.trim(), by: session.nickname }]
                        }));
                        setDestTitle('');
                      }}>
                        <input placeholder="여행지 후보 입력" value={destTitle} onChange={(e) => setDestTitle(e.target.value)} />
                        <button className="btn-secondary" type="submit">여행지 후보 추가</button>
                      </form>
                    </div>

                    <div>
                      <h4>일정 후보</h4>
                      {db.schedCandidates.filter((s) => s.projectId === currentProject.id).map((c) => {
                        const cnt = db.stage1Votes.filter((v) => v.projectId === currentProject.id && v.type === 'sched' && v.candId === c.id).length;
                        return (
                          <div key={c.id} className="card" style={{ padding: '0.8rem' }}>
                            <strong>{c.title}</strong> <span className="badge badge-sage">{cnt}표</span>
                            <div style={{ marginTop: 6 }}>
                              <button className="btn-secondary" onClick={() => voteStage1('sched', c.id)}>투표</button>
                            </div>
                          </div>
                        );
                      })}
                      <form onSubmit={(e) => {
                        e.preventDefault();
                        if (!session) return setToast('먼저 로그인해 주세요.');
                        if (!schedTitle.trim()) return;
                        setDb((prev) => ({
                          ...prev,
                          schedCandidates: [...prev.schedCandidates, { id: makeUuid(), projectId: currentProject.id, title: schedTitle.trim(), by: session.nickname }]
                        }));
                        setSchedTitle('');
                      }}>
                        <input placeholder="일정 후보 입력" value={schedTitle} onChange={(e) => setSchedTitle(e.target.value)} />
                        <button className="btn-secondary" type="submit">일정 후보 추가</button>
                      </form>
                    </div>
                  </div>

                  {isAdmin && (
                    <div style={{ marginTop: '1rem', borderTop: '1px solid var(--border-soft)', paddingTop: '1rem' }}>
                      <input placeholder="1단계 확정 여행지 (비워두면 최다 득표 후보 반영)" value={finalDestInput} onChange={(e) => setFinalDestInput(e.target.value)} />
                      <input placeholder="1단계 확정 일정 (비워두면 최다 득표 후보 반영)" value={finalSchedInput} onChange={(e) => setFinalSchedInput(e.target.value)} />
                      <button className="btn-primary" onClick={confirmStep1}>1단계 관리자 확정 → 2단계로 이동</button>
                    </div>
                  )}
                </div>
              )}

              {currentStep === 2 && (
                <div className="card">
                  <h3>2단계 · 추천 장소 등록</h3>
                  <p className="muted">확정 여행지: <strong>{currentProject.destination || '-'}</strong> · 확정 일정: <strong>{currentProject.schedule || '-'}</strong></p>
                  <form onSubmit={addPlace} style={{ marginBottom: '1rem' }}>
                    <div className="grid-2">
                      <input placeholder="장소명" value={placeName} onChange={(e) => setPlaceName(e.target.value)} />
                      <select value={placeCat} onChange={(e) => setPlaceCat(e.target.value)}>
                        <option>맛집</option>
                        <option>카페</option>
                        <option>관광 명소</option>
                        <option>쇼핑</option>
                        <option>체험·액티비티</option>
                        <option>기타</option>
                      </select>
                    </div>
                    <input placeholder="추천 메모" value={placeReason} onChange={(e) => setPlaceReason(e.target.value)} />
                    <button className="btn-primary" type="submit">장소 등록</button>
                  </form>

                  <div className="grid-2">
                    {db.places.filter((p) => p.projectId === currentProject.id).map((pl) => (
                      <div key={pl.id} className="card" style={{ padding: '0.9rem' }}>
                        <span className="badge badge-sage">{pl.category}</span>
                        <h4 style={{ margin: '0.4rem 0 0.2rem' }}>{pl.name}</h4>
                        <p className="muted" style={{ margin: 0 }}>{pl.reason} · {pl.by}</p>
                      </div>
                    ))}
                  </div>

                  {isAdmin && (
                    <div style={{ marginTop: '1rem', borderTop: '1px solid var(--border-soft)', paddingTop: '1rem' }}>
                      <button className="btn-primary" onClick={confirmStep2}>2단계 관리자 확정 → 3단계로 이동</button>
                    </div>
                  )}
                </div>
              )}

              {currentStep === 3 && (
                <div className="card">
                  <h3>3단계 · 추천 장소 투표</h3>
                  <div className="grid-2">
                    {db.places.filter((p) => p.projectId === currentProject.id).map((pl) => {
                      const votes = db.placeVotes.filter((v) => v.projectId === currentProject.id && v.placeId === pl.id).length;
                      return (
                        <div key={pl.id} className="card" style={{ padding: '0.9rem' }}>
                          <span className="badge badge-sage">{pl.category}</span> <span className="badge badge-bunji">{votes}표</span>
                          <h4 style={{ margin: '0.4rem 0 0.2rem' }}>{pl.name}</h4>
                          <p className="muted" style={{ margin: '0 0 0.5rem' }}>{pl.reason} · {pl.by}</p>
                          <button className="btn-secondary" onClick={() => togglePlaceVote(pl.id)}>추천 투표</button>
                        </div>
                      );
                    })}
                  </div>

                  {isAdmin && (
                    <div style={{ marginTop: '1rem', borderTop: '1px solid var(--border-soft)', paddingTop: '1rem' }}>
                      <input placeholder="최종 여행지" value={finalDestInput} onChange={(e) => setFinalDestInput(e.target.value)} />
                      <input placeholder="최종 일정" value={finalSchedInput} onChange={(e) => setFinalSchedInput(e.target.value)} />
                      <textarea placeholder="공지사항 안내 문구" value={finalNoticeInput} onChange={(e) => setFinalNoticeInput(e.target.value)} />
                      <button className="btn-primary" onClick={confirmStep3AndFinalize}>
                        3단계 관리자 최종 확정 (낭만{getNextBunjiNumber(db)}번지 부여 & 공지 등록)
                      </button>
                    </div>
                  )}
                </div>
              )}

              {currentStep >= 4 && (
                <div className="card">
                  <h3>최종 확정 완료 ({currentProject.bunjiLabel || ''})</h3>
                  <p><strong>여행지:</strong> {currentProject.destination}</p>
                  <p><strong>일정:</strong> {currentProject.schedule}</p>
                  {currentProject.notice && <p><strong>공지:</strong> {currentProject.notice}</p>}
                  {isAdmin && (
                    <button className="btn-secondary" onClick={() => setTab('notice')}>공지사항에서 확인</button>
                  )}
                </div>
              )}
            </>
          )
        )}

        {/* 낭만수다방: 관리자 글 수정/삭제 지원 */}
        {tab === 'chat' && (
          <div className="card">
            <h2>낭만수다방</h2>
            {!currentProject ? (
              <p className="muted">프로젝트 생성 후 글을 작성할 수 있습니다.</p>
            ) : (
              <>
                <form onSubmit={addPost} style={{ marginBottom: '1rem' }}>
                  <textarea placeholder="글 내용을 입력하세요" value={postText} onChange={(e) => setPostText(e.target.value)} />
                  <button className="btn-primary" type="submit">글 등록</button>
                </form>

                {db.posts.filter((p) => p.projectId === currentProject.id).map((post) => (
                  <div key={post.id} className="card" style={{ padding: '0.9rem' }}>
                    <strong>{post.by}</strong>
                    {editingPostId === post.id ? (
                      <div style={{ marginTop: '0.4rem' }}>
                        <textarea value={editingPostText} onChange={(e) => setEditingPostText(e.target.value)} />
                        <div className="row">
                          <button className="btn-sage" onClick={() => saveEditPost(post.id)}>수정 저장</button>
                          <button className="btn-secondary" onClick={() => setEditingPostId('')}>취소</button>
                        </div>
                      </div>
                    ) : (
                      <p style={{ margin: '0.4rem 0' }}>{post.text}</p>
                    )}

                    <div className="row" style={{ marginTop: '0.5rem' }}>
                      <button className="btn-sage" onClick={() => toggleLike(post.id)}>공감 ({post.likes.length})</button>
                      {isAdmin && editingPostId !== post.id && (
                        <>
                          <button className="btn-secondary" onClick={() => startEditPost(post)}>수정</button>
                          <button className="btn-danger" onClick={() => deletePost(post.id)}>삭제</button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        )}

        {/* 낭만제작방 */}
        {tab === 'studio' && (
          <div className="card">
            <h2>낭만제작방</h2>
            {confirmedList.length === 0 ? (
              <p className="muted">최종 확정된 프로젝트가 없습니다.</p>
            ) : (
              <>
                <div className="row" style={{ marginBottom: '0.6rem' }}>
                  <select value={ratio} onChange={(e) => setRatio(e.target.value)} style={{ width: 140, marginBottom: 0 }}>
                    <option value="3:4">3:4</option>
                    <option value="4:5">4:5</option>
                    <option value="9:16">9:16</option>
                  </select>
                  <button className="btn-primary" onClick={() => {
                    try { navigator.clipboard?.writeText(posterPrompt); } catch {}
                    setToast('프롬프트가 복사되었습니다.');
                  }}>프롬프트 복사</button>
                  <a className="btn-secondary" href={CONFIG.chatgptUrl} target="_blank" rel="noopener noreferrer">ChatGPT 열기 ↗</a>
                </div>
                <textarea readOnly value={posterPrompt} style={{ minHeight: 170 }} />
              </>
            )}
          </div>
        )}

        {/* 관리자 모드: 프로젝트 생성/수정/삭제 + 참여자 ID 추가/삭제 */}
        {tab === 'admin' && isAdmin && (
          <>
            <div className="card">
              <h3>새 여행 프로젝트 만들기</h3>
              <form className="row" onSubmit={createProject}>
                <input placeholder="프로젝트 제목" value={newProjTitle} onChange={(e) => setNewProjTitle(e.target.value)} style={{ width: 240, marginBottom: 0 }} />
                <input placeholder="여행 기간" value={newProjPeriod} onChange={(e) => setNewProjPeriod(e.target.value)} style={{ width: 180, marginBottom: 0 }} />
                <button className="btn-sage" type="submit">프로젝트 생성</button>
              </form>
            </div>

            <div className="card">
              <h3>등록된 공지/프로젝트 수정 및 삭제</h3>
              {db.projects.length === 0 ? (
                <p className="muted">등록된 프로젝트가 없습니다.</p>
              ) : (
                db.projects.map((p) => (
                  <div key={p.id} className="card" style={{ padding: '0.9rem' }}>
                    {p.bunjiLabel && <span className="badge badge-bunji">{p.bunjiLabel}</span>}{' '}
                    <strong>{p.title}</strong> <span className="badge badge-sage">{p.status}</span>

                    {editingProjId === p.id ? (
                      <div style={{ marginTop: '0.6rem' }}>
                        <input placeholder="제목" value={editingProjTitle} onChange={(e) => setEditingProjTitle(e.target.value)} />
                        <input placeholder="기간" value={editingProjPeriod} onChange={(e) => setEditingProjPeriod(e.target.value)} />
                        <textarea placeholder="공지 안내" value={editingProjNotice} onChange={(e) => setEditingProjNotice(e.target.value)} />
                        <div className="row">
                          <button className="btn-sage" onClick={() => saveEditProject(p.id)}>저장</button>
                          <button className="btn-secondary" onClick={() => setEditingProjId('')}>취소</button>
                        </div>
                      </div>
                    ) : (
                      <div className="row" style={{ marginTop: '0.5rem' }}>
                        <button className="btn-secondary" onClick={() => startEditProject(p)}>수정</button>
                        <button className="btn-danger" onClick={() => deleteProject(p.id)}>삭제</button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="card">
              <h3>참여자 ID 등록 및 삭제</h3>
              <form className="row" onSubmit={addMember} style={{ marginBottom: '1rem' }}>
                <input placeholder="참여자 ID (닉네임)" value={newMemberNick} onChange={(e) => setNewMemberNick(e.target.value)} style={{ width: 180, marginBottom: 0 }} />
                <input type="password" placeholder="PIN (4자리 이상)" value={newMemberPin} onChange={(e) => setNewMemberPin(e.target.value)} style={{ width: 160, marginBottom: 0 }} />
                <select value={newMemberRole} onChange={(e) => setNewMemberRole(e.target.value)} style={{ width: 130, marginBottom: 0 }}>
                  <option value="member">참여자</option>
                  <option value="admin">관리자</option>
                </select>
                <button className="btn-primary" type="submit">ID 추가</button>
              </form>

              {db.members.map((m) => (
                <div key={m.id} className="row" style={{ justifyContent: 'space-between', padding: '0.45rem 0', borderBottom: '1px solid var(--border-soft)' }}>
                  <div>
                    <strong>{m.nickname}</strong>{' '}
                    <span className="badge badge-sage">{m.role === 'admin' ? '관리자' : '참여자'}</span>
                  </div>
                  {session?.nickname !== m.nickname && (
                    <button className="btn-danger" onClick={() => deleteMember(m.id, m.nickname)}>ID 삭제</button>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </main>

      <footer>
        <div className="wrap row" style={{ justifyContent: 'space-between' }}>
          <span><strong>{CONFIG.brandName}</strong> 여행스케치</span>
          <div className="row">
            <a href={CONFIG.galleryUrl} target="_blank" rel="noopener noreferrer">낭만갤러리</a>
            <a href={CONFIG.thinkerbellUrl} target="_blank" rel="noopener noreferrer">띵커벨</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    React.createElement(ErrorBoundary, null, React.createElement(App))
  );
}
