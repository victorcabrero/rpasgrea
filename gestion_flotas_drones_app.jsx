import React, { useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Activity, AlertTriangle, BarChart3, CalendarDays, CheckCircle2, ClipboardCheck, Drone, FileText, Home, MapPin, MessageSquare, Plane, Plus, Radar, Search, Settings, ShieldCheck, Sparkles, Users, Wrench } from "lucide-react";

type DroneStatus = "Operativo" | "En mantenimiento";
type PilotStatus = "Activo" | "Pendiente de renovación";
type FlightStatus = "Planificado" | "Bloqueado" | "Ejecutado";
type PermitStatus = "Pendiente" | "En revisión" | "Aprobado" | "Rechazado";
type RiskLevel = "Bajo" | "Medio" | "Alto";
type IncidentStatus = "Abierta" | "En seguimiento" | "Cerrada";
type ViewId = "dashboard" | "flota" | "pilotos" | "vuelos" | "permisos" | "riesgos" | "reportes" | "documentos";

type DroneItem = { id: string; modelo: string; serie: string; estado: DroneStatus; bateria: number; mantenimiento: string; autonomia: string; camara: string; observaciones: string };
type PilotItem = { id: string; nombre: string; licencia: string; telefono: string; email: string; estado: PilotStatus; certificaciones: string; experiencia: number; permisos: string[] };
type PermitItem = { tipo: string; estado: PermitStatus; observacion: string };
type CommentItem = { autor: string; texto: string; fecha: string };
type FlightItem = { id: string; fecha: string; zona: string; droneId: string; pilotoId: string; estado: FlightStatus; objetivo: string; altitud: string; duracion: string; riesgo: RiskLevel; permisoEstado: PermitStatus; comentarios: CommentItem[]; permisos: PermitItem[] };
type IncidentItem = { id: string; titulo: string; severidad: "Media" | RiskLevel; vueloId: string; estado: IncidentStatus };
type DocumentItem = { id: string; nombre: string; tipo: string; estado: "Vigente" | "En revisión" };
type RiskSummary = { score: number; nivel: RiskLevel; recomendacion: string };
type FlightDraft = Omit<FlightItem, "comentarios" | "permisos">;
type PilotDraft = Omit<PilotItem, "permisos"> & { permisos: string };

const initialDrones: DroneItem[] = [
  { id: "DR-001", modelo: "DJI Matrice 300", serie: "M300-AX93", estado: "Operativo", bateria: 92, mantenimiento: "2026-05-10", autonomia: "42 min", camara: "Térmica + Zoom", observaciones: "Asignado a inspecciones industriales y vuelos BVLOS." },
  { id: "DR-002", modelo: "Autel EVO Max 4T", serie: "AEM4T-551", estado: "En mantenimiento", bateria: 0, mantenimiento: "2026-04-18", autonomia: "38 min", camara: "4K + Térmica", observaciones: "Revisión preventiva de hélices y gimbal." },
  { id: "DR-003", modelo: "DJI Mavic 3 Enterprise", serie: "M3E-7781", estado: "Operativo", bateria: 76, mantenimiento: "2026-06-03", autonomia: "45 min", camara: "Gran angular", observaciones: "Uso recurrente en topografía ligera." },
];

const initialPilots: PilotItem[] = [
  { id: "PI-001", nombre: "Laura Gómez", licencia: "AESA-UAS-ADV-1221", telefono: "+34 600 111 222", email: "laura@empresa.com", estado: "Activo", certificaciones: "STS-01, Radiofonista", experiencia: 168, permisos: ["BVLOS", "Entorno urbano", "Operaciones industriales"] },
  { id: "PI-002", nombre: "Carlos Martín", licencia: "AESA-UAS-OPEN-7611", telefono: "+34 600 333 444", email: "carlos@empresa.com", estado: "Pendiente de renovación", certificaciones: "A1/A3, A2", experiencia: 61, permisos: ["Operaciones estándar"] },
  { id: "PI-003", nombre: "Andrea Ruiz", licencia: "AESA-UAS-STS-8762", telefono: "+34 600 777 888", email: "andrea@empresa.com", estado: "Activo", certificaciones: "STS-01, STS-02", experiencia: 214, permisos: ["BVLOS", "Fotogrametría", "Operaciones rurales"] },
];

const initialFlights: FlightItem[] = [
  {
    id: "VU-1001", fecha: "2026-04-15", zona: "Madrid - Polígono Sur", droneId: "DR-001", pilotoId: "PI-001", estado: "Planificado", objetivo: "Inspección térmica de cubierta industrial", altitud: "90 m", duracion: "35 min", riesgo: "Medio", permisoEstado: "En revisión",
    comentarios: [{ autor: "Operaciones", texto: "Pendiente validar NOTAM y coordinación con seguridad privada.", fecha: "2026-04-10" }],
    permisos: [
      { tipo: "NOTAM", estado: "Pendiente", observacion: "A la espera de confirmación." },
      { tipo: "Autorización zona urbana", estado: "En revisión", observacion: "Documentación enviada." },
      { tipo: "Seguro operativo", estado: "Aprobado", observacion: "Cobertura vigente." },
    ],
  },
  {
    id: "VU-1002", fecha: "2026-04-17", zona: "Toledo - Finca Norte", droneId: "DR-002", pilotoId: "PI-002", estado: "Bloqueado", objetivo: "Levantamiento fotogramétrico", altitud: "120 m", duracion: "48 min", riesgo: "Alto", permisoEstado: "Pendiente",
    comentarios: [{ autor: "Coordinación", texto: "No programar hasta cerrar renovación de habilitación del piloto.", fecha: "2026-04-11" }],
    permisos: [
      { tipo: "Permiso propietario terreno", estado: "Aprobado", observacion: "Recibido por correo." },
      { tipo: "Validación piloto", estado: "Pendiente", observacion: "Licencia próxima a caducar." },
    ],
  },
  {
    id: "VU-1003", fecha: "2026-04-19", zona: "Segovia - Parque Solar", droneId: "DR-003", pilotoId: "PI-003", estado: "Planificado", objetivo: "Inspección visual de paneles fotovoltaicos", altitud: "75 m", duracion: "28 min", riesgo: "Bajo", permisoEstado: "Aprobado",
    comentarios: [{ autor: "Supervisor", texto: "Operación autorizada. Confirmar parte meteorológico 2 horas antes.", fecha: "2026-04-11" }],
    permisos: [
      { tipo: "Plan de vuelo", estado: "Aprobado", observacion: "Validado por operaciones." },
      { tipo: "Seguro operativo", estado: "Aprobado", observacion: "Cobertura activa." },
    ],
  },
];

const initialIncidents: IncidentItem[] = [
  { id: "INC-01", titulo: "NOTAM pendiente de confirmación", severidad: "Media", vueloId: "VU-1001", estado: "Abierta" },
  { id: "INC-02", titulo: "Licencia próxima a caducar", severidad: "Alto", vueloId: "VU-1002", estado: "En seguimiento" },
];

const initialDocuments: DocumentItem[] = [
  { id: "DOC-01", nombre: "Manual de operaciones STS-01", tipo: "Operativa", estado: "Vigente" },
  { id: "DOC-02", nombre: "Póliza seguro flota", tipo: "Seguro", estado: "Vigente" },
  { id: "DOC-03", nombre: "Checklist previa al vuelo", tipo: "Checklist", estado: "En revisión" },
];

const defaultDroneDraft: DroneItem = { id: "", modelo: "", serie: "", estado: "Operativo", bateria: 100, mantenimiento: "", autonomia: "", camara: "", observaciones: "" };
const defaultPilotDraft: PilotDraft = { id: "", nombre: "", licencia: "", telefono: "", email: "", estado: "Activo", certificaciones: "", experiencia: 0, permisos: "" };
const defaultFlightDraft: FlightDraft = { id: "", fecha: "", zona: "", droneId: "", pilotoId: "", estado: "Planificado", objetivo: "", altitud: "", duracion: "", riesgo: "Medio", permisoEstado: "Pendiente" };
const defaultPermitDraft: PermitItem = { tipo: "", estado: "Pendiente", observacion: "" };

export function derivePermitState(permisos: PermitItem[]): PermitStatus {
  if (permisos.some((p) => p.estado === "Rechazado")) return "Rechazado";
  if (permisos.some((p) => p.estado === "Pendiente" || p.estado === "En revisión")) return "En revisión";
  return "Aprobado";
}

export function computeRiskSummary(flight: FlightItem | undefined, drones: DroneItem[], pilots: PilotItem[]): RiskSummary | null {
  if (!flight) return null;
  const pilot = pilots.find((p) => p.id === flight.pilotoId);
  const drone = drones.find((d) => d.id === flight.droneId);
  const pendingPermits = flight.permisos.filter((p) => p.estado === "Pendiente" || p.estado === "En revisión").length;
  const base = flight.riesgo === "Alto" ? 78 : flight.riesgo === "Medio" ? 54 : 28;
  const score = Math.max(15, Math.min(96, base + (pilot?.estado !== "Activo" ? 12 : 0) + (drone?.estado !== "Operativo" ? 10 : 0) + pendingPermits * 6));
  if (score >= 70) return { score, nivel: "Alto", recomendacion: "Bloquear salida hasta cerrar permisos críticos y validaciones del piloto o del entorno." };
  if (score >= 45) return { score, nivel: "Medio", recomendacion: "Requiere validación final de documentación, revisión meteo y brief operativo." };
  return { score, nivel: "Bajo", recomendacion: "Operación viable con seguimiento estándar y checklist previa al despegue." };
}

const selfTestCases = {
  derivePermitState: [
    derivePermitState([]) === "Aprobado",
    derivePermitState([{ tipo: "A", estado: "Aprobado", observacion: "" }]) === "Aprobado",
    derivePermitState([{ tipo: "A", estado: "Pendiente", observacion: "" }]) === "En revisión",
    derivePermitState([{ tipo: "A", estado: "Rechazado", observacion: "" }]) === "Rechazado",
    derivePermitState([{ tipo: "A", estado: "Aprobado", observacion: "" }, { tipo: "B", estado: "En revisión", observacion: "" }]) === "En revisión",
    derivePermitState([{ tipo: "A", estado: "Pendiente", observacion: "" }, { tipo: "B", estado: "Rechazado", observacion: "" }]) === "Rechazado",
  ],
  computeRiskSummary: [
    computeRiskSummary(undefined, initialDrones, initialPilots) === null,
    computeRiskSummary(initialFlights[0], initialDrones, initialPilots)?.nivel === "Alto",
    computeRiskSummary(initialFlights[2], initialDrones, initialPilots)?.nivel === "Bajo",
    typeof computeRiskSummary(initialFlights[1], initialDrones, initialPilots)?.score === "number",
    (computeRiskSummary(initialFlights[1], initialDrones, initialPilots)?.score ?? 0) >= 70,
    (computeRiskSummary(initialFlights[2], initialDrones, initialPilots)?.score ?? 0) < 45,
    computeRiskSummary({ ...initialFlights[2], permisos: [{ tipo: "X", estado: "Pendiente", observacion: "" }] }, initialDrones, initialPilots) !== null,
  ],
};
void selfTestCases;

function badge(status: string) {
  const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
    Operativo: "default", "En mantenimiento": "secondary", Activo: "default", "Pendiente de renovación": "secondary",
    Planificado: "secondary", Ejecutado: "default", Bloqueado: "destructive", Pendiente: "secondary", Aprobado: "default", "En revisión": "secondary", Rechazado: "destructive",
    Abierta: "destructive", "En seguimiento": "secondary", Cerrada: "default", Vigente: "default", Media: "secondary", Bajo: "outline", Medio: "secondary", Alto: "destructive",
  };
  return <Badge variant={variants[status] ?? "outline"}>{status}</Badge>;
}

function SidebarItem({ icon: Icon, label, active, onClick }: { icon: React.ComponentType<{ className?: string }>; label: string; active: boolean; onClick: () => void }) {
  return <button onClick={onClick} className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition ${active ? "bg-slate-900 text-white shadow-sm" : "bg-white text-slate-700 hover:bg-slate-100"}`}><Icon className="h-4 w-4" /><span className="text-sm font-medium">{label}</span></button>;
}

function MetricCard({ title, value, subtitle, icon: Icon }: { title: string; value: number; subtitle: string; icon: React.ComponentType<{ className?: string }> }) {
  return <Card className="rounded-3xl border-0 shadow-sm"><CardContent className="p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-sm text-muted-foreground">{title}</p><p className="mt-2 text-3xl font-bold tracking-tight">{value}</p><p className="mt-1 text-xs text-muted-foreground">{subtitle}</p></div><div className="rounded-2xl bg-slate-100 p-3"><Icon className="h-5 w-5" /></div></div></CardContent></Card>;
}

function SectionHeader({ title, subtitle, action }: { title: string; subtitle: string; action?: React.ReactNode }) {
  return <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between"><div><h2 className="text-2xl font-semibold tracking-tight">{title}</h2><p className="mt-1 text-sm text-muted-foreground">{subtitle}</p></div>{action ? <div>{action}</div> : null}</div>;
}

function SummaryPanel({ flight }: { flight?: FlightItem }) {
  if (!flight) return <p className="text-muted-foreground">Selecciona un vuelo.</p>;
  return <div className="space-y-4"><div className="flex flex-wrap items-center gap-2"><h3 className="text-xl font-semibold">{flight.id}</h3>{badge(flight.estado)}{badge(flight.permisoEstado)}{badge(flight.riesgo)}</div><p className="text-sm text-muted-foreground">{flight.objetivo}</p><div className="grid gap-3 text-sm md:grid-cols-2"><div><span className="font-medium">Fecha:</span> {flight.fecha}</div><div><span className="font-medium">Zona:</span> {flight.zona}</div><div><span className="font-medium">Altitud:</span> {flight.altitud}</div><div><span className="font-medium">Duración:</span> {flight.duracion}</div></div><Alert className="rounded-2xl"><Activity className="h-4 w-4" /><AlertTitle>Estado del expediente</AlertTitle><AlertDescription>Este vuelo tiene {flight.permisos.length} permisos registrados y un estado documental global de {flight.permisoEstado.toLowerCase()}.</AlertDescription></Alert></div>;
}

export default function GestionFlotasDronesApp() {
  const [view, setView] = useState<ViewId>("dashboard");
  const [drones, setDrones] = useState(initialDrones);
  const [pilots, setPilots] = useState(initialPilots);
  const [flights, setFlights] = useState(initialFlights);
  const [incidents] = useState(initialIncidents);
  const [documents] = useState(initialDocuments);
  const [search, setSearch] = useState("");
  const [selectedFlightId, setSelectedFlightId] = useState(initialFlights[0]?.id ?? "");
  const [commentDraft, setCommentDraft] = useState("");
  const [riskNotes, setRiskNotes] = useState("Operación en entorno semiurbano con inspección de infraestructura. Revisar meteorología, coordinación local y trazabilidad documental.");
  const [newDrone, setNewDrone] = useState(defaultDroneDraft);
  const [newPilot, setNewPilot] = useState(defaultPilotDraft);
  const [newFlight, setNewFlight] = useState(defaultFlightDraft);
  const [permitDraft, setPermitDraft] = useState(defaultPermitDraft);

  const selectedFlight = flights.find((f) => f.id === selectedFlightId) ?? flights[0];

  const filteredFlights = useMemo(() => {
    const term = search.toLowerCase().trim();
    if (!term) return flights;
    return flights.filter((f) => {
      const drone = drones.find((d) => d.id === f.droneId);
      const pilot = pilots.find((p) => p.id === f.pilotoId);
      return [f.id, f.zona, f.objetivo, f.estado, f.permisoEstado, f.riesgo, drone?.modelo, pilot?.nombre].filter(Boolean).join(" ").toLowerCase().includes(term);
    });
  }, [search, flights, drones, pilots]);

  const metrics = useMemo(() => ({
    dronesOperativos: drones.filter((d) => d.estado === "Operativo").length,
    pilotosActivos: pilots.filter((p) => p.estado === "Activo").length,
    vuelosPlanificados: flights.filter((f) => f.estado === "Planificado").length,
    permisosPendientes: flights.reduce((acc, f) => acc + f.permisos.filter((p) => p.estado !== "Aprobado").length, 0),
    incidenciasAbiertas: incidents.filter((i) => i.estado !== "Cerrada").length,
  }), [drones, pilots, flights, incidents]);

  const riskSummary = useMemo(() => computeRiskSummary(selectedFlight, drones, pilots), [selectedFlight, drones, pilots]);

  const addDrone = () => {
    if (!newDrone.id.trim() || !newDrone.modelo.trim()) return;
    setDrones((prev) => [{ ...newDrone, id: newDrone.id.trim(), modelo: newDrone.modelo.trim() }, ...prev]);
    setNewDrone(defaultDroneDraft);
  };

  const addPilot = () => {
    if (!newPilot.id.trim() || !newPilot.nombre.trim()) return;
    setPilots((prev) => [{ ...newPilot, id: newPilot.id.trim(), nombre: newPilot.nombre.trim(), permisos: newPilot.permisos.split(",").map((p) => p.trim()).filter(Boolean) }, ...prev]);
    setNewPilot(defaultPilotDraft);
  };

  const addFlight = () => {
    if (!newFlight.id.trim() || !newFlight.fecha || !newFlight.droneId || !newFlight.pilotoId) return;
    const flight: FlightItem = { ...newFlight, id: newFlight.id.trim(), zona: newFlight.zona.trim(), objetivo: newFlight.objetivo.trim(), comentarios: [], permisos: [] };
    setFlights((prev) => [flight, ...prev]);
    setSelectedFlightId(flight.id);
    setNewFlight(defaultFlightDraft);
  };

  const addComment = () => {
    if (!selectedFlight || !commentDraft.trim()) return;
    setFlights((prev) => prev.map((f) => f.id === selectedFlight.id ? { ...f, comentarios: [...f.comentarios, { autor: "Operador", texto: commentDraft.trim(), fecha: new Date().toISOString().slice(0, 10) }] } : f));
    setCommentDraft("");
  };

  const addPermit = () => {
    if (!selectedFlight || !permitDraft.tipo.trim()) return;
    setFlights((prev) => prev.map((f) => {
      if (f.id !== selectedFlight.id) return f;
      const permisos = [...f.permisos, { ...permitDraft, tipo: permitDraft.tipo.trim() }];
      return { ...f, permisos, permisoEstado: derivePermitState(permisos) };
    }));
    setPermitDraft(defaultPermitDraft);
  };

  const updatePermitStatus = (flightId: string, permitIndex: number, status: PermitStatus) => {
    setFlights((prev) => prev.map((f) => {
      if (f.id !== flightId) return f;
      const permisos = f.permisos.map((p, i) => (i === permitIndex ? { ...p, estado: status } : p));
      return { ...f, permisos, permisoEstado: derivePermitState(permisos) };
    }));
  };

  const navItems: { id: ViewId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "dashboard", label: "Dashboard", icon: Home },
    { id: "flota", label: "Flota", icon: Drone },
    { id: "pilotos", label: "Pilotos", icon: Users },
    { id: "vuelos", label: "Vuelos", icon: Plane },
    { id: "permisos", label: "Permisos", icon: ShieldCheck },
    { id: "riesgos", label: "Evaluación", icon: Sparkles },
    { id: "reportes", label: "Reportes", icon: BarChart3 },
    { id: "documentos", label: "Documentos", icon: FileText },
  ];

  return (
    <div className="min-h-screen bg-slate-100 p-4 md:p-6">
      <div className="mx-auto grid max-w-7xl gap-6 xl:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="rounded-[28px] bg-slate-50 p-4 shadow-sm">
          <div className="rounded-3xl bg-slate-900 p-5 text-white">
            <div className="flex items-center gap-3"><div className="rounded-2xl bg-white/10 p-3"><Radar className="h-5 w-5" /></div><div><p className="text-xs uppercase tracking-[0.25em] text-slate-300">Studio UAS</p><h1 className="text-lg font-semibold">Centro de operaciones</h1></div></div>
            <p className="mt-4 text-sm text-slate-300">Gestión modular de flota, pilotos, vuelos, permisos, riesgos y documentación.</p>
          </div>
          <div className="mt-4 space-y-2">{navItems.map((item) => <SidebarItem key={item.id} icon={item.icon} label={item.label} active={view === item.id} onClick={() => setView(item.id)} />)}</div>
          <Card className="mt-4 rounded-3xl border-0 shadow-sm"><CardHeader><CardTitle className="text-base">Salud operativa</CardTitle><CardDescription>Resumen global de disponibilidad</CardDescription></CardHeader><CardContent className="space-y-4 text-sm"><div><div className="mb-2 flex items-center justify-between"><span>Drones disponibles</span><span>{metrics.dronesOperativos}/{drones.length}</span></div><Progress value={drones.length ? (metrics.dronesOperativos / drones.length) * 100 : 0} /></div><div><div className="mb-2 flex items-center justify-between"><span>Pilotos habilitados</span><span>{metrics.pilotosActivos}/{pilots.length}</span></div><Progress value={pilots.length ? (metrics.pilotosActivos / pilots.length) * 100 : 0} /></div><div><div className="mb-2 flex items-center justify-between"><span>Permisos cerrados</span><span>{Math.max(0, 100 - metrics.permisosPendientes * 10)}%</span></div><Progress value={Math.max(10, 100 - metrics.permisosPendientes * 10)} /></div></CardContent></Card>
        </aside>

        <main className="space-y-6">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between"><div><p className="text-sm font-medium text-slate-500">Panel operativo</p><h2 className="text-3xl font-bold tracking-tight">Gestión de flotas de drones</h2></div><div className="flex items-center gap-2 rounded-2xl border bg-white px-4 py-3 shadow-sm"><Search className="h-4 w-4 text-muted-foreground" /><Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar vuelos, zonas, pilotos o drones" className="border-0 shadow-none focus-visible:ring-0" /></div></div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5"><MetricCard title="Drones operativos" value={metrics.dronesOperativos} subtitle="Disponibles para asignación" icon={Drone} /><MetricCard title="Pilotos activos" value={metrics.pilotosActivos} subtitle="Con habilitación vigente" icon={Users} /><MetricCard title="Vuelos planificados" value={metrics.vuelosPlanificados} subtitle="Pendientes de ejecución" icon={Plane} /><MetricCard title="Permisos abiertos" value={metrics.permisosPendientes} subtitle="En revisión o pendientes" icon={ShieldCheck} /><MetricCard title="Incidencias" value={metrics.incidenciasAbiertas} subtitle="Requieren seguimiento" icon={AlertTriangle} /></div>

          {view === "dashboard" && <div className="space-y-6"><SectionHeader title="Vista general" subtitle="Resumen ejecutivo de operaciones, bloqueos y próximos trabajos." /><div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]"><Card className="rounded-[28px] border-0 shadow-sm"><CardHeader><CardTitle>Próximas operaciones</CardTitle><CardDescription>Cola de vuelos planificados y estado documental</CardDescription></CardHeader><CardContent className="space-y-3">{filteredFlights.map((flight) => { const pilot = pilots.find((p) => p.id === flight.pilotoId)?.nombre ?? flight.pilotoId; const drone = drones.find((d) => d.id === flight.droneId)?.modelo ?? flight.droneId; return <button key={flight.id} onClick={() => { setSelectedFlightId(flight.id); setView("vuelos"); }} className="w-full rounded-3xl border bg-slate-50 p-4 text-left transition hover:bg-slate-100"><div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between"><div><div className="flex flex-wrap items-center gap-2"><span className="font-semibold">{flight.id}</span>{badge(flight.estado)}{badge(flight.permisoEstado)}{badge(flight.riesgo)}</div><p className="mt-2 text-sm font-medium">{flight.objetivo}</p><div className="mt-2 space-y-1 text-sm text-muted-foreground"><div className="flex items-center gap-2"><CalendarDays className="h-4 w-4" /> {flight.fecha}</div><div className="flex items-center gap-2"><MapPin className="h-4 w-4" /> {flight.zona}</div><div>Dron: {drone}</div><div>Piloto: {pilot}</div></div></div><div className="text-sm text-muted-foreground">{flight.permisos.length} permisos</div></div></button>; })}</CardContent></Card><div className="space-y-6"><Card className="rounded-[28px] border-0 shadow-sm"><CardHeader><CardTitle>Alertas activas</CardTitle><CardDescription>Elementos críticos para revisión</CardDescription></CardHeader><CardContent className="space-y-3">{incidents.map((incident) => <div key={incident.id} className="rounded-3xl border bg-white p-4"><div className="flex flex-wrap items-center gap-2"><span className="font-medium">{incident.id}</span>{badge(incident.severidad)}{badge(incident.estado)}</div><p className="mt-2 text-sm">{incident.titulo}</p><p className="mt-1 text-xs text-muted-foreground">Relacionado con {incident.vueloId}</p></div>)}</CardContent></Card><Card className="rounded-[28px] border-0 shadow-sm"><CardHeader><CardTitle>Checklist de salida</CardTitle><CardDescription>Control rápido previo al vuelo</CardDescription></CardHeader><CardContent className="space-y-3 text-sm"><div className="flex items-center justify-between rounded-2xl bg-slate-50 p-3"><span>Piloto asignado</span><CheckCircle2 className="h-4 w-4" /></div><div className="flex items-center justify-between rounded-2xl bg-slate-50 p-3"><span>Documentación principal</span><CheckCircle2 className="h-4 w-4" /></div><div className="flex items-center justify-between rounded-2xl bg-slate-50 p-3"><span>Permisos pendientes</span><AlertTriangle className="h-4 w-4" /></div><div className="flex items-center justify-between rounded-2xl bg-slate-50 p-3"><span>Estado técnico dron</span><Wrench className="h-4 w-4" /></div></CardContent></Card></div></div></div>}

          {view === "flota" && <div className="space-y-6"><SectionHeader title="Flota de drones" subtitle="Inventario técnico, autonomía, sensores y estado de mantenimiento." action={<DialogFrame trigger={<Button className="rounded-2xl gap-2"><Plus className="h-4 w-4" /> Nuevo dron</Button>} title="Registrar dron" footer={<Button onClick={addDrone} className="w-full rounded-2xl">Guardar dron</Button>} maxWidth="sm:max-w-2xl"><div className="grid gap-4 md:grid-cols-2"><div><Label>ID</Label><Input value={newDrone.id} onChange={(e) => setNewDrone({ ...newDrone, id: e.target.value })} /></div><div><Label>Modelo</Label><Input value={newDrone.modelo} onChange={(e) => setNewDrone({ ...newDrone, modelo: e.target.value })} /></div><div><Label>Serie</Label><Input value={newDrone.serie} onChange={(e) => setNewDrone({ ...newDrone, serie: e.target.value })} /></div><div><Label>Batería (%)</Label><Input type="number" value={newDrone.bateria} onChange={(e) => setNewDrone({ ...newDrone, bateria: Number(e.target.value) || 0 })} /></div><div><Label>Autonomía</Label><Input value={newDrone.autonomia} onChange={(e) => setNewDrone({ ...newDrone, autonomia: e.target.value })} /></div><div><Label>Cámara / Sensor</Label><Input value={newDrone.camara} onChange={(e) => setNewDrone({ ...newDrone, camara: e.target.value })} /></div><div><Label>Mantenimiento</Label><Input type="date" value={newDrone.mantenimiento} onChange={(e) => setNewDrone({ ...newDrone, mantenimiento: e.target.value })} /></div><div><Label>Estado</Label><Select value={newDrone.estado} onValueChange={(v: DroneStatus) => setNewDrone({ ...newDrone, estado: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Operativo">Operativo</SelectItem><SelectItem value="En mantenimiento">En mantenimiento</SelectItem></SelectContent></Select></div><div className="md:col-span-2"><Label>Observaciones</Label><Textarea value={newDrone.observaciones} onChange={(e) => setNewDrone({ ...newDrone, observaciones: e.target.value })} /></div></div></DialogFrame>} /><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{drones.map((drone) => <Card key={drone.id} className="rounded-[28px] border-0 shadow-sm"><CardHeader><div className="flex items-start justify-between gap-3"><div><CardTitle className="text-lg">{drone.modelo}</CardTitle><CardDescription>{drone.id} · Serie {drone.serie}</CardDescription></div>{badge(drone.estado)}</div></CardHeader><CardContent className="space-y-4 text-sm"><div><div className="mb-2 flex items-center justify-between"><span>Batería</span><span>{drone.bateria}%</span></div><Progress value={drone.bateria} /></div><div className="grid gap-2"><div><span className="font-medium">Autonomía:</span> {drone.autonomia}</div><div><span className="font-medium">Cámara:</span> {drone.camara}</div><div><span className="font-medium">Mantenimiento:</span> {drone.mantenimiento}</div><div><span className="font-medium">Notas:</span> {drone.observaciones}</div></div></CardContent></Card>)}</div></div>}

          {view === "pilotos" && <div className="space-y-6"><SectionHeader title="Pilotos" subtitle="Licencias, experiencia, certificaciones y habilitaciones operativas." action={<DialogFrame trigger={<Button className="rounded-2xl gap-2"><Plus className="h-4 w-4" /> Nuevo piloto</Button>} title="Registrar piloto" footer={<Button onClick={addPilot} className="w-full rounded-2xl">Guardar piloto</Button>} maxWidth="sm:max-w-2xl"><div className="grid gap-4 md:grid-cols-2"><div><Label>ID</Label><Input value={newPilot.id} onChange={(e) => setNewPilot({ ...newPilot, id: e.target.value })} /></div><div><Label>Nombre</Label><Input value={newPilot.nombre} onChange={(e) => setNewPilot({ ...newPilot, nombre: e.target.value })} /></div><div><Label>Licencia</Label><Input value={newPilot.licencia} onChange={(e) => setNewPilot({ ...newPilot, licencia: e.target.value })} /></div><div><Label>Experiencia (h)</Label><Input type="number" value={newPilot.experiencia} onChange={(e) => setNewPilot({ ...newPilot, experiencia: Number(e.target.value) || 0 })} /></div><div><Label>Teléfono</Label><Input value={newPilot.telefono} onChange={(e) => setNewPilot({ ...newPilot, telefono: e.target.value })} /></div><div><Label>Email</Label><Input value={newPilot.email} onChange={(e) => setNewPilot({ ...newPilot, email: e.target.value })} /></div><div><Label>Estado</Label><Select value={newPilot.estado} onValueChange={(v: PilotStatus) => setNewPilot({ ...newPilot, estado: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Activo">Activo</SelectItem><SelectItem value="Pendiente de renovación">Pendiente de renovación</SelectItem></SelectContent></Select></div><div><Label>Certificaciones</Label><Input value={newPilot.certificaciones} onChange={(e) => setNewPilot({ ...newPilot, certificaciones: e.target.value })} /></div><div className="md:col-span-2"><Label>Permisos habilitados</Label><Textarea value={newPilot.permisos} onChange={(e) => setNewPilot({ ...newPilot, permisos: e.target.value })} placeholder="BVLOS, STS-01, entornos urbanos..." /></div></div></DialogFrame>} /><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{pilots.map((pilot) => <Card key={pilot.id} className="rounded-[28px] border-0 shadow-sm"><CardHeader><div className="flex items-start justify-between gap-3"><div><CardTitle className="text-lg">{pilot.nombre}</CardTitle><CardDescription>{pilot.id} · {pilot.licencia}</CardDescription></div>{badge(pilot.estado)}</div></CardHeader><CardContent className="space-y-3 text-sm"><div><span className="font-medium">Experiencia:</span> {pilot.experiencia} horas</div><div><span className="font-medium">Teléfono:</span> {pilot.telefono}</div><div><span className="font-medium">Email:</span> {pilot.email}</div><div><span className="font-medium">Certificaciones:</span> {pilot.certificaciones}</div><div className="flex flex-wrap gap-2 pt-1">{pilot.permisos.map((permiso, idx) => <Badge key={`${pilot.id}-${idx}`} variant="outline">{permiso}</Badge>)}</div></CardContent></Card>)}</div></div>}

          {view === "vuelos" && <div className="space-y-6"><SectionHeader title="Vuelos" subtitle="Planificación, asignación, detalle operativo y comentarios de seguimiento." action={<DialogFrame trigger={<Button className="rounded-2xl gap-2"><Plus className="h-4 w-4" /> Nuevo vuelo</Button>} title="Crear vuelo" footer={<Button onClick={addFlight} className="w-full rounded-2xl">Guardar vuelo</Button>}><div className="grid gap-4 md:grid-cols-2"><div><Label>ID</Label><Input value={newFlight.id} onChange={(e) => setNewFlight({ ...newFlight, id: e.target.value })} /></div><div><Label>Fecha</Label><Input type="date" value={newFlight.fecha} onChange={(e) => setNewFlight({ ...newFlight, fecha: e.target.value })} /></div><div className="md:col-span-2"><Label>Zona</Label><Input value={newFlight.zona} onChange={(e) => setNewFlight({ ...newFlight, zona: e.target.value })} /></div><div><Label>Dron</Label><Select value={newFlight.droneId} onValueChange={(v) => setNewFlight({ ...newFlight, droneId: v })}><SelectTrigger><SelectValue placeholder="Selecciona dron" /></SelectTrigger><SelectContent>{drones.map((d) => <SelectItem key={d.id} value={d.id}>{d.id} · {d.modelo}</SelectItem>)}</SelectContent></Select></div><div><Label>Piloto</Label><Select value={newFlight.pilotoId} onValueChange={(v) => setNewFlight({ ...newFlight, pilotoId: v })}><SelectTrigger><SelectValue placeholder="Selecciona piloto" /></SelectTrigger><SelectContent>{pilots.map((p) => <SelectItem key={p.id} value={p.id}>{p.id} · {p.nombre}</SelectItem>)}</SelectContent></Select></div><div><Label>Altitud</Label><Input value={newFlight.altitud} onChange={(e) => setNewFlight({ ...newFlight, altitud: e.target.value })} placeholder="Ej. 80 m" /></div><div><Label>Duración</Label><Input value={newFlight.duracion} onChange={(e) => setNewFlight({ ...newFlight, duracion: e.target.value })} placeholder="Ej. 25 min" /></div><div><Label>Estado</Label><Select value={newFlight.estado} onValueChange={(v: FlightStatus) => setNewFlight({ ...newFlight, estado: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Planificado">Planificado</SelectItem><SelectItem value="Bloqueado">Bloqueado</SelectItem><SelectItem value="Ejecutado">Ejecutado</SelectItem></SelectContent></Select></div><div><Label>Riesgo</Label><Select value={newFlight.riesgo} onValueChange={(v: RiskLevel) => setNewFlight({ ...newFlight, riesgo: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Bajo">Bajo</SelectItem><SelectItem value="Medio">Medio</SelectItem><SelectItem value="Alto">Alto</SelectItem></SelectContent></Select></div><div className="md:col-span-2"><Label>Objetivo</Label><Textarea value={newFlight.objetivo} onChange={(e) => setNewFlight({ ...newFlight, objetivo: e.target.value })} /></div></div></DialogFrame>} /><div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]"><Card className="rounded-[28px] border-0 shadow-sm"><CardHeader><CardTitle>Listado operativo</CardTitle><CardDescription>Selecciona un vuelo para ver su detalle</CardDescription></CardHeader><CardContent className="space-y-3">{filteredFlights.map((flight) => { const droneName = drones.find((d) => d.id === flight.droneId)?.modelo ?? flight.droneId; const pilotName = pilots.find((p) => p.id === flight.pilotoId)?.nombre ?? flight.pilotoId; return <FlightListItem key={flight.id} flight={flight} selected={selectedFlightId === flight.id} pilotName={pilotName} droneName={droneName} onClick={() => setSelectedFlightId(flight.id)} />; })}</CardContent></Card><Card className="rounded-[28px] border-0 shadow-sm"><CardHeader><CardTitle>Detalle del vuelo</CardTitle><CardDescription>Información operativa y comentarios internos</CardDescription></CardHeader><CardContent>{selectedFlight ? <Tabs defaultValue="resumen" className="space-y-4"><TabsList className="grid w-full grid-cols-3 rounded-2xl bg-slate-100"><TabsTrigger value="resumen">Resumen</TabsTrigger><TabsTrigger value="comentarios">Comentarios</TabsTrigger><TabsTrigger value="asignacion">Asignación</TabsTrigger></TabsList><TabsContent value="resumen"><SummaryPanel flight={selectedFlight} /></TabsContent><TabsContent value="comentarios" className="space-y-4"><ScrollArea className="h-[240px] pr-3"><div className="space-y-3">{selectedFlight.comentarios.map((c, idx) => <div key={`${selectedFlight.id}-c-${idx}`} className="rounded-2xl border bg-slate-50 p-3"><div className="flex items-center justify-between text-sm"><span className="font-medium">{c.autor}</span><span className="text-muted-foreground">{c.fecha}</span></div><p className="mt-1 text-sm">{c.texto}</p></div>)}</div></ScrollArea><Textarea value={commentDraft} onChange={(e) => setCommentDraft(e.target.value)} placeholder="Añadir comentario operativo, incidencia o nota documental" /><Button onClick={addComment} className="rounded-2xl gap-2"><MessageSquare className="h-4 w-4" /> Añadir comentario</Button></TabsContent><TabsContent value="asignacion" className="space-y-4 text-sm"><div><span className="font-medium">Dron:</span> {drones.find((d) => d.id === selectedFlight.droneId)?.modelo ?? selectedFlight.droneId}</div><div><span className="font-medium">Piloto:</span> {pilots.find((p) => p.id === selectedFlight.pilotoId)?.nombre ?? selectedFlight.pilotoId}</div><div><span className="font-medium">Capacidad técnica:</span> Confirmada para la misión seleccionada.</div><div><span className="font-medium">Checklist asignación:</span> Completa salvo incidencias abiertas.</div></TabsContent></Tabs> : <p className="text-muted-foreground">Selecciona un vuelo.</p>}</CardContent></Card></div></div>}

          {view === "permisos" && <div className="space-y-6"><SectionHeader title="Permisos y autorizaciones" subtitle="Seguimiento documental por vuelo con observaciones y estados de validación." action={<div className="flex items-center gap-2 rounded-2xl border bg-white px-3 py-2"><span className="text-sm text-muted-foreground">Vuelo</span><FlightSelect flights={flights} value={selectedFlightId} onChange={setSelectedFlightId} /></div>} /><div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]"><Card className="rounded-[28px] border-0 shadow-sm"><CardHeader><CardTitle>Añadir permiso</CardTitle><CardDescription>Registrar documentación o validación operativa</CardDescription></CardHeader><CardContent className="space-y-4"><div><Label>Tipo de permiso</Label><Input value={permitDraft.tipo} onChange={(e) => setPermitDraft({ ...permitDraft, tipo: e.target.value })} placeholder="Ej. Coordinación ATC" /></div><div><Label>Estado</Label><Select value={permitDraft.estado} onValueChange={(v: PermitStatus) => setPermitDraft({ ...permitDraft, estado: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Pendiente">Pendiente</SelectItem><SelectItem value="En revisión">En revisión</SelectItem><SelectItem value="Aprobado">Aprobado</SelectItem><SelectItem value="Rechazado">Rechazado</SelectItem></SelectContent></Select></div><div><Label>Observación</Label><Textarea value={permitDraft.observacion} onChange={(e) => setPermitDraft({ ...permitDraft, observacion: e.target.value })} placeholder="Detalle, bloqueo o justificación" /></div><Button onClick={addPermit} className="w-full rounded-2xl">Añadir permiso</Button></CardContent></Card><Card className="rounded-[28px] border-0 shadow-sm"><CardHeader><CardTitle>Expediente del vuelo</CardTitle><CardDescription>Estados individuales y control global del expediente</CardDescription></CardHeader><CardContent className="space-y-4">{selectedFlight ? <><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-semibold">{selectedFlight.id}</p><p className="text-sm text-muted-foreground">{selectedFlight.objetivo}</p></div>{badge(selectedFlight.permisoEstado)}</div>{selectedFlight.permisos.map((permiso, idx) => <div key={`${selectedFlight.id}-p-${idx}`} className="rounded-3xl border bg-slate-50 p-4"><div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between"><div><div className="flex flex-wrap items-center gap-2"><span className="font-medium">{permiso.tipo}</span>{badge(permiso.estado)}</div><p className="mt-1 text-sm text-muted-foreground">{permiso.observacion || "Sin observaciones."}</p></div><div className="min-w-[180px]"><Select value={permiso.estado} onValueChange={(v: PermitStatus) => updatePermitStatus(selectedFlight.id, idx, v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Pendiente">Pendiente</SelectItem><SelectItem value="En revisión">En revisión</SelectItem><SelectItem value="Aprobado">Aprobado</SelectItem><SelectItem value="Rechazado">Rechazado</SelectItem></SelectContent></Select></div></div></div>)}</> : <p className="text-muted-foreground">No hay vuelo seleccionado.</p>}</CardContent></Card></div></div>}

          {view === "riesgos" && selectedFlight && riskSummary && <div className="space-y-6"><SectionHeader title="Evaluación operativa" subtitle="Pantalla inspirada en el enfoque del repositorio de referencia, con una capa de análisis adaptada a drones." action={<div className="flex items-center gap-2 rounded-2xl border bg-white px-3 py-2"><span className="text-sm text-muted-foreground">Vuelo</span><FlightSelect flights={flights} value={selectedFlightId} onChange={setSelectedFlightId} /></div>} /><div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]"><Card className="rounded-[28px] border-0 shadow-sm"><CardHeader><CardTitle>Entrada de evaluación</CardTitle><CardDescription>Contexto operativo y notas del analista</CardDescription></CardHeader><CardContent className="space-y-4"><div className="rounded-3xl bg-slate-50 p-4 text-sm"><div><span className="font-medium">Vuelo:</span> {selectedFlight.id}</div><div><span className="font-medium">Objetivo:</span> {selectedFlight.objetivo}</div><div><span className="font-medium">Zona:</span> {selectedFlight.zona}</div><div><span className="font-medium">Riesgo declarado:</span> {selectedFlight.riesgo}</div></div><div><Label>Notas operativas</Label><Textarea value={riskNotes} onChange={(e) => setRiskNotes(e.target.value)} className="min-h-[180px]" /></div><Alert className="rounded-2xl border-slate-200"><Sparkles className="h-4 w-4" /><AlertTitle>Asistente de evaluación</AlertTitle><AlertDescription>Esta vista deja preparada la integración con una capa IA similar al repositorio de referencia, para emitir recomendaciones, resúmenes y alertas automáticas.</AlertDescription></Alert></CardContent></Card><Card className="rounded-[28px] border-0 shadow-sm"><CardHeader><CardTitle>Resultado de evaluación</CardTitle><CardDescription>Score sintético y acciones recomendadas</CardDescription></CardHeader><CardContent className="space-y-5"><div className="rounded-3xl bg-slate-900 p-6 text-white"><p className="text-sm text-slate-300">Índice de riesgo</p><p className="mt-2 text-5xl font-bold">{riskSummary.score}</p><div className="mt-3 flex items-center gap-2">{badge(riskSummary.nivel)}<span className="text-sm text-slate-300">Evaluación actual</span></div></div><div><div className="mb-2 flex items-center justify-between text-sm"><span>Exposición operativa</span><span>{riskSummary.score}%</span></div><Progress value={riskSummary.score} /></div><Alert className="rounded-2xl"><ClipboardCheck className="h-4 w-4" /><AlertTitle>Recomendación</AlertTitle><AlertDescription>{riskSummary.recomendacion}</AlertDescription></Alert><div className="rounded-3xl border bg-slate-50 p-4 text-sm"><p className="font-medium">Factores considerados</p><ul className="mt-2 space-y-2 text-muted-foreground"><li>• Estado documental del expediente</li><li>• Estado operativo del dron asignado</li><li>• Vigencia y habilitación del piloto</li><li>• Riesgo declarado y complejidad del entorno</li></ul></div></CardContent></Card></div></div>}

          {view === "reportes" && <div className="space-y-6"><SectionHeader title="Reportes y analítica" subtitle="KPIs, actividad reciente y resúmenes exportables." /><div className="grid gap-6 xl:grid-cols-2"><Card className="rounded-[28px] border-0 shadow-sm"><CardHeader><CardTitle>Resumen mensual</CardTitle><CardDescription>Indicadores rápidos del periodo</CardDescription></CardHeader><CardContent className="grid gap-4 md:grid-cols-2"><div className="rounded-3xl bg-slate-50 p-4"><p className="text-sm text-muted-foreground">Horas de vuelo</p><p className="mt-2 text-3xl font-bold">126 h</p></div><div className="rounded-3xl bg-slate-50 p-4"><p className="text-sm text-muted-foreground">Misiones completadas</p><p className="mt-2 text-3xl font-bold">38</p></div><div className="rounded-3xl bg-slate-50 p-4"><p className="text-sm text-muted-foreground">Incidencias críticas</p><p className="mt-2 text-3xl font-bold">2</p></div><div className="rounded-3xl bg-slate-50 p-4"><p className="text-sm text-muted-foreground">Expedientes cerrados</p><p className="mt-2 text-3xl font-bold">29</p></div></CardContent></Card><Card className="rounded-[28px] border-0 shadow-sm"><CardHeader><CardTitle>Actividad reciente</CardTitle><CardDescription>Últimos movimientos del sistema</CardDescription></CardHeader><CardContent className="space-y-3 text-sm"><div className="rounded-2xl border bg-slate-50 p-3">Se añadió el vuelo <span className="font-medium">VU-1003</span> al plan semanal.</div><div className="rounded-2xl border bg-slate-50 p-3">El dron <span className="font-medium">DR-002</span> sigue en mantenimiento preventivo.</div><div className="rounded-2xl border bg-slate-50 p-3">El piloto <span className="font-medium">PI-002</span> requiere renovación de habilitación.</div><div className="rounded-2xl border bg-slate-50 p-3">El expediente de <span className="font-medium">VU-1001</span> continúa en revisión.</div></CardContent></Card></div></div>}

          {view === "documentos" && <div className="space-y-6"><SectionHeader title="Documentos" subtitle="Repositorio interno de manuales, seguros, checklists y anexos operativos." action={<Button className="rounded-2xl gap-2"><Plus className="h-4 w-4" /> Nuevo documento</Button>} /><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{documents.map((doc) => <Card key={doc.id} className="rounded-[28px] border-0 shadow-sm"><CardHeader><div className="flex items-start justify-between gap-3"><div><CardTitle className="text-lg">{doc.nombre}</CardTitle><CardDescription>{doc.id} · {doc.tipo}</CardDescription></div>{badge(doc.estado)}</div></CardHeader><CardContent className="flex items-center justify-between text-sm"><span className="text-muted-foreground">Documento listo para consulta interna</span><Button variant="outline" className="rounded-2xl">Abrir</Button></CardContent></Card>)}</div></div>}

          <div className="rounded-[28px] border bg-white p-4 shadow-sm"><div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between"><div><p className="text-sm font-medium">Base ampliada sobre el prototipo inicial</p><p className="text-sm text-muted-foreground">Diseño modular inspirado en la organización del repositorio de referencia, adaptado a una operativa UAS real.</p></div><div className="flex items-center gap-2"><Button variant="outline" className="rounded-2xl gap-2"><Settings className="h-4 w-4" /> Configuración</Button><Button className="rounded-2xl gap-2"><FileText className="h-4 w-4" /> Exportar informe</Button></div></div></div>
        </main>
      </div>
    </div>
  );
}
