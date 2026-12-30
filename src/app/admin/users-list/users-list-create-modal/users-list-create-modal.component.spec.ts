import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { testProviders } from '@app/testing/testing';

import { UsersListCreateModalComponent } from './users-list-create-modal.component';

/**
 * Un usuario inactivo no puede entrar al panel. Quien se crea aquí tiene que poder hacerlo, salvo que se
 * desmarque la casilla a propósito.
 */
describe('UsersListCreateModalComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [UsersListCreateModalComponent],
      providers: [...testProviders],
    });
  });

  function createUser(status?: boolean): any {
    const fixture = TestBed.createComponent(UsersListCreateModalComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.createUserForm.patchValue({
      user_name: 'ada',
      name: 'Ada',
      last_name: 'Lovelace',
      email: 'ada@ejemplo.test',
      password: 'Segura#2026',
      confirm_password: 'Segura#2026',
      phone: '555',
      rol_id: 1,
      observation: 'Soporte',
      address: 'Calle 1',
      ...(status === undefined ? {} : { status }),
    });
    component.onAddRowSave();
    return TestBed.inject(HttpTestingController).expectOne(
      request => request.method === 'POST' && request.url.endsWith('/user'),
    ).request.body;
  }

  it('crea el usuario activo', () => {
    expect(createUser().status).toBe(true);
  });

  it('lo crea inactivo si se desmarca la casilla', () => {
    expect(createUser(false).status).toBe(false);
  });
});
