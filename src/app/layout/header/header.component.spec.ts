import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { Router } from '@angular/router';
import { HeaderComponent } from './header.component';

import { TicketHubService } from '@app/core/service/ticket-service/ticket-hub.service';
import { testProviders } from '@app/testing/testing';
describe('HeaderComponent', () => {
  let component: HeaderComponent;
  let fixture: ComponentFixture<HeaderComponent>;
  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [...testProviders]
    }).compileComponents();
  }));
  beforeEach(() => {
    fixture = TestBed.createComponent(HeaderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });
  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('opens the ticket of a notice once, even if the chat connects again', async () => {
    const chat = TestBed.inject(TicketHubService);
    spyOn(chat, 'markTicketMessagesAsRead').and.resolveTo();
    const open = spyOn(chat, 'setTicket');
    spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);

    component.onTicketClick(5);
    chat.connectionEstablished.next(false);
    chat.connectionEstablished.next(true);
    await Promise.resolve();

    expect(open).toHaveBeenCalledOnceWith(5);
  });

  it('stops listening to the chat when it goes away', () => {
    const chat = TestBed.inject(TicketHubService);
    const load = spyOn(chat, 'getTicketSummariesByAffiliateId').and.resolveTo();

    fixture.destroy();
    chat.connectionEstablished.next(true);

    expect(load).not.toHaveBeenCalled();
  });
});
