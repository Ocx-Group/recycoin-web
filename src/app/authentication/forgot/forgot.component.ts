import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import Swal from 'sweetalert2';
import { CommonModule } from '@angular/common';

import { AffiliateService } from '@app/core/service/affiliate-service/affiliate.service';
import { ToastrService } from 'ngx-toastr';

@Component({
    selector: 'app-forgot',
    templateUrl: './forgot.component.html',
    styleUrls: ['./forgot.component.scss'],
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CommonModule, ReactiveFormsModule]
})
export class ForgotComponent implements OnInit {
  forgotPassword: FormGroup;
  submitted = false;
  constructor(
    private affiliateService: AffiliateService,
    private toastr: ToastrService,
  ) {}

  ngOnInit(): void {
    this.initForgotPassword();
  }

  get create_forgot_controls(): { [key: string]: AbstractControl } {
    return this.forgotPassword.controls;
  }

  initForgotPassword() {
    this.forgotPassword = new FormGroup({
      email: new FormControl('', [Validators.required, Validators.email]),
    });
  }

  sendPasswordRecovery() {
    this.submitted = true;

    if (this.forgotPassword.invalid) return;

    let email = this.forgotPassword.value.email;

    this.affiliateService.sendPasswordRecovery(email).subscribe({
      next: value => {
        if (value.success) {
          this.emailConfirmation();
        } else {
          this.toastr.error(
            'El usuario no se encuentra registrado en el sistema',
          );
        }
      },
      error: () => {
        this.toastr.error('Error');
      },
    });
  }

  validateEmail() {
    const emailControl = this.forgotPassword.get('email');
    if (emailControl.errors) {
      return;
    }

    if (emailControl.dirty) {
      emailControl.updateValueAndValidity();
    }
  }

  emailConfirmation() {
    Swal.fire({
      title: 'Restablecimiento de contraseña',
      text: 'Si el correo está registrado, le llegará un enlace para restablecer su contraseña. Por favor, revise la bandeja de entrada o la carpeta de spam. Si no lo recibe, vuelva a solicitarlo en cinco minutos.',
      icon: 'success',
      confirmButtonText: 'Entendido',
    });
  }
}
