import { useEffect, useState, type FormEvent } from "react";

type Patient = {
  id: number;
  name: string;
  email: string;
  phone: string;
};

type Doctor = {
  id: number;
  name: string;
  email: string;
  specialization: string;
  available: boolean;
};

type AppointmentStatus = "BOOKED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

type Appointment = {
  id: number;
  patientName: string;
  doctorId: number;
  doctorName: string;
  specialization: string;
  appointmentDateTime: string;
  tokenNumber: number;
  emergency: boolean;
  status: AppointmentStatus;
};

async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      typeof body === "object" &&
      body !== null &&
      "message" in body &&
      typeof body.message === "string"
        ? body.message
        : `Request failed (${response.status})`;
    throw new Error(message);
  }
  return body as T;
}

function localDateTimeValue(date: Date): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function formatTime(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function mergeById<T extends { id: number }>(current: T[], refreshed: T[]): T[] {
  const records = new Map(refreshed.map((record) => [record.id, record]));
  current.forEach((record) => records.set(record.id, record));
  return [...records.values()];
}

function App() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [queueDate, setQueueDate] = useState(() => localDateTimeValue(new Date()).slice(0, 10));
  const [appointmentTime, setAppointmentTime] = useState(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(9, 0, 0, 0);
    return localDateTimeValue(tomorrow);
  });
  const [patientId, setPatientId] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [emergency, setEmergency] = useState(false);
  const [statusDrafts, setStatusDrafts] = useState<Record<number, AppointmentStatus>>({});
  const [loadingQueue, setLoadingQueue] = useState(true);
  const [notice, setNotice] = useState<{ message: string; error: boolean } | null>(null);

  async function loadQueue(date = queueDate) {
    setLoadingQueue(true);
    try {
      const result = await api<Appointment[]>(
        `/api/appointments/queue?date=${encodeURIComponent(date)}`,
      );
      setAppointments(result);
    } catch (error) {
      setNotice({
        message: error instanceof Error ? error.message : "Could not load the appointment queue",
        error: true,
      });
    } finally {
      setLoadingQueue(false);
    }
  }

  useEffect(() => {
    Promise.all([api<Patient[]>("/api/patients"), api<Doctor[]>("/api/doctors")])
      .then(([patientRecords, doctorRecords]) => {
        setPatients((current) => mergeById(current, patientRecords));
        setDoctors((current) => mergeById(current, doctorRecords));
      })
      .catch((error: unknown) => {
        setNotice({
          message: error instanceof Error ? error.message : "Could not load hospital records",
          error: true,
        });
      });
    void loadQueue();
  }, []);

  function showSuccess(message: string) {
    setNotice({ message, error: false });
  }

  async function registerPatient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    try {
      const patient = await api<Patient>("/api/patients", {
        method: "POST",
        body: JSON.stringify({
          name: formData.get("name"),
          email: formData.get("email"),
          phone: formData.get("phone"),
        }),
      });
      setPatients((current) => [...current, patient]);
      setPatientId(String(patient.id));
      form.reset();
      showSuccess(`Patient ${patient.name} registered.`);
    } catch (error) {
      setNotice({
        message: error instanceof Error ? error.message : "Could not register patient",
        error: true,
      });
    }
  }

  async function registerDoctor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    try {
      const doctor = await api<Doctor>("/api/doctors", {
        method: "POST",
        body: JSON.stringify({
          name: formData.get("name"),
          email: formData.get("email"),
          specialization: formData.get("specialization"),
        }),
      });
      setDoctors((current) => [...current, doctor]);
      setDoctorId(String(doctor.id));
      form.reset();
      showSuccess(`Doctor ${doctor.name} registered and available.`);
    } catch (error) {
      setNotice({
        message: error instanceof Error ? error.message : "Could not register doctor",
        error: true,
      });
    }
  }

  async function bookAppointment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const appointment = await api<Appointment>("/api/appointments", {
        method: "POST",
        body: JSON.stringify({
          patientId: Number(patientId),
          doctorId: Number(doctorId),
          appointmentDateTime: appointmentTime,
          emergency,
        }),
      });
      const date = appointment.appointmentDateTime.slice(0, 10);
      setQueueDate(date);
      setEmergency(false);
      showSuccess(`Appointment booked. Patient token: #${appointment.tokenNumber}`);
      await loadQueue(date);
    } catch (error) {
      setNotice({
        message: error instanceof Error ? error.message : "Could not book appointment",
        error: true,
      });
    }
  }

  async function updateStatus(appointment: Appointment) {
    const status = statusDrafts[appointment.id] ?? appointment.status;
    try {
      await api<Appointment>(`/api/appointments/${appointment.id}/status`, {
        method: "PUT",
        body: JSON.stringify({ status }),
      });
      showSuccess("Appointment status updated.");
      await loadQueue();
    } catch (error) {
      setNotice({
        message: error instanceof Error ? error.message : "Could not update appointment",
        error: true,
      });
    }
  }

  const emergencyCount = appointments.filter(
    (appointment) =>
      appointment.emergency &&
      appointment.status !== "CANCELLED" &&
      appointment.status !== "COMPLETED",
  ).length;
  const inConsultationCount = appointments.filter(
    (appointment) => appointment.status === "IN_PROGRESS",
  ).length;

  return (
    <>
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">+</div>
          <div>
            <h1>MedPriority</h1>
          </div>
        </div>
        <nav className="main-nav" aria-label="Main navigation">
          <a className="nav-link active" href="#queue">☷ <span>Queue</span></a>
          <a className="nav-link" href="#doctors">♧ <span>Doctors</span></a>
          <a className="nav-link" href="#all-patients">♙ <span>Patients</span></a>
        </nav>
        <div className="connection">Hospital desk</div>
      </header>

      <main className="page" id="dashboard">
        <section className="intro">
          <div>
            <div className="eyebrow">Hospital workspace</div>
            <h2>Appointment desk</h2>
            <p>Manage visits and keep urgent patients moving.</p>
          </div>
          <div className="intro-actions">
            <a className="button button-secondary" href="#patients">＋ Patient</a>
            <a className="button" href="#booking">＋ Book appointment</a>
          </div>
        </section>

        {notice && (
          <div className={`notice ${notice.error ? "notice-error" : "notice-success"}`} role="status">
            <span>{notice.message}</span>
            <button type="button" className="notice-close" aria-label="Dismiss message" onClick={() => setNotice(null)}>
              ×
            </button>
          </div>
        )}

        <section className="stats" aria-label="Queue summary">
          <div className="stat"><span className="stat-icon">☷</span><div><span>In queue</span><strong>{appointments.length}</strong></div></div>
          <div className="stat emergency-stat"><span className="stat-icon">△</span><div><span>Emergency waiting</span><strong>{emergencyCount}</strong></div></div>
          <div className="stat"><span className="stat-icon">◷</span><div><span>In consultation</span><strong>{inConsultationCount}</strong></div></div>
        </section>

        <div className="layout">
          <section className="panel queue-panel" id="queue">
            <div className="panel-head">
              <div>
                <h2>Priority queue</h2>
                <p className="subtitle">Active visits first, followed by waiting emergencies.</p>
              </div>
              <div className="toolbar">
                <input
                  type="date"
                  aria-label="Queue date"
                  value={queueDate}
                  onChange={(event) => {
                    setQueueDate(event.target.value);
                    void loadQueue(event.target.value);
                  }}
                />
                <button className="button button-secondary" type="button" onClick={() => void loadQueue()}>
                  Refresh
                </button>
              </div>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Patient / doctor</th><th>Token</th><th>Time</th><th>Priority</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {loadingQueue ? (
                    <tr><td className="empty" colSpan={5}>Loading appointments…</td></tr>
                  ) : appointments.length === 0 ? (
                    <tr><td className="empty" colSpan={5}>No appointments for this date. Register a patient and doctor, then book one.</td></tr>
                  ) : appointments.map((appointment) => {
                    const terminal = appointment.status === "COMPLETED" || appointment.status === "CANCELLED";
                    return (
                      <tr key={appointment.id}>
                        <td>
                          <div className="person">{appointment.patientName}</div>
                          <div className="doctor">{appointment.doctorName} · {appointment.specialization}</div>
                        </td>
                        <td className="token">#{appointment.tokenNumber}</td>
                        <td>{formatTime(appointment.appointmentDateTime)}</td>
                        <td>
                          <span className={`badge ${appointment.emergency ? "badge-emergency" : "badge-standard"}`}>
                            {appointment.emergency ? "EMERGENCY" : "STANDARD"}
                          </span>
                        </td>
                        <td>
                          <div className="status-controls">
                            <select
                              aria-label={`Status for ${appointment.patientName}`}
                              value={statusDrafts[appointment.id] ?? appointment.status}
                              disabled={terminal}
                              onChange={(event) => setStatusDrafts((current) => ({
                                ...current,
                                [appointment.id]: event.target.value as AppointmentStatus,
                              }))}
                            >
                              <option value="BOOKED">BOOKED</option>
                              <option value="IN_PROGRESS">IN PROGRESS</option>
                              <option value="COMPLETED">COMPLETED</option>
                              <option value="CANCELLED">CANCELLED</option>
                            </select>
                            <button
                              className="button button-small"
                              type="button"
                              disabled={terminal}
                              onClick={() => void updateStatus(appointment)}
                            >
                              Save
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <div className="forms-column">
            <section className="panel directory-preview" id="doctors">
              <div className="panel-head">
                <div><h2>Doctors</h2><p className="subtitle">Registered clinical staff</p></div>
                <div className="row-actions">
                  <a className="text-button" href="#all-doctors">View all doctors →</a>
                  <a className="text-button" href="#doctor-registration">Add doctor →</a>
                </div>
              </div>
              <div className="doctor-cards">
                {doctors.slice(0, 4).map((doctor) => (
                  <article className="doctor-card" key={doctor.id}>
                    <span className="doctor-avatar">⚕</span>
                    <span><strong>{doctor.name}</strong><small>{doctor.specialization}</small></span>
                    <span className={`availability ${doctor.available ? "" : "unavailable"}`}>{doctor.available ? "Active" : "Unavailable"}</span>
                  </article>
                ))}
                {doctors.length === 0 && <p className="empty">No doctors registered yet.</p>}
              </div>
            </section>
            <section className="panel" id="all-doctors" role="dialog" aria-modal="true" aria-labelledby="all-doctors-title">
              <div className="panel-head">
                <div>
                  <h2 id="all-doctors-title">All doctors</h2>
                  <p className="subtitle">{doctors.length} registered clinical staff</p>
                </div>
                <a className="dialog-close" href="#dashboard" aria-label="Close all doctors">×</a>
              </div>
              <a className="button button-secondary" href="#dashboard">← Back to dashboard</a>
              <div className="doctor-cards">
                {doctors.map((doctor) => (
                  <article className="doctor-card" key={doctor.id}>
                    <span className="doctor-avatar" aria-hidden="true">⚕</span>
                    <span><strong>{doctor.name}</strong><small>{doctor.specialization}</small></span>
                    <span className={`availability ${doctor.available ? "" : "unavailable"}`}>
                      {doctor.available ? "Active" : "Unavailable"}
                    </span>
                  </article>
                ))}
                {doctors.length === 0 && <p className="empty">No doctors registered yet.</p>}
              </div>
            </section>
            <section
              className="panel directory-page"
              id="all-patients"
              role="region"
              aria-labelledby="all-patients-title"
            >
              <div className="panel-head">
                <div>
                  <h2 id="all-patients-title">Registered patients</h2>
                  <p className="subtitle">
                    {patients.length} registered patient{patients.length === 1 ? "" : "s"}
                  </p>
                </div>
                <a className="dialog-close" href="#dashboard" aria-label="Close patients">×</a>
              </div>
              <div className="directory-actions">
                <a className="button button-secondary" href="#dashboard">← Back to dashboard</a>
                <a className="button" href="#patients">＋ Register patient</a>
              </div>
              <div className="patient-cards">
                {patients.map((patient) => (
                  <article className="patient-card" key={patient.id}>
                    <span className="patient-avatar" aria-hidden="true">♙</span>
                    <span className="patient-details">
                      <strong>{patient.name}</strong>
                      <small>{patient.email}</small>
                      <small>{patient.phone}</small>
                    </span>
                  </article>
                ))}
                {patients.length === 0 && <p className="empty">No patients registered yet.</p>}
              </div>
            </section>
            <section className="panel" id="booking">
              <div className="panel-head">
                <div><h2>Book an appointment</h2><p className="subtitle">Tokens are assigned automatically.</p></div>
                <a className="dialog-close" href="#queue" aria-label="Close dialog">×</a>
              </div>
              <form onSubmit={bookAppointment}>
                <div className="fields">
                  <div className="field field-wide">
                    <label htmlFor="patient-select">Patient</label>
                    <select id="patient-select" required value={patientId} onChange={(event) => setPatientId(event.target.value)}>
                      <option value="">Select a patient</option>
                      {patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.name} · {patient.phone}</option>)}
                    </select>
                  </div>
                  <div className="field field-wide">
                    <label htmlFor="doctor-select">Available doctor</label>
                    <select id="doctor-select" required value={doctorId} onChange={(event) => setDoctorId(event.target.value)}>
                      <option value="">Select a doctor</option>
                      {doctors.filter((doctor) => doctor.available).map((doctor) => (
                        <option key={doctor.id} value={doctor.id}>{doctor.name} · {doctor.specialization}</option>
                      ))}
                    </select>
                  </div>
                  <div className="field field-wide">
                    <label htmlFor="appointment-time">Date and time</label>
                    <input
                      id="appointment-time"
                      type="datetime-local"
                      required
                      min={localDateTimeValue(new Date())}
                      value={appointmentTime}
                      onChange={(event) => setAppointmentTime(event.target.value)}
                    />
                  </div>
                  <div className="field field-wide checkbox-field">
                    <input id="emergency" type="checkbox" checked={emergency} onChange={(event) => setEmergency(event.target.checked)} />
                    <label htmlFor="emergency">Mark as emergency priority</label>
                  </div>
                </div>
                <button className="button submit-button" type="submit">Book appointment</button>
              </form>
            </section>

            <section className="panel" id="patients">
              <div className="panel-head">
                <div><h2>Register a patient</h2><p className="subtitle">Email address must be unique.</p></div>
                <a className="dialog-close" href="#queue" aria-label="Close dialog">×</a>
              </div>
              <form onSubmit={registerPatient}>
                <div className="fields">
                  <div className="field field-wide"><label htmlFor="patient-name">Full name</label><input id="patient-name" name="name" required maxLength={120} placeholder="e.g. Asha Rao" /></div>
                  <div className="field"><label htmlFor="patient-email">Patient email</label><input id="patient-email" name="email" type="email" required placeholder="asha@example.com" /></div>
                  <div className="field"><label htmlFor="patient-phone">Phone</label><input id="patient-phone" name="phone" required maxLength={30} placeholder="9876543210" /></div>
                </div>
                <button className="button submit-button" type="submit">Register patient</button>
              </form>
            </section>

            <section className="panel" id="doctor-registration">
              <div className="panel-head">
                <div><h2>Register a doctor</h2><p className="subtitle">New doctors are marked available.</p></div>
                <a className="dialog-close" href="#queue" aria-label="Close dialog">×</a>
              </div>
              <form onSubmit={registerDoctor}>
                <div className="fields">
                  <div className="field field-wide"><label htmlFor="doctor-name">Doctor name</label><input id="doctor-name" name="name" required maxLength={120} placeholder="e.g. Dr. Mehta" /></div>
                  <div className="field field-wide"><label htmlFor="doctor-email">Doctor email</label><input id="doctor-email" name="email" type="email" required placeholder="doctor@hospital.com" /></div>
                  <div className="field field-wide"><label htmlFor="doctor-specialization">Specialization</label><input id="doctor-specialization" name="specialization" required maxLength={100} placeholder="e.g. Cardiology" /></div>
                </div>
                <button className="button submit-button" type="submit">Register doctor</button>
              </form>
            </section>

            <section className="panel api-help">
              API requests are also available in Postman at <code>/api/patients</code>,
              <code>/api/doctors</code>, and <code>/api/appointments</code>.
            </section>
          </div>
        </div>
      </main>
    </>
  );
}

export default App;
