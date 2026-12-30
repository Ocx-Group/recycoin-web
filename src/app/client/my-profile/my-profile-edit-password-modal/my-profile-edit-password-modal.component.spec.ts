import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AuthService } from '@app/core/service/authentication-service/auth.service';
import { testProviders } from '@app/testing/testing';

import { MyProfileEditPasswordModalComponent } from './my-profile-edit-password-modal.component';

/**
 * Cambiar la contraseña cierra todas las sesiones de la cuenta. Quien la cambia recibe una nueva con la
 * respuesta y no tiene que volver a entrar.
 */
describe('MyProfileEditPasswordModalComponent', () => {
  let auth: AuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MyProfileEditPasswordModalComponent],
      providers: [...testProviders],
    });
    auth = TestBed.inject(AuthService);
    auth.setUserAffiliateValue({ id: 9, user_name: 'maria', token: 'old' } as any);
  });

  function changePassword(answer: object): void {
    const fixture = TestBed.createComponent(MyProfileEditPasswordModalComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.userId = 9;
    component.updatePasswordForm.setValue({
      current_password: 'Actual#2026',
      new_password: 'Nueva#2027',
      confirm_password: 'Nueva#2027',
    });
    component.onSaveFormValues();
    TestBed.inject(HttpTestingController)
      .expectOne(request => request.url.endsWith('/update_password_user/9'))
      .flush(answer);
  }

  it('sigue dentro con la sesión nueva', () => {
    changePassword({ success: true, data: { id: 9, token: 'new' } });

    expect(auth.currentUserAffiliateValue.token).toBe('new');
    expect((auth.currentUserAffiliateValue as any).user_name).toBe('maria');
    expect(JSON.parse(localStorage.getItem('currentUserAffiliate')).token).toBe('new');
  });

  it('conserva la que tenía si la contraseña no se cambió', () => {
    changePassword({ success: false, data: null });

    expect(auth.currentUserAffiliateValue.token).toBe('old');
  });

  it('conserva la que tenía si el servidor aún no devuelve otra', () => {
    changePassword({ success: true, data: { id: 9, token: '' } });

    expect(auth.currentUserAffiliateValue.token).toBe('old');
  });
});
