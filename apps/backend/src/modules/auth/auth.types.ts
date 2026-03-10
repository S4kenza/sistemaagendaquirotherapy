// Auth types
export type RegisterBody = {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  address?: string;
  idNumber?: string;
  birthDate?: string; // ISO
  profile?: {
    firstName?: string;
    lastName?: string;
    phone?: string;
    address?: string;
    idNumber?: string;
    birthDate?: string; // ISO
    notes?: string;
  };
};

export type LoginBody = {
  email: string;
  password: string;
};

export type RefreshBody = {
  refreshToken: string;
};
