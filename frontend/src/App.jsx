import { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Clock,
  IdCard,
  Loader2,
  LogIn,
  Search,
  ShieldCheck,
  Stethoscope,
  User,
  UserRound,
} from "lucide-react";
import "./style.css";

const API_URL = "http://127.0.0.1:8000/api";

const TIME_SLOTS = ["08:00", "09:00", "10:00", "14:00", "15:00", "16:00"];
const WEEKDAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi"];
const FAKE_PATIENTS = [
  { id: 1, nom_client: "Raveloson", prenom_client: "Tsiory", telephone: "034 11 222 33", email: "tsioryraveloson25@gmail.com" },
  { id: 2, nom_client: "Rama", prenom_client: "Aline", telephone: "032 44 555 66", email: "aline.rama@email.com" },
  { id: 3, nom_client: "Rakoto", prenom_client: "Mickael", telephone: "033 77 888 99", email: "mickael.rakoto@email.com" },
];

function formatTime(time) {
  return String(time || "").slice(0, 5);
}

function isPastSlot(dateStr, timeStr) {
  const now = new Date();
  // On crée la date du créneau en utilisant les composants locaux
  const [year, month, day] = dateStr.split("-").map(Number);
  const [hours, minutes] = timeStr.split(":").map(Number);
  const slotDate = new Date(year, month - 1, day, hours, minutes);
  
  return slotDate < now;
}

function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getWeekDays(referenceDate = new Date()) {
  const date = new Date(referenceDate);
  const day = date.getDay() === 0 ? 7 : date.getDay();
  const monday = new Date(date);
  monday.setDate(date.getDate() - day + 1);
  return WEEKDAYS.map((label, index) => {
    const current = new Date(monday);
    current.setDate(monday.getDate() + index);
    return {
      label,
      date: toDateKey(current),
      shortDate: current.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }),
    };
  });
}

function classNames(...classes) {
  return classes.filter(Boolean).join(" ");
}

function Navbar({ mode }) {
  const titles = { client: "Mode Client", secretariat: "Espace Secrétariat", medecin: "Espace Médecin" };
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white"><Stethoscope className="h-5 w-5" /></div>
          <div><h1 className="text-lg font-bold text-slate-900 tracking-tight">Clinique RDV</h1><p className="text-xs text-slate-600 font-medium">{titles[mode] || "Planification"}</p></div>
        </div>
      </div>
    </header>
  );
}

function WizardSteps({ stage }) {
  const steps = [["Connexion", LogIn], ["Médecin", Stethoscope], ["Agenda", CalendarDays], ["Confirmation", ShieldCheck]];
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between overflow-x-auto">
        {steps.map(([label, Icon], index) => {
          const isActive = index === stage;
          const isDone = index < stage;
          return (
            <div key={label} className="flex flex-1 items-center last:flex-none">
              <div className="flex items-center gap-2 px-2">
                <div className={classNames("flex h-8 w-8 items-center justify-center rounded-lg border text-sm font-semibold transition duration-200", isActive && "border-blue-600 bg-blue-600 text-white shadow-sm shadow-blue-500/10", isDone && "border-slate-300 bg-slate-100 text-slate-700", !isActive && !isDone && "border-slate-300 bg-white text-slate-500")}>
                  {isDone ? <Check className="h-4 w-4" strokeWidth={2.5} /> : <Icon className="h-4 w-4" />}
                </div>
                <span className={classNames("hidden text-xs font-semibold sm:inline", isActive && "text-blue-600", isDone && "text-slate-700", !isActive && !isDone && "text-slate-500")}>{label}</span>
              </div>
              {index < steps.length - 1 && <div className={classNames("mx-2 h-[2px] min-w-4 flex-1 rounded-full", index < stage ? "bg-blue-600" : "bg-slate-200")} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SidebarRow({ icon: Icon, label, value, done }) {
  return (
    <div className={classNames("rounded-lg border p-3 transition duration-150", done ? "border-blue-200 bg-blue-50/50" : "border-slate-200 bg-slate-50/50")}>
      <div className="mb-1 flex items-center gap-1.5 text-xs text-slate-600"><Icon className="h-3.5 w-3.5 text-slate-500" /><span className="font-semibold">{label}</span></div>
      <p className={classNames("text-xs font-bold", done ? "text-slate-900" : "text-slate-500")}>{value}</p>
    </div>
  );
}

function PageSkeleton() {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="animate-pulse space-y-5">
        <div className="flex items-center gap-3"><div className="h-10 w-10 rounded-lg bg-slate-100" /><div className="space-y-2"><div className="h-4 w-40 rounded bg-slate-100" /><div className="h-3 w-64 max-w-full rounded bg-slate-100" /></div></div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"><div className="h-28 rounded-xl bg-slate-50 border border-slate-100" /><div className="h-28 rounded-xl bg-slate-50 border border-slate-100" /><div className="h-28 rounded-xl bg-slate-50 border border-slate-100" /></div>
      </div>
    </section>
  );
}

function AgendaLegend() {
  const items = [["Libre", "border-blue-200 bg-blue-50 text-blue-700"], ["Occupé", "border-slate-200 bg-slate-100 text-slate-600"], ["Passé", "border-slate-300 bg-slate-200 text-slate-400"], ["Sélectionné", "border-blue-600 bg-blue-600 text-white"]];
  return (
    <div className="mb-4 flex flex-wrap gap-3 rounded-lg border border-slate-100 bg-slate-50/50 p-3">
      {items.map(([label, classes]) => (
        <div key={label} className="flex items-center gap-2 text-xs font-semibold text-slate-600"><span className={classNames("h-4 w-4 rounded border", classes)} />{label}</div>
      ))}
    </div>
  );
}

function LoginPage({ selectedPatientId, setSelectedPatientId, onLogin, error }) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6">
      <WizardSteps stage={0} />
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mx-auto max-w-md">
          <div className="mb-6 text-center"><h2 className="text-xl font-bold text-slate-900">Identification Patient</h2><p className="mt-1 text-sm text-slate-500">Sélectionnez votre compte pour continuer.</p></div>
          <div className="space-y-3">
            {FAKE_PATIENTS.map((patient) => {
              const isSelected = String(selectedPatientId) === String(patient.id);
              return (
                <button key={patient.id} type="button" onClick={() => setSelectedPatientId(patient.id)} className={classNames("flex w-full items-center justify-between rounded-xl border p-4 text-left transition duration-150 focus:outline-none", isSelected ? "border-blue-600 bg-blue-50/20 ring-1 ring-blue-600" : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50")}>
                  <div className="flex items-center gap-3">
                    <div className={classNames("flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold", isSelected ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700")}>{patient.prenom_client[0]}{patient.nom_client[0]}</div>
                    <div><h3 className="font-semibold text-slate-900">{patient.prenom_client} {patient.nom_client}</h3><p className="text-xs text-slate-500">Tél: {patient.telephone}</p></div>
                  </div>
                  <div className={classNames("flex h-5 w-5 items-center justify-center rounded-full border transition", isSelected ? "border-blue-600 bg-blue-600 text-white" : "border-slate-300 bg-white")}>{isSelected && <Check className="h-3 w-3" strokeWidth={3} />}</div>
                </button>
              );
            })}
          </div>
          {error && <p className="mt-3 text-center text-sm font-semibold text-red-600">{error}</p>}
          <button type="button" disabled={!selectedPatientId} onClick={onLogin} className={classNames("mt-6 w-full rounded-xl py-3 text-sm font-bold text-white transition duration-150 focus:outline-none focus:ring-2 focus:ring-blue-500", selectedPatientId ? "bg-blue-600 hover:bg-blue-700 shadow-sm" : "cursor-not-allowed bg-slate-200 text-slate-400")}>Se connecter</button>
        </div>
      </section>
    </main>
  );
}

function DoctorSelectionPage({ medecins, selectedMedecin, onChoose }) {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("Tous");
  const [availabilityMap, setAvailabilityMap] = useState({});
  useEffect(() => {
    (medecins || []).forEach(m => {
      fetch(`${API_URL}/medecins/${m.id}/disponibilites/`).then(res => res.json()).then(data => { setAvailabilityMap(prev => ({ ...prev, [m.id]: data.length > 0 })); });
    });
  }, [medecins]);
  const categories = ["Tous", "Généraliste", "Spécialiste", "Chirurgien", "Pédiatre", "Cardiologue"];
  const filteredMedecins = useMemo(() => (medecins || []).filter((m) => {
    const matchesSearch = m.nom.toLowerCase().includes(search.toLowerCase()) || m.specialite.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = activeCategory === "Tous" || m.specialite.toLowerCase().includes(activeCategory.toLowerCase());
    return matchesSearch && matchesCategory;
  }), [medecins, search, activeCategory]);
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-6 border-b border-slate-100 pb-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-4">
          <div><h2 className="text-base font-bold text-slate-900">Choix du médecin</h2><p className="text-xs text-slate-600 font-medium">Sélectionnez le praticien.</p></div>
          <div className="relative w-full md:w-72">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3"><Search className="h-4 w-4 text-slate-400" /></span>
            <input type="text" placeholder="Rechercher..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-4 text-xs outline-none focus:border-blue-500 focus:bg-white" />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">{categories.map(cat => (<button key={cat} onClick={() => setActiveCategory(cat)} className={classNames("rounded-full px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider transition border", activeCategory === cat ? "bg-blue-600 border-blue-600 text-white shadow-sm" : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100")}>{cat}</button>))}</div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredMedecins.length === 0 ? <div className="col-span-full py-12 text-center text-sm text-slate-400">Aucun médecin trouvé.</div> : filteredMedecins.map((medecin) => {
          const isSelected = selectedMedecin?.id === medecin.id;
          const isAvailable = availabilityMap[medecin.id] !== false;
          return (
            <article key={medecin.id} className={classNames("flex flex-col justify-between rounded-xl border p-5 transition duration-150 hover:-translate-y-0.5 hover:shadow-md", isSelected ? "border-blue-600 bg-blue-50/10 ring-1 ring-blue-600" : "border-slate-200 bg-white hover:border-slate-300")}>
              <div>
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-50 text-blue-600 font-bold uppercase">{medecin.nom.slice(0, 2)}</div>
                  <div><h3 className="text-sm font-bold text-slate-900">Dr. {medecin.nom}</h3><span className="inline-block rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 uppercase">{medecin.specialite}</span></div>
                </div>
                <div className="mb-4 text-xs">{isAvailable ? <div className="flex items-center gap-1.5 text-emerald-600 font-bold"><span>●</span><span>Disponible cette semaine</span></div> : <div className="flex items-center gap-1.5 text-red-500 font-bold"><span>○</span><span>Indisponible cette semaine</span></div>}</div>
              </div>
              <button type="button" disabled={!isAvailable} onClick={() => onChoose(medecin)} className={classNames("w-full rounded-lg py-2 text-xs font-bold transition", isAvailable ? "bg-blue-600 text-white hover:bg-blue-700 shadow-sm" : "bg-slate-100 text-slate-400 cursor-not-allowed")}>{isAvailable ? "Choisir ce médecin" : "Indisponible"}</button>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function SchedulePage({ medecin, disponibilites, selectedCreneau, onSelect, onBack, onNext }) {
  const days = useMemo(() => getWeekDays(), []);
  const slotsByDateTime = useMemo(() => { const map = new Map(); disponibilites.forEach((slot) => { map.set(`${slot.date}-${formatTime(slot.heure)}`, slot); }); return map; }, [disponibilites]);
  const renderSlot = (day, time) => {
    const slot = slotsByDateTime.get(`${day.date}-${time}`);
    const isPast = isPastSlot(day.date, time);
    const isAvailable = Boolean(slot) && !isPast;
    const isSelected = selectedCreneau?.id === slot?.id;
    return (
      <button key={`${day.date}-${time}`} type="button" disabled={!isAvailable} onClick={() => isAvailable && onSelect(slot)} className={classNames("flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold transition duration-150 focus:outline-none", isSelected && "border-blue-600 bg-blue-600 text-white shadow-sm", isAvailable && !isSelected && "border-blue-100 bg-blue-50 text-blue-700 hover:border-blue-300 hover:bg-blue-100/50", !isAvailable && !isPast && "cursor-not-allowed border-slate-100 bg-slate-50 text-slate-400", isPast && "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 opacity-60")}>
        {isAvailable ? <Clock className="h-3.5 w-3.5" /> : null}{isPast ? "Passé" : (isAvailable ? "Libre" : "Occupé")}
      </button>
    );
  };
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4"><button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"><ArrowLeft className="h-3.5 w-3.5" />Retour</button><div className="text-xs text-slate-500">Médecin : <span className="font-bold text-slate-800">Dr. {medecin.nom}</span></div></div>
      <div className="mb-6"><h2 className="text-base font-bold text-slate-900">Sélection du créneau</h2><p className="text-xs text-slate-500">Choisissez une heure libre.</p></div>
      <AgendaLegend />
      <div className="hidden lg:block overflow-x-auto"><div className="min-w-[800px] rounded-xl border border-slate-100"><div className="grid grid-cols-[100px_repeat(5,minmax(120px,1fr))] border-b border-slate-100 bg-slate-50/50 text-center"><div className="px-3 py-3 text-xs font-bold text-slate-500">Heure</div>{days.map((day) => (<div key={day.date} className="border-l border-slate-100 px-3 py-3"><p className="text-xs font-bold text-slate-800">{day.label}</p><p className="text-[10px] text-slate-400">{day.shortDate}</p></div>))}</div>{TIME_SLOTS.map((time) => (<div key={time} className="grid grid-cols-[100px_repeat(5,minmax(120px,1fr))] border-b border-slate-100 last:border-b-0"><div className="flex items-center px-4 py-3 text-xs font-bold text-slate-500">{time}</div>{days.map((day) => (<div key={`${day.date}-${time}`} className="border-l border-slate-100 p-2">{renderSlot(day, time)}</div>))}</div>))}</div></div>
      <div className="mt-6 flex justify-end"><button type="button" onClick={() => { if (!selectedCreneau) return; onNext(); }} className="rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-blue-700 shadow-sm">Valider le créneau</button></div>
    </section>
  );
}

function ConfirmationPage({ user, medecin, selectedCreneau, onSubmit, onBack, isSubmitting }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-6 border-b border-slate-100 pb-4"><button type="button" disabled={isSubmitting} onClick={onBack} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"><ArrowLeft className="h-3.5 w-3.5" />Modifier</button></div>
      <div className="mb-6"><h2 className="text-base font-bold text-slate-900">Vérification</h2><p className="text-xs text-slate-500">Résumé de votre réservation.</p></div>
      <div className="mx-auto max-w-lg rounded-xl border border-slate-200 bg-slate-50/50 p-6">
        <div className="divide-y divide-slate-100 bg-white rounded-lg border border-slate-100">
          <div className="flex justify-between p-4"><span className="text-xs text-slate-500">Patient</span><span className="text-xs font-bold text-slate-800">{user.prenom_client} {user.nom_client}</span></div>
          <div className="flex justify-between p-4"><span className="text-xs text-slate-600 font-medium">Téléphone</span><span className="text-xs font-bold text-slate-800">{user.telephone}</span></div>
          <div className="flex justify-between p-4"><span className="text-xs text-slate-600 font-medium">Email</span><span className="text-xs font-bold text-slate-800">{user.email}</span></div>
          <div className="flex justify-between p-4"><span className="text-xs text-slate-600 font-medium">Médecin</span><span className="text-xs font-bold text-slate-800">Dr. {medecin.nom} ({medecin.specialite})</span></div>
          <div className="flex justify-between p-4"><span className="text-xs text-slate-500">Date</span><span className="text-xs font-bold text-slate-800">{selectedCreneau.date} à {formatTime(selectedCreneau.heure)}</span></div>
        </div>
        <button type="button" disabled={isSubmitting} onClick={onSubmit} className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 py-3 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:bg-emerald-400">
          {isSubmitting ? <><Loader2 className="h-4 w-4 animate-spin" /> Envoi...</> : <><Check className="h-4 w-4" /> Confirmer</>}
        </button>
      </div>
    </section>
  );
}

function SuccessModal({ message, onClose }) {
  if (!message) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-xl border border-slate-100 bg-white p-6 text-center shadow-xl">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><Check className="h-6 w-6" strokeWidth={3} /></div>
        <h3 className="text-base font-bold text-slate-900">Rendez-vous enregistré</h3><p className="mt-2 text-xs leading-5 text-slate-500">{message}</p>
        <button type="button" onClick={onClose} className="mt-5 w-full rounded-lg bg-emerald-600 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-700">Fermer</button>
      </div>
    </div>
  );
}

function ClientMode({ medecins, refreshKey, setRefreshKey }) {
  const [user, setUser] = useState(null);
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [loginError, setLoginError] = useState("");
  const [step, setStep] = useState(1);
  const [isPageLoading, setIsPageLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedMedecin, setSelectedMedecin] = useState(null);
  const [disponibilites, setDisponibilites] = useState([]);
  const [selectedCreneau, setSelectedCreneau] = useState(null);
  const [globalError, setGlobalError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  useEffect(() => {
    if (!selectedMedecin) return;
    fetch(`${API_URL}/medecins/${selectedMedecin.id}/disponibilites/`).then((res) => res.json()).then((data) => setDisponibilites(data)).catch(() => setGlobalError("Impossible de charger l'agenda."));
  }, [selectedMedecin, refreshKey]);
  const login = () => {
    const patient = FAKE_PATIENTS.find((item) => String(item.id) === String(selectedPatientId));
    if (!patient) { setLoginError("Choisissez un profil."); return; }
    setUser(patient); setLoginError(""); setStep(1); setIsPageLoading(true); setTimeout(() => setIsPageLoading(false), 250);
  };
  const chooseDoctor = (medecin) => { setSelectedMedecin(medecin); setSelectedCreneau(null); setDisponibilites([]); setGlobalError(""); setStep(2); setIsPageLoading(true); setTimeout(() => setIsPageLoading(false), 250); };
  const submitAppointment = async () => {
    setGlobalError(""); setIsSubmitting(true); await new Promise(r => setTimeout(r, 1000));
    try {
      const response = await fetch(`${API_URL}/rendezvous/create/`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ disponibilite_id: selectedCreneau.id, nom_client: user.nom_client, prenom_client: user.prenom_client, telephone: user.telephone, email: user.email }) });
      const data = await response.json();
      if (!response.ok) { setGlobalError(data.message || "Erreur."); setIsSubmitting(false); return; }
      setSuccessMessage(`Enregistré. Email envoyé à ${user.email}.`); setSelectedCreneau(null); setRefreshKey((v) => v + 1);
    } catch (err) { setGlobalError("Erreur serveur."); } finally { setIsSubmitting(false); }
  };
  if (!user) return <LoginPage selectedPatientId={selectedPatientId} setSelectedPatientId={setSelectedPatientId} onLogin={login} error={loginError} />;
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6">
      <WizardSteps stage={step} />
      <div className="flex flex-col gap-3 rounded-xl border border-blue-100 bg-blue-50/30 p-4 text-xs text-slate-700 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5"><div className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-100 text-blue-600"><User className="h-4 w-4" /></div><div>Patient : <span className="font-bold text-slate-800">{user.prenom_client} {user.nom_client}</span></div></div>
        <button type="button" onClick={() => { if (step > 1 && !window.confirm("Perdre la progression ?")) return; setUser(null); setSelectedPatientId(""); setStep(1); }} className="w-fit rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-600 transition hover:bg-slate-50">Changer</button>
      </div>
      {globalError && <div className="rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">{globalError}</div>}
      <div className="w-full">
        {isPageLoading ? <PageSkeleton /> : (
          <>
            {step === 1 && <DoctorSelectionPage medecins={medecins} selectedMedecin={selectedMedecin} onChoose={chooseDoctor} />}
            {step === 2 && selectedMedecin && <SchedulePage medecin={selectedMedecin} disponibilites={disponibilites} selectedCreneau={selectedCreneau} onSelect={setSelectedCreneau} onBack={() => setStep(1)} onNext={() => setStep(3)} />}
            {step === 3 && selectedMedecin && selectedCreneau && <ConfirmationPage user={user} medecin={selectedMedecin} selectedCreneau={selectedCreneau} onSubmit={submitAppointment} onBack={() => setStep(2)} isSubmitting={isSubmitting} />}
          </>
        )}
      </div>
      <SuccessModal message={successMessage} onClose={() => { setSuccessMessage(""); setUser(null); setStep(1); }} />
    </main>
  );
}

function RendezVousTable({ rendezVous }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-100">
      <table className="w-full min-w-[700px] border-collapse bg-white text-xs">
        <thead className="bg-slate-50 text-left text-slate-500 font-semibold border-b border-slate-100">
          <tr><th className="px-4 py-3">Médecin</th><th className="px-4 py-3">Patient</th><th className="px-4 py-3">Téléphone</th><th className="px-4 py-3">Date</th><th className="px-4 py-3">Heure</th></tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-slate-700">
          {rendezVous.length === 0 ? <tr><td className="px-4 py-8 text-center text-slate-400" colSpan="5">Aucun RDV.</td></tr> : rendezVous.map((rdv) => (
            <tr key={rdv.id} className="hover:bg-slate-50/50 transition duration-150">
              <td className="px-4 py-3 font-bold text-slate-900">Dr. {rdv.medecin_nom}</td>
              <td className="px-4 py-3 font-semibold text-slate-800">{rdv.prenom_client} {rdv.nom_client}</td>
              <td className="px-4 py-3 text-slate-500">{rdv.telephone}</td>
              <td className="px-4 py-3 text-slate-500">{rdv.date}</td>
              <td className="px-4 py-3 font-semibold text-slate-800">{formatTime(rdv.heure)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MedecinMode({ medecins: propMedecins, refreshKey }) {
  const [localMedecins, setLocalMedecins] = useState(propMedecins || []);
  const [medecinId, setMedecinId] = useState("");
  const [rendezVous, setRendezVous] = useState([]);
  const [allSlots, setAllSlots] = useState([]);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("agenda");
  useEffect(() => {
    if (!propMedecins || propMedecins.length === 0) { fetch(`${API_URL}/medecins/`).then(res => res.json()).then(data => setLocalMedecins(data)); } else { setLocalMedecins(propMedecins); }
  }, [propMedecins]);
  useEffect(() => {
    if (!medecinId) { setRendezVous([]); setAllSlots([]); return; }
    fetch(`${API_URL}/rendezvous/?medecin=${medecinId}`).then((res) => res.json()).then((data) => setRendezVous(data));
    fetch(`${API_URL}/medecins/${medecinId}/all_disponibilites/`).then((res) => res.json()).then((data) => setAllSlots(data));
  }, [medecinId, refreshKey]);
  const toggleSlot = async (slotId, currentStatus) => {
    const isReserved = (rendezVous || []).some(rdv => allSlots.find(s => s.id === slotId)?.date === rdv.date && allSlots.find(s => s.id === slotId)?.heure === rdv.heure);
    if (isReserved) { alert("Réservé."); return; }
    await fetch(`${API_URL}/disponibilites/${slotId}/`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ est_libre: !currentStatus }) });
    fetch(`${API_URL}/medecins/${medecinId}/all_disponibilites/`).then((res) => res.json()).then((data) => setAllSlots(data));
  };
  const filtered = useMemo(() => (rendezVous || []).filter((rdv) => `${rdv.prenom_client} ${rdv.nom_client}`.toLowerCase().includes(search.toLowerCase())), [rendezVous, search]);
  const selectedMedecin = (localMedecins || []).find(m => String(m.id) === String(medecinId));
  const slotsByDate = useMemo(() => { const map = {}; (allSlots || []).forEach(slot => { if (!map[slot.date]) map[slot.date] = []; map[slot.date].push(slot); }); return map; }, [allSlots]);
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-8 flex flex-col gap-6 md:flex-row md:items-center md:justify-between border-b border-slate-100 pb-8">
          <div><h2 className="text-xl font-bold text-slate-900">Espace Praticien</h2><p className="text-sm text-slate-600 mt-1">Gérez votre agenda.</p></div>
          <select className="w-full sm:w-80 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-blue-600" value={medecinId} onChange={(e) => { setMedecinId(e.target.value); setSearch(""); setActiveTab("agenda"); }}>
            <option value="">Choisissez...</option>
            {(localMedecins || []).map((m) => (<option key={m.id} value={m.id}>Dr. {m.nom}</option>))}
          </select>
        </div>
        {medecinId ? (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3"><div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-blue-600 font-bold uppercase">{selectedMedecin?.nom?.slice(0, 2)}</div><div><h3 className="font-bold text-slate-900">Dr. {selectedMedecin?.nom}</h3><p className="text-xs text-slate-500">{selectedMedecin?.specialite}</p></div></div>
              <div className="flex p-1 bg-slate-100 rounded-lg">
                <button onClick={() => setActiveTab("agenda")} className={classNames("px-4 py-1.5 text-xs font-bold rounded-md", activeTab === "agenda" ? "bg-white text-blue-600" : "text-slate-500")}>Mes RDV</button>
                <button onClick={() => setActiveTab("management")} className={classNames("px-4 py-1.5 text-xs font-bold rounded-md", activeTab === "management" ? "bg-white text-blue-600" : "text-slate-500")}>Gestion</button>
              </div>
            </div>
            {activeTab === "agenda" ? <div className="bg-slate-50/50 rounded-2xl p-4 border border-slate-100"><RendezVousTable rendezVous={filtered} /></div> : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {Object.entries(slotsByDate).map(([date, slots]) => (
                  <div key={date} className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                    <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 font-bold text-xs">{date}</div>
                    <div className="p-3 grid grid-cols-2 gap-2">
                      {slots.map(s => {
                        const isRes = (rendezVous || []).some(r => r.date === s.date && r.heure === s.heure);
                        const isPas = isPastSlot(s.date, s.heure);
                        return (
                          <button key={s.id} onClick={() => !isPas && toggleSlot(s.id, s.est_libre)} disabled={isRes || isPas} className={classNames("flex items-center justify-between px-3 py-2 rounded-lg border text-[10px] font-bold", isPas || isRes ? "bg-slate-100 text-slate-400" : s.est_libre ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700")}>
                            <span>{formatTime(s.heure)}</span><span>{isPas ? "EXP" : isRes ? "RDV" : s.est_libre ? "LIBRE" : "OFF"}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : <div className="py-20 text-center"><h3 className="text-lg font-bold">Bienvenue</h3></div>}
      </section>
    </main>
  );
}

function App() {
  const [mode] = useState(() => window.location.port === "5174" ? "medecin" : "client");
  const [medecins, setMedecins] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);
  useEffect(() => { fetch(`${API_URL}/medecins/`).then(res => res.json()).then(data => setMedecins(data)).catch(err => console.error(err)); }, []);
  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <Navbar mode={mode} />
      {mode === "client" && <ClientMode medecins={medecins} refreshKey={refreshKey} setRefreshKey={setRefreshKey} />}
      {mode === "medecin" && <MedecinMode medecins={medecins} refreshKey={refreshKey} />}
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
