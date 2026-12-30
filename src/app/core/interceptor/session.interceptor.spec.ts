import {
  HttpClient,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { environment } from '@environments/environment';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from '../service/authentication-service/auth.service';
import { SESSION_HEADER, sessionInterceptor } from './session.interceptor';

describe('sessionInterceptor', () => {
  const url = `${environment.apis.walletService}/wallet/createCreditAdmin`;
  let http: HttpClient;
  let server: HttpTestingController;
  let auth: any;
  let router: any;
  let toastr: any;
  let modals: any;

  beforeEach(() => {
    auth = {
      currentUserAdminValue: null,
      currentUserAffiliateValue: null,
      logoutUser: jasmine.createSpy('logoutUser'),
    };
    router = { url: '/admin/home', navigate: jasmine.createSpy('navigate').and.resolveTo(true) };
    toastr = { warning: jasmine.createSpy('warning') };
    modals = { dismissAll: jasmine.createSpy('dismissAll') };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([sessionInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: auth },
        { provide: Router, useValue: router },
        { provide: ToastrService, useValue: toastr },
        { provide: NgbModal, useValue: modals },
      ],
    });
    http = TestBed.inject(HttpClient);
    server = TestBed.inject(HttpTestingController);
  });

  afterEach(() => server.verify());

  function sentHeaders(target: string) {
    http.post(target, {}, { headers: { Authorization: 'service-key' } }).subscribe();
    const request = server.expectOne(target);
    request.flush({});
    return request.request.headers;
  }

  it('sends the session without touching the key of the service', () => {
    auth.currentUserAdminValue = { token: 'admin-token' };

    const headers = sentHeaders(url);

    expect(headers.get(SESSION_HEADER)).toBe('admin-token');
    expect(headers.get('Authorization')).toBe('service-key');
  });

  it('sends it to every one of our services', () => {
    auth.currentUserAdminValue = { token: 'admin-token' };

    for (const service of [
      environment.apis.accountService,
      environment.apis.systemConfigurationService,
      environment.apis.inventoryService,
      environment.apis.walletService,
    ]) {
      expect(sentHeaders(`${service}/x`).get(SESSION_HEADER)).toBe('admin-token');
    }
  });

  it('never sends the session to other sites', () => {
    auth.currentUserAdminValue = { token: 'admin-token' };

    expect(sentHeaders('https://api.ipify.org/').has(SESSION_HEADER)).toBeFalse();
  });

  it('sends nothing before logging in', () => {
    expect(sentHeaders(url).has(SESSION_HEADER)).toBeFalse();
  });

  it('picks the session of the area being used', () => {
    auth.currentUserAdminValue = { token: 'admin-token' };
    auth.currentUserAffiliateValue = { token: 'affiliate-token' };

    expect(sentHeaders(url).get(SESSION_HEADER)).toBe('admin-token');
    router.url = '/app/home';
    expect(sentHeaders(url).get(SESSION_HEADER)).toBe('affiliate-token');
  });

  it('asks to log in again when the session has expired', async () => {
    let failed = false;
    const noticeShown = new Promise<void>(resolve =>
      toastr.warning.and.callFake(() => resolve()),
    );
    http.post(url, {}).subscribe({ error: () => (failed = true) });
    server
      .expectOne(url)
      .flush({ reason: 'session_required' }, { status: 401, statusText: 'Unauthorized' });
    await noticeShown;

    expect(failed).toBeTrue();
    expect(auth.logoutUser).toHaveBeenCalled();
    expect(modals.dismissAll).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/signin']);
  });

  it('leaves alone a session opened while the request was on its way', () => {
    auth.currentUserAdminValue = { token: 'old' };
    http.post(url, {}).subscribe({ error: () => undefined });
    const request = server.expectOne(url);
    expect(request.request.headers.get(SESSION_HEADER)).toBe('old');

    auth.currentUserAdminValue = { token: 'new' };
    request.flush({ reason: 'session_required' }, { status: 401, statusText: 'Unauthorized' });

    expect(auth.logoutUser).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('keeps the session on any other error', () => {
    for (const [status, body] of [
      [401, { Message: 'No autorizado' }],
      [403, { reason: 'session_forbidden' }],
      [500, null],
    ] as const) {
      http.post(url, {}).subscribe({ error: () => undefined });
      server.expectOne(url).flush(body, { status, statusText: 'Error' });
    }

    expect(auth.logoutUser).not.toHaveBeenCalled();
  });
});
