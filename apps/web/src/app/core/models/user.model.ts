export enum UserRole {
  SUPERADMIN = 'superadmin',
  ADMIN = 'admin',
  DRIVER = 'driver',
  CLIENT = 'client',
}

export interface User {
  id: string;
  companyId: string | null;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  isActive: boolean;
  failedLoginAttempts: number;
  createdAt: string;
  updatedAt: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  data: {
    accessToken: string;
    user: User;
  };
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
}
