import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { UserRole } from './core/models';

export const routes: Routes = [
  { path: '', redirectTo: '/auth/login', pathMatch: 'full' },

  // Auth (público)
  {
    path: 'auth',
    loadChildren: () =>
      import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },

  // Dashboard (admin)
  {
    path: 'dashboard',
    canActivate: [authGuard, roleGuard],
    data: { roles: [UserRole.ADMIN] },
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then(
        (m) => m.DashboardComponent,
      ),
  },

  // Conductores (admin)
  {
    path: 'drivers',
    canActivate: [authGuard, roleGuard],
    data: { roles: [UserRole.ADMIN] },
    loadComponent: () =>
      import('./features/drivers/drivers.component').then(
        (m) => m.DriversComponent,
      ),
  },

  // Vehículos (admin)
  {
    path: 'vehicles',
    canActivate: [authGuard, roleGuard],
    data: { roles: [UserRole.ADMIN] },
    loadComponent: () =>
      import('./features/vehicles/vehicles.component').then(
        (m) => m.VehiclesComponent,
      ),
  },

  // Clientes (admin)
  {
    path: 'clients',
    canActivate: [authGuard, roleGuard],
    data: { roles: [UserRole.ADMIN] },
    loadComponent: () =>
      import('./features/clients/clients.component').then(
        (m) => m.ClientsComponent,
      ),
  },

  // Viajes (admin)
  {
    path: 'trips',
    canActivate: [authGuard, roleGuard],
    data: { roles: [UserRole.ADMIN] },
    loadComponent: () =>
      import('./features/trips/trips.component').then((m) => m.TripsComponent),
  },

  // Mis viajes (conductor)
  {
    path: 'my-trips',
    canActivate: [authGuard, roleGuard],
    data: { roles: [UserRole.DRIVER] },
    loadComponent: () =>
      import('./features/trips/my-trips.component').then(
        (m) => m.MyTripsComponent,
      ),
  },

  // Mis envíos (cliente)
  {
    path: 'my-shipments',
    canActivate: [authGuard, roleGuard],
    data: { roles: [UserRole.CLIENT] },
    loadComponent: () =>
      import('./features/trips/my-shipments.component').then(
        (m) => m.MyShipmentsComponent,
      ),
  },

  // Novedades (admin)
  {
    path: 'incidents',
    canActivate: [authGuard, roleGuard],
    data: { roles: [UserRole.ADMIN] },
    loadComponent: () =>
      import('./features/incidents/incidents.component').then(
        (m) => m.IncidentsComponent,
      ),
  },

  // Tracking de un viaje específico
  {
    path: 'tracking/:tripId',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/tracking/tracking.component').then(
        (m) => m.TrackingComponent,
      ),
  },

  // 404
  { path: '**', redirectTo: '/auth/login' },
];
