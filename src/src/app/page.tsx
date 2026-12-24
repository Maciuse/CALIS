"use client";

import { useEffect, useMemo, useState } from "react";

type Log = { id: string; date: string; exercise: string; value: number; sets: number; note?: string };
type DiaryEntry = { id: string; date: string; text: string; photo?: string };
type RecordEntry = { value: number; date: string };
type Goal = { id: string; name: string; status: "done" | "todo" };
type Exercise = { id: string; name: string; unit: string; kind: string };

const exercises: Exercise[] = [
  { id: "pull", name: "Podciągnięcia", unit: "powt.", kind: "Pull" },
  { id: "push", name: "Pompki", unit: "powt.", kind: "Push" },
  { id: "dip", name: "Dipy", unit: "powt.", kind: "Push" },
  { id: "muscle", name: "Muscle-up", unit: "powt.", kind: "Skill" },
  { id: "l-sit", name: "L-sit", unit: "sek.", kind: "Core" },
  { id: "planche", name: "Planche hold", unit: "sek.", kind: "Skill" },
  { id: "lean", name: "Planche lean", unit: "sek.", kind: "Skill" },
  { id: "front", name: "Front lever hold", unit: "sek.", kind: "Skill" },
  { id: "hand", name: "Handstand hold", unit: "sek.", kind: "Skill" },
  { id: "squat", name: "Przysiady", unit: "powt.", kind: "Legs" },
  { id: "hspu", name: "Handstand push-up", unit: "powt.", kind: "Skill" },
  { id: "pseudo", name: "Pseudo planche push-ups", unit: "powt.", kind: "Push" },
  { id: "tuck", name: "Tuck planche hold", unit: "sek.", kind: "Skill" },
];

const initialGoals: Goal[] = [
  { id: "muscle", name: "Muscle-up", status: "done" },
  { id: "hand", name: "Handstand", status: "todo" },
  { id: "tuck", name: "Tuck planche", status: "todo" },
  { id: "adv", name: "Advanced tuck planche", status: "todo" },
  { id: "straddle", name: "Straddle planche", status: "todo" },
  { id: "planche", name: "Full planche", status: "todo" },
  { id: "front", name: "Front lever", status: "todo" },
  { id: "hspu", name: "Handstand push-up", status: "todo" },
];

const progressions = [
  { id: "lean", name: "Planche lean", next: "Tuck planche", target: 25, unit: "sek.", criteria: "3 serie po 25 s z prostymi łokciami, aktywną protrakcją łopatek i bez bólu nadgarstków." },
  { id: "tuck", name: "Tuck planche hold", next: "Advanced tuck", target: 15, unit: "sek.", criteria: "3 serie po 15 s w czystej pozycji; biodra na wysokości barków, łokcie zablokowane." },
  { id: "adv", name: "Advanced tuck planche", next: "Straddle planche", target: 12, unit: "sek.", criteria: "3 serie po 12 s z kontrolą miednicy i bez utraty protrakcjii." },
  { id: "straddle", name: "Straddle planche", next: "Full planche", target: 8, unit: "sek.", criteria: "3 serie po 8 s, stabilna linia ciała i kontrolowane wejście/zejście." },
];

const strengthLevels = [
  { id: "pull", label: "Podciągnięcia", steps: [{ min: 0, max: 5, name: "Podciąganie z pomocą / negatywy", sets: 3, reps: 5 }, { min: 6, max: 9, name: "Podciąganie klasyczne", sets: 3, reps: 5 }, { min: 10, max: 14, name: "Podciąganie z pauzą u góry", sets: 4, reps: 6 }, { min: 15, max: 99, name: "Podciąganie z obciążeniem lub tempo 3-1-3", sets: 4, reps: 5 }] },
  { id: "dip", label: "Dipy", steps: [{ min: 0, max: 5, name: "Dipy z pomocą", sets: 3, reps: 5 }, { min: 6, max: 9, name: "Dipy klasyczne", sets: 3, reps: 6 }, { min: 10, max: 14, name: "Dipy z pauzą na dole", sets: 4, reps: 8 }, { min: 15, max: 99, name: "Dipy z obciążeniem / wolna ekscentryka", sets: 4, reps: 6 }] },
  { id: "push", label: "Pompki", steps: [{ min: 0, max: 10, name: "Pompki na podwyższeniu", sets: 3, reps: 8 }, { min: 11, max: 24, name: "Pompki klasyczne", sets: 3, reps: 10 }, { min: 25, max: 39, name: "Pompki z pauzą", sets: 4, reps: 12 }, { min: 40, max: 99, name: "Pseudo planche push-ups / trudniejszy wariant", sets: 3, reps: 8 }] },
];

const today = () => new Date().toISOString().slice(0, 10);
const daysAgo = (days: number) => { const date = new Date(); date.setDate(date.getDate() - days); return date.toISOString().slice(0, 10); };
const exerciseById = (id: string) => exercises.find((item) => item.id === id);
const best = (logs: Log[], id: string) => logs.filter((entry) => entry.exercise === id).reduce((max, entry) => Math.max(max, entry.value || 0), 0);
const plancheStage = (logs: Log[]) => {
  const tuck = best(logs, "tuck");
  const count = logs.filter((entry) => entry.exercise === "tuck" && entry.value >= 15).length;
  return tuck >= 15 && count >= 3 ? 2 : tuck >= 8 ? 1 : 0;
};

function makePlan(logs: Log[], goal: string) {
  const stage = plancheStage(logs);
  const progression = goal === "Planche" ? progressions[stage] : progressions[0];
  const pull = best(logs, "pull"), dip = best(logs, "dip"), push = best(logs, "push");
  const pullStep = strengthLevels[0].steps.find((item) => pull >= item.min && pull <= item.max) || strengthLevels[0].steps[0];
  const dipStep = strengthLevels[1].steps.find((item) => dip >= item.min && dip <= item.max) || strengthLevels[1].steps[0];
  const pushStep = strengthLevels[2].steps.find((item) => push >= item.min && push <= item.max) || strengthLevels[2].steps[0];
  const deload = logs.filter((entry) => entry.date >= daysAgo(7)).length >= 8;
  const adjust = (value: number) => deload ? Math.max(2, Math.round(0.7 * value)) : value;
  return [
    { id: "a", title: "Trening A", focus: "Planche + PUSH + CORE", duration: 55, items: [
      { id: "warm", name: "Rozgrzewka nadgarstków i barków", sets: 1, target: 8, unit: "min", rest: 0, cue: "Krążenia, podpory, scapular push-ups. Bez bólu.", kind: "warm" },
      { id: "lean", name: "Planche lean", sets: 4, target: adjust(progression.id === "lean" ? 18 : 15), unit: "sek.", rest: 120, cue: "Łokcie zablokowane, łopatki wypchnięte, stopniowo zwiększaj pochylenie.", kind: "skill" },
      { id: "pseudo", name: "Pseudo planche push-ups", sets: 3, target: adjust(8), unit: "powt.", rest: 120, cue: "Dłonie przy biodrach, kontrolowany zakres, barki przed nadgarstkami.", kind: "push" },
      { id: "dip", name: dipStep.name, sets: dipStep.sets, target: adjust(dipStep.reps), unit: "powt.", rest: 120, cue: "Pełna kontrola, bez odbijania i bólu barków.", kind: "push" },
      { id: "l-sit", name: "L-sit / tuck L-sit", sets: 3, target: adjust(12), unit: "sek.", rest: 75, cue: "Aktywne barki, kolana wyprostowane jeśli możliwe.", kind: "core" },
      { id: "squat", name: "Przysiady", sets: 3, target: adjust(15), unit: "powt.", rest: 75, cue: "Pełny, bezbolesny zakres ruchu.", kind: "legs" },
    ] },
    { id: "b", title: "Trening B", focus: "PULL + tył ciała + HANDSTAND", duration: 50, items: [
      { id: "warm", name: "Mobilizacja barków i łopatek", sets: 1, target: 7, unit: "min", rest: 0, cue: "Kontrolowane krążenia, aktywacja łopatek.", kind: "warm" },
      { id: "pull", name: pullStep.name, sets: pullStep.sets, target: adjust(pullStep.reps), unit: "powt.", rest: 150, cue: "Pełny zwis aktywny, bez bujania. Zostaw 1–2 powtórzenia w zapasie.", kind: "pull" },
      { id: "front", name: "Tuck front lever hold / progresja", sets: 3, target: adjust(10), unit: "sek.", rest: 120, cue: "Depresja łopatek, napięty brzuch i pośladki.", kind: "skill" },
      { id: "hand", name: "Handstand przy ścianie", sets: 4, target: adjust(20), unit: "sek.", rest: 90, cue: "Wypchnięte barki, napięty brzuch, spokojny oddech.", kind: "skill" },
      { id: "push", name: pushStep.name, sets: 3, target: adjust(pushStep.reps), unit: "powt.", rest: 90, cue: "Technika przed liczbą powtórzeń.", kind: "push" },
      { id: "squat", name: "Wykroki", sets: 3, target: adjust(10), unit: "/ noga", rest: 75, cue: "Stabilne kolano i kontrolowany ruch.", kind: "legs" },
    ] },
    { id: "c", title: "Trening C", focus: "PLANCHE + FULL BODY + objętość", duration: 55, items: [
      { id: "warm", name: "Rozgrzewka ogólna + nadgarstki", sets: 1, target: 8, unit: "min", rest: 0, cue: "Przygotuj nadgarstki, łokcie, barki i łopatki.", kind: "warm" },
      { id: "tuck", name: progression.id === "lean" ? "Tuck planche – próby techniczne" : "Tuck planche hold", sets: 5, target: adjust(progression.id === "lean" ? 6 : 10), unit: "sek.", rest: 150, cue: "Wybierz wariant, w którym utrzymujesz czystą pozycję. Przerwij serię przy utracie formy.", kind: "skill" },
      { id: "pull", name: "Podciąganie techniczne", sets: 3, target: adjust(Math.max(3, Math.floor(0.55 * pull) || 5)), unit: "powt.", rest: 120, cue: "Lekko, bez dochodzenia do upadku.", kind: "pull" },
      { id: "dip", name: "Dipy techniczne", sets: 3, target: adjust(Math.max(3, Math.floor(0.5 * dip) || 5)), unit: "powt.", rest: 90, cue: "Zapas 2–3 powtórzeń.", kind: "push" },
      { id: "l-sit", name: "Hollow body hold", sets: 3, target: adjust(25), unit: "sek.", rest: 60, cue: "Odcinek lędźwiowy przyklejony do podłoża.", kind: "core" },
      { id: "squat", name: "Przysiady bułgarskie", sets: 3, target: adjust(8), unit: "/ noga", rest: 90, cue: "Równowaga i kontrola.", kind: "legs" },
    ] },
  ];
}

async function compressPhoto(file: File): Promise<string> {
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
  const image = new Image();
  await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = reject; image.src = data; });
  const scale = Math.min(1, 1200 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Nie udało się przetworzyć zdjęcia.");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.78);
}

export default function Home() {
  const [tab, setTab] = useState("Plan");
  const [logs, setLogs] = useState<Log[]>([]);
  const [goals, setGoals] = useState<Goal[]>(initialGoals);
  const [mainGoal, setMainGoal] = useState("Planche");
  const [days, setDays] = useState(3);
  const [equipment, setEquipment] = useState("Drążek, poręcze, podłoga");
  const [level, setLevel] = useState("Średniozaawansowany");
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [diary, setDiary] = useState<DiaryEntry[]>([]);
  const [records, setRecords] = useState<Record<string, RecordEntry>>({});
  const [diaryText, setDiaryText] = useState("");
  const [diaryPhoto, setDiaryPhoto] = useState("");
  const [recordExercise, setRecordExercise] = useState("pull");
  const [recordValue, setRecordValue] = useState("");
  const [recordDate, setRecordDate] = useState(today());
  const [loaded, setLoaded] = useState(false);
  const [session, setSession] = useState(0);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("calis-simple");
      if (raw) {
        const saved = JSON.parse(raw);
        if (Array.isArray(saved.logs)) setLogs(saved.logs);
        if (Array.isArray(saved.goals)) setGoals(saved.goals);
        if (saved.mainGoal) setMainGoal(saved.mainGoal);
        if (saved.days) setDays(saved.days);
        if (saved.equipment) setEquipment(saved.equipment);
        if (saved.level) setLevel(saved.level);
        if (saved.done) setDone(saved.done);
        if (Array.isArray(saved.diary)) setDiary(saved.diary);
        if (saved.records && typeof saved.records === "object") setRecords(saved.records);
      }
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem("calis-simple", JSON.stringify({ logs, goals, mainGoal, days, equipment, level, done, diary, records }));
  }, [logs, goals, mainGoal, days, equipment, level, done, diary, records, loaded]);

  const plan = useMemo(() => makePlan(logs, mainGoal), [logs, mainGoal]);
  const last30 = logs.filter((entry) => entry.date >= daysAgo(30));
  const last7 = logs.filter((entry) => entry.date >= daysAgo(7));
  const stage = progressions[plancheStage(logs)];

  function addLog(exercise: string, value: number, sets: number, note = "", date = today()) {
    setLogs((current) => [{ id: Date.now().toString() + Math.random().toString(36).slice(2, 6), date, exercise, value, sets, note }, ...current]);
  }

  async function saveDiary() {
    if (!diaryText.trim() && !diaryPhoto) return;
    setDiary((current) => [{ id: Date.now().toString(), date: today(), text: diaryText.trim(), photo: diaryPhoto || undefined }, ...current]);
    setDiaryText("");
    setDiaryPhoto("");
    const input = document.getElementById("diary-photo") as HTMLInputElement | null;
    if (input) input.value = "";
  }

  function saveRecord() {
    const value = Number(recordValue);
    if (!Number.isFinite(value) || value <= 0) return;
    setRecords((current) => ({ ...current, [recordExercise]: { value, date: recordDate } }));
    setRecordValue("");
  }

  return (
    <main className="app">
      <header className="top"><div className="logo">CA<span>L</span>IS</div><div className="small">TRAIN SMART · PROGRESS DAILY</div></header>
      <nav className="tabs">
        {["Dziś", "Plan", "Dziennik", "Moje rekordy", "Postęp", "Cele", "Profil"].map((item) => <button key={item} className={tab === item ? "active" : ""} onClick={() => setTab(item)}>{item}</button>)}
      </nav>

      {tab === "Dziś" && <>
        <section className="hero"><div className="eyebrow">Twoja sesja na dziś</div><h1>{plan[session % 3].title}</h1><p className="muted">{plan[session % 3].focus} · około {plan[session % 3].duration} min</p></section>
        <div className="card">
          <div className="row"><b>Plan treningowy</b><span className="pill">3 dni / tydzień</span></div>
          {plan[session % 3].items.map((item, index) => <div className="exercise" key={item.id}>
            <div className="row"><b>{index + 1}. {item.name}</b><span className="tag">{item.sets} × {item.target} {item.unit}</span></div>
            <p>{item.cue}</p>
            <label><input className="check" type="checkbox" checked={!!done[plan[session % 3].id + item.id]} onChange={(event) => setDone((current) => ({ ...current, [plan[session % 3].id + item.id]: event.target.checked }))} /> Zaliczone</label>
          </div>)}
          <button className="btn" onClick={() => { plan[session % 3].items.filter((item) => item.kind !== "warm").forEach((item) => { if (done[plan[session % 3].id + item.id]) addLog(item.id, item.target, item.sets, "Zaliczone z planu"); }); setDone((current) => ({ ...current, [plan[session % 3].id + "done"]: true })); }}>Zapisz wykonany trening</button>
        </div>
        <div className="actions"><button className="btn secondary" onClick={() => setSession((current) => (current + 2) % 3)}>Poprzedni trening</button><button className="btn secondary" onClick={() => setSession((current) => (current + 1) % 3)}>Następny trening</button></div>
      </>}

      {tab === "Plan" && <>
        <section className="hero"><div className="eyebrow">CALIS · adaptacyjny system progresji</div><h1>Twój plan treningowy</h1><p className="muted">Plan aktualizuje się na podstawie wpisów treningowych i kryteriów progresji zapisanych w systemie.</p></section>
        <div className="grid"><div className="stat"><span className="small">Cel główny</span><b>{mainGoal}</b></div><div className="stat"><span className="small">Treningi w ostatnich 7 dniach</span><b>{new Set(last7.map((entry) => entry.date)).size}</b></div></div>
        <div className="card">
          <div className="row"><h2>Najbliższe 3 treningi</h2><span className="pill">3 tygodniowy cykl</span></div>
          <div className="week">{["Pon", "Wt", "Śr", "Czw", "Pt", "Sob", "Nd"].map((day, index) => <div key={day} className={[0, 2, 4].includes(index) ? "training" : ""}>{day}<b>{[0, 2, 4].includes(index) ? "●" : "—"}</b></div>)}</div>
          <p className="small">Przykładowy rytm: poniedziałek, środa, piątek. Zachowaj co najmniej 48 godzin między mocnymi sesjami planche.</p>
          {plan.map((workout, index) => <div className="card" key={workout.id}>
            <div className="row"><div><div className="eyebrow">Sesja {index + 1}</div><h3>{workout.title}</h3></div><span className="pill">{workout.duration} min</span></div>
            <p className="muted">{workout.focus}</p>
            {workout.items.map((item, itemIndex) => <div className="exercise" key={item.id}><div className="row"><b>{itemIndex + 1}. {item.name}</b><span className="tag">{item.sets} × {item.target} {item.unit}</span></div><p>Przerwa: {item.rest ? item.rest + " s" : "—"} · {item.cue}</p></div>)}
          </div>)}
        </div>
        <div className="card"><h3>Reguły automatycznej adaptacji</h3><div className="list">
          <div className="listitem"><span>Wykonujesz wszystkie serie czysto, z zapasem 1–2 powtórzeń</span><b>↑</b></div>
          <div className="listitem"><span>Nie osiągasz celu lub technika się rozpada</span><b>↔ / ↓</b></div>
          <div className="listitem"><span>Wyniki spadają na 2 kolejnych sesjach</span><b>Deload</b></div>
          <div className="listitem"><span>Przejście do trudniejszego wariantu</span><b>Po spełnieniu kryteriów</b></div>
        </div></div>
      </>}

      {tab === "Dziennik" && <>
        <section className="hero"><div className="eyebrow">Twoje doświadczenia</div><h1>Dziennik treningowy</h1><p className="muted">Zapisuj, co się działo, jak przebiegł trening, jak się czujesz i co zauważasz. To miejsce na Twoje własne refleksje.</p></section>
        <div className="card">
          <h3>Nowy wpis</h3>
          <div className="field"><label>Opis / samopoczucie / przebieg treningu</label><textarea className="diary-input" value={diaryText} onChange={(event) => setDiaryText(event.target.value)} placeholder="Jak się dziś czujesz? Jak poszedł trening? Co było łatwe, a co sprawiło trudność? Co zauważyłeś?" rows={6} /></div>
          <div className="field"><label>Dodaj zdjęcie (opcjonalnie)</label><input id="diary-photo" type="file" accept="image/*" onChange={async (event) => { const file = event.target.files?.[0]; if (!file) return; try { setDiaryPhoto(await compressPhoto(file)); } catch { alert("Nie udało się wczytać zdjęcia. Spróbuj wybrać inny plik."); } }} /></div>
          {diaryPhoto && <div className="photo-preview"><img src={diaryPhoto} alt="Podgląd zdjęcia do wpisu" /><button className="btn secondary" onClick={() => { setDiaryPhoto(""); const input = document.getElementById("diary-photo") as HTMLInputElement | null; if (input) input.value = ""; }}>Usuń zdjęcie</button></div>}
          <button className="btn" onClick={saveDiary} disabled={!diaryText.trim() && !diaryPhoto}>Zapisz wpis</button>
          <p className="small">W dzienniku zapisujesz wyłącznie opis i zdjęcia. Wyniki ćwiczeń są rejestrowane osobno przez system treningowy i w zakładce Moje rekordy.</p>
        </div>
        <div className="card">
          <div className="row"><h3>Historia wpisów</h3><span className="pill">{diary.length} wpisów</span></div>
          {diary.map((entry) => <div className="diary-entry" key={entry.id}>
            <div className="row"><b>{entry.date}</b><button className="btn ghost" onClick={() => setDiary((current) => current.filter((item) => item.id !== entry.id))}>Usuń</button></div>
            {entry.text && <p className="diary-text">{entry.text}</p>}
            {entry.photo && <img className="diary-photo" src={entry.photo} alt="Zdjęcie z dziennika" />}
          </div>)}
          {diary.length === 0 && <div className="empty">Nie ma jeszcze wpisów. Dodaj pierwszy, aby zacząć prowadzić dziennik.</div>}
        </div>
      </>}

      {tab === "Moje rekordy" && <>
        <section className="hero"><div className="eyebrow">Twoje najlepsze wyniki</div><h1>Moje rekordy</h1><p className="muted">Osobiste centrum rekordów. Zapisuj najlepszy wynik dla każdego ćwiczenia i aktualizuj go, gdy osiągniesz nowy poziom.</p></section>
        <div className="card">
          <h3>{records[recordExercise] ? "Aktualizuj rekord" : "Dodaj rekord"}</h3>
          <div className="field"><label>Ćwiczenie</label><select value={recordExercise} onChange={(event) => { setRecordExercise(event.target.value); setRecordValue(""); }}>{exercises.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
          <div className="grid">
            <div className="field"><label>Najlepszy wynik ({exerciseById(recordExercise)?.unit})</label><input type="number" min="0" step="any" value={recordValue} onChange={(event) => setRecordValue(event.target.value)} placeholder={records[recordExercise] ? String(records[recordExercise].value) : "Wpisz wynik"} /></div>
            <div className="field"><label>Data osiągnięcia</label><input type="date" value={recordDate} onChange={(event) => setRecordDate(event.target.value)} /></div>
          </div>
          <button className="btn" onClick={saveRecord} disabled={!recordValue || Number(recordValue) <= 0}>Zapisz rekord</button>
          <p className="small">Wybierz ćwiczenie, wpisz swój najlepszy wynik i zapisz. Kolejny zapis dla tego samego ćwiczenia zastąpi poprzedni rekord.</p>
        </div>
        <div className="card">
          <div className="row"><h3>Twoja lista rekordów</h3><span className="pill">{Object.keys(records).length} rekordów</span></div>
          {exercises.map((item) => <div className="listitem" key={item.id}>
            <div><b>{item.name}</b><div className="small">{records[item.id] ? "Ostatnia aktualizacja: " + records[item.id].date : "Brak zapisanego rekordu"}</div></div>
            <div className="record-value">{records[item.id] ? <><b>{records[item.id].value}</b><span className="small"> {item.unit}</span></> : <span className="small">—</span>}<button className="btn ghost record-edit" onClick={() => { setRecordExercise(item.id); setRecordValue(records[item.id] ? String(records[item.id].value) : ""); setRecordDate(records[item.id]?.date || today()); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Edytuj</button></div>
          </div>)}
        </div>
      </>}

      {tab === "Postęp" && <>
        <section className="hero"><div className="eyebrow">Dane i osiągnięcia</div><h1>Twój progres</h1></section>
        <div className="grid"><div className="stat"><span className="small">Wpisy · 30 dni</span><b>{last30.length}</b></div><div className="stat"><span className="small">Aktywne dni · 30 dni</span><b>{new Set(last30.map((entry) => entry.date)).size}</b></div></div>
        <div className="card"><h3>Najlepsze wyniki z treningów</h3>{exercises.map((item) => <div className="listitem" key={item.id}><span>{item.name}</span><b>{best(logs, item.id)} {item.unit}</b></div>)}</div>
        <div className="card"><h3>Planche · etap progresji</h3><div className="eyebrow">{stage.name}</div><h2>Następny etap: {stage.next}</h2><div className="progress"><i style={{ width: Math.min(100, best(logs, stage.id) / stage.target * 100) + "%" }} /></div><p className="small">Najlepszy zapis: {best(logs, stage.id)} / {stage.target} {stage.unit}</p><p>{stage.criteria}</p></div>
        <div className="card"><h3>Progi siłowe – wariant ćwiczenia</h3>{strengthLevels.map((item) => { const value = best(logs, item.id); const variant = item.steps.find((step) => value >= step.min && value <= step.max) || item.steps[0]; return <div className="exercise" key={item.id}><div className="row"><b>{item.label}</b><span className="tag">{value} powt.</span></div><p>Aktualny wariant: {variant.name} · cel roboczy: {variant.sets} × {variant.reps}</p></div>; })}</div>
      </>}

      {tab === "Cele" && <>
        <section className="hero"><div className="eyebrow">Kierunek rozwoju</div><h1>Twoje cele</h1><p className="muted">Wybierz jeden cel główny. Pozostałe pozostają na liście.</p></section>
        <div className="card"><label>Cel główny</label><select value={mainGoal} onChange={(event) => setMainGoal(event.target.value)}><option>Planche</option><option>Front lever</option><option>Handstand</option><option>Muscle-up</option><option>Handstand push-up</option></select></div>
        <div className="card">{goals.map((goal) => <div className="listitem" key={goal.id}><div><b>{goal.name}</b><div className="small">{goal.status === "done" ? "Osiągnięto" : "W trakcie"}</div></div><button className="btn secondary" onClick={() => setGoals((current) => current.map((item) => item.id === goal.id ? { ...item, status: item.status === "done" ? "todo" : "done" } : item))}>{goal.status === "done" ? "Cofnij" : "Osiągnięto"}</button></div>)}</div>
      </>}

      {tab === "Profil" && <>
        <section className="hero"><div className="eyebrow">Ustawienia treningowe</div><h1>Twój profil</h1></section>
        <div className="card">
          <div className="field"><label>Poziom</label><select value={level} onChange={(event) => setLevel(event.target.value)}><option>Początkujący</option><option>Średniozaawansowany</option><option>Zaawansowany</option></select></div>
          <div className="field"><label>Treningi tygodniowo</label><select value={days} onChange={(event) => setDays(Number(event.target.value))}><option value={2}>2</option><option value={3}>3</option><option value={4}>4</option></select></div>
          <div className="field"><label>Sprzęt</label><textarea value={equipment} onChange={(event) => setEquipment(event.target.value)} /></div>
          <div className="notice">System progresji działa lokalnie, bez płatnego API. Plan jest generowany z wbudowanej biblioteki ćwiczeń i progów. Twoje wpisy pozostają w pamięci tej przeglądarki.</div>
        </div>
        <div className="card"><h3>Ważne zasady bezpieczeństwa</h3><p className="small">Progi są praktycznymi regułami startowymi, a nie gwarancją gotowości stawów lub tkanek. Nie przechodź dalej, jeśli tracisz technikę, odczuwasz ból albo nie odzyskujesz sił. W planche jakość pozycji jest ważniejsza niż czas.</p></div>
      </>}
    </main>
  );
}
