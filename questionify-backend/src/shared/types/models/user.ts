/**
 * User-related type definitions
 */

export enum UserRole {
  ADMIN = 'admin',
  INTERVIEWER = 'interviewer',
  CANDIDATE = 'candidate',
}

export enum UserStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  PENDING = 'pending',
  SUSPENDED = 'suspended',
}

export interface IUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  status: UserStatus;
  avatarUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserCreate {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  role?: UserRole;
}

export interface IUserUpdate {
  firstName?: string;
  lastName?: string;
  avatarUrl?: string;
  status?: UserStatus;
}

export interface IUserProfile extends Omit<IUser, 'status'> {
  fullName: string;
}
