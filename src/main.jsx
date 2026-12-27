import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const categoryDetails = {
  CREATIVE: { label: 'The Atelier', icon: '✳', color: 'rose', note: 'Shape odd ideas into little works of magic.' },
  HOUSEHOLD: { label: 'The Keep', icon: '⌂', color: 'peach', note: 'Restore a little order to your stronghold.' },
  MENTAL: { label: 'The Quiet', icon: '☼', color: 'lilac', note: 'Tend to the spirit that carries you.' },
  READING: { label: 'The Archive', icon: '▤', color: 'blue', note: 'Open a tome and wander its pages.' },
  HEALTH: { label: 'The Apothecary', icon: '♡', color: 'sage', note: 'Gather small remedies for your wellbeing.' },
  OUTDOORS: { label: 'The Wilds', icon: '❋', color: 'sun', note: 'Follow the old paths into the open air.' },
  FUN: { label: 'The Revel', icon: '✧', color: 'berry', note: 'Seek a little mischief, music, or mirth.' },
};

const frequencyLabels = {
  DAILY: 'Daily mission',
  WEEKLY: 'Weekly expedition',
  YEARLY: 'Yearly trial',
  LIFETIME: 'Legendary · once',
};

const stockPhotos = [
  'photo-1534528741775-53994a69daeb',
  'photo-1500648767791-00dcc994a43e',
  'photo-1531123897727-8f129e1688ce',
  'photo-1506794778202-cad84cf45f1d',
  'photo-1524504388940-b1c1722653e1',
];

async function ensureCsrf() {
  const response = await fetch('/api/csrf', { credentials: 'include' });
  if (!response.ok) throw new Error('Could not start a secure session. Please try again.');
  const token = document.cookie.split('; ').find((cookie) => cookie.startsWith('XSRF-TOKEN='));
  return token ? decodeURIComponent(token.slice('XSRF-TOKEN='.length)) : '';
}

async function api(path, options = {}) {
  const method = options.method || 'GET';
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const token = await ensureCsrf();
    if (token) headers['X-XSRF-TOKEN'] = token;
  }
  const response = await fetch(path, {
    ...options,
    method,
    headers,
    credentials: 'include',
  });
  if (response.status === 204) return null;
  if (response.status === 401) throw new Error('Your session has ended. Please sign in again.');
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.detail || result.message || 'Something went wrong. Please try again.');
  }
  return result;
}

function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [screen, setScreen] = useState('home');
  const [category, setCategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [busyTask, setBusyTask] = useState(null);

  const loadApp = useCallback(async () => {
    const [me, questList, currentProfile] = await Promise.all([
      api('/api/auth/me'),
      api('/api/tasks'),
      api('/api/profile'),
    ]);
    setUser(me);
    setTasks(questList);
    setProfile(currentProfile);
  }, []);

  useEffect(() => {
    api('/api/auth/me')
      .then((me) => {
        setUser(me);
        return loadApp();
      })
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, [loadApp]);

  const completeTask = async (task) => {
    if (busyTask) return;
    setBusyTask(task.id);
    setNotice('');
    try {
      const result = await api(`/api/tasks/${task.id}/complete`, { method: 'POST' });
      await loadApp();
      setNotice(`Quest fulfilled. +${result.xpEarned} XP added to your chronicle.`);
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusyTask(null);
    }
  };

  const signOut = async () => {
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
      setProfile(null);
      setTasks([]);
      setScreen('home');
    }
  };

  if (loading) return <LoadingScreen />;
  if (!user) return <AuthScreen onSignedIn={loadApp} />;

  const currentCategory = categoryDetails[category];
  const categoryTasks = tasks.filter((task) => task.category === category);
  const visibleTasks = screen === 'home'
    ? tasks.filter((task) => task.unlocked && !task.completed).slice(0, 4)
    : categoryTasks;

  return (
    <div className="app-shell">
      <TopBar
        screen={screen}
        category={currentCategory}
        onHome={() => { setScreen('home'); setCategory(null); }}
        onProfile={() => setScreen('profile')}
        onQuests={() => { setScreen('quests'); setCategory(null); }}
        onSignOut={signOut}
        user={user}
      />
      <main className="main-content">
        {notice && (
          <div className={`toast ${notice.includes('XP') ? 'toast-success' : ''}`} role="status">
            <span>{notice.includes('XP') ? '✦' : '!'}</span>
            {notice}
            <button type="button" aria-label="Dismiss message" onClick={() => setNotice('')}>×</button>
          </div>
        )}
        {screen === 'profile' ? (
          <ProfilePage profile={profile} tasks={tasks} onExplore={() => setScreen('quests')} />
        ) : screen === 'quests' && !category ? (
          <CategoryPage tasks={tasks} onChoose={(nextCategory) => setCategory(nextCategory)} />
        ) : category ? (
          <QuestList
            category={currentCategory}
            tasks={categoryTasks}
            profile={profile}
            busyTask={busyTask}
            onBack={() => setCategory(null)}
            onComplete={completeTask}
          />
        ) : (
          <HomePage
            user={user}
            profile={profile}
            tasks={visibleTasks}
            allTasks={tasks}
            busyTask={busyTask}
            onExplore={() => setScreen('quests')}
            onComplete={completeTask}
            onProfile={() => setScreen('profile')}
          />
        )}
      </main>
      <BottomNav
        screen={screen}
        onHome={() => { setScreen('home'); setCategory(null); }}
        onQuests={() => { setScreen('quests'); setCategory(null); }}
        onProfile={() => { setScreen('profile'); setCategory(null); }}
      />
    </div>
  );
}

function TopBar({ screen, category, onHome, onProfile, onQuests, onSignOut, user }) {
  const title = screen === 'profile' ? 'Adventurer'
    : category ? category.label
      : screen === 'quests' ? 'Quest Board' : 'Guild Hall';
  return (
    <header className="topbar">
      <button className="brand-lockup" type="button" onClick={onHome} aria-label="Return to the Guild Hall">
        <span className="brand-mark"><ShieldIcon /></span>
        <span className="brand-name">NudgeQuest</span>
      </button>
      <nav className="desktop-nav" aria-label="Main navigation">
        <button type="button" className={screen === 'home' ? 'nav-link active' : 'nav-link'} onClick={onHome}>Guild Hall</button>
        <button type="button" className={screen === 'quests' || category ? 'nav-link active' : 'nav-link'} onClick={onQuests}>Quest Board</button>
        <button type="button" className={screen === 'profile' ? 'nav-link active' : 'nav-link'} onClick={onProfile}>Adventurer</button>
      </nav>
      <div className="topbar-user">
        <span className="topbar-greeting">Hi, {user.displayName.split(' ')[0]}</span>
        <button type="button" className="avatar-button" onClick={onProfile} aria-label="Open your Adventurer's ledger">
          <Avatar user={user} small />
        </button>
        <button type="button" className="signout-button" onClick={onSignOut}>Leave realm</button>
      </div>
      <span className="mobile-page-title">{title}</span>
    </header>
  );
}

function HomePage({ user, profile, tasks, allTasks, busyTask, onExplore, onComplete, onProfile }) {
  const unlockedCount = allTasks.filter((task) => task.unlocked && !task.completed).length;
  const firstName = user.displayName.split(' ')[0];
  return (
    <>
      <section className="welcome-hero">
        <div className="hero-copy">
          <span className="eyebrow"><span className="eyebrow-dot" /> THE GUILD HALL · EST. BY YOU</span>
          <h1>Forge your legend.<br /><em>One quest at a time.</em></h1>
          <p>Your chronicle begins with a single choice. Take up a mission worthy of today.</p>
          <button type="button" className="button-primary hero-button" onClick={onExplore}>
            Enter the quest board <span aria-hidden="true">↗</span>
          </button>
        </div>
        <div className="hero-art" role="img" aria-label="An ancient castle rising beyond a misty forest">
          <div className="hero-photo" />
          <PixelCastle />
          <div className="hero-note"><span>✧</span><span>THE REALM<br />AWAITS, WAYFARER</span></div>
        </div>
        <div className="hero-stamp"><span>♜</span><small>HEED<br />THE CALL</small></div>
      </section>

      <section className="progress-strip">
        <div className="progress-person">
          <Avatar user={user} />
          <div><span className="muted-label">ADVENTURER'S CHRONICLE</span><strong>{firstName}, your legend grows.</strong></div>
        </div>
        <div className="level-display">
          <span className="level-badge">{profile?.level ?? 1}</span>
          <div className="level-meta">
            <span className="level-title">RANK {profile?.level ?? 1} <span>·</span> wayfarer</span>
            <div className="progress-track"><span style={{ width: `${progressPercent(profile)}%` }} /></div>
            <small>{profile?.xpIntoLevel ?? 0} / {profile?.xpForNextLevel ?? 300} XP to your next level</small>
          </div>
        </div>
        <button className="stats-block" type="button" onClick={onProfile}>
          <span className="stats-icon">✧</span>
          <span><strong>{profile?.xp ?? 0} <small>XP</small></strong><small>aether gathered</small></span>
        </button>
      </section>

      <section className="section-heading">
        <div><span className="eyebrow">THE SCRIBE'S NOTICE · 01</span><h2>Daily missions</h2></div>
        <button type="button" className="text-link" onClick={onExplore}>Open quest board <span>→</span></button>
      </section>
      {tasks.length ? (
        <div className="quest-grid home-quest-grid">
          {tasks.map((task) => (
            <QuestCard key={task.id} task={task} busy={busyTask === task.id} onComplete={onComplete} />
          ))}
        </div>
      ) : (
        <div className="all-caught-up">
          <span>♜</span>
          <div><strong>All daily missions are fulfilled.</strong><p>Rest, brave soul. The quest board holds further adventures.</p></div>
          <button type="button" className="button-soft" onClick={onExplore}>Seek another quest</button>
        </div>
      )}
      <section className="category-callout">
        <div><span className="eyebrow">SEVEN REALMS · COUNTLESS TALES</span><h2>Choose your path.</h2><p>Every legend begins somewhere. Pick the realm that calls your name.</p></div>
        <button type="button" className="button-outline" onClick={onExplore}>Explore the realms <span>↗</span></button>
      </section>
    </>
  );
}

function CategoryPage({ tasks, onChoose }) {
  const counts = useMemo(() => tasks.reduce((acc, task) => {
    acc[task.category] = (acc[task.category] || 0) + 1;
    return acc;
  }, {}), [tasks]);
  return (
    <section className="page-section">
      <div className="page-intro">
        <span className="eyebrow"><span className="eyebrow-dot" /> THE QUEST BOARD · SEVEN REALMS</span>
        <h1>Choose your <em>next adventure.</em></h1>
        <p>Each realm holds its own trials, treasures, and tales waiting to be told.</p>
      </div>
      <div className="category-grid">
        {Object.entries(categoryDetails).map(([key, item], index) => (
          <button type="button" className={`category-card category-${item.color}`} key={key} onClick={() => onChoose(key)}>
            <span className="category-number">0{index + 1}</span>
            <span className="category-icon">{item.icon}</span>
            <span className="category-card-title">{item.label}</span>
            <span className="category-description">{item.note}</span>
            <span className="category-count">{counts[key] || 0} quests in this realm <span>↗</span></span>
          </button>
        ))}
      </div>
    </section>
  );
}

function QuestList({ category, tasks, profile, busyTask, onBack, onComplete }) {
  const unlocked = tasks.filter((task) => task.unlocked);
  const locked = tasks.filter((task) => !task.unlocked);
  return (
    <section className="page-section">
      <button type="button" className="back-link" onClick={onBack}>← Return to the quest board</button>
      <div className="quest-page-heading">
        <div className={`category-icon large-icon category-${category.color}`}>{category.icon}</div>
        <div><span className="eyebrow">TRIALS OF {category.label.toUpperCase()}</span><h1>Enter <em>{category.label}.</em></h1><p>{category.note}</p></div>
      </div>
      <div className="filter-note"><span>✦</span> Your chronicle is written one quest at a time. <span className="filter-level">RANK {profile?.level ?? 1}</span></div>
      {unlocked.length > 0 && (
        <>
          <div className="quest-list-heading"><h2>Available quests</h2><span>{unlocked.filter((task) => !task.completed).length} awaiting you</span></div>
          <div className="quest-list">
            {unlocked.map((task) => <QuestRow key={task.id} task={task} busy={busyTask === task.id} onComplete={onComplete} />)}
          </div>
        </>
      )}
      {locked.length > 0 && (
        <div className="locked-section">
          <div className="quest-list-heading"><h2>Sealed quests</h2><span>Earn renown to reveal them</span></div>
          <div className="quest-list">
            {locked.map((task) => <QuestRow key={task.id} task={task} locked />)}
          </div>
        </div>
      )}
    </section>
  );
}

function QuestCard({ task, busy, onComplete }) {
  const details = categoryDetails[task.category];
  return (
    <article className={`quest-card card-${details.color} ${task.completed ? 'quest-card-complete' : ''}`}>
      <div className="quest-card-top"><span className="quest-icon">{task.icon}</span><span className="xp-pill">✧ {task.xp} XP</span></div>
      <span className="quest-category-label">{details.label} <span>·</span> {frequencyLabels[task.frequency]}</span>
      <h3>{task.title}</h3>
      <p>{task.description}</p>
      <button type="button" className={task.completed ? 'quest-action completed-action' : 'quest-action'} disabled={task.completed || busy} onClick={() => onComplete(task)}>
        {task.completed ? completedLabel(task.frequency) : busy ? 'Inscribing...' : 'Fulfill mission'} {!task.completed && <span>↗</span>}
      </button>
    </article>
  );
}

function QuestRow({ task, busy, locked = false, onComplete }) {
  const details = categoryDetails[task.category];
  return (
    <article className={`quest-row ${locked ? 'quest-row-locked' : ''} ${task.completed ? 'quest-row-complete' : ''}`}>
      <span className={`row-quest-icon category-${details.color}`}>{locked ? '✧' : task.icon}</span>
      <div className="quest-row-info">
        <div className="quest-row-title">{task.title} {locked && <span className="unlock-tag">RANK {task.unlockLevel}</span>}</div>
        <p>{locked ? 'A new little challenge to look forward to.' : task.description}</p>
        <span className="frequency-tag">{frequencyLabels[task.frequency]}</span>
      </div>
      <span className="row-xp">✧ {task.xp} <small>XP</small></span>
      {locked ? <span className="lock-indicator" aria-label="Sealed">▣</span> : (
        <button type="button" className={task.completed ? 'row-action row-done' : 'row-action'} disabled={task.completed || busy} onClick={() => onComplete(task)}>
        {task.completed ? 'Fulfilled ✓' : busy ? 'Inscribing' : 'Fulfill'}
        </button>
      )}
    </article>
  );
}

function ProfilePage({ profile, tasks, onExplore }) {
  const categoriesDone = profile?.categoriesExplored ?? 0;
  const joined = profile?.joinedAt ? new Date(profile.joinedAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : 'today';
  return (
    <section className="profile-page">
      <div className="profile-cover">
        <div className="profile-cover-photo" />
        <PixelCastle />
        <span className="cover-caption">CHRONICLES OF THIS REALM <span>✦</span></span>
      </div>
      <div className="profile-card">
        <div className="profile-avatar-wrap"><Avatar user={profile} large /></div>
        <div className="profile-identity">
          <span className="eyebrow">THE ADVENTURER'S LEDGER</span>
          <h1>{profile?.displayName || 'Your profile'}</h1>
          <span className="profile-since">Entered this realm {joined}</span>
        </div>
        <div className="profile-level-card"><span>♜</span><strong>Rank {profile?.level ?? 1}</strong><small>Wayfarer</small></div>
        <div className="profile-stats">
          <div><strong>{profile?.xp ?? 0}</strong><span>Aether earned · XP</span></div>
          <div><strong>{profile?.achievementsCompleted ?? 0}</strong><span>quests fulfilled</span></div>
          <div><strong>{categoriesDone} <small>/ 7</small></strong><span>realms explored</span></div>
        </div>
        <div className="profile-progress">
          <div className="profile-progress-heading"><span>Renown to your next rank</span><strong>{profile?.xpIntoLevel ?? 0} / {profile?.xpForNextLevel ?? 300} XP</strong></div>
          <div className="progress-track"><span style={{ width: `${progressPercent(profile)}%` }} /></div>
          <small>Every completed quest adds a line to your legend.</small>
        </div>
        <div className="badges-heading"><div><span className="eyebrow">TROPHIES OF THE REALM</span><h2>Relics & titles</h2></div><span>{profile?.achievementsCompleted ?? 0} quests fulfilled</span></div>
        <div className="badge-row">
          {[
            ['✧', 'First bloodless victory', (profile?.achievementsCompleted ?? 0) >= 1],
            ['☼', 'Keeper of rhythm', (profile?.achievementsCompleted ?? 0) >= 5],
            ['✿', 'Realm wanderer', categoriesDone >= 3],
            ['♜', 'Rank ascendant', (profile?.level ?? 1) >= 2],
          ].map(([icon, label, earned]) => (
            <div key={label} className={`badge-item ${earned ? 'badge-earned' : ''}`} title={earned ? 'Badge earned!' : 'Keep exploring to earn this badge'}>
              <span className="badge-seal">{icon}</span><span>{label}</span>
            </div>
          ))}
        </div>
        <button type="button" className="button-primary profile-cta" onClick={onExplore}>Return to the quest board <span>↗</span></button>
      </div>
    </section>
  );
}

function AuthScreen({ onSignedIn }) {
  const [mode, setMode] = useState('signup');
  const [form, setForm] = useState({ displayName: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (mode === 'signup') {
        await api('/api/auth/signup', { method: 'POST', body: JSON.stringify(form) });
      } else {
        await api('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email: form.email, password: form.password }),
        });
      }
      await onSignedIn();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-shell">
      <section className="auth-visual">
        <div className="auth-photo" />
        <PixelCastle />
        <button type="button" className="auth-brand" onClick={() => setMode('signup')}><span className="brand-mark"><ShieldIcon /></span><span className="brand-name">NudgeQuest</span></button>
        <div className="auth-quote"><span>✧</span><h1>The old realm<br />stirs. Your <em>legend</em><br /><em>begins here.</em></h1><p>Gather renown. Unseal your next quest. Write your own chronicle.</p></div>
        <span className="auth-image-credit">THE REALM AWAITS · NUDGEQUEST</span>
      </section>
      <section className="auth-panel">
        <div className="auth-form-wrap">
          <span className="eyebrow"><span className="eyebrow-dot" /> A GUILD OF YOUR OWN</span>
          <h2>{mode === 'signup' ? 'Answer the call.' : 'The realm remembers.'}</h2>
          <p className="auth-subtitle">{mode === 'signup' ? 'Claim your place among the adventurers.' : 'Return to your chronicle, adventurer.'}</p>
          <div className="auth-toggle" role="tablist" aria-label="Choose sign in or create account">
            <button type="button" role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'selected' : ''} onClick={() => { setMode('signup'); setError(''); }}>Join the guild</button>
            <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'selected' : ''} onClick={() => { setMode('login'); setError(''); }}>Return</button>
          </div>
          <form onSubmit={submit} className="auth-form">
            {mode === 'signup' && (
              <label>Adventurer name
                <input autoComplete="name" required minLength="2" maxLength="40" placeholder="Your name in the chronicles" value={form.displayName} onChange={(event) => setForm({ ...form, displayName: event.target.value })} />
              </label>
            )}
            <label>Guild correspondence
              <input autoComplete="email" type="email" required maxLength="254" placeholder="you@example.com" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
            </label>
            <label>Passphrase
              <input autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} type="password" required minLength={mode === 'signup' ? 8 : undefined} maxLength="72" placeholder={mode === 'signup' ? 'At least 8 characters' : 'Your passphrase'} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
            </label>
            {error && <div className="form-error" role="alert">{error}</div>}
            <button type="submit" className="button-primary auth-submit" disabled={busy}>{busy ? 'Consulting the runes...' : mode === 'signup' ? 'Join the adventurers' : 'Enter the realm'} <span>↗</span></button>
          </form>
          <p className="privacy-note"><span>✧</span> Your chronicle is yours alone. Progress is kept safe to your account.</p>
          <p className="auth-disclaimer">Every legend starts with a first quest.</p>
        </div>
      </section>
    </main>
  );
}

function Avatar({ user, small = false, large = false }) {
  const id = Math.abs(Number(user?.id) || 0);
  const photo = stockPhotos[id % stockPhotos.length];
  return <span className={`avatar ${small ? 'avatar-small' : ''} ${large ? 'avatar-large' : ''}`} style={{ backgroundImage: `url(https://images.unsplash.com/${photo}?auto=format&fit=crop&w=240&h=240&q=80)` }} aria-label={`${user?.displayName || 'Your'} adventurer portrait`} />;
}

function completedLabel(frequency) {
  if (frequency === 'DAILY') return 'Mission fulfilled ✓';
  if (frequency === 'WEEKLY') return 'Expedition complete ✓';
  if (frequency === 'YEARLY') return 'Trial complete ✓';
  return 'Legend inscribed ✓';
}

function BottomNav({ screen, onHome, onQuests, onProfile }) {
  return (
    <nav className="bottom-nav" aria-label="Realm navigation">
      <button type="button" className={screen === 'home' ? 'bottom-nav-active' : ''} onClick={onHome}><span>♜</span>Guild Hall</button>
      <button type="button" className={screen === 'quests' ? 'bottom-nav-active' : ''} onClick={onQuests}><span>⚔</span>Quest Board</button>
      <button type="button" className={screen === 'profile' ? 'bottom-nav-active' : ''} onClick={onProfile}><span>♙</span>Adventurer</button>
    </nav>
  );
}

function LoadingScreen() {
  return <div className="loading-screen"><span className="brand-mark"><ShieldIcon /></span><span className="brand-name">NudgeQuest</span><span className="loading-dot" /></div>;
}

function ShieldIcon() {
  return <svg viewBox="0 0 40 44" aria-hidden="true"><path d="M20 2.5c5.3 4.2 10.2 5.8 16 6.4l-2.1 19.3L20 41 6.1 28.2 4 8.9c5.8-.6 10.7-2.2 16-6.4Z" /><path d="M20 9 30 12 28.5 26 20 34 11.5 26 10 12Z" /><path d="m16 21 3 3 5-6" /></svg>;
}

function PixelCastle() {
  return (
    <svg className="pixel-castle" viewBox="0 0 320 260" aria-hidden="true" shapeRendering="crispEdges">
      <path className="castle-mist" d="M0 234h320v26H0z" />
      <path className="castle-forest" d="M0 203h8v-17h8v11h8v-25h8v14h9v-10h10v27h10v-16h9v-10h7v22h9v-13h8v27h10v-12h9v-17h8v22h11v-12h8v26h11v-19h8v-12h9v23h10v-15h9v-21h8v14h8v-20h9v26h10v-11h9v-15h9v22h8v-14h9v23h12v-15h9v-18h8v26h11v17H0z" />
      <path className="castle-shadow" d="M81 222V93h29V60h17V43h16V28h15v15h16v17h18v33h26v129h-31v-68h-20v68h-39v-67h-21v67z" />
      <path className="castle-stone" d="M91 220V101h24V68h18V51h13V37h8v35h18V51h12v17h17v33h22v119h-21v-78h-30v78h-35v-78h-31v78z" />
      <path className="castle-edge" d="M91 101h24V68h18V51h13V37h8v35h18V51h12v17h17v33h22v119h-8V109h-23V76h-18V60h-5v25h-25V46h-2v35h-22V60h-5v25h-16v24h-18z" />
      <path className="castle-door" d="M143 221v-49h4v-9h21v9h4v49z" />
      <path className="castle-window" d="M105 115h9v18h-9zm0 41h9v17h-9zm102-41h9v18h-9zm0 41h9v17h-9zm-37-69h8v14h-8zm-41 50h8v18h-8zm56 0h8v18h-8z" />
      <path className="castle-banner" d="M104 69h8v30h-8zm105 0h8v30h-8z" />
      <path className="castle-star" d="M156 9h8v8h-8zm-58 30h5v5h-5zm119 12h5v5h-5z" />
      <path className="castle-ground" d="M0 233h320v8H0z" />
    </svg>
  );
}

function progressPercent(profile) {
  if (!profile?.xpForNextLevel) return 0;
  return Math.min(100, Math.round((profile.xpIntoLevel / profile.xpForNextLevel) * 100));
}

createRoot(document.getElementById('root')).render(<App />);
