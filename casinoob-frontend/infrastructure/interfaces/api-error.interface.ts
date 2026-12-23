export interface ProblemDetailsResponse {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  code?: string;
  traceId?: string;
  proximoBonoDisponibleUtc?: string;
  errors?: Record<string, string[]>;
}

export interface ApiError {
  status: number;
  title: string;
  message: string;
  code?: string;
  traceId?: string;
  proximoBonoDisponibleUtc?: string;
  validationErrors?: Record<string, string[]>;
  isNetworkError?: boolean;
}
