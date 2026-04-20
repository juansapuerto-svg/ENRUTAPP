export enum IncidentType {
  ACCIDENT = 'accident',
  DELAY = 'delay',
  ROUTE_CHANGE = 'route_change',
  BREAKDOWN = 'breakdown',
  OTHER = 'other',
}

export const IncidentTypeLabels: Record<IncidentType, string> = {
  [IncidentType.ACCIDENT]: 'Accidente',
  [IncidentType.DELAY]: 'Retraso',
  [IncidentType.ROUTE_CHANGE]: 'Cambio de ruta',
  [IncidentType.BREAKDOWN]: 'Avería mecánica',
  [IncidentType.OTHER]: 'Otro',
};

export interface Incident {
  id: string;
  tripId: string;
  reportedById: string;
  reportedBy?: { name: string; email: string };
  type: IncidentType;
  description: string;
  reportedAt: string;
}
