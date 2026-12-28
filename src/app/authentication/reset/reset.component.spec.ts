import { ComponentFixture, TestBed } from '@angular/core/testing';

import { of } from 'rxjs';

import { AffiliateService } from '@app/core/service/affiliate-service/affiliate.service';
import { Response } from '@app/core/models/response-model/response.model';

import { ResetComponent } from './reset.component';

import { testProviders } from '@app/testing/testing';

describe('ResetComponent', () => {
  let component: ResetComponent;
  let fixture: ComponentFixture<ResetComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ ResetComponent ],
      providers: [...testProviders]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ResetComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  /** El servidor responde 200 tambien cuando rechaza el enlace: lo dice `success`. */
  for (const accepted of [true, false]) {
    it(`${accepted ? 'confirms' : 'does not confirm'} the new password when the link is ${accepted ? 'valid' : 'no longer valid'}`, () => {
      const affiliates = TestBed.inject(AffiliateService);
      const reset = spyOn(affiliates, 'resetPassword').and.returnValue(of({ success: accepted } as Response));
      const confirmation = spyOn(component, 'confirmation');
      const expired = spyOn(component, 'showExpiredLinkMessage');
      component.resetPassword.setValue({ password: 'Maria#2026', confirm_password: 'Maria#2026' });

      component.changePassword();

      expect(reset).toHaveBeenCalledTimes(1);
      expect(confirmation).toHaveBeenCalledTimes(accepted ? 1 : 0);
      expect(expired).toHaveBeenCalledTimes(accepted ? 0 : 1);
    });
  }
});
