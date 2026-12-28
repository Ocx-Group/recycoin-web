import { TestBed } from '@angular/core/testing';

import { AuthService } from './auth.service';

import { testProviders } from '@app/testing/testing';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [...testProviders] });
    service = TestBed.inject(AuthService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('keeps the session when a screen saves the user again without token', () => {
    service.setUserAffiliateValue({ id: 9, token: 'affiliate' } as any);
    service.setUserAffiliateValue({ id: 9, name: 'María' } as any);
    service.setUserAdminValue({ id: 1, token: 'admin' } as any);
    service.setUserAdminValue({ id: 1, token: '' } as any);

    expect(service.currentUserAffiliateValue.token).toBe('affiliate');
    expect(service.currentUserAffiliateValue.name).toBe('María');
    expect(service.currentUserAdminValue.token).toBe('admin');
    expect(JSON.parse(localStorage.getItem('currentUserAdmin')).token).toBe(
      'admin',
    );
  });

  it('does not hand the session of one user to another', () => {
    service.setUserAffiliateValue({ id: 9, token: 'affiliate' } as any);
    service.setUserAffiliateValue({ id: 10 } as any);

    expect(service.currentUserAffiliateValue.token).toBeUndefined();
  });
});
