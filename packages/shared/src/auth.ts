export interface LoginDto {
  username: string;
  password: string;
}

export interface UserProfileDto {
  id: string;
  username: string;
  fullName: string;
  roles: string[];
  permissions: string[];
  isActive: boolean;
}

export interface AuthResponseDto {
  token: string;
  expiresIn: number;
  user: UserProfileDto;
}
