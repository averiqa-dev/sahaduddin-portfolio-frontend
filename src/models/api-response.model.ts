export interface ApiResponse<T = null> {
  success: boolean;
  data: T;
  message: string;
  timestamp: string;
}

export interface ContactRequest {
  name: string;
  email: string;
  subject: string;
  message: string;
  projectType: string;
  budget: string;
}
