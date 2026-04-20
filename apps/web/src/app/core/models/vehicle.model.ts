export enum VehicleStatus {
  AVAILABLE = 'available',
  ON_ROUTE = 'on_route',
  MAINTENANCE = 'maintenance',
}

export const VehicleStatusLabels: Record<VehicleStatus, string> = {
  [VehicleStatus.AVAILABLE]: 'Disponible',
  [VehicleStatus.ON_ROUTE]: 'En ruta',
  [VehicleStatus.MAINTENANCE]: 'En mantenimiento',
};

export interface Vehicle {
  id: string;
  companyId: string;
  plate: string;
  type: string;
  capacity: number;
  status: VehicleStatus;
  createdAt: string;
  updatedAt: string;
}

export enum MaintenanceType {
  PREVENTIVE = 'preventive',
  CORRECTIVE = 'corrective',
}

export const MaintenanceTypeLabels: Record<MaintenanceType, string> = {
  [MaintenanceType.PREVENTIVE]: 'Preventivo',
  [MaintenanceType.CORRECTIVE]: 'Correctivo',
};

export interface Maintenance {
  id: string;
  vehicleId: string;
  type: MaintenanceType;
  description: string;
  cost: number;
  date: string;
  createdAt: string;
}
