# EnRutApp — Contexto para Claude Code

> Este archivo es el punto de entrada para el desarrollo del proyecto.
> Léelo completo antes de escribir una sola línea de código.

---

## 1. QUÉ ES EL PROYECTO

**EnRutApp** es una plataforma web de gestión integral de operaciones de transporte de carga para empresas colombianas. Permite administrar viajes, conductores, vehículos y clientes desde un entorno centralizado, con seguimiento GPS en tiempo real de cada despacho.

- **Contexto académico:** Proyecto de grado — SENA ADSO Ficha 3232476, Duitama, Boyacá
- **IEEE 830:** v1.2 — Abril 2026
- **Equipo:** Castañeda · Bautista · Chaparro · Cogaria · Puerto

---

## 2. STACK TECNOLÓGICO (NO NEGOCIABLE)

```
Frontend : Angular 17+  (standalone components, signals, @if/@for, lazy loading)
Backend  : NestJS       (modular, TypeORM, DTOs + class-validator)
Base datos: PostgreSQL 16
Tiempo real: Socket.io (NestJS Gateway + Angular client)
Contenedores: Docker Compose (Windows-compatible)
Auth     : JWT (passport-jwt) + bcrypt (mínimo 12 rondas)
Mapas    : Google Maps JS API
Email    : Nodemailer (SMTP)
API docs : Swagger (@nestjs/swagger)
VCS      : Git + GitHub (feature branches)
```

### Versiones mínimas
```
Node.js      >= 20 LTS
Angular CLI  >= 17
NestJS       >= 10
TypeORM      >= 0.3
PostgreSQL   >= 16
```

---

## 3. ARQUITECTURA GENERAL

### 3.1 Multi-tenant (CRÍTICO)
- Estrategia: **shared database, shared schema** con discriminador `companyId` (UUID) en TODAS las entidades excepto `Company` y `User` (superadmin global).
- Toda query de negocio DEBE incluir `WHERE company_id = $currentTenant`.
- El `companyId` se extrae del JWT en cada request via un `TenantGuard` global.
- **Nunca** devolver datos de otro tenant. Esto es una vulnerabilidad crítica.

### 3.2 Estructura de repositorios
```
enrutapp/
├── apps/
│   ├── api/          ← NestJS backend
│   └── web/          ← Angular frontend
├── docker-compose.yml
├── docker-compose.dev.yml
└── CLAUDE.md         ← este archivo
```

### 3.3 Estructura NestJS (modular)
```
apps/api/src/
├── main.ts
├── app.module.ts
├── modules/
│   ├── auth/
│   ├── companies/       ← superadmin
│   ├── users/
│   ├── trips/
│   ├── tracking/        ← Socket.io Gateway
│   ├── drivers/
│   ├── vehicles/
│   ├── clients/
│   ├── incidents/       ← novedades
│   └── notifications/
├── common/
│   ├── guards/          ← JwtAuthGuard, TenantGuard, RolesGuard
│   ├── decorators/      ← @CurrentUser(), @CurrentTenant(), @Roles()
│   ├── interceptors/
│   ├── filters/         ← GlobalExceptionFilter
│   └── pipes/
└── database/
    ├── entities/        ← todas las entidades TypeORM
    └── migrations/
```

### 3.4 Estructura Angular (standalone)
```
apps/web/src/
├── app/
│   ├── app.config.ts
│   ├── app.routes.ts    ← lazy loading por módulo
│   ├── core/
│   │   ├── guards/      ← AuthGuard, RoleGuard
│   │   ├── interceptors/← JwtInterceptor, ErrorInterceptor
│   │   ├── services/    ← AuthService, TripService, TrackingService...
│   │   └── models/      ← interfaces TypeScript
│   ├── shared/
│   │   └── components/  ← componentes reutilizables standalone
│   └── features/
│       ├── auth/
│       ├── dashboard/
│       ├── trips/
│       ├── drivers/
│       ├── vehicles/
│       ├── clients/
│       ├── incidents/
│       └── tracking/    ← mapa Google Maps + SignalR
```

---

## 4. ENTIDADES DE BASE DE DATOS

### Diagrama de relaciones
```
Company (1) ──── (*) User
Company (1) ──── (*) Vehicle
Company (1) ──── (*) Trip
User[driver] (1) ─── (*) Trip
User[client] (1) ─── (*) Trip
Vehicle (1) ──── (*) Trip
Vehicle (1) ──── (*) Maintenance
Trip (1) ──── (*) GpsCoordinate
Trip (1) ──── (*) Incident
Trip (1) ──── (*) Notification
Trip (1) ──── (*) Viatic
```

### 4.1 Company
```typescript
@Entity('companies')
export class Company {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ length: 150 })        name: string;
  @Column({ length: 20, unique: true }) nit: string;
  @Column({ length: 100 })        contactEmail: string;
  @Column({ default: true })      isActive: boolean;
  @CreateDateColumn()             createdAt: Date;
  @UpdateDateColumn()             updatedAt: Date;
}
```

### 4.2 User
```typescript
export enum UserRole {
  SUPERADMIN = 'superadmin',
  ADMIN      = 'admin',
  DRIVER     = 'driver',
  CLIENT     = 'client',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')          id: string;
  @Column({ nullable: true })              companyId: string;   // null solo para superadmin
  @ManyToOne(() => Company)                company: Company;
  @Column({ length: 150 })                 name: string;
  @Column({ length: 100, unique: true })   email: string;
  @Column()                                passwordHash: string;
  @Column({ type: 'enum', enum: UserRole }) role: UserRole;
  @Column({ length: 20, nullable: true })  phone: string;
  @Column({ default: true })               isActive: boolean;
  @Column({ default: 0 })                  failedLoginAttempts: number;
  @Column({ nullable: true })              lockedUntil: Date;
  @CreateDateColumn()                      createdAt: Date;
  @UpdateDateColumn()                      updatedAt: Date;
}
```

### 4.3 Vehicle
```typescript
export enum VehicleStatus {
  AVAILABLE   = 'available',
  ON_ROUTE    = 'on_route',
  MAINTENANCE = 'maintenance',
}

@Entity('vehicles')
export class Vehicle {
  @PrimaryGeneratedColumn('uuid')                  id: string;
  @Column()                                        companyId: string;
  @ManyToOne(() => Company)                        company: Company;
  @Column({ length: 10, unique: true })            plate: string;
  @Column({ length: 50 })                          type: string;
  @Column({ type: 'decimal', precision: 10, scale: 2 }) capacity: number;
  @Column({ type: 'enum', enum: VehicleStatus, default: VehicleStatus.AVAILABLE })
                                                   status: VehicleStatus;
  @CreateDateColumn()                              createdAt: Date;
  @UpdateDateColumn()                              updatedAt: Date;
}
```

### 4.4 Trip
```typescript
export enum TripStatus {
  SCHEDULED  = 'scheduled',
  ON_ROUTE   = 'on_route',
  DELIVERED  = 'delivered',
  CANCELLED  = 'cancelled',
}

// Máquina de estados VÁLIDA:
// scheduled → on_route → delivered
// scheduled → cancelled
// ⚠ NO existe estado 'novedad'. Las novedades son entidad Incident.

@Entity('trips')
export class Trip {
  @PrimaryGeneratedColumn('uuid')                    id: string;
  @Column()                                          companyId: string;
  @ManyToOne(() => Company)                          company: Company;
  @Column()                                          driverId: string;
  @ManyToOne(() => User)                             driver: User;
  @Column()                                          vehicleId: string;
  @ManyToOne(() => Vehicle)                          vehicle: Vehicle;
  @Column()                                          clientId: string;
  @ManyToOne(() => User)                             client: User;
  @Column({ length: 200 })                           origin: string;
  @Column({ length: 200 })                           destination: string;
  @Column({ type: 'timestamp' })                     scheduledAt: Date;
  @Column({ type: 'enum', enum: TripStatus, default: TripStatus.SCHEDULED })
                                                     status: TripStatus;
  @Column({ nullable: true })                        cancellationReason: string;
  @OneToMany(() => GpsCoordinate, c => c.trip)       coordinates: GpsCoordinate[];
  @OneToMany(() => Incident, i => i.trip)            incidents: Incident[];
  @OneToMany(() => Notification, n => n.trip)        notifications: Notification[];
  @OneToMany(() => Viatic, v => v.trip)              viatics: Viatic[];
  @CreateDateColumn()                                createdAt: Date;
  @UpdateDateColumn()                                updatedAt: Date;
}
```

### 4.5 GpsCoordinate
```typescript
@Entity('gps_coordinates')
export class GpsCoordinate {
  @PrimaryGeneratedColumn('uuid')                      id: string;
  @Column()                                            tripId: string;
  @ManyToOne(() => Trip, t => t.coordinates)           trip: Trip;
  @Column({ type: 'decimal', precision: 10, scale: 8 }) latitude: number;
  @Column({ type: 'decimal', precision: 11, scale: 8 }) longitude: number;
  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true }) speed: number;
  @CreateDateColumn()                                  recordedAt: Date;
}
// Índice recomendado: (tripId, recordedAt DESC)
```

### 4.6 Incident (Novedad)
```typescript
export enum IncidentType {
  ACCIDENT       = 'accident',
  DELAY          = 'delay',
  ROUTE_CHANGE   = 'route_change',
  BREAKDOWN      = 'breakdown',
  OTHER          = 'other',
}

@Entity('incidents')
export class Incident {
  @PrimaryGeneratedColumn('uuid')                       id: string;
  @Column()                                             tripId: string;
  @ManyToOne(() => Trip, t => t.incidents)              trip: Trip;
  @Column()                                             reportedById: string;  // driverId
  @ManyToOne(() => User)                                reportedBy: User;
  @Column({ type: 'enum', enum: IncidentType })         type: IncidentType;
  @Column({ type: 'text' })                             description: string;
  @CreateDateColumn()                                   reportedAt: Date;
}
```

### 4.7 Maintenance
```typescript
export enum MaintenanceType {
  PREVENTIVE = 'preventive',
  CORRECTIVE = 'corrective',
}

@Entity('maintenances')
export class Maintenance {
  @PrimaryGeneratedColumn('uuid')                     id: string;
  @Column()                                           vehicleId: string;
  @ManyToOne(() => Vehicle)                           vehicle: Vehicle;
  @Column({ type: 'enum', enum: MaintenanceType })    type: MaintenanceType;
  @Column({ type: 'text' })                           description: string;
  @Column({ type: 'decimal', precision: 12, scale: 2 }) cost: number;
  @Column({ type: 'date' })                           date: Date;
  @CreateDateColumn()                                 createdAt: Date;
}
```

### 4.8 Notification
```typescript
@Entity('notifications')
export class Notification {
  @PrimaryGeneratedColumn('uuid')  id: string;
  @Column()                        userId: string;
  @ManyToOne(() => User)           user: User;
  @Column()                        tripId: string;
  @ManyToOne(() => Trip)           trip: Trip;
  @Column({ length: 50 })          type: string;   // trip_started, delivered, incident, assigned
  @Column({ type: 'text' })        message: string;
  @Column({ default: false })      isRead: boolean;
  @CreateDateColumn()              sentAt: Date;
}
```

### 4.9 Viatic
```typescript
@Entity('viatics')
export class Viatic {
  @PrimaryGeneratedColumn('uuid')                     id: string;
  @Column()                                           tripId: string;
  @ManyToOne(() => Trip, t => t.viatics)              trip: Trip;
  @Column()                                           driverId: string;
  @ManyToOne(() => User)                              driver: User;
  @Column({ type: 'decimal', precision: 12, scale: 2 }) amount: number;
  @Column({ length: 200 })                            concept: string;
  @CreateDateColumn()                                 createdAt: Date;
}
```

---

## 5. MÓDULOS Y REQUISITOS FUNCIONALES

### MÓDULO 0 — Superadmin
Endpoints protegidos con `@Roles(UserRole.SUPERADMIN)`. NO accesibles desde la UI normal.

| RF | Nombre | Descripción |
|----|--------|-------------|
| RF-SA01 | Crear empresa | POST /api/superadmin/companies — crea Company + primer User[admin] |
| RF-SA02 | Crear admin | POST /api/superadmin/companies/:id/admins |
| RF-SA03 | Activar/desactivar empresa | PATCH /api/superadmin/companies/:id/status |

### MÓDULO 1 — Autenticación
| RF | Nombre | Endpoint | Descripción |
|----|--------|----------|-------------|
| RF01 | Login | POST /api/auth/login | email+password → JWT (8h exp). Bloqueo tras 5 intentos. |
| RF02 | Logout | POST /api/auth/logout | Blacklist del token en Redis/cache. |
| RF03 | Recuperar contraseña | POST /api/auth/forgot-password | Envía email con token one-time. |
| RF04 | Control de acceso por roles | — | Guards: JwtAuthGuard + RolesGuard + TenantGuard |
| RF05 | Bloqueo por intentos | — | Campo failedLoginAttempts + lockedUntil en User |
| RF06 | Cierre por inactividad | — | JWT exp configurable. Frontend detecta 401 y redirige. |

**JWT Payload:**
```typescript
interface JwtPayload {
  sub: string;        // userId
  companyId: string;  // null si superadmin
  role: UserRole;
  iat: number;
  exp: number;
}
```

### MÓDULO 2 — Empresas y Usuarios
| RF | Nombre | Endpoint |
|----|--------|----------|
| RF07 | Aislamiento multi-tenant | TenantGuard en todos los módulos de negocio |
| RF08 | Editar perfil | PATCH /api/users/me |
| RF09 | Activar/desactivar usuario | PATCH /api/users/:id/status (admin only) |

### MÓDULO 3 — Viajes
| RF | Nombre | Endpoint | Notas |
|----|--------|----------|-------|
| RF10 | Crear viaje | POST /api/trips | Valida driver.status=available, vehicle.status=available |
| RF11 | Asignar conductor y vehículo | — | Parte del RF10. Al crear viaje cambia estados a on_route |
| RF12 | Consultar viajes | GET /api/trips | Filtros: status, driverId, vehicleId, clientId, dateFrom, dateTo |
| RF13 | Cambiar estado | PATCH /api/trips/:id/status | Valida máquina de estados. NO admite 'novedad' como estado. |
| RF14 | Editar viaje | PUT /api/trips/:id | Solo si status = scheduled |
| RF15 | Cancelar viaje | PATCH /api/trips/:id/cancel | Solo si status = scheduled. Requiere cancellationReason. |
| RF16 | Historial de viajes | GET /api/trips?status=delivered | Incluye incidents y viatics |
| RF17 | Viajes del conductor | GET /api/trips/my-trips | Para role=driver |
| RF18 | Viajes del cliente | GET /api/trips/my-shipments | Para role=client |

**Máquina de estados (TripStatusService):**
```typescript
const VALID_TRANSITIONS: Record<TripStatus, TripStatus[]> = {
  [TripStatus.SCHEDULED]:  [TripStatus.ON_ROUTE, TripStatus.CANCELLED],
  [TripStatus.ON_ROUTE]:   [TripStatus.DELIVERED],
  [TripStatus.DELIVERED]:  [],
  [TripStatus.CANCELLED]:  [],
};
```

### MÓDULO 4 — Tracking GPS
| RF | Nombre | Endpoint/Evento | Notas |
|----|--------|-----------------|-------|
| RF19 | Recibir coords GPS | POST /api/tracking/:tripId/coordinate | Persiste en GpsCoordinate. Emite via Socket.io. |
| RF20 | Ver ubicación en mapa | GET /api/tracking/:tripId/latest | Última coordenada |
| RF21 | Actualización WebSocket | Socket.io event: `location:updated` | Room: `trip:{tripId}` |
| RF22 | Ruta recorrida | GET /api/tracking/:tripId/route | Array de GpsCoordinate ordenado por recordedAt |

**Socket.io Gateway:**
```typescript
@WebSocketGateway({ namespace: '/tracking', cors: true })
export class TrackingGateway {
  // Cliente se une al room del viaje
  @SubscribeMessage('join:trip')
  handleJoin(client: Socket, tripId: string) {
    client.join(`trip:${tripId}`);
  }

  // Servidor emite cuando llega coordenada
  emitLocation(tripId: string, coordinate: GpsCoordinate) {
    this.server.to(`trip:${tripId}`).emit('location:updated', coordinate);
  }
}
```

### MÓDULO 5 — Conductores
| RF | Endpoint |
|----|----------|
| RF23 Registrar | POST /api/drivers |
| RF24 Editar | PUT /api/drivers/:id |
| RF25 Consultar | GET /api/drivers (filtro: status, vehicleId) |
| RF26 Viáticos | POST /api/trips/:id/viatics |

### MÓDULO 6 — Vehículos
| RF | Endpoint |
|----|----------|
| RF27 Registrar | POST /api/vehicles |
| RF28 Editar | PUT /api/vehicles/:id |
| RF29 Cambiar estado | PATCH /api/vehicles/:id/status |
| RF30 Registrar mantenimiento | POST /api/vehicles/:id/maintenances |
| RF31 Historial mantenimientos | GET /api/vehicles/:id/maintenances |
| RF32 Consultar vehículos | GET /api/vehicles |

### MÓDULO 7 — Clientes
| RF | Endpoint |
|----|----------|
| RF33 Registrar | POST /api/clients |
| RF34 Editar | PUT /api/clients/:id |
| RF35 Consultar | GET /api/clients |

### MÓDULO 8 — Novedades (Incidents)
> ⚠️ Las novedades son una **subentidad** del viaje, NO un estado.

| RF | Endpoint |
|----|----------|
| RF36 Registrar novedad | POST /api/trips/:id/incidents (driver only) |
| RF37 Consultar por viaje | GET /api/trips/:id/incidents |
| RF38 Historial | GET /api/incidents?driverId=&vehicleId=&dateFrom=&dateTo= |

**Tipos válidos:** `accident | delay | route_change | breakdown | other`

Al crear un Incident:
1. Persiste en BD
2. Emite notificación al administrador de la empresa (RF41)
3. Envía email via Nodemailer

### MÓDULO 9 — Notificaciones
| RF | Evento | Canal |
|----|--------|-------|
| RF39 | Viaje iniciado (on_route) | Email al cliente |
| RF40 | Viaje entregado | Email a cliente + admin |
| RF41 | Novedad registrada | Email al admin |
| RF42 | Viaje asignado | Email al conductor |
| RF43 | Config notificaciones | PATCH /api/companies/notification-settings |

---

## 6. DOCKER COMPOSE

```yaml
# docker-compose.yml
version: '3.9'
services:
  postgres:
    image: postgres:16-alpine
    container_name: enrutapp_db
    environment:
      POSTGRES_DB: enrutapp
      POSTGRES_USER: enrutapp
      POSTGRES_PASSWORD: enrutapp_secret
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  api:
    build:
      context: ./apps/api
      dockerfile: Dockerfile
    container_name: enrutapp_api
    environment:
      DATABASE_URL: postgres://enrutapp:enrutapp_secret@postgres:5432/enrutapp
      JWT_SECRET: ${JWT_SECRET}
      JWT_EXPIRES_IN: 8h
      SMTP_HOST: ${SMTP_HOST}
      SMTP_PORT: ${SMTP_PORT}
      SMTP_USER: ${SMTP_USER}
      SMTP_PASS: ${SMTP_PASS}
      GOOGLE_MAPS_API_KEY: ${GOOGLE_MAPS_API_KEY}
    ports:
      - "3000:3000"
    depends_on:
      - postgres

  web:
    build:
      context: ./apps/web
      dockerfile: Dockerfile
    container_name: enrutapp_web
    ports:
      - "4200:80"
    depends_on:
      - api

volumes:
  postgres_data:
```

---

## 7. VARIABLES DE ENTORNO

```env
# .env (nunca commitear)
JWT_SECRET=super_secret_key_min_32_chars
JWT_EXPIRES_IN=8h
DATABASE_URL=postgres://enrutapp:enrutapp_secret@localhost:5432/enrutapp
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=enrutapp@gmail.com
SMTP_PASS=app_password
GOOGLE_MAPS_API_KEY=your_key_here
SUPERADMIN_EMAIL=superadmin@enrutapp.com
SUPERADMIN_PASSWORD=initial_superadmin_password
```

---

## 8. SEGURIDAD (RNFs CRÍTICOS)

| Requisito | Implementación |
|-----------|----------------|
| RNF03 — Contraseñas | bcrypt mínimo 12 rondas. NUNCA almacenar en claro. |
| RNF03 — HTTPS | Forzar en producción. En dev se acepta HTTP. |
| RNF05 — Aislamiento tenant | TenantGuard global. Validar companyId en CADA query. |
| RNF03 — JWT | RS256 en producción. HS256 en dev. Exp: 8h. |
| RF05 — Brute force | Bloqueo tras 5 intentos. Lockout: 15 minutos. |
| Inyección SQL | TypeORM con parámetros. NUNCA template strings en queries. |

---

## 9. REQUISITOS NO FUNCIONALES CLAVE

| RNF | Métrica | Implementación |
|-----|---------|----------------|
| RNF01 — Rendimiento | 95% requests < 1.5s | Índices en companyId, status, createdAt |
| RNF02 — Disponibilidad | 99.5% | Docker restart: always |
| RNF04 — Escalabilidad | Sin cambio de código al agregar empresa | Multi-tenant via companyId |
| RNF06 — Mantenibilidad | Un módulo NestJS por dominio | Ver estructura en sección 3.3 |
| RNF09 — Portabilidad | Corre en cualquier OS con Docker | docker-compose up -d |
| RNF10 — Usabilidad | Admin crea viaje en < 5 min | UX con validación en tiempo real |

---

## 10. CONVENCIONES DE CÓDIGO

### NestJS
```typescript
// Nomenclatura
- Entidades:     PascalCase (Trip, GpsCoordinate)
- DTOs:          CreateTripDto, UpdateTripDto, TripResponseDto
- Services:      TripService, TrackingService
- Controllers:   TripsController  (plural en el controller)
- Guards:        JwtAuthGuard, RolesGuard, TenantGuard
- Decorators:    @CurrentUser(), @CurrentTenant(), @Roles()

// Todos los endpoints de negocio llevan:
@UseGuards(JwtAuthGuard, TenantGuard)

// Respuestas HTTP estándar:
- POST   → 201 Created  + recurso creado
- GET    → 200 OK       + datos
- PUT    → 200 OK       + recurso actualizado
- PATCH  → 200 OK       + recurso actualizado
- DELETE → 204 No Content
- Error  → { statusCode, message, error } via GlobalExceptionFilter
```

### Angular
```typescript
// Nomenclatura
- Componentes: standalone, PascalCase, sufijo Component
- Servicios:   injectable en root, sufijo Service
- Guards:      funcionales (inject() pattern), sufijo Guard
- Signals:     usar signal(), computed(), effect() sobre RxJS cuando sea posible
- Routing:     lazy loading con loadComponent() o loadChildren()
- HTTP:        HttpClient con interceptors, NO fetch nativo

// Estructura de un componente standalone
@Component({
  selector: 'app-trips',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './trips.component.html',
})
export class TripsComponent {
  private tripService = inject(TripService);
  trips = signal<Trip[]>([]);
  // ...
}
```

---

## 11. ORDEN DE IMPLEMENTACIÓN SUGERIDO (SPRINTS)

### Sprint 1 — Fundación (prioridad máxima)
1. Setup monorepo + Docker Compose + PostgreSQL
2. NestJS: módulo Auth completo (RF01-RF06) con JWT
3. NestJS: módulo Superadmin (RF-SA01, RF-SA02, RF-SA03)
4. NestJS: TenantGuard + RolesGuard globales
5. Angular: pantalla de login + AuthGuard
6. Seed: superadmin inicial + empresa demo + admin demo

### Sprint 2 — Core de negocio
1. NestJS + Angular: CRUD Conductores (RF23-RF26)
2. NestJS + Angular: CRUD Vehículos (RF27-RF32)
3. NestJS + Angular: CRUD Clientes (RF33-RF35)
4. NestJS + Angular: CRUD Viajes con máquina de estados (RF10-RF18)

### Sprint 3 — Tiempo real + Novedades
1. NestJS: Socket.io Gateway para tracking (RF19-RF22)
2. Angular: Integración Google Maps + Socket.io client
3. NestJS + Angular: Módulo Incidents/Novedades (RF36-RF38)
4. NestJS: Módulo Notificaciones con Nodemailer (RF39-RF43)

### Sprint 4 — Polish + QA
1. Validaciones y mensajes de error en español colombiano
2. Formatos de fecha DD/MM/AAAA, moneda COP
3. Responsive design
4. Tests unitarios críticos (auth, tenant isolation, state machine)
5. Swagger completo

---

## 12. COMANDOS DE ARRANQUE

```bash
# Clonar y arrancar en modo desarrollo
git clone https://github.com/[org]/enrutapp.git
cd enrutapp

# Copiar variables de entorno
cp .env.example .env
# Editar .env con las credenciales reales

# Arrancar base de datos
docker-compose up postgres -d

# Backend
cd apps/api
npm install
npm run migration:run   # corre las migraciones
npm run seed            # crea superadmin inicial
npm run start:dev       # http://localhost:3000
# Swagger: http://localhost:3000/api/docs

# Frontend
cd apps/web
npm install
npm start               # http://localhost:4200
```

---

## 13. CREDENCIALES INICIALES (SEED)

```
Superadmin:
  email: superadmin@enrutapp.com
  password: SuperAdmin2026!

Empresa demo: "Transportes Boyacá SAS"
  NIT: 900123456-1

Admin demo:
  email: admin@transportesboyaca.com
  password: Admin2026!

Conductor demo:
  email: conductor@transportesboyaca.com
  password: Driver2026!

Cliente demo:
  email: cliente@empresa.com
  password: Client2026!
```

---

## 14. RESTRICCIONES Y DECISIONES TOMADAS

1. **NO usar estado "novedad" en Trip.** Las novedades son entidad `Incident`. Esta fue una corrección arquitectural explícita del IEEE 830.
2. **NO hardcodear companyId** en ningún lugar del código. Siempre viene del JWT via `@CurrentTenant()`.
3. **NO usar `any`** en TypeScript. Tipar todo.
4. **NO usar `subscribe()` en Angular** donde se puede usar `signal()` o `async pipe`.
5. **NO exponer passwordHash** en ninguna respuesta de la API. Usar `@Exclude()` de class-transformer.
6. **Formato de fechas:** DD/MM/AAAA en UI. ISO 8601 en API.
7. **Moneda:** Siempre en COP (pesos colombianos). Formato: `$ 1.200.000`.
8. **Idioma:** Todo el contenido de UI y mensajes de error en **español colombiano**.

---

## 15. CHECKLIST ANTES DE COMMIT

- [ ] ¿Toda query de negocio filtra por `companyId`?
- [ ] ¿Los DTOs tienen validaciones con `class-validator`?
- [ ] ¿Los endpoints tienen `@UseGuards(JwtAuthGuard, TenantGuard)`?
- [ ] ¿Se está usando `@Exclude()` en campos sensibles (passwordHash)?
- [ ] ¿Los componentes Angular son standalone?
- [ ] ¿Se está usando `signal()` donde aplica?
- [ ] ¿Los mensajes de error están en español colombiano?
- [ ] ¿El Docker Compose funciona con `docker-compose up -d`?

---

*Generado desde IEEE 830 EnRutApp v1.2 — Abril 2026*
*Stack: Angular 17+ · NestJS · PostgreSQL · Socket.io · Docker Compose*
