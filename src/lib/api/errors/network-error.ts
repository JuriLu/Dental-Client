import { ApiError } from './api-error';

/** The request never reached the server: offline, wrong `EXPO_PUBLIC_API_URL`, server down. */
export class NetworkError extends ApiError {
  public override name: string = 'NetworkError';

  public constructor(options?: ErrorOptions) {
    super(0, 'NetworkError', 'Network request failed', options);
  }
}
