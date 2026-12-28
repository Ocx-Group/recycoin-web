import { TestBed } from '@angular/core/testing';
import { NavigationEnd, Router } from '@angular/router';
import * as signalR from '@microsoft/signalr';
import { BehaviorSubject, Subject } from 'rxjs';
import { AuthService } from '../authentication-service/auth.service';
import { BrandingService } from '../branding-service/branding.service';
import { TicketHubService } from './ticket-hub.service';

describe('TicketHubService', () => {
  let affiliate: BehaviorSubject<any>;
  let admin: BehaviorSubject<any>;
  let router: { url: string; events: Subject<unknown> };
  let connections: signalR.IHttpConnectionOptions[];
  let start: jasmine.Spy;
  let state: jasmine.Spy;
  let stop: jasmine.Spy;

  beforeEach(() => {
    affiliate = new BehaviorSubject(null);
    admin = new BehaviorSubject(null);
    router = { url: '/app/home', events: new Subject() };
    connections = [];
    const withUrl = signalR.HubConnectionBuilder.prototype.withUrl as any;
    spyOn(signalR.HubConnectionBuilder.prototype, 'withUrl').and.callFake(function (
      this: signalR.HubConnectionBuilder,
      url: string,
      options: any,
    ) {
      connections.push(options);
      return withUrl.call(this, url, options);
    } as any);
    start = spyOn(signalR.HubConnection.prototype, 'start').and.resolveTo();
    state = spyOnProperty(signalR.HubConnection.prototype, 'state').and.returnValue(
      signalR.HubConnectionState.Disconnected,
    );
    stop = spyOn(signalR.HubConnection.prototype, 'stop').and.resolveTo();
    TestBed.configureTestingModule({
      providers: [
        TicketHubService,
        { provide: BrandingService, useValue: { brandId: 1 } },
        { provide: Router, useValue: router },
        {
          provide: AuthService,
          useValue: {
            currentUserAffiliateObs: affiliate,
            currentUserAdminObs: admin,
            get currentUserAffiliateValue() {
              return affiliate.value;
            },
            get currentUserAdminValue() {
              return admin.value;
            },
          },
        },
      ],
    });
  });

  /** What the server would receive from each connection opened so far. */
  const sentTokens = () => connections.map(options => options.accessTokenFactory?.());

  function goTo(url: string) {
    router.url = url;
    router.events.next(new NavigationEnd(1, url, url));
  }

  it('identifies the user when it connects', () => {
    affiliate.next({ id: 9, token: 'affiliate-token' });

    TestBed.inject(TicketHubService);

    expect(sentTokens()).toEqual(['affiliate-token']);
  });

  it('still connects for those who logged in before there were sessions', () => {
    affiliate.next({ id: 9 });

    TestBed.inject(TicketHubService);

    expect(sentTokens()).toEqual(['']);
  });

  it('does not keep the connection of whoever logs out', async () => {
    affiliate.next({ id: 9, token: 'maria' });
    const service = TestBed.inject(TicketHubService);
    await Promise.resolve();
    expect(service.connectionEstablished.value).toBeTrue();

    affiliate.next(null);

    expect(stop).toHaveBeenCalledTimes(1);
    expect(service.connectionEstablished.value).toBeFalse();
    expect(connections.length).toBe(1);

    affiliate.next({ id: 10, token: 'pedro' });
    await Promise.resolve();

    expect(sentTokens()[1]).toBe('pedro');
    expect(service.connectionEstablished.value).toBeTrue();
  });

  it('stays connected when the user only edits the profile or changes screen', () => {
    affiliate.next({ id: 9, token: 'maria' });
    TestBed.inject(TicketHubService);

    affiliate.next({ id: 9, token: 'maria', name: 'María' });
    goTo('/app/tickets');

    expect(connections.length).toBe(1);
    expect(stop).not.toHaveBeenCalled();
  });

  it('shares one connection between the screens that ask for it', async () => {
    affiliate.next({ id: 9, token: 'maria' });
    let connected: () => void;
    start.and.returnValue(new Promise<void>(resolve => (connected = resolve)));
    const service = TestBed.inject(TicketHubService);
    state.and.returnValue(signalR.HubConnectionState.Connecting);

    let ready = false;
    const screen = service.startConnection().then(() => (ready = true));
    await Promise.resolve();
    await Promise.resolve();
    expect(ready).toBeFalse();
    connected();
    await screen;

    expect(connections.length).toBe(1);
  });

  it('opens another one while the previous screen is still closing its own', async () => {
    affiliate.next({ id: 9, token: 'maria' });
    const service = TestBed.inject(TicketHubService);
    state.and.returnValue(signalR.HubConnectionState.Disconnecting);

    await service.startConnection();

    expect(connections.length).toBe(2);
  });

  it('uses the session of the area being visited when the browser holds both', () => {
    affiliate.next({ id: 9, token: 'affiliate-token' });
    admin.next({ id: 1, token: 'admin-token' });
    TestBed.inject(TicketHubService);

    goTo('/admin/tickets');

    expect(stop).toHaveBeenCalledTimes(1);
    expect(connections.length).toBe(2);
    expect(sentTokens()[1]).toBe('admin-token');
  });
});
