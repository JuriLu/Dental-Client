import { describe, expect, it, jest } from '@jest/globals';

import { api, API_URL, httpClient } from '.';

describe('the API entry point', () => {
  it('points at an http(s) address', () => {
    expect(API_URL).toMatch(/^https?:\/\//);
  });

  it('sends every repository through the one client, so one token covers them all', async () => {
    const request = jest.spyOn(httpClient, 'request').mockResolvedValue([]);
    await api.appointments.list();
    await api.patients.list();
    await api.services.list();
    await api.clinic.get();
    await api.dashboard.get();
    await api.auth.me();
    expect(request).toHaveBeenCalledTimes(6);
    request.mockRestore();
  });
});
