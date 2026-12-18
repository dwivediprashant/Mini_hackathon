# MedPriority - Smart Hospital Appointment & Emergency Management

MedPriority is a Spring Boot MVP for the LNCT-HCL Mini Hackathon problem statement 2. It supports patient and doctor registration, appointment booking, duplicate-slot prevention, patient tokens, emergency-first queues, and appointment status updates.


## Tech Stack

- Java 21 and Spring Boot
- Spring MVC REST APIs
- Spring Data JPA / Hibernate
- MySQL for local application data
- H2 for automated tests
- React and TypeScript frontend built with Vite

## Architecture diagram


<img width="6144" height="5028" alt="dwivediprashant-mini_hackathon-diagram" src="https://github.com/user-attachments/assets/8c3909a5-13bf-40af-a13e-efa8492543c7" />



## Folder structure

```text
hospital-appointment_and_management_system/
├── .github/
├── .mvn/
├── .vscode/
├── database/
│   └── schema.sql
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── src/
│       ├── App.tsx
│       ├── App.test.tsx
│       ├── main.tsx
│       ├── style.css
│       └── test/
│           └── setup.ts
├── postman/
│   └── CareQueue.postman_collection.json
├── src/
│   ├── main/
│   │   ├── java/com/example/hospital_appointment_and_management_system/
│   │   │   ├── api/          # Request/response DTOs and API errors
│   │   │   ├── controller/   # REST endpoints
│   │   │   ├── exception/    # API exception handling
│   │   │   ├── model/        # JPA entities and enums
│   │   │   ├── repository/   # Spring Data repositories
│   │   │   ├── service/      # Business logic
│   │   │   └── HospitalAppointmentAndManagementSystemApplication.java
│   │   └── resources/
│   │       ├── application.properties
│   │       ├── static/       # Built frontend served by Spring Boot
│   │       └── templates/
│   └── test/
│       ├── java/com/example/hospital_appointment_and_management_system/
│       │   └── HospitalAppointmentAndManagementSystemApplicationTests.java
│       └── resources/
│           └── application.properties
├── target/                   # Generated Maven build output
├── mvnw
├── mvnw.cmd
├── pom.xml
├── README.md
└── HELP.md
```

## REST API

All request and response bodies use JSON. Email addresses must be unique. Invalid input returns HTTP 400, missing records return HTTP 404, and duplicate emails/slots or invalid status transitions return HTTP 409.

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/patients` | Register patient |
| `GET` | `/api/patients` | List registered patients |
| `POST` | `/api/doctors` | Register a doctor and specialization |
| `GET` | `/api/doctors` | List available doctors; optionally filter with `?specialization=Cardiology` |
| `POST` | `/api/appointments` | Book a future appointment and receive a token |
| `GET` | `/api/appointments/{id}` | View appointment details |
| `PUT` | `/api/appointments/{id}/status` | Update status |
| `GET` | `/api/appointments/queue` | Get today's queue; optionally pass `?date=YYYY-MM-DD&doctorId=1` |

### Example requests

Register a patient:

```json
{
  "name": "Asha Rao",
  "email": "asha@example.com",
  "phone": "9876543210"
}
```

Register a doctor:

```json
{
  "name": "Dr. Mehta",
  "email": "mehta@hospital.com",
  "specialization": "Cardiology"
}
```

Book an appointment (use IDs returned by the registration endpoints and a future local date/time):

```json
{
  "patientId": 1,
  "doctorId": 1,
  "appointmentDateTime": "2026-12-19T09:00:00",
  "emergency": false
}
```

Update status:

```json
{
  "status": "IN_PROGRESS"
}
```

Allowed statuses: `BOOKED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`. Completed and cancelled appointments are terminal. Cancelled slots can be booked again. Bookings for the same doctor are serialized while checking availability and assigning that doctor's daily token. Queue results exclude cancelled bookings and sort emergency cases first.

## Test

```powershell
.\mvnw.cmd test
```

Tests use an in-memory H2 database and do not require MySQL.

Run the frontend tests and production build from the `frontend` directory:

```powershell
npm test
npm run build
```

## Run locally

1. Install JDK 21, Node.js 20 or later, and MySQL 8 or later. Make sure `JAVA_HOME` points to JDK 21; Maven uses `JAVA_HOME` even if another Java version is first on `PATH`.
2. Create the database:

   ```sql
   CREATE DATABASE hospital_management;
   ```

   The SQL schema is in [`database/schema.sql`](database/schema.sql).
3. Configure your MySQL connection. Defaults are `localhost:3306`, database `hospital_management`, user `root`, and an empty password. Override with environment variables when needed:

   **PowerShell**

   ```powershell
   $env:DB_URL = "jdbc:mysql://localhost:3306/hospital_management"
   $env:DB_USERNAME = "root"
   $env:DB_PASSWORD = "your-local-password"
   ```

4. Build the React frontend so Spring Boot can serve it:

   ```powershell
   Push-Location frontend
   npm install
   npm run build
   Pop-Location
   ```

5. Start the Spring Boot server:

   ```powershell
   .\mvnw.cmd spring-boot:run
   ```

6. Open [http://localhost:8080](http://localhost:8080) for the React dashboard


