export interface StudentProfile {
  name: string;
  group: string;
  email: string;
  phone: string;
  avatarUrl: string;
  faculty?: string;
}

export const DEFAULT_AVATAR_URL = '';
