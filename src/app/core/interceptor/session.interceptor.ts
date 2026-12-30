import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { environment } from '@environments/environment';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../service/authentication-service/auth.service';

export const SESSION_HEADER = 'X-Session-Token';

/**
 * Identifies the logged in user to our API. It travels in its own header because
 * `Authorization` already carries the key of each service.
 *
 * Whether the session is still valid is decided by the server, never by the clock of this
 * computer: a wrong clock would otherwise lock people out.
 */
export const sessionInterceptor: HttpInterceptorFn = (request, next) => {
  if (!isInternalApi(request.url)) return next(request);

  const auth = inject(AuthService);
  const router = inject(Router);
  const toastr = inject(ToastrService);
  const modals = inject(NgbModal);
  const token = currentToken(auth, router.url);

  return next(
    token ? request.clone({ setHeaders: { [SESSION_HEADER]: token } }) : request,
  ).pipe(
    catchError((error: unknown) => {
      // With another one by now, such as after changing the password, only this request was late.
      if (isSessionRequired(error) && currentToken(auth, router.url) === token) {
        auth.logoutUser();
        modals.dismissAll();
        // The sign-in screen clears the notices when it opens, so this one waits for it.
        router
          .navigate(['/signin'])
          .then(() =>
            setTimeout(() =>
              toastr.warning('Tu sesión ha caducado. Vuelve a iniciar sesión.'),
            ),
          );
      }
      return throwError(() => error);
    }),
  );
};

/** The same browser can hold both sessions, so the area being used decides which one goes. */
export function currentToken(auth: AuthService, url: string): string | undefined {
  const admin = auth.currentUserAdminValue?.token;
  const affiliate = auth.currentUserAffiliateValue?.token;
  return url.startsWith('/admin') ? admin || affiliate : affiliate || admin;
}

/** Other 401 answers (such as a rejected service key) are not about the session. */
function isSessionRequired(error: unknown): boolean {
  return (
    error instanceof HttpErrorResponse &&
    error.status === 401 &&
    error.error?.reason === 'session_required'
  );
}

function isInternalApi(url: string): boolean {
  return [
    environment.apis.accountService,
    environment.apis.systemConfigurationService,
    environment.apis.inventoryService,
    environment.apis.walletService,
  ].some(baseUrl => url.startsWith(baseUrl));
}
